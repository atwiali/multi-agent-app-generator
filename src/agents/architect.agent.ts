import { BaseAgent } from "./base-agent";
import { AgentConfig } from "../types";
import { specToolHandlers } from "../tools/spec-tools";

export class ArchitectAgent extends BaseAgent {
  constructor(config: AgentConfig) {
    super(config);
  }

  protected registerTools(): void {
    for (const handler of specToolHandlers) {
      this.registerTool(handler);
    }
  }
}
