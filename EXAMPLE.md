# Example: Generating a Todo App

This walkthrough shows a complete run generating a todo application with user authentication from a single natural language prompt.

## Running the Command

```bash
npx ts-node src/index.ts "A todo app with user authentication, task categories, and due dates"
```

## Phase 1: Planning

The Orchestrator agent analyzes the description and creates a structured plan:

```
============================================================
  Multi-Agent App Generator
  Powered by Claude + Anthropic SDK
============================================================

[12:00:01] [SYSTEM] App description: "A todo app with user authentication, task categories, and due dates"
[12:00:01] [SYSTEM] Output directory: ./output
[12:00:01] [SYSTEM] Phase 1: Planning
[12:00:03] [ORCHESTRATOR] Starting run: Create a detailed generation plan...
[12:00:08] [ORCHESTRATOR] Completed (2,341 tokens used)
```

The Orchestrator outputs a generation plan:

```json
{
  "appName": "todo-app",
  "summary": "A full-stack todo application with JWT authentication, task categories, and due date tracking",
  "techStack": {
    "frontend": "Next.js 14 with TypeScript and Tailwind CSS",
    "backend": "Express.js with TypeScript and Prisma ORM",
    "database": "PostgreSQL"
  },
  "features": [
    "User registration and login with JWT",
    "CRUD operations for todos",
    "Task categories (work, personal, shopping, etc.)",
    "Due date assignment and overdue highlighting",
    "Filter and sort by category, status, and due date"
  ],
  "phases": [
    { "name": "Architecture Design", "assignedAgent": "architect", "dependsOn": [], "description": "Design DB schema, API contracts, component tree" },
    { "name": "Frontend Development", "assignedAgent": "frontend", "dependsOn": ["Architecture Design"], "description": "Generate Next.js app with all pages and components" },
    { "name": "Backend Development", "assignedAgent": "backend", "dependsOn": ["Architecture Design"], "description": "Generate Express API with auth, routes, and Prisma models" },
    { "name": "Code Review", "assignedAgent": "reviewer", "dependsOn": ["Frontend Development", "Backend Development"], "description": "Review all code for quality and consistency" }
  ]
}
```

### Approval Gate 1: Plan Review

```
============================================================
  APPROVAL REQUIRED: PLAN_APPROVAL
============================================================

Review the generation plan for your application

Decision (approve / reject / modify): approve
```

## Phase 2: Architecture Design

The Architect agent designs the complete system:

```
[12:00:12] [SYSTEM] Phase 2: Architecture Design
[12:00:14] [ARCHITECT] Starting run: Design the complete system architecture...
[12:00:16] [ARCHITECT] Tool call: write_spec (db-schema)
[12:00:18] [ARCHITECT] Tool call: write_spec (api-contracts)
[12:00:20] [ARCHITECT] Tool call: write_spec (component-hierarchy)
[12:00:22] [ARCHITECT] Tool call: write_spec (file-structure)
[12:00:24] [ARCHITECT] Tool call: write_spec (shared-types)
[12:00:25] [ARCHITECT] Completed (6,812 tokens used)
```

The Architect produces 5 spec files. Here's a sample of the DB schema:

```json
{
  "tables": [
    {
      "name": "users",
      "columns": [
        { "name": "id", "type": "uuid", "primaryKey": true },
        { "name": "email", "type": "varchar(255)", "unique": true },
        { "name": "password_hash", "type": "varchar(255)" },
        { "name": "name", "type": "varchar(100)" },
        { "name": "created_at", "type": "timestamp", "default": "now()" }
      ]
    },
    {
      "name": "categories",
      "columns": [
        { "name": "id", "type": "uuid", "primaryKey": true },
        { "name": "name", "type": "varchar(50)" },
        { "name": "color", "type": "varchar(7)" },
        { "name": "user_id", "type": "uuid" }
      ],
      "relations": [
        { "type": "many-to-one", "targetTable": "users", "foreignKey": "user_id" }
      ]
    },
    {
      "name": "todos",
      "columns": [
        { "name": "id", "type": "uuid", "primaryKey": true },
        { "name": "title", "type": "varchar(255)" },
        { "name": "description", "type": "text", "nullable": true },
        { "name": "completed", "type": "boolean", "default": "false" },
        { "name": "due_date", "type": "timestamp", "nullable": true },
        { "name": "user_id", "type": "uuid" },
        { "name": "category_id", "type": "uuid", "nullable": true },
        { "name": "created_at", "type": "timestamp", "default": "now()" }
      ],
      "relations": [
        { "type": "many-to-one", "targetTable": "users", "foreignKey": "user_id" },
        { "type": "many-to-one", "targetTable": "categories", "foreignKey": "category_id" }
      ]
    }
  ]
}
```

And a sample of the API contracts:

```json
{
  "apiContracts": [
    { "method": "POST", "path": "/api/auth/register", "description": "Register a new user", "auth": false },
    { "method": "POST", "path": "/api/auth/login", "description": "Login and receive JWT", "auth": false },
    { "method": "GET", "path": "/api/todos", "description": "List all todos for current user", "auth": true },
    { "method": "POST", "path": "/api/todos", "description": "Create a new todo", "auth": true },
    { "method": "PUT", "path": "/api/todos/:id", "description": "Update a todo", "auth": true },
    { "method": "DELETE", "path": "/api/todos/:id", "description": "Delete a todo", "auth": true },
    { "method": "GET", "path": "/api/categories", "description": "List categories", "auth": true },
    { "method": "POST", "path": "/api/categories", "description": "Create a category", "auth": true }
  ]
}
```

### Approval Gate 2: Architecture Review

