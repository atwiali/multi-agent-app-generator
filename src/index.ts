import { config } from "./config";
import { createSharedState } from "./state/shared-state";
import { loadState } from "./state/state-persister";
import { OrchestrationEngine } from "./orchestration/engine";
import { logger } from "./utils/logger";

function printBanner(): void {
  console.log("\n" + "=".repeat(60));
  console.log("  Multi-Agent App Generator");
  console.log("  Powered by Claude + Anthropic SDK");
  console.log("=".repeat(60) + "\n");
}

function getAppDescription(): string {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error("Usage: npx ts-node src/index.ts <app-description>");
    console.error('Example: npx ts-node src/index.ts "A todo app with user authentication and real-time updates"');
    process.exit(1);
  }

  return args.join(" ");
}

async function main(): Promise<void> {
  printBanner();

  // Check API key
  if (!config.anthropicApiKey) {
    console.error("Error: ANTHROPIC_API_KEY is not set.");
    console.error("Create a .env file with your API key (see .env.example)");
    process.exit(1);
  }

  // Check for resumable state
  const existingState = loadState();
  if (existingState) {
    logger.info("system", `Found existing session (${existingState.sessionId}), resuming from phase: ${existingState.currentPhase}`);
  }

  const appDescription = existingState?.appDescription || getAppDescription();

  logger.info("system", `App description: "${appDescription}"`);
  logger.info("system", `Output directory: ${config.outputDir}`);

  const state = existingState || createSharedState(appDescription);
  const engine = new OrchestrationEngine(state);

  try {
    const finalState = await engine.run();
    console.log("\n" + "=".repeat(60));
    console.log("  Generation Complete!");
    console.log(`  Files generated: ${finalState.generatedFiles.length}`);
    console.log(`  Output: ${config.outputDir}`);
    console.log(`  Review issues: ${finalState.reviewResults.length}`);
    console.log("=".repeat(60) + "\n");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("system", `Generation failed: ${message}`);
    process.exit(1);
  }
}

main();
