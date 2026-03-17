import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config";

let client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (!client) {
    if (!config.anthropicApiKey) {
      throw new Error("ANTHROPIC_API_KEY is not set. Please set it in your .env file.");
    }
    client = new Anthropic({ apiKey: config.anthropicApiKey });
  }
  return client;
}