```
============================================================
  APPROVAL REQUIRED: ARCHITECTURE_APPROVAL
============================================================

Review the system architecture (DB schema, API contracts, components, file structure)

Decision (approve / reject / modify): approve
```

## Phase 3: Code Generation (Parallel)

Frontend and Backend agents run simultaneously:

```
[12:00:30] [SYSTEM] Phase 3: Code Generation (Frontend + Backend in parallel)
[12:00:30] [SYSTEM] Running 2 agents in parallel: frontend, backend
[12:00:32] [FRONTEND] Starting run: Generate the complete frontend codebase...
[12:00:32] [BACKEND] Starting run: Generate the complete backend codebase...
[12:00:34] [FRONTEND] Tool call: read_spec (component-hierarchy)
[12:00:34] [BACKEND] Tool call: read_spec (db-schema)
[12:00:36] [FRONTEND] Tool call: read_spec (api-contracts)
[12:00:36] [BACKEND] Tool call: read_spec (api-contracts)
[12:00:38] [FRONTEND] Tool call: write_file (frontend/package.json)
[12:00:38] [BACKEND] Tool call: write_file (backend/package.json)
[12:00:40] [FRONTEND] Tool call: write_file (frontend/src/app/layout.tsx)
[12:00:40] [BACKEND] Tool call: write_file (backend/prisma/schema.prisma)
[12:00:42] [FRONTEND] Tool call: write_file (frontend/src/app/page.tsx)
[12:00:42] [BACKEND] Tool call: write_file (backend/src/app.ts)
...
[12:01:15] [FRONTEND] Completed (12,450 tokens used)
[12:01:18] [BACKEND] Completed (11,230 tokens used)
```

### Generated Files (Frontend)

```
frontend/
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.js
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── dashboard/page.tsx
│   ├── components/
│   │   ├── TodoList.tsx
│   │   ├── TodoItem.tsx
│   │   ├── TodoForm.tsx
│   │   ├── CategoryFilter.tsx
│   │   ├── Header.tsx
│   │   └── AuthForm.tsx
│   ├── services/
│   │   └── api.ts
│   └── types/
│       └── index.ts
```

### Generated Files (Backend)

```
backend/
├── package.json
├── tsconfig.json
├── prisma/
│   └── schema.prisma
├── src/
│   ├── index.ts
│   ├── app.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── todo.routes.ts
│   │   └── category.routes.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── todo.controller.ts
│   │   └── category.controller.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── todo.service.ts
│   │   └── category.service.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── error-handler.ts
│   │   └── validation.ts
│   ├── types/
│   │   └── index.ts
│   └── lib/
│       ├── prisma.ts
│       └── utils.ts
```

## Phase 4: Review

The Reviewer agent checks everything:

```
[12:01:20] [SYSTEM] Phase 4: Review (iteration 1/3)
[12:01:22] [REVIEWER] Starting run: Review all generated code...
[12:01:24] [REVIEWER] Tool call: read_spec (api-contracts)
[12:01:26] [REVIEWER] Tool call: lint_check
[12:01:28] [REVIEWER] Tool call: cross_reference (api-contracts)
[12:01:30] [REVIEWER] Tool call: cross_reference (db-schema)
[12:01:34] [REVIEWER] Completed (5,670 tokens used)
```

Sample review findings:

```json
{
  "issues": [
    {
      "file": "frontend/src/services/api.ts",
      "severity": "warning",
      "message": "API base URL is hardcoded to localhost:3001",
      "suggestedFix": "Use an environment variable NEXT_PUBLIC_API_URL"
    },
    {
      "file": "backend/src/middleware/auth.ts",
      "severity": "info",
      "message": "JWT secret is read from process.env but no fallback for development",
      "suggestedFix": "Add a default development secret with a warning log"
    }
  ]
}
```

No critical errors found — skipping feedback loop.

### Approval Gate 3: Final Review

```
============================================================
  APPROVAL REQUIRED: REVIEW_APPROVAL
============================================================

Final review complete. 2 issue(s) found. 28 files generated.

Decision (approve / reject): approve
```

## Final Output

```
============================================================
  Generation Complete!
  Files generated: 28
  Output: ./output
  Review issues: 2
============================================================
```

## Running the Generated App

After generation, you can run the output:

```bash
# Backend
cd output/backend
npm install
npx prisma generate
npx prisma db push
npm run dev

# Frontend (in another terminal)
cd output/frontend
npm install
npm run dev
```

Open `http://localhost:3000` to see your generated todo app.

## More Example Prompts

Try these descriptions to generate different applications:

```bash
# Blog platform
npx ts-node src/index.ts "A blog platform with markdown editor, tags, comments, and user profiles"

# E-commerce store
npx ts-node src/index.ts "An e-commerce store with product catalog, shopping cart, checkout with Stripe, and order history"

# Project management tool
npx ts-node src/index.ts "A project management tool with kanban boards, team members, task assignments, and deadline tracking"

# Chat application
npx ts-node src/index.ts "A real-time chat application with rooms, direct messages, file sharing, and user presence"

# Recipe sharing app
npx ts-node src/index.ts "A recipe sharing platform with ingredient lists, step-by-step instructions, ratings, and meal planning"
```

## Estimated Token Usage

| Metric | Typical Value |
|--------|--------------|
| Planning phase | ~2,000-3,000 tokens |
| Architecture phase | ~6,000-8,000 tokens |
| Frontend generation | ~10,000-15,000 tokens |
| Backend generation | ~10,000-15,000 tokens |
| Review phase | ~4,000-6,000 tokens |
| **Total per run** | **~35,000-50,000 tokens** |
| Estimated cost | ~$0.15-0.30 per app |
