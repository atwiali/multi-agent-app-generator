import readline from "readline";
import { ApprovalRequest, ApprovalResponse } from "../types";
import { logger } from "../utils/logger";

function createReadlineInterface(): readline.Interface {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
}

function prompt(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

export async function requestApproval(request: ApprovalRequest): Promise<ApprovalResponse> {
  const rl = createReadlineInterface();

  try {
    console.log("\n" + "=".repeat(60));
    console.log(`  APPROVAL REQUIRED: ${request.phase.toUpperCase()}`);
    console.log("=".repeat(60));
    console.log(`\n${request.summary}\n`);

    // Show details (truncated for readability)
    const detailsStr = JSON.stringify(request.details, null, 2);
    if (detailsStr.length > 2000) {
      console.log(detailsStr.slice(0, 2000) + "\n... (truncated)\n");
    } else {
      console.log(detailsStr + "\n");
    }

    const options = request.options.join(" / ");
    let decision: ApprovalResponse["decision"] | null = null;

    while (!decision) {
      const answer = await prompt(rl, `Decision (${options}): `);
      const normalized = answer.toLowerCase();

      if (normalized === "approve" || normalized === "a") {
        decision = "approve";
      } else if (normalized === "reject" || normalized === "r") {
        decision = "reject";
      } else if (normalized === "modify" || normalized === "m") {
        decision = "modify";
      } else {
        console.log(`Invalid choice. Please enter one of: ${options}`);
      }
    }

    let feedback: string | undefined;
    if (decision === "modify") {
      feedback = await prompt(rl, "Enter your feedback/modifications: ");
    } else if (decision === "reject") {
      feedback = await prompt(rl, "Reason for rejection (optional): ");
      if (!feedback) feedback = undefined;
    }

    logger.info("system", `Approval decision: ${decision}${feedback ? ` — ${feedback}` : ""}`);

    return { decision, feedback };
  } finally {
    rl.close();
  }
}
