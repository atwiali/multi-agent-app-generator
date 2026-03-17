import Anthropic from "@anthropic-ai/sdk";

export enum AgentRole {
  ORCHESTRATOR = "orchestrator",
  ARCHITECT = "architect",
  FRONTEND = "frontend",
  BACKEND = "backend",
  REVIEWER = "reviewer",
}

export interface AgentConfig {
  role: AgentRole;
  model: string;
  systemPromptPath: string;
  maxTokens: number;
  tools: Anthropic.Tool[];
  temperature?: number;
}

export interface AgentRunResult {
  role: AgentRole;
  success: boolean;
  output: string;
  artifacts: Record<string, unknown>;
  tokenUsage: { input: number; output: number };
  error?: string;
}

export interface ToolHandler {
  name: string;
  execute: (input: Record<string, unknown>) => Promise<string>;
}
