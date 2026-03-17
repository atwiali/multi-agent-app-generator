import fs from "fs";
import path from "path";
import { SharedState } from "../types";
import { config } from "../config";
import { logger } from "../utils/logger";

const STATE_FILE = ".state.json";

function getStatePath(): string {
  return path.join(config.outputDir, STATE_FILE);
}

export function persistState(state: SharedState): void {
  const statePath = getStatePath();
  const dir = path.dirname(statePath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf-8");
  logger.debug("system", `State persisted to ${statePath}`);
}

export function loadState(): SharedState | null {
  const statePath = getStatePath();

  if (!fs.existsSync(statePath)) {
    return null;
  }

  try {
    const raw = fs.readFileSync(statePath, "utf-8");
    const state = JSON.parse(raw) as SharedState;
    logger.info("system", `Resumed state from ${statePath} (session: ${state.sessionId})`);
    return state;
  } catch (err) {
    logger.error("system", `Failed to load state from ${statePath}`, err);
    return null;
  }
}

export function clearState(): void {
  const statePath = getStatePath();
  if (fs.existsSync(statePath)) {
    fs.unlinkSync(statePath);
    logger.info("system", "State cleared");
  }
}
