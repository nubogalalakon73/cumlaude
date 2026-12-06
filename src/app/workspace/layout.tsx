import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/workspace/shell/workspace-shell";
export default function WorkspaceLayout({children}:{children:ReactNode}){return <WorkspaceShell>{children}</WorkspaceShell>}
