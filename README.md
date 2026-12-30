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

- **Interactive Graph Editor** *(Stage 2 UI)*: Create/edit/delete modules and directed dependency edges (`A -> B` means `B` depends on `A`), set estimated build durations, persist layout positions.
- **Build Order Generator**: Manual Kahn's Topological Sort producing linear build order, parallel execution batches, and step-by-step scheduling reasoning.
- **Circular Dependency Detection**: Manual Tarjan's Strongly Connected Components (SCC) algorithm identifying cyclic groups, cyclic edges, independent modules, and blocking execution when cycles exist.
- **Downstream Impact Analysis**: Manual BFS/DFS traversal separating direct dependents (depth 1) from indirect dependents (depth >= 2).
- **Weighted Critical Path Analysis**: Topological ordering + dynamic programming (forward & backward pass) computing `ES`, `EF`, `LS`, `LF`, slack, critical modules, and earliest completion time under unlimited parallel capacity.
- **Build Simulator** *(Stage 3)*: Explicit state-machine execution (`Idle`, `Running`, `Paused`, `Completed`, `Failed`) with failure propagation and blocked downstream states. *(Note: DepGraph simulates build dependencies; it is not a real compiler or CI/CD runner.)*

---

## Technology Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Flow / XYFlow *(Stage 2)*, Lucide Icons
- **Backend**: Node.js, Express.js, TypeScript
- **Database & Auth**: Supabase (PostgreSQL + Supabase Auth + Row Level Security)
- **Testing**: Vitest, Supertest, React Testing Library
- **Deployment Target**: Vercel (frontend), Render (backend), Supabase (database & auth)

---

## Architecture Overview

DepGraph is organized as an npm workspace with three packages:

- `shared/` (`@depgraph/shared`): Canonical TypeScript DTOs and analysis/simulation result contracts shared across backend and frontend.
- `server/` (`@depgraph/server`): Core OOP graph engine (`Module`, `DependencyGraph`, `GraphAnalyzer`, `BuildPlanner`, `CriticalPathAnalyzer`, `BuildEvent`), manual algorithms (`BFS`, `DFS`, `KahnsTopologicalSort`, `CycleDetector`, `ImpactAnalyzer`, `CriticalPathAlgorithm`, `BuildScheduler`), Supabase config, and Express API.
- `client/` (`@depgraph/client`): React + TypeScript + Vite + Tailwind CSS application with green light/dark theme tokens and Supabase browser client.
- `database/`: Versioned PostgreSQL migrations (`001_initial_schema.sql`) and RLS policies.
- `docs/`: Deep-dive algorithm notes, database reference, and interview study guide.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for class diagrams and data flow.

---

## Setup & Running Locally

### Prerequisites

- Node.js >= 20
- npm >= 10
- A Supabase project (required when running database/auth features in Stage 2+)

### 1. Install dependencies

```bash
npm install
```

### 2. Environment configuration

Copy `.env.example` values into `server/.env` and `client/.env`:

- **Backend (`server/.env`)**: `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Frontend (`client/.env`)**: `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Never commit `.env` files or place `SUPABASE_SERVICE_ROLE_KEY` in frontend variables.

### 3. Typecheck, Build, and Test

```bash
# Typecheck all workspaces (shared, server, client)
npm run typecheck

# Build all workspaces
npm run build

# Run core graph engine & algorithm unit tests
npm test
```

### 4. Apply Database Migrations

Run `database/migrations/001_initial_schema.sql` in your Supabase SQL editor or via the Supabase CLI to create tables, constraints, triggers, and Row Level Security policies.

---

## Screenshots

*UI screenshots will be added after Stage 2 (Graph Editor & Dashboard) and Stage 3 (Build Simulator & Theme Polish) are completed.*

---

## Deployment

- **Frontend**: Vercel (`client/`)
- **Backend**: Render (`server/`)
- **Database & Auth**: Supabase PostgreSQL & Auth

Deployment configuration will be finalized and verified live in Stage 3.
