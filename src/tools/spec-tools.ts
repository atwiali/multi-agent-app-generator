import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";
import path from "path";
import { ToolHandler } from "../types";
import { config } from "../config";
import { logger } from "../utils/logger";

const SPEC_DIR = "specs";

function getSpecPath(name: string): string {
  return path.join(config.outputDir, SPEC_DIR, `${name}.json`);
}

export const specToolDefinitions: Anthropic.Tool[] = [
  {
    name: "write_spec",
    description:
      "Write a specification file (JSON) to the specs directory. Used for DB schema, API contracts, component hierarchy, etc.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Spec name (e.g., 'db-schema', 'api-contracts', 'component-hierarchy', 'file-structure', 'shared-types')",
        },
        content: {
          type: "string",
          description: "JSON string of the spec content",
        },
      },
      required: ["name", "content"],
    },
  },
  {
    name: "read_spec",
    description: "Read a specification file from the specs directory.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Spec name (e.g., 'db-schema', 'api-contracts')",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "validate_spec",
    description:
      "Validate that a spec file contains valid JSON and has expected top-level keys.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Spec name to validate",
        },
        expectedKeys: {
          type: "array",
          items: { type: "string" },
          description: "Expected top-level keys in the JSON",
        },
      },
      required: ["name"],
    },
  },
];

export const specToolHandlers: ToolHandler[] = [
  {
    name: "write_spec",
    execute: async (input) => {
      const specPath = getSpecPath(input.name as string);
      const dir = path.dirname(specPath);

      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Validate JSON
      try {
        JSON.parse(input.content as string);
      } catch {
        return `Error: Invalid JSON content for spec "${input.name}"`;
      }

      fs.writeFileSync(specPath, input.content as string, "utf-8");
      logger.debug("system", `Wrote spec: ${input.name}`);
      return `Successfully wrote spec "${input.name}"`;
    },
  },
  {
    name: "read_spec",
    execute: async (input) => {
      const specPath = getSpecPath(input.name as string);
      if (!fs.existsSync(specPath)) {
        return `Error: Spec not found: ${input.name}`;
      }
      return fs.readFileSync(specPath, "utf-8");
    },
  },
  {
    name: "validate_spec",
    execute: async (input) => {
      const specPath = getSpecPath(input.name as string);
      if (!fs.existsSync(specPath)) {
        return `Error: Spec not found: ${input.name}`;
      }

      const raw = fs.readFileSync(specPath, "utf-8");
      let parsed: Record<string, unknown>;

      try {
        parsed = JSON.parse(raw);
      } catch {
        return `Error: Spec "${input.name}" contains invalid JSON`;
      }

      const expectedKeys = (input.expectedKeys as string[]) || [];
      const missingKeys = expectedKeys.filter((k) => !(k in parsed));

      if (missingKeys.length > 0) {
        return `Warning: Spec "${input.name}" is missing keys: ${missingKeys.join(", ")}`;
      }

      return `Spec "${input.name}" is valid with keys: ${Object.keys(parsed).join(", ")}`;
    },
  },
];
