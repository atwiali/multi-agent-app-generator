import dotenv from "dotenv";
import path from "path";

dotenv.config();

export const config = {
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || "",
  models: {
    orchestrator: process.env.MODEL_ORCHESTRATOR || "claude-sonnet-4-20250514",
    architect: process.env.MODEL_ARCHITECT || "claude-sonnet-4-20250514",
    frontend: process.env.MODEL_FRONTEND || "claude-sonnet-4-20250514",
    backend: process.env.MODEL_BACKEND || "claude-sonnet-4-20250514",
    reviewer: process.env.MODEL_REVIEWER || "claude-sonnet-4-20250514",
  },
  outputDir: path.resolve(process.env.OUTPUT_DIR || "./output"),
  maxReviewIterations: parseInt(process.env.MAX_REVIEW_ITERATIONS || "3", 10),
  maxTokensDefault: parseInt(process.env.MAX_TOKENS_DEFAULT || "8192", 10),
};
