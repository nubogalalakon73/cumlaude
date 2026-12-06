-- Cumlaude M5.2: authenticated, project-scoped collaboration.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.collab_projects (
  id uuid primary key default gen_random_uuid(),
  local_project_id text not null unique,
  title text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.collab_project_members (
  project_id uuid not null references public.collab_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','supervisor','author')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists public.collab_project_invites (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.collab_projects(id) on delete cascade,
  token_hash text not null unique,
  invited_email text,
  role text not null check (role in ('supervisor','author')),
  created_by uuid not null references auth.users(id),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.collab_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.collab_projects(id) on delete cascade,
  document_id text not null,
  document_title text not null,
  anchor text not null default '',
  kind text not null check (kind in ('comment','revision')),
  message text not null check (char_length(message) between 1 and 12000),
  author_id uuid not null references auth.users(id),
  author_label text not null,
  status text not null default 'open' check (status in ('open','revision','resolved')),
  response text,
  response_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists collab_reviews_project_created_idx on public.collab_reviews(project_id, created_at desc);

create or replace function public.is_collab_member(p_project_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from collab_project_members m where m.project_id = p_project_id and m.user_id = auth.uid()); $$;

create or replace function public.ensure_collab_project(p_local_project_id text, p_title text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(p_local_project_id,''))) = 0 or length(trim(coalesce(p_title,''))) = 0 then raise exception 'Project ID and title are required'; end if;
  insert into collab_projects(local_project_id,title,owner_id)
  values (p_local_project_id, left(trim(p_title),300), auth.uid())
  on conflict (local_project_id) do update set title = excluded.title, updated_at = now()
  where collab_projects.owner_id = auth.uid()
  returning id into v_id;
  if v_id is null then
    select id into v_id from collab_projects where local_project_id = p_local_project_id and owner_id = auth.uid();
  end if;
  if v_id is null then raise exception 'Project ID is already owned by another account'; end if;
  insert into collab_project_members(project_id,user_id,role) values(v_id,auth.uid(),'owner') on conflict do nothing;
  return v_id;
end; $$;

create or replace function public.create_collab_invite(p_project_id uuid, p_role text default 'supervisor', p_email text default null)
returns text language plpgsql security definer set search_path = public, extensions
as $$
declare v_token text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists(select 1 from collab_project_members where project_id=p_project_id and user_id=auth.uid() and role='owner') then raise exception 'Only project owner can invite members'; end if;
  if p_role not in ('supervisor','author') then raise exception 'Invalid role'; end if;
  v_token := encode(gen_random_bytes(24),'hex');
  insert into collab_project_invites(project_id,token_hash,invited_email,role,created_by)
  values(p_project_id,encode(digest(v_token,'sha256'),'hex'),nullif(lower(trim(p_email)),''),p_role,auth.uid());
  return v_token;
end; $$;

create or replace function public.accept_collab_invite(p_token text)
returns uuid language plpgsql security definer set search_path = public, extensions
as $$
declare v_invite collab_project_invites%rowtype; v_email text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_invite from collab_project_invites where token_hash=encode(digest(p_token,'sha256'),'hex') and accepted_at is null and expires_at>now() for update;
  if not found then raise exception 'Invitation is invalid, expired, or already used'; end if;
  select lower(email) into v_email from auth.users where id=auth.uid();
  if v_invite.invited_email is not null and v_invite.invited_email <> v_email then raise exception 'Invitation belongs to a different email address'; end if;
  insert into collab_project_members(project_id,user_id,role) values(v_invite.project_id,auth.uid(),v_invite.role)
  on conflict(project_id,user_id) do update set role=excluded.role;
  update collab_project_invites set accepted_at=now() where id=v_invite.id;
  return v_invite.project_id;
end; $$;

alter table public.collab_projects enable row level security;
alter table public.collab_project_members enable row level security;
alter table public.collab_project_invites enable row level security;
alter table public.collab_reviews enable row level security;

create policy "Members can read their projects" on public.collab_projects for select using (public.is_collab_member(id));
create policy "Members can read project membership" on public.collab_project_members for select using (public.is_collab_member(project_id));
create policy "Members can read review notes" on public.collab_reviews for select using (public.is_collab_member(project_id));
create policy "Members can create review notes" on public.collab_reviews for insert with check (public.is_collab_member(project_id) and author_id=auth.uid());
create policy "Members can update review notes" on public.collab_reviews for update using (public.is_collab_member(project_id)) with check (public.is_collab_member(project_id));
create policy "Authors can delete own review notes" on public.collab_reviews for delete using (author_id=auth.uid() and public.is_collab_member(project_id));

grant execute on function public.is_collab_member(uuid) to authenticated;
grant execute on function public.ensure_collab_project(text,text) to authenticated;
grant execute on function public.create_collab_invite(uuid,text,text) to authenticated;
grant execute on function public.accept_collab_invite(text) to authenticated;
grant select on public.collab_projects, public.collab_project_members, public.collab_reviews to authenticated;
grant insert, update, delete on public.collab_reviews to authenticated;

-- Limit mutable review fields to status and response metadata.
revoke update on public.collab_reviews from authenticated;
grant update (status, response, response_by, updated_at) on public.collab_reviews to authenticated;
