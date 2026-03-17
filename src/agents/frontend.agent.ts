import { BaseAgent } from "./base-agent";
import { AgentConfig } from "../types";
import { fileToolHandlers } from "../tools/file-tools";
import { specToolHandlers } from "../tools/spec-tools";

export class FrontendAgent extends BaseAgent {
  constructor(config: AgentConfig) {
    super(config);
  }

  protected registerTools(): void {
    for (const handler of fileToolHandlers) {
      this.registerTool(handler);
    }
    // Only read_spec
    const readSpec = specToolHandlers.find((h) => h.name === "read_spec");
    if (readSpec) {
      this.registerTool(readSpec);
    }
  }
}
