import { AgentRole } from "./agent";

export enum OrchestrationPhase {
  PLANNING = "planning",
  PLAN_APPROVAL = "plan_approval",
  ARCHITECTURE = "architecture",
  ARCHITECTURE_APPROVAL = "architecture_approval",
  CODE_GENERATION = "code_generation",
  REVIEW = "review",
  REVIEW_APPROVAL = "review_approval",
  FEEDBACK = "feedback",
  COMPLETE = "complete",
}

export interface SharedState {
  sessionId: string;
  startedAt: string;
  currentPhase: OrchestrationPhase;
  appDescription: string;
  plan: GenerationPlan | null;
  spec: ProjectSpec | null;
  generatedFiles: GeneratedFile[];
  reviewResults: ReviewResult[];
  feedbackHistory: FeedbackEntry[];
}

export interface GenerationPlan {
  appName: string;
  summary: string;
  techStack: {
    frontend: string;
    backend: string;
    database: string;
  };
  features: string[];
  phases: PlanPhase[];
}

export interface PlanPhase {
  name: string;
  assignedAgent: AgentRole;
  dependsOn: string[];
  description: string;
}

export interface ProjectSpec {
  dbSchema: DatabaseSchema;
  apiContracts: ApiContract[];
  componentHierarchy: ComponentNode;
  fileStructure: FileNode;
  sharedTypes: string;
}

export interface DatabaseSchema {
  tables: DatabaseTable[];
}

export interface DatabaseTable {
  name: string;
  columns: DatabaseColumn[];
  relations?: DatabaseRelation[];
}

export interface DatabaseColumn {
  name: string;
  type: string;
  primaryKey?: boolean;
  nullable?: boolean;
  unique?: boolean;
  default?: string;
}

export interface DatabaseRelation {
  type: "one-to-one" | "one-to-many" | "many-to-many";
  targetTable: string;
  foreignKey: string;
}

export interface ApiContract {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  description: string;
  requestBody?: Record<string, unknown>;
  responseBody?: Record<string, unknown>;
  auth?: boolean;
}

export interface ComponentNode {
  name: string;
  type: "page" | "layout" | "component";
  props?: Record<string, string>;
  children?: ComponentNode[];
}

export interface FileNode {
  name: string;
  type: "file" | "directory";
  children?: FileNode[];
}

export interface GeneratedFile {
  path: string;
  content: string;
  generatedBy: AgentRole;
  timestamp: string;
}

export interface ReviewResult {
  file: string;
  severity: "error" | "warning" | "info";
  message: string;
  suggestedFix?: string;
}

export interface FeedbackEntry {
  fromAgent: AgentRole;
  toAgent: AgentRole;
  issue: string;
  resolution?: string;
  iteration: number;
}
