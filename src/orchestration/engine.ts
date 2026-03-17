import {
  SharedState,
  OrchestrationPhase,
  AgentRole,
  AgentRunResult,
  GeneratedFile,
  ReviewResult,
} from "../types";
import { agentConfigs } from "../config/agents";
import { config } from "../config";
import { OrchestratorAgent } from "../agents/orchestrator.agent";
import { ArchitectAgent } from "../agents/architect.agent";
import { FrontendAgent } from "../agents/frontend.agent";
import { BackendAgent } from "../agents/backend.agent";
import { ReviewerAgent } from "../agents/reviewer.agent";
import { BaseAgent } from "../agents/base-agent";
import { setAgentFactory } from "../tools/delegate-tools";
import { requestApproval } from "./approval-gate";
import { runAgentsInParallel } from "./parallel-runner";
import { runFeedbackLoop, determineResponsibleAgent } from "./feedback-loop";
import { persistState } from "../state/state-persister";
import { logger } from "../utils/logger";

export class OrchestrationEngine {
  private state: SharedState;
  private agents: Map<AgentRole, BaseAgent> = new Map();

  constructor(state: SharedState) {
    this.state = state;
    this.initializeAgents();
  }

  private initializeAgents(): void {
    this.agents.set(AgentRole.ORCHESTRATOR, new OrchestratorAgent(agentConfigs[AgentRole.ORCHESTRATOR]));
    this.agents.set(AgentRole.ARCHITECT, new ArchitectAgent(agentConfigs[AgentRole.ARCHITECT]));
    this.agents.set(AgentRole.FRONTEND, new FrontendAgent(agentConfigs[AgentRole.FRONTEND]));
    this.agents.set(AgentRole.BACKEND, new BackendAgent(agentConfigs[AgentRole.BACKEND]));
    this.agents.set(AgentRole.REVIEWER, new ReviewerAgent(agentConfigs[AgentRole.REVIEWER]));

    // Wire up delegate tools to create sub-agents
    setAgentFactory(async (target: string, input: Record<string, unknown>) => {
      const roleMap: Record<string, AgentRole> = {
        architect: AgentRole.ARCHITECT,
        frontend: AgentRole.FRONTEND,
        backend: AgentRole.BACKEND,
        reviewer: AgentRole.REVIEWER,
      };

      const role = roleMap[target];
      if (!role) throw new Error(`Unknown delegation target: ${target}`);

      const agent = this.agents.get(role);
      if (!agent) throw new Error(`Agent not found for role: ${role}`);

      const instruction = (input.instruction as string) || `Execute your task for ${target}`;
      return agent.run(instruction, input);
    });
  }

  async run(): Promise<SharedState> {
    try {
      // Phase 1: Planning
      await this.runPlanningPhase();

      // Phase 2: Architecture
      await this.runArchitecturePhase();

      // Phase 3: Code Generation (parallel)
      await this.runCodeGenerationPhase();

      // Phase 4: Review + Feedback Loop
      await this.runReviewPhase();

      // Done
      this.state.currentPhase = OrchestrationPhase.COMPLETE;
      persistState(this.state);
      logger.info("system", "Application generation complete!");

      return this.state;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.error("system", `Orchestration failed: ${errorMessage}`);
      persistState(this.state);
      throw err;
    }
  }

  private async runPlanningPhase(): Promise<void> {
    this.state.currentPhase = OrchestrationPhase.PLANNING;
    persistState(this.state);
    logger.info("system", "Phase 1: Planning");

    const orchestrator = this.agents.get(AgentRole.ORCHESTRATOR)!;
    const result = await orchestrator.run(
      `Create a detailed generation plan for the following application:\n\n${this.state.appDescription}\n\nAnalyze the requirements and create a structured plan. Output the plan as a JSON block.`,
      { appDescription: this.state.appDescription }
    );

    if (!result.success) {
      throw new Error(`Planning failed: ${result.error}`);
    }

    if (result.artifacts.plan) {
      this.state.plan = result.artifacts.plan as SharedState["plan"];
    }

    // Approval gate
    this.state.currentPhase = OrchestrationPhase.PLAN_APPROVAL;
    persistState(this.state);

    const approval = await requestApproval({
      phase: OrchestrationPhase.PLAN_APPROVAL,
      summary: "Review the generation plan for your application",
      details: this.state.plan || result.output,
      options: ["approve", "reject", "modify"],
    });

    if (approval.decision === "reject") {
      throw new Error("Plan rejected by user");
    }

    if (approval.decision === "modify" && approval.feedback) {
      logger.info("system", "Replanning with user feedback...");
      const revisedResult = await orchestrator.run(
        `Revise the generation plan based on this feedback: ${approval.feedback}`,
        { currentPlan: this.state.plan, feedback: approval.feedback }
      );
      if (revisedResult.artifacts.plan) {
        this.state.plan = revisedResult.artifacts.plan as SharedState["plan"];
      }
    }
  }

