import { AgentRunResult } from "../types";
import { BaseAgent } from "../agents/base-agent";
import { logger } from "../utils/logger";

interface ParallelTask {
  agent: BaseAgent;
  instruction: string;
  context: Record<string, unknown>;
}

export async function runAgentsInParallel(
  tasks: ParallelTask[]
): Promise<AgentRunResult[]> {
  logger.info(
    "system",
    `Running ${tasks.length} agents in parallel: ${tasks.map((t) => (t.agent as unknown as { config: { role: string } }).config.role).join(", ")}`
  );

  const results = await Promise.all(
    tasks.map((task) => task.agent.run(task.instruction, task.context))
  );

  const failed = results.filter((r) => !r.success);
  if (failed.length > 0) {
    logger.warn(
      "system",
      `${failed.length}/${tasks.length} agents failed: ${failed.map((r) => r.role).join(", ")}`
    );
  }

  return results;
}
