import { AgentRole } from "../types";

type LogLevel = "info" | "warn" | "error" | "debug";

const COLORS: Record<LogLevel, string> = {
  info: "\x1b[36m",
  warn: "\x1b[33m",
  error: "\x1b[31m",
  debug: "\x1b[90m",
};

const AGENT_COLORS: Record<string, string> = {
  orchestrator: "\x1b[35m",
  architect: "\x1b[34m",
  frontend: "\x1b[32m",
  backend: "\x1b[33m",
  reviewer: "\x1b[36m",
  system: "\x1b[37m",
};

const RESET = "\x1b[0m";

function formatTimestamp(): string {
  return new Date().toISOString().slice(11, 19);
}

function log(level: LogLevel, agent: string, message: string, data?: unknown): void {
  const time = formatTimestamp();
  const levelColor = COLORS[level];
  const agentColor = AGENT_COLORS[agent] || AGENT_COLORS.system;
  const prefix = `${levelColor}[${time}]${RESET} ${agentColor}[${agent.toUpperCase()}]${RESET}`;

  console.log(`${prefix} ${message}`);
  if (data) {
    console.log(`${prefix} ${JSON.stringify(data, null, 2)}`);
  }
}

export const logger = {
  info: (agent: string, message: string, data?: unknown) => log("info", agent, message, data),
  warn: (agent: string, message: string, data?: unknown) => log("warn", agent, message, data),
  error: (agent: string, message: string, data?: unknown) => log("error", agent, message, data),
  debug: (agent: string, message: string, data?: unknown) => log("debug", agent, message, data),

  agent: (role: AgentRole) => ({
    info: (message: string, data?: unknown) => log("info", role, message, data),
    warn: (message: string, data?: unknown) => log("warn", role, message, data),
    error: (message: string, data?: unknown) => log("error", role, message, data),
    debug: (message: string, data?: unknown) => log("debug", role, message, data),
  }),
};