  private async runArchitecturePhase(): Promise<void> {
    this.state.currentPhase = OrchestrationPhase.ARCHITECTURE;
    persistState(this.state);
    logger.info("system", "Phase 2: Architecture Design");

    const architect = this.agents.get(AgentRole.ARCHITECT)!;
    const result = await architect.run(
      `Design the complete system architecture for the following application.
      Write all spec files (db-schema, api-contracts, component-hierarchy, file-structure, shared-types) using your tools.`,
      {
        appDescription: this.state.appDescription,
        plan: this.state.plan,
      }
    );

    if (!result.success) {
      throw new Error(`Architecture design failed: ${result.error}`);
    }

    if (result.artifacts.spec) {
      this.state.spec = result.artifacts.spec as SharedState["spec"];
    }

    // Approval gate
    this.state.currentPhase = OrchestrationPhase.ARCHITECTURE_APPROVAL;
    persistState(this.state);

    const approval = await requestApproval({
      phase: OrchestrationPhase.ARCHITECTURE_APPROVAL,
      summary: "Review the system architecture (DB schema, API contracts, components, file structure)",
      details: this.state.spec || result.output,
      options: ["approve", "reject", "modify"],
    });

    if (approval.decision === "reject") {
      throw new Error("Architecture rejected by user");
    }

    if (approval.decision === "modify" && approval.feedback) {
      logger.info("system", "Revising architecture with user feedback...");
      await architect.run(
        `Revise the architecture based on this feedback: ${approval.feedback}\n\nUpdate the spec files accordingly.`,
        { currentSpec: this.state.spec, feedback: approval.feedback }
      );
    }
  }

  private async runCodeGenerationPhase(): Promise<void> {
    this.state.currentPhase = OrchestrationPhase.CODE_GENERATION;
    persistState(this.state);
    logger.info("system", "Phase 3: Code Generation (Frontend + Backend in parallel)");

    const frontend = this.agents.get(AgentRole.FRONTEND)!;
    const backend = this.agents.get(AgentRole.BACKEND)!;

    const results = await runAgentsInParallel([
      {
        agent: frontend,
        instruction:
          "Generate the complete frontend codebase. Read the spec files first, then write all files under the frontend/ directory.",
        context: { appDescription: this.state.appDescription },
      },
      {
        agent: backend,
        instruction:
          "Generate the complete backend codebase. Read the spec files first, then write all files under the backend/ directory.",
        context: { appDescription: this.state.appDescription },
      },
    ]);

    for (const result of results) {
      if (result.artifacts.files && Array.isArray(result.artifacts.files)) {
        this.state.generatedFiles.push(...(result.artifacts.files as GeneratedFile[]));
      }
    }

    persistState(this.state);
  }

  private async runReviewPhase(): Promise<void> {
    this.state.currentPhase = OrchestrationPhase.REVIEW;
    persistState(this.state);

    const reviewer = this.agents.get(AgentRole.REVIEWER)!;
    const maxIterations = config.maxReviewIterations;

    for (let iteration = 1; iteration <= maxIterations; iteration++) {
      logger.info("system", `Phase 4: Review (iteration ${iteration}/${maxIterations})`);

      const result = await reviewer.run(
        `Review all generated code in the output directory.
        Read the specs and cross-reference with the generated code.
        Use lint_check and cross_reference tools.
        Report all issues found.`,
        { iteration }
      );

      // Extract review issues
      if (result.artifacts.issues && Array.isArray(result.artifacts.issues)) {
        this.state.reviewResults = result.artifacts.issues as ReviewResult[];
      }

      const errors = this.state.reviewResults.filter((r) => r.severity === "error");

      if (errors.length === 0) {
        logger.info("system", "Review passed — no errors found");
        break;
      }

      if (iteration < maxIterations) {
        logger.info("system", `Found ${errors.length} errors, running feedback loop...`);
        this.state.currentPhase = OrchestrationPhase.FEEDBACK;
        persistState(this.state);

        const { updatedFiles, feedback } = await runFeedbackLoop(
          errors,
          this.agents,
          this.state.generatedFiles,
          iteration
        );

        this.state.generatedFiles = updatedFiles;
        this.state.feedbackHistory.push(...feedback);
        this.state.currentPhase = OrchestrationPhase.REVIEW;
        persistState(this.state);
      }
    }

    // Final approval
    this.state.currentPhase = OrchestrationPhase.REVIEW_APPROVAL;
    persistState(this.state);

    const approval = await requestApproval({
      phase: OrchestrationPhase.REVIEW_APPROVAL,
      summary: `Final review complete. ${this.state.reviewResults.length} issue(s) found. ${this.state.generatedFiles.length} files generated.`,
      details: {
        reviewResults: this.state.reviewResults,
        fileCount: this.state.generatedFiles.length,
        feedbackIterations: this.state.feedbackHistory.length,
      },
      options: ["approve", "reject"],
    });

    if (approval.decision === "reject") {
      throw new Error("Final review rejected by user");
    }
  }
}
