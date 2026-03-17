import { OrchestrationPhase, GenerationPlan, ProjectSpec, GeneratedFile } from "./state";

export interface ApprovalRequest {
  phase: OrchestrationPhase;
  summary: string;
  details: unknown;
  options: ("approve" | "reject" | "modify")[];
}

export interface ApprovalResponse {
  decision: "approve" | "reject" | "modify";
  feedback?: string;
}

export type OrchestratorDelegation =
  | { target: "architect"; input: { appDescription: string; plan: GenerationPlan } }
  | { target: "frontend"; input: { spec: ProjectSpec } }
  | { target: "backend"; input: { spec: ProjectSpec } }
  | { target: "reviewer"; input: { spec: ProjectSpec; generatedFiles: GeneratedFile[] } };
