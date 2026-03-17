import { BaseAgent } from "./base-agent";
import { AgentConfig } from "../types";
import { fileToolHandlers } from "../tools/file-tools";
import { specToolHandlers } from "../tools/spec-tools";
import { analysisToolHandlers } from "../tools/analysis-tools";

export class ReviewerAgent extends BaseAgent {
  constructor(config: AgentConfig) {
    super(config);
  }

  protected registerTools(): void {
    // Read-only file tools (no write_file)
    for (const handler of fileToolHandlers) {
      if (handler.name !== "write_file") {
        this.registerTool(handler);
      }
    }
    // Only read_spec
    const readSpec = specToolHandlers.find((h) => h.name === "read_spec");
    if (readSpec) {
      this.registerTool(readSpec);
    }
    // Analysis tools
    for (const handler of analysisToolHandlers) {
      this.registerTool(handler);
    }
  }
}
