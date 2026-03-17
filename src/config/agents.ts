import path from "path";
import { AgentConfig, AgentRole } from "../types";
import { config } from "./index";
import { fileToolDefinitions } from "../tools/file-tools";
import { specToolDefinitions } from "../tools/spec-tools";
import { analysisToolDefinitions } from "../tools/analysis-tools";
import { delegateToolDefinitions } from "../tools/delegate-tools";

const promptsDir = path.resolve(__dirname, "../prompts");

export const agentConfigs: Record<AgentRole, AgentConfig> = {
  [AgentRole.ORCHESTRATOR]: {
    role: AgentRole.ORCHESTRATOR,
    model: config.models.orchestrator,
    systemPromptPath: path.join(promptsDir, "orchestrator.system.md"),
    maxTokens: 4096,
    tools: delegateToolDefinitions,
  },
  [AgentRole.ARCHITECT]: {
    role: AgentRole.ARCHITECT,
    model: config.models.architect,
    systemPromptPath: path.join(promptsDir, "architect.system.md"),
    maxTokens: 8192,
    tools: [...specToolDefinitions],
  },
  [AgentRole.FRONTEND]: {
    role: AgentRole.FRONTEND,
    model: config.models.frontend,
    systemPromptPath: path.join(promptsDir, "frontend.system.md"),
    maxTokens: 8192,
    tools: [...fileToolDefinitions, ...specToolDefinitions.filter((t) => t.name === "read_spec")],
  },
  [AgentRole.BACKEND]: {
    role: AgentRole.BACKEND,
    model: config.models.backend,
    systemPromptPath: path.join(promptsDir, "backend.system.md"),
    maxTokens: 8192,
    tools: [...fileToolDefinitions, ...specToolDefinitions.filter((t) => t.name === "read_spec")],
  },
  [AgentRole.REVIEWER]: {
    role: AgentRole.REVIEWER,
    model: config.models.reviewer,
    systemPromptPath: path.join(promptsDir, "reviewer.system.md"),
    maxTokens: 8192,
    tools: [
      ...fileToolDefinitions.filter((t) => t.name !== "write_file"),
      ...specToolDefinitions.filter((t) => t.name === "read_spec"),
      ...analysisToolDefinitions,
    ],
  },
};
