import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";
import path from "path";
import { ToolHandler } from "../types";
import { config } from "../config";
import { logger } from "../utils/logger";

function resolveSafe(filePath: string): string {
  const resolved = path.resolve(config.outputDir, filePath);
  if (!resolved.startsWith(config.outputDir)) {
    throw new Error(`Path traversal not allowed: ${filePath}`);
  }
  return resolved;
}

export const fileToolDefinitions: Anthropic.Tool[] = [
  {
    name: "write_file",
    description:
      "Write content to a file in the project output directory. Creates directories as needed.",
    input_schema: {
      type: "object" as const,
      properties: {
        path: {
          type: "string",
          description: "Relative file path within the project (e.g., 'src/index.ts')",
        },
        content: { type: "string", description: "The file content to write" },
      },
      required: ["path", "content"],
    },
  },
  {
    name: "read_file",
    description: "Read the content of a file from the project output directory.",
    input_schema: {
      type: "object" as const,
      properties: {
        path: {
          type: "string",
          description: "Relative file path within the project (e.g., 'src/index.ts')",
        },
      },
      required: ["path"],
    },
  },
  {
    name: "list_directory",
    description: "List files and directories in the project output directory.",
    input_schema: {
      type: "object" as const,
      properties: {
        path: {
          type: "string",
          description: "Relative directory path (e.g., 'src'). Defaults to root.",
        },
      },
      required: [],
    },
  },
];

export const fileToolHandlers: ToolHandler[] = [
  {
    name: "write_file",
    execute: async (input) => {
      const filePath = resolveSafe(input.path as string);
      const content = input.content as string;
      const dir = path.dirname(filePath);

      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(filePath, content, "utf-8");
      logger.debug("system", `Wrote file: ${input.path}`);
      return `Successfully wrote ${content.length} bytes to ${input.path}`;
    },
  },
  {
    name: "read_file",
    execute: async (input) => {
      const filePath = resolveSafe(input.path as string);
      if (!fs.existsSync(filePath)) {
        return `Error: File not found: ${input.path}`;
      }
      return fs.readFileSync(filePath, "utf-8");
    },
  },
  {
    name: "list_directory",
    execute: async (input) => {
      const dirPath = resolveSafe((input.path as string) || ".");
      if (!fs.existsSync(dirPath)) {
        return `Error: Directory not found: ${input.path || "."}`;
      }

      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      return entries
        .map((e) => `${e.isDirectory() ? "[dir]" : "[file]"} ${e.name}`)
        .join("\n");
    },
  },
];
