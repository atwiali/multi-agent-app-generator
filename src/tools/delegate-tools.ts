import Anthropic from "@anthropic-ai/sdk";
import { ToolHandler, AgentRunResult } from "../types";
import { logger } from "../utils/logger";

// Agent factory will be injected at runtime to avoid circular dependencies
type AgentFactory = (target: string, input: Record<string, unknown>) => Promise<AgentRunResult>;

let agentFactory: AgentFactory | null = null;

export function setAgentFactory(factory: AgentFactory): void {
  agentFactory = factory;
}

export const delegateToolDefinitions: Anthropic.Tool[] = [
  {
    name: "delegate_to_architect",
    description:
      "Delegate architecture design to the Architect agent. The architect will design the DB schema, API contracts, component hierarchy, and file structure based on the plan.",
    input_schema: {
      type: "object" as const,
      properties: {
        instruction: {
          type: "string",
          description: "Specific instruction for the architect about what to design",
        },
        appDescription: {
          type: "string",
          description: "The original app description from the user",
        },
        plan: {
          type: "object",
          description: "The approved generation plan",
        },
      },
      required: ["instruction", "appDescription"],
    },
  },
  {
    name: "delegate_to_frontend",
    description:
      "Delegate frontend code generation to the Frontend agent. The agent will generate React/Next.js code based on the architect's spec.",
    input_schema: {
      type: "object" as const,
      properties: {
        instruction: {
          type: "string",
          description: "Specific instruction for the frontend agent",
        },
        spec: {
          type: "object",
          description: "The project specification from the architect",
        },
      },
      required: ["instruction"],
    },
  },
  {
    name: "delegate_to_backend",
    description:
      "Delegate backend code generation to the Backend agent. The agent will generate API routes, database models, and business logic based on the spec.",
    input_schema: {
      type: "object" as const,
      properties: {
        instruction: {
          type: "string",
          description: "Specific instruction for the backend agent",
        },
        spec: {
          type: "object",
          description: "The project specification from the architect",
        },
      },
      required: ["instruction"],
    },
  },
  {
    name: "delegate_to_reviewer",
    description:
      "Delegate code review to the Reviewer agent. The agent will check all generated code for quality, consistency with the spec, and common issues.",
    input_schema: {
      type: "object" as const,
      properties: {
        instruction: {
          type: "string",
          description: "Specific instruction for the reviewer",
        },
        spec: {
          type: "object",
          description: "The project specification to check against",
        },
        generatedFiles: {
          type: "array",
          description: "List of generated file paths to review",
        },
      },
      required: ["instruction"],
    },
  },
];

function createDelegateHandler(target: string): ToolHandler {
  return {
    name: `delegate_to_${target}`,
    execute: async (input) => {
      if (!agentFactory) {
        throw new Error("Agent factory not initialized. Call setAgentFactory() first.");
      }

      logger.info("orchestrator", `Delegating to ${target} agent...`);
      const result = await agentFactory(target, input);

      if (!result.success) {
        return `Error: ${target} agent failed - ${result.error}`;
      }

      return JSON.stringify({
        success: true,
        output: result.output,
        artifacts: result.artifacts,
        tokenUsage: result.tokenUsage,
      });
    },
  };
}

export const delegateToolHandlers: ToolHandler[] = [
  createDelegateHandler("architect"),
  createDelegateHandler("frontend"),
  createDelegateHandler("backend"),
  createDelegateHandler("reviewer"),
];
