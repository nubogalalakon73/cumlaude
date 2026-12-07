# Cumlaude Dashboard Direction

**Status:** Approved direction for implementation  
**Product:** Cumlaude — Research & Writing OS  
**Domain:** https://cumlaude.cc  
**Tagline:** *Scribere est cogitare*

## 1. Product principle

The dashboard is the user's personal command center for research work. It should orient the user around projects, manuscripts, evidence, review, and the next useful action.

Cumlaude is not an AI chatbot dashboard. AI is an assistive capability inside a human-directed research and writing workflow. The interface must make the state of research work legible without implying that automated checks certify truth, research quality, or academic integrity.

## 2. Design references and what to learn

Use the following products as directional references, not templates to copy:

- **Paperguide:** SaaS dashboard structure, workspace entry points, recent work, and navigation clarity.
- **Atelier:** connected research workflow, source-to-claim traceability, literature synthesis, and project-level context.
- **SciSpace:** document library, research materials navigation, and focused document work.

Cumlaude should combine the useful interaction patterns while retaining its own visual identity and academic workflow.

## 3. Information architecture

### A. Personal Dashboard

The landing page after sign-in. It answers:

1. Which research projects do I own or have access to?
2. What was I working on most recently?
3. What needs my attention next?
4. Where do I continue?

Recommended sections:

- Welcome header and primary action to create/open a project.
- **Continue working:** most recently opened project or document, with a direct resume action.
- **My projects:** compact project cards with title, project type, last activity, and actual workflow state where available.
- **Needs attention:** actionable items derived from existing data, such as unlinked evidence claims, open revision tasks, or supervisor notes awaiting a response.
- **Recent activity:** only events that the application actually records.
- **Quick access:** Research Context, Writing Studio, Evidence Intelligence, Manuscript Audit, Revision Intelligence, and Supervisor Review.

Do not fabricate counts, activity, progress, audit scores, or project states. When data is absent, show a useful empty state with a clear next action.

### B. Project Workspace

The project is the primary container for research work. Entering a project should reveal its own context and connected work:

- Project overview and research brief.
- Documents and manuscript structure.
- Literature Library and PDF evidence.
- Evidence Matrix and Claim Audit.
- Manuscript Audit history.
- Revision Queue and version history.
- Supervisor Review notes and responses.
- Project-level settings and export.

Keep project context visible and avoid mixing records from different projects.

### C. Focused Workbench

Each task should open a focused working surface rather than forcing the user to operate from the dashboard:

- **Writing Studio:** manuscript editor, document outline, and version history.
- **Evidence Intelligence:** PDF library, page-level evidence, claims, and evidence matrix.
- **Manuscript Audit:** six audit dimensions and advisory findings.
- **Revision Intelligence:** revision tasks, status, linked document section, and checkpoint comparison.
- **Supervisor Review:** review notes, author responses, and review pack exchange.

The dashboard should help users choose the next task; the workbench should give them room to do it.

## 4. Navigation

Suggested primary navigation:

1. Home
2. Projects
3. Research Context
4. Writing Studio
5. Evidence Intelligence
6. Manuscript Audit
7. Revision Intelligence
8. Supervisor Review

Account, profile, plan, and storage settings belong in a secondary account area.

Navigation should be responsive. On desktop, use a stable sidebar. On mobile, use a compact drawer or equivalent pattern and preserve a clear route back to the current project.

## 5. Dashboard content and data rules

Use real application data only.

| UI element | Source of truth | Empty-state behavior |
|---|---|---|
| Project cards | User-owned or shared project records | Prompt to create the first project |
| Continue working | Last-opened project/document event, if recorded | Show project list or create-project action |
| Document count | Actual project documents | Show zero without implying missing data |
| Evidence count | Actual imported PDF records | Invite user to add a source |
| Needs attention | Open revision tasks, review notes, or evidence gaps | Explain that no pending action is recorded |
| Recent activity | Persisted activity events | Hide section or show a neutral empty state |
| Workflow status | Explicit project state or user action | Show “Not set” rather than infer completion |

