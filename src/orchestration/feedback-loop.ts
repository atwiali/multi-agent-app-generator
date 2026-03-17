import { AgentRole, ReviewResult, FeedbackEntry, GeneratedFile, AgentRunResult } from "../types";
import { BaseAgent } from "../agents/base-agent";
import { logger } from "../utils/logger";

export function determineResponsibleAgent(issue: ReviewResult): AgentRole {
  const filePath = issue.file.toLowerCase();

  if (filePath.startsWith("frontend/") || filePath.includes("/components/") || filePath.endsWith(".tsx")) {
    return AgentRole.FRONTEND;
  }
  if (filePath.startsWith("backend/") || filePath.includes("/routes/") || filePath.includes("/controllers/")) {
    return AgentRole.BACKEND;
  }
  if (filePath.includes("spec") || filePath.includes("schema")) {
    return AgentRole.ARCHITECT;
  }

  // Default to backend for ambiguous files
  return AgentRole.BACKEND;
}

export async function runFeedbackLoop(
  issues: ReviewResult[],
  agents: Map<AgentRole, BaseAgent>,
  generatedFiles: GeneratedFile[],
  iteration: number
): Promise<{ updatedFiles: GeneratedFile[]; feedback: FeedbackEntry[] }> {
  const feedbackEntries: FeedbackEntry[] = [];
  const updatedFiles = [...generatedFiles];

  // Group issues by responsible agent
  const issuesByAgent = new Map<AgentRole, ReviewResult[]>();
  for (const issue of issues) {
    const agent = determineResponsibleAgent(issue);
    const existing = issuesByAgent.get(agent) || [];
    existing.push(issue);
    issuesByAgent.set(agent, existing);
  }

  for (const [role, agentIssues] of issuesByAgent) {
    const agent = agents.get(role);
    if (!agent) {
      logger.warn("system", `No agent found for role ${role}, skipping ${agentIssues.length} issues`);
      continue;
    }

    logger.info("system", `Sending ${agentIssues.length} issues to ${role} agent for fixes`);

    const issuesSummary = agentIssues
      .map((i) => `- [${i.severity}] ${i.file}: ${i.message}${i.suggestedFix ? ` (Fix: ${i.suggestedFix})` : ""}`)
      .join("\n");

    const relevantFiles = generatedFiles
      .filter((f) => agentIssues.some((i) => f.path.includes(i.file) || i.file.includes(f.path)))
      .map((f) => ({ path: f.path, content: f.content }));

    const result: AgentRunResult = await agent.run(
      `Fix the following issues found during code review:\n\n${issuesSummary}`,
      { relevantFiles }
    );

    for (const issue of agentIssues) {
      feedbackEntries.push({
        fromAgent: AgentRole.REVIEWER,
        toAgent: role,
        issue: issue.message,
        resolution: result.success ? "Fixed" : result.error,
        iteration,
      });
    }

    // Merge updated files from agent result
    if (result.artifacts.files && Array.isArray(result.artifacts.files)) {
      for (const file of result.artifacts.files as GeneratedFile[]) {
        const existingIdx = updatedFiles.findIndex((f) => f.path === file.path);
        if (existingIdx >= 0) {
          updatedFiles[existingIdx] = file;
        } else {
          updatedFiles.push(file);
        }
      }
    }
  }

  return { updatedFiles, feedback: feedbackEntries };
}
