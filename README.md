# Multi-Agent App Generator

An AI-powered system that generates complete full-stack applications from natural language descriptions. Five specialized agents — coordinated by an Orchestrator — design the architecture, generate frontend and backend code in parallel, and review everything for quality.

Built with the [Anthropic SDK](https://docs.anthropic.com/en/docs/sdks) and Claude's tool-use capability, this project demonstrates a production-grade multi-agent orchestration pattern with human-in-the-loop approval gates.

## How It Works

```
User: "A todo app with authentication"
                    │
                    ▼
        ┌───────────────────┐
        │   ORCHESTRATOR    │  Creates plan, delegates tasks,
        │      Agent        │  manages execution order
        └───────┬───────────┘
                │
        ┌───────▼───────────┐
        │    ARCHITECT      │  Designs DB schema, API contracts,
        │      Agent        │  component hierarchy, file structure
        └───────┬───────────┘
                │
       ┌────────┴────────┐
       ▼                 ▼
┌─────────────┐  ┌─────────────┐
│  FRONTEND   │  │  BACKEND    │  Generate code in parallel
│    Agent    │  │    Agent    │  from the architect's spec
└──────┬──────┘  └──────┬──────┘
       └────────┬────────┘
                ▼
        ┌───────────────────┐
        │    REVIEWER       │  Checks quality, consistency,
        │      Agent        │  routes feedback for fixes
        └───────────────────┘
                │
                ▼
        Complete Full-Stack App
```

**Human approval is required at 3 checkpoints:**

1. After the generation plan is created
2. After the architecture is designed
3. After the final review is complete

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [Anthropic API Key](https://console.anthropic.com/) with access to Claude

## Setup

```bash
# Clone the repository
git clone https://github.com/atwiali/multi-agent-app-generator.git
cd multi-agent-app-generator

# Install dependencies
npm install

# Configure environment
cp .env.example .env
```

Open `.env` and add your Anthropic API key:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

## Usage

```bash
# Generate an app from a description
npx ts-node src/index.ts "A todo app with user authentication and real-time updates"

# Or use the npm script
npm run dev "An e-commerce platform with product catalog, shopping cart, and checkout"
```

The generated application will be written to the `output/` directory with separate `frontend/` and `backend/` folders.

## Project Structure

```
src/
├── index.ts                          # CLI entry point
├── config/
│   ├── index.ts                      # Environment configuration
│   └── agents.ts                     # Per-agent config (model, tools, prompts)
├── types/
│   ├── agent.ts                      # AgentRole, AgentConfig, AgentRunResult
│   ├── state.ts                      # SharedState, ProjectSpec, GenerationPlan
│   └── orchestration.ts              # ApprovalRequest/Response, delegation types
├── agents/
│   ├── base-agent.ts                 # Core agentic loop (Claude ↔ tools)
│   ├── orchestrator.agent.ts         # Coordinates all agents
│   ├── architect.agent.ts            # Designs system architecture
│   ├── frontend.agent.ts             # Generates React/Next.js code
│   ├── backend.agent.ts              # Generates Express/Prisma code
│   └── reviewer.agent.ts             # Reviews code quality
├── tools/
│   ├── delegate-tools.ts             # Orchestrator's delegate_to_* tools
│   ├── file-tools.ts                 # read_file, write_file, list_directory
│   ├── spec-tools.ts                 # read_spec, write_spec, validate_spec
│   └── analysis-tools.ts             # lint_check, cross_reference
├── orchestration/
│   ├── engine.ts                     # Main orchestration loop
│   ├── approval-gate.ts              # Human-in-the-loop CLI prompts
│   ├── parallel-runner.ts            # Runs frontend + backend concurrently
│   └── feedback-loop.ts              # Routes review feedback to agents
├── prompts/
│   ├── orchestrator.system.md        # System prompt: coordination
│   ├── architect.system.md           # System prompt: architecture design
│   ├── frontend.system.md            # System prompt: React/Next.js
│   ├── backend.system.md             # System prompt: Express/Prisma
│   └── reviewer.system.md            # System prompt: code review
├── state/
│   ├── shared-state.ts               # Session state management
│   └── state-persister.ts            # Persist/resume from disk
└── utils/
    ├── anthropic-client.ts           # Singleton Anthropic SDK client
    └── logger.ts                     # Color-coded structured logging
```

## Agent Tools

Each agent has access to a limited, focused set of tools:

| Agent        | Tools                                                                 |
|-------------|-----------------------------------------------------------------------|
| Orchestrator | `delegate_to_architect`, `delegate_to_frontend`, `delegate_to_backend`, `delegate_to_reviewer` |
| Architect    | `write_spec`, `read_spec`, `validate_spec`                            |
| Frontend     | `write_file`, `read_file`, `list_directory`, `read_spec`              |
| Backend      | `write_file`, `read_file`, `list_directory`, `read_spec`              |
| Reviewer     | `read_file`, `list_directory`, `read_spec`, `lint_check`, `cross_reference` |

## The Agentic Loop

Each agent runs the same core loop defined in `base-agent.ts`:

```
┌──────────────────────────────────────────┐
│  Send messages + tools to Claude         │
└──────────────┬───────────────────────────┘
               │
               ▼
        ┌──────────────┐     tool_use      ┌─────────────┐
        │   Claude     │ ────────────────► │ Execute     │
        │   Response   │                   │ Tool Call   │
        └──────┬───────┘ ◄──────────────── └─────────────┘
               │              tool_result
               │
               │  end_turn
               ▼
        ┌──────────────┐
        │   Return     │
        │   Result     │
        └──────────────┘
```

The loop continues until Claude returns `stop_reason: "end_turn"` (max 50 iterations as a safety guardrail).

## Orchestration Phases

| Phase | Description | Approval Gate |
|-------|-------------|---------------|
| **Planning** | Orchestrator analyzes the description and creates a generation plan | Yes |
| **Architecture** | Architect designs DB schema, API contracts, component tree, file layout | Yes |
| **Code Generation** | Frontend + Backend agents generate code in parallel | No |
| **Review** | Reviewer checks code quality, runs lint + cross-reference | No |
| **Feedback** | Issues routed back to responsible agents (up to 3 iterations) | No |
| **Final Approval** | Summary of review results presented for approval | Yes |

## State Management

Session state is persisted to `output/.state.json` after each phase, enabling:

- **Crash recovery** — resume from the last completed phase
- **Inspection** — examine the plan, spec, and review results at any point

## Configuration

All models and settings are configurable via `.env`:

```
ANTHROPIC_API_KEY=sk-ant-...       # Required
MODEL_ORCHESTRATOR=claude-sonnet-4-20250514   # Model per agent
MODEL_ARCHITECT=claude-sonnet-4-20250514
MODEL_FRONTEND=claude-sonnet-4-20250514
MODEL_BACKEND=claude-sonnet-4-20250514
MODEL_REVIEWER=claude-sonnet-4-20250514
OUTPUT_DIR=./output                # Where generated code goes
MAX_REVIEW_ITERATIONS=3            # Max feedback loops
MAX_TOKENS_DEFAULT=8192            # Default max tokens per response
```

## Output Structure

The generated application follows this layout:

```
output/
├── specs/                         # Architecture specs (JSON)
│   ├── db-schema.json
│   ├── api-contracts.json
│   ├── component-hierarchy.json
│   ├── file-structure.json
│   └── shared-types.json
├── frontend/                      # Next.js application
│   ├── package.json
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── services/
│   │   └── types/
│   └── ...
├── backend/                       # Express.js application
│   ├── package.json
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   └── middleware/
│   └── ...
└── .state.json                    # Session state (for crash recovery)
```

## Tech Stack

- **[Anthropic SDK](https://www.npmjs.com/package/@anthropic-ai/sdk)** — Claude API with tool-use
- **[TypeScript](https://www.typescriptlang.org/)** — Strict mode, ES2022 target
- **[Zod](https://zod.dev/)** — Runtime validation
- **[dotenv](https://www.npmjs.com/package/dotenv)** — Environment configuration

## See Also

- [EXAMPLE.md](EXAMPLE.md) — Full walkthrough with real output from generating a todo app

## License

ISC
