import crypto from "crypto";
import { SharedState, OrchestrationPhase } from "../types";

export function createSharedState(appDescription: string): SharedState {
  return {
    sessionId: crypto.randomUUID(),
    startedAt: new Date().toISOString(),
    currentPhase: OrchestrationPhase.PLANNING,
    appDescription,
    plan: null,
    spec: null,
    generatedFiles: [],
    reviewResults: [],
    feedbackHistory: [],
  };
}
