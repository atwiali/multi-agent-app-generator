import { BaseAgent } from "./base-agent";
import { AgentConfig } from "../types";
import { delegateToolHandlers } from "../tools/delegate-tools";

export class OrchestratorAgent extends BaseAgent {
  constructor(config: AgentConfig) {
    super(config);
  }

  protected registerTools(): void {
    for (const handler of delegateToolHandlers) {
      this.registerTool(handler);
    }
  }
}
