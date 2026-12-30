# DepGraph

**Dependency Analysis & Intelligent Build Simulation Platform**

DepGraph is a full-stack developer tool for visually modeling software module dependencies, detecting circular dependencies, computing valid parallel build orders, analyzing downstream failure impact, calculating weighted critical paths, and simulating build execution with failure propagation.

---

## Problem Statement

As software systems grow, understanding relationships across modules becomes error-prone:

1. **What depends on what?**
2. **What is the valid build order?**
3. **Are there circular dependencies?**
4. **What happens when a module fails?**
5. **Which modules are affected downstream by a change or failure?**
6. **What is the critical dependency path?**
7. **Which modules can execute in parallel?**

DepGraph answers these questions using explicit Object-Oriented domain models and manually implemented graph algorithms—never delegating graph computation to UI libraries or external graph-algorithm packages.

---

## Core Features

- **Interactive Graph Editor**: Create/edit/delete modules and directed dependency edges (`A -> B` means `B` depends on `A`), set estimated build durations, persist layout positions, zoom/pan/fit, and apply visual analysis/simulation overlays.
- **Build Order Generator**: Manual Kahn's Topological Sort producing linear build order, parallel execution batches, and step-by-step scheduling reasoning.
- **Circular Dependency Detection**: Manual Tarjan's Strongly Connected Components (SCC) algorithm identifying cyclic groups, cyclic edges, independent modules, and blocking execution when cycles exist.
- **Downstream Impact Analysis**: Manual BFS/DFS traversal separating direct dependents (depth 1) from indirect dependents (depth >= 2).
- **Weighted Critical Path Analysis**: Topological ordering + dynamic programming (forward & backward pass) computing `ES`, `EF`, `LS`, `LF`, slack, critical modules, and earliest completion time under unlimited parallel capacity.
- **Build Simulator**: Explicit state-machine execution (`Idle`, `Running`, `Paused`, `Completed`, `Failed`) and module states (`Pending`, `Ready`, `Building`, `Success`, `Failed`, `Blocked`) with start, pause, resume, step-by-step execution, reset, failure injection, downstream blocking while independent branches continue, execution timeline, and persistent run history. *(Note: DepGraph simulates build dependencies; it is not a real compiler or CI/CD runner.)*
- **Engineering Visual Design**: Green developer-tool theme across deep charcoal/forest-green dark mode and crisp architectural light mode, lightweight `prefers-reduced-motion`-aware animated dependency-network background on public hero/404 views, Meet the Developer section, and complete application footer.

---

## Technology Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Flow (`@xyflow/react`), Lucide Icons
- **Backend**: Node.js, Express.js, TypeScript, Zod
- **Database & Auth**: Supabase (PostgreSQL + Supabase Auth + Row Level Security)
- **Testing**: Vitest, Supertest, React Testing Library
- **Deployment Config**: Vercel (`vercel.json`), Render (`render.yaml`), Supabase (managed PostgreSQL & Auth)

---

## Architecture Overview

DepGraph is organized as an npm workspace with three packages:

- `shared/` (`@depgraph/shared`): Canonical TypeScript DTOs and analysis/simulation result contracts shared across backend and frontend.
- `server/` (`@depgraph/server`): Core OOP graph engine (`Module`, `DependencyGraph`, `GraphAnalyzer`, `BuildPlanner`, `CriticalPathAnalyzer`, `BuildSimulator`, `BuildEvent`), manual algorithms (`BFS`, `DFS`, `KahnsTopologicalSort`, `CycleDetector`, `ImpactAnalyzer`, `CriticalPathAlgorithm`, `BuildScheduler`), RLS-scoped Supabase repositories, Express REST API.
- `client/` (`@depgraph/client`): React + TypeScript + Vite + Tailwind CSS application with persisted light/dark green themes, Supabase browser auth, React Flow graph editor, analysis views, and interactive Build Simulator.
- `database/`: Versioned PostgreSQL migrations (`001_initial_schema.sql`, `002_grant_authenticated_privileges.sql`) and RLS policies.
- `docs/`: Deep-dive algorithm notes, API endpoints, database reference, and interview study guide.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for class diagrams and data flow.

---

## Setup & Running Locally

### Prerequisites

- Node.js >= 20
- npm >= 10
- A Supabase project

### 1. Install dependencies

```bash
npm install
```

### 2. Environment configuration

Copy `.env.example` values into `server/.env` and `client/.env`:

- **Backend (`server/.env`)**: `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Frontend (`client/.env`)**: `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Never commit `.env` files or place `SUPABASE_SERVICE_ROLE_KEY` in frontend variables.

### 3. Apply Database Migrations

Run these migrations in order in your Supabase SQL editor:
1. `database/migrations/001_initial_schema.sql`
2. `database/migrations/002_grant_authenticated_privileges.sql`

### 4. Run Locally

```bash
# Terminal 1: Start Express API server
npm run dev:server

# Terminal 2: Start Vite React client
npm run dev:client
```

### 5. Typecheck, Build, and Test

```bash
# Typecheck all workspaces (shared, server, client)
npm run typecheck

# Build all workspaces
npm run build

# Run server + client unit & integration tests
npm test
```

---

## Deployment

Deployment configuration files are included in the repository:
- **Backend (Render)**: `render.yaml` builds `@depgraph/shared` + `@depgraph/server` and starts `node server/dist/index.js` with `/api/health`. Set `CORS_ORIGIN` to your Vercel frontend origin(s), plus `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
- **Frontend (Vercel)**: `vercel.json` builds `@depgraph/client` into `client/dist` with SPA rewrites. Set `VITE_API_BASE_URL` (pointing to your Render `/api` URL), `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`.
- **Auth Redirects (Supabase)**: Add your Vercel domain (`https://your-app.vercel.app/**`) to Supabase Auth → URL Configuration → Redirect URLs.
