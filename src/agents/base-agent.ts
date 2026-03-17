import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";
import path from "path";
import { AgentConfig, AgentRunResult, ToolHandler } from "../types";
import { getAnthropicClient } from "../utils/anthropic-client";
import { logger } from "../utils/logger";

export abstract class BaseAgent {
  protected client: Anthropic;
  protected config: AgentConfig;
  protected systemPrompt: string;
  protected toolHandlers: Map<string, ToolHandler> = new Map();
  protected log: ReturnType<typeof logger.agent>;

  constructor(config: AgentConfig) {
    this.config = config;
    this.client = getAnthropicClient();
    this.systemPrompt = this.loadSystemPrompt();
    this.log = logger.agent(config.role);
    this.registerTools();
  }

  protected abstract registerTools(): void;

  protected loadSystemPrompt(): string {
    const promptPath = path.resolve(this.config.systemPromptPath);
    if (!fs.existsSync(promptPath)) {
      throw new Error(`System prompt not found: ${promptPath}`);
    }
    return fs.readFileSync(promptPath, "utf-8");
  }

  protected registerTool(handler: ToolHandler): void {
    this.toolHandlers.set(handler.name, handler);
  }

  async run(instruction: string, context: Record<string, unknown> = {}): Promise<AgentRunResult> {
    this.log.info(`Starting run: ${instruction.slice(0, 100)}...`);

    const messages: Anthropic.MessageParam[] = [
      {
        role: "user",
        content: this.buildUserMessage(instruction, context),
      },
    ];

    let totalInput = 0;
    let totalOutput = 0;

    const MAX_ITERATIONS = 50;
    let iteration = 0;

    while (iteration < MAX_ITERATIONS) {
      iteration++;

      try {
        const response = await this.client.messages.create({
          model: this.config.model,
          max_tokens: this.config.maxTokens,
          system: this.systemPrompt,
          tools: this.config.tools,
          messages,
        });

        totalInput += response.usage.input_tokens;
        totalOutput += response.usage.output_tokens;

        messages.push({ role: "assistant", content: response.content });

        if (response.stop_reason === "end_turn") {
          const output = this.extractTextOutput(response.content);
          const artifacts = this.extractArtifacts(output);

          this.log.info(`Completed (${totalInput + totalOutput} tokens used)`);

          return {
            role: this.config.role,
            success: true,
            output,
            artifacts,
            tokenUsage: { input: totalInput, output: totalOutput },
          };
        }

        if (response.stop_reason === "tool_use") {
          const toolResults = await this.executeToolCalls(response.content);
          messages.push({ role: "user", content: toolResults });
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        this.log.error(`API error: ${errorMessage}`);

        return {
          role: this.config.role,
          success: false,
          output: "",
          artifacts: {},
          tokenUsage: { input: totalInput, output: totalOutput },
          error: errorMessage,
        };
      }
    }

    this.log.warn(`Max iterations (${MAX_ITERATIONS}) reached`);
    return {
      role: this.config.role,
      success: false,
      output: "",
      artifacts: {},
      tokenUsage: { input: totalInput, output: totalOutput },
      error: "Max iterations reached",
    };
  }

  private buildUserMessage(instruction: string, context: Record<string, unknown>): string {
    let message = instruction;
    if (Object.keys(context).length > 0) {
      message += "\n\n## Context\n```json\n" + JSON.stringify(context, null, 2) + "\n```";
    }
    return message;
  }

  private async executeToolCalls(
    content: Anthropic.ContentBlock[]
  ): Promise<Anthropic.ToolResultBlockParam[]> {
    const results: Anthropic.ToolResultBlockParam[] = [];

    for (const block of content) {
      if (block.type === "tool_use") {
        this.log.debug(`Tool call: ${block.name}`);

        const handler = this.toolHandlers.get(block.name);
        if (!handler) {
          results.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: `Error: Unknown tool "${block.name}"`,
            is_error: true,
          });
          continue;
        }

        try {
          const result = await handler.execute(block.input as Record<string, unknown>);
          results.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: result,
          });
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : String(err);
          this.log.error(`Tool "${block.name}" failed: ${errorMessage}`);
          results.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: `Error: ${errorMessage}`,
            is_error: true,
          });
        }
      }
    }

    return results;
  }

  private extractTextOutput(content: Anthropic.ContentBlock[]): string {
    return content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n");
  }

  protected extractArtifacts(output: string): Record<string, unknown> {
    // Try to extract JSON blocks from the output
    const jsonPattern = /```json\s*([\s\S]*?)\s*```/g;
    const artifacts: Record<string, unknown> = {};
    let match: RegExpExecArray | null;
    let index = 0;

    while ((match = jsonPattern.exec(output)) !== null) {
      try {
        const parsed = JSON.parse(match[1]);
        // Use meaningful keys if possible
        if (parsed.appName) artifacts.plan = parsed;
        else if (parsed.dbSchema) artifacts.spec = parsed;
        else if (parsed.files) artifacts.files = parsed.files;
        else if (parsed.issues) artifacts.issues = parsed.issues;
        else artifacts[`artifact_${index}`] = parsed;
        index++;
      } catch {
        // Not valid JSON, skip
      }
    }

    return artifacts;
  }
}