Do not calculate a single research-quality score from task counts. Completion indicators must describe workflow state, not academic validity.

## 6. Visual direction

Retain Cumlaude's current identity:

- Primary blue: `#1162AC`
- Secondary: `#C4CFDB`
- Accent: `#819DBB`
- Background: `#FCFCFD`
- Text: `#07090A`
- Primary action accent: `#F04F24`
- Typography: Inter for interface; an optional restrained serif for manuscript-oriented moments.

Visual character:

- Calm, precise, academic, and contemporary.
- Clear hierarchy and generous spacing.
- Light neutral surfaces with blue reserved for navigation, focus, and primary actions.
- Orange-red used sparingly for important actions or meaningful warnings.
- Avoid excessive gradients, decorative charts, gamified scores, and AI-chat visual tropes.
- Use consistent cards and compact metadata, but do not turn every element into a card.

## 7. Responsive behavior

### Desktop
- Persistent left navigation.
- Main content area with a clear page title and primary action.
- Optional right-side contextual panel only when it adds immediate value.
- Project cards and summary blocks arranged in a balanced grid.

### Tablet
- Collapsible navigation.
- Reduce multi-column layouts without shrinking text excessively.
- Keep project and action hierarchy intact.

### Mobile
- Drawer or compact navigation.
- Single-column content.
- Continue-working action near the top.
- Avoid dense metric grids and horizontally overflowing tables.
- Keep key actions reachable without requiring hover.

## 8. Accessibility and interaction

- Maintain readable contrast and visible keyboard focus.
- Use semantic headings and buttons.
- Provide clear labels for icon-only controls.
- Do not communicate status through color alone.
- Empty, loading, and error states must be designed, not left blank.
- Destructive actions require explicit confirmation.
- Preserve the user's existing work when navigating or changing views.

## 9. Multi-user SaaS implications

The dashboard must be designed around authenticated ownership, even if the current implementation temporarily uses browser-local data.

- Every project and its dependent records must have an explicit owner or authorized project membership.
- Personal dashboard queries must be scoped to the authenticated user and permitted memberships.
- Never treat a client-provided user ID as proof of ownership.
- Enforce access rules on the server/database, not only by hiding UI elements.
- Keep personal account settings separate from project-level collaboration.
- Do not imply real-time collaboration, cloud sync, or shared access until those capabilities are implemented and tested.

This document defines the dashboard direction only. It does not activate the previously deferred M5.2 cloud-collaboration feature.

## 10. Suggested implementation sequence

1. Inspect current workspace shell, project model, and local data stores.
2. Build the Personal Dashboard using only data already available.
3. Add honest empty states and responsive navigation.
4. Ensure every module link resolves to an existing route or clearly marked unavailable state.
5. Keep Project Workspace and Focused Workbench navigation distinct.
6. Verify desktop and mobile layouts, keyboard focus, and existing workflows.
7. Only after visual review, identify missing data models and backend requirements.

## 11. Acceptance checklist

- [ ] Personal Dashboard is the clear landing page for an authenticated user.
- [ ] User can create a project or continue recent work from the dashboard.
- [ ] Project cards show only real project metadata.
- [ ] Pending actions link to the relevant project/module.
- [ ] Empty states explain what the user can do next.
- [ ] No fabricated metrics, scores, or activity.
- [ ] Project data remains scoped to its project.
- [ ] Desktop, tablet, and mobile layouts are usable.
- [ ] Keyboard focus and semantic controls are supported.
- [ ] Existing local workflows remain functional.
- [ ] No deferred collaboration feature is silently activated.

## 12. Review questions for the first visual pass

Use the first working dashboard to identify gaps, rather than trying to resolve every detail in advance:

- Is the next action obvious within a few seconds?
- Can users distinguish project status from research quality?
- Are evidence gaps and revision tasks understandable without opening every module?
- Does the dashboard feel like a research operating system rather than a generic admin panel?
- Is there any information repeated between Personal Dashboard and Project Workspace?
- Which data is genuinely useful at a glance, and which belongs inside a project?
