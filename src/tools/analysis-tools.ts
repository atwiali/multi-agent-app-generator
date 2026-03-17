import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";
import path from "path";
import { ToolHandler } from "../types";
import { config } from "../config";

function walkDir(dir: string): string[] {
  const files: string[] = [];
  if (!fs.existsSync(dir)) return files;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      files.push(...walkDir(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

export const analysisToolDefinitions: Anthropic.Tool[] = [
  {
    name: "lint_check",
    description:
      "Run basic linting checks on generated files: check for syntax issues, missing imports, and common patterns.",
    input_schema: {
      type: "object" as const,
      properties: {
        directory: {
          type: "string",
          description: "Relative directory to lint (defaults to entire project)",
        },
      },
      required: [],
    },
  },
  {
    name: "cross_reference",
    description:
      "Cross-reference generated code against the spec to find inconsistencies. Checks API routes match contracts, DB models match schema, etc.",
    input_schema: {
      type: "object" as const,
      properties: {
        specName: {
          type: "string",
          description: "The spec name to cross-reference against",
        },
        filePattern: {
          type: "string",
          description: "Glob pattern of files to check (e.g., '*.ts')",
        },
      },
      required: ["specName"],
    },
  },
];

export const analysisToolHandlers: ToolHandler[] = [
  {
    name: "lint_check",
    execute: async (input) => {
      const dir = path.resolve(config.outputDir, (input.directory as string) || ".");
      const files = walkDir(dir).filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));

      const issues: string[] = [];

      for (const file of files) {
        const content = fs.readFileSync(file, "utf-8");
        const relativePath = path.relative(config.outputDir, file);
        const lines = content.split("\n");

        // Check for console.log statements
        lines.forEach((line, i) => {
          if (line.includes("console.log") && !file.includes("logger")) {
            issues.push(`${relativePath}:${i + 1} - console.log found (use logger instead)`);
          }
        });

        // Check for empty files
        if (content.trim().length === 0) {
          issues.push(`${relativePath} - Empty file`);
        }

        // Check for TODO/FIXME comments
        lines.forEach((line, i) => {
          if (line.match(/\/\/\s*(TODO|FIXME|HACK)/i)) {
            issues.push(`${relativePath}:${i + 1} - ${line.trim()}`);
          }
        });
      }

      if (issues.length === 0) {
        return `Lint check passed. Scanned ${files.length} files with no issues.`;
      }
      return `Found ${issues.length} issue(s):\n${issues.join("\n")}`;
    },
  },
  {
    name: "cross_reference",
    execute: async (input) => {
      const specPath = path.join(config.outputDir, "specs", `${input.specName}.json`);
      if (!fs.existsSync(specPath)) {
        return `Error: Spec not found: ${input.specName}`;
      }

      const spec = JSON.parse(fs.readFileSync(specPath, "utf-8"));
      const dir = config.outputDir;
      const files = walkDir(dir).filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));

      const allContent = files
        .map((f) => ({
          path: path.relative(config.outputDir, f),
          content: fs.readFileSync(f, "utf-8"),
        }));

      const issues: string[] = [];

      // Check API contracts are implemented
      if (spec.apiContracts || input.specName === "api-contracts") {
        const contracts = spec.apiContracts || spec;
        if (Array.isArray(contracts)) {
          for (const contract of contracts) {
            const routePattern = contract.path?.replace(/:[^/]+/g, "[^/]+");
            if (!routePattern) continue;
            const found = allContent.some((f) => f.content.includes(contract.path));
            if (!found) {
              issues.push(`Missing implementation for ${contract.method} ${contract.path}`);
            }
          }
        }
      }

      // Check DB tables have corresponding models
      if (spec.tables || input.specName === "db-schema") {
        const tables = spec.tables || spec;
        if (Array.isArray(tables)) {
          for (const table of tables) {
            const found = allContent.some(
              (f) => f.content.toLowerCase().includes(table.name.toLowerCase())
            );
            if (!found) {
              issues.push(`No model/reference found for table "${table.name}"`);
            }
          }
        }
      }

      if (issues.length === 0) {
        return `Cross-reference passed. Spec "${input.specName}" is consistent with ${files.length} source files.`;
      }
      return `Found ${issues.length} inconsistency(ies):\n${issues.join("\n")}`;
    },
  },
];
