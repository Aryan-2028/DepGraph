# DepGraph Architecture

## 1. System Overview

DepGraph separates visual presentation (`client/`), HTTP & persistence orchestration (`server/`), core graph domain logic (`server/src/graph` and `server/src/algorithms`), and shared data contracts (`shared/`).

```mermaid
flowchart LR
  Client["React + Vite + React Flow (client/)"] -->|HTTPS + Bearer JWT| API["Express REST API (server/)"]
  API --> Services["Services & Graph Engine"]
  Services --> Algorithms["Manual Graph Algorithms"]
  API --> Repos["Repositories (RLS-scoped)"]
  Repos --> Supabase["Supabase PostgreSQL & Auth"]
```

---

## 2. Object-Oriented Design (Core Graph Engine)

The core engine uses **encapsulation**, **composition**, and **interface-based abstraction** (`IReadOnlyDependencyGraph`, `IGraphTraversal`, `ICycleDetector`, `ITopologicalSorter`, `IImpactAnalyzer`, `ICriticalPathAnalyzer`, `IBuildPlanner`).

```mermaid
classDiagram
  class Module {
    -id: string
    -name: string
    -duration: number
    -status: ModuleStatus
    +update(patch)
    +setStatus(status)
    +toJSON()
  }

  class DependencyGraph {
    -modules: Map~string, Module~
    -dependents: Map~string, Set~string~~
    -prerequisites: Map~string, Set~string~~
    +addModule(module)
    +removeModule(id)
    +addDependency(src, dst)
    +removeDependency(src, dst)
  }

  class GraphAnalyzer {
    -bfsTraversal: IGraphTraversal
    -dfsTraversal: IGraphTraversal
    -cycleDetector: ICycleDetector
    -impactAnalyzer: IImpactAnalyzer
    +detectCycles(graph)
    +analyzeImpact(graph, id)
  }

  class BuildPlanner {
    -cycleDetector: ICycleDetector
    -topologicalSorter: ITopologicalSorter
    -scheduler: IBuildPlanner
    +createPlan(graph)
  }

  class CriticalPathAnalyzer {
    -algorithm: ICriticalPathAnalyzer
    +analyze(graph)
  }

  DependencyGraph "1" *-- "many" Module : manages
  GraphAnalyzer ..> DependencyGraph : queries via IReadOnlyDependencyGraph
  BuildPlanner ..> DependencyGraph : queries via IReadOnlyDependencyGraph
  CriticalPathAnalyzer ..> DependencyGraph : queries via IReadOnlyDependencyGraph
```

### Core Responsibilities

- **`Module`**: Encapsulates module attributes, validates names/durations/positions/statuses, and guarantees atomic partial updates.
- **`DependencyGraph`**: Maintains $O(1)$ module lookup (`Map<string, Module>`) and dual adjacency lists (`dependents` and `prerequisites` `Set<string>`). Enforces invariants: unique module IDs, no self-dependencies, no duplicate edges, and automatic cleanup of incident edges when a module is deleted.
- **`GraphAnalyzer`**: Composes `BFS`, `DFS`, `CycleDetector`, and `ImpactAnalyzer` to execute traversals, cycle checks, and impact queries.
- **`BuildPlanner`**: Validates execution readiness via `CycleDetector` and produces ordered batches using `KahnsTopologicalSort` and `BuildScheduler`.
- **`CriticalPathAnalyzer`**: Computes weighted longest paths, earliest/latest start & finish times, and slack via topological DP.
- **`BuildSimulator`**: Explicit state machine (`idle`, `running`, `paused`, `completed`, `failed`) managing module lifecycle transitions (`pending`, `ready`, `building`, `success`, `failed`, `blocked`), failure injection, BFS downstream blocking, and `BuildEvent` audit records.
- **`BuildEvent`**: Immutable audit record representing state transitions during simulation.

---

## 3. Graph Direction Semantics

If **Module B depends on Module A**, DepGraph models the directed edge as:

`A -> B` (Prerequisite $\rightarrow$ Dependent)

- `A`'s `dependents` set contains `B`.
- `B`'s `prerequisites` set contains `A`.
- `B`'s `inDegree` increments by 1.
- `A` must succeed before `B` can enter `ready` / `building`.

---

## 4. Backend Layering

- **Routes** (`server/src/routes/`): Map HTTP verbs & URLs to auth middleware, Zod validators, and controllers.
- **Middleware** (`server/src/middleware/`): `requireAuth` verifies Supabase JWTs; `validateBody` / `validateParams` enforce Zod schemas.
- **Controllers** (`server/src/controllers/`): Parse validated input, call services, return `ApiResponse<T>`.
- **Services** (`server/src/services/`): Verify ownership, instantiate `DependencyGraph` / `Module` to enforce graph invariants, invoke `GraphAnalyzer`, `BuildPlanner`, and `CriticalPathAnalyzer`, and delegate persistence to repositories.
- **Repositories** (`server/src/repositories/`): Execute Supabase PostgreSQL queries under the caller's authenticated context (`createSupabaseUserClient`), enforcing RLS.

---

## 5. Frontend Architecture (`client/src/`)

- **Context Providers**: `ThemeProvider` (system preference + `localStorage` green light/dark theme) and `AuthProvider` (Supabase Auth session lifecycle).
- **API Services** (`client/src/services/`): `apiClient` attaches the Bearer JWT; `projectApi` exposes typed methods for projects, modules, dependencies, analyses, and profile.
- **Visual Graph Editor** (`client/src/components/graph/`): `@xyflow/react` renders `ModuleNode` and directed edges (`A -> B`), persists dragged node positions, prevents self-loops/duplicates on connect, and applies analysis or live simulation highlight overlays (`cycles`, `impact`, `critical-path`, `simulation`).
- **Analysis & Simulator Views** (`client/src/components/analysis/`, `client/src/components/simulator/`): Render backend-computed `BuildOrderPanel`, `CycleAnalysisPanel`, `ImpactAnalysisPanel`, `CriticalPathPanel`, and the interactive `BuildSimulatorPanel`.
- **Visual Identity & Background**: Deep charcoal/forest-green dark surfaces and crisp light surfaces paired with a `prefers-reduced-motion`-aware `DependencyNetworkBackground` on public landing/404 surfaces.

---

## 5. Authentication & Database Interaction Flow

1. User registers or logs in via Supabase Auth in the React client (`VITE_SUPABASE_ANON_KEY`).
2. Supabase issues an access JWT stored in the browser session.
3. Frontend sends `Authorization: Bearer <jwt>` to Express API endpoints.
4. `requireAuth` middleware validates the JWT with `supabase.auth.getUser(token)` and attaches `req.auth.userId`.
5. Backend repositories query PostgreSQL using a user-scoped Supabase client (`createSupabaseUserClient(token)`), so PostgreSQL **Row Level Security (RLS)** enforces project ownership at the database layer as defense-in-depth alongside service-layer ownership checks.
