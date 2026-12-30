# DepGraph Learning Guide (SDE Interview & Architecture Study)

This guide explains the engineering decisions, data structures, algorithms, and full-stack patterns used in DepGraph so you can study and defend every part of the codebase.

---

## 1. TypeScript Concepts Used
- **Discriminated & Union Types**: `ModuleStatus` and `SimulationStatus` constrain state values at compile time (`shared/src/types/`).
- **Strict Compiler Checks**: `strict`, `noImplicitAny`, `noUnusedLocals`, and `noUnusedParameters` prevent silent `any` leaks and dead variables.
- **Shared Contract Package (`@depgraph/shared`)**: Single source of truth for DTOs across backend and frontend.
- **Interfaces vs Concrete Classes**: `IReadOnlyDependencyGraph`, `ICycleDetector`, and `ITopologicalSorter` decouple algorithms from storage details.

## 2. OOPS Implementation
- **Encapsulation**: `Module` and `DependencyGraph` keep internal `Map` and `Set` structures `private`, exposing validated methods (`update`, `addDependency`, `removeModule`).
- **Atomic Invariant Preservation**: `Module.update()` validates all fields before mutating any field, preventing half-updated objects.
- **Composition over Forced Inheritance**: `GraphAnalyzer` and `BuildPlanner` compose traversal, cycle detection, and sorting strategies instead of building deep inheritance hierarchies.
- **Domain Error Hierarchy**: `GraphDomainError` subclasses (`SelfDependencyError`, `CyclicGraphError`, etc.) encode HTTP status codes and machine-readable error codes cleanly.

## 3. Graph Representation
- **Adjacency Lists with `Map<string, Set<string>>`**:
  - `modules`: `Map<string, Module>` $\rightarrow$ $O(1)$ average lookup.
  - `dependents` (outgoing `A -> B`) and `prerequisites` (incoming `B <- A`): dual adjacency lists give $O(1)$ access to both `inDegree` and `outDegree` without scanning all edges.
  - `Set<string>` prevents duplicate edges in $O(1)$ average time alongside an edge registry `edgesById`.
- **Direction Convention**: `A -> B` always means "`B` depends on `A`" (prerequisite $\rightarrow$ dependent).

## 4. BFS and DFS
- **BFS** uses an explicit FIFO queue with an index pointer (`head++`) instead of `Array.shift()` (which is $O(V)$ in JavaScript), preserving true $O(V + E)$ runtime.
- **DFS** explores branches recursively with a `visited` `Set` and tracks discovery depths and parent pointers.

## 5. Topological Sorting (Kahn's Algorithm)
- Counts `inDegree` for each module, seeds a queue with `inDegree === 0` nodes, and processes them wave-by-wave.
- Each wave forms a **parallel execution batch** because every prerequisite of nodes in wave $k$ finished in waves $< k$.
- Remaining unprocessed nodes after the queue empties prove a cycle exists.

## 6. Tarjan's Strongly Connected Components (SCC)
- Finds all cyclic groups in a single $O(V + E)$ DFS pass using `indices`, `lowlink`, and an active recursion `stack` (`onStack`).
- Any SCC with size $> 1$ (or size $1$ with a self-loop) is a circular dependency; modules outside all cyclic SCCs are reported as independent.

## 7. Dynamic Programming & Critical Path
- Runs on a topological ordering of a DAG:
  - **Forward pass**: $ES(u) = \max_{p \in \text{prereqs}(u)} EF(p)$, $EF(u) = ES(u) + \text{duration}(u)$.
  - **Backward pass**: $LF(u) = \min_{v \in \text{dependents}(u)} LS(v)$, $LS(u) = LF(u) - \text{duration}(u)$.
  - **Slack**: $LS(u) - ES(u)$. Modules with `slack === 0` lie on a critical path.
- Weighted by duration rather than node count, assuming unlimited parallel capacity.

## 8. Backend Request Lifecycle *(Stage 2)*
`Request -> CORS/JSON -> requireAuth (JWT) -> Zod Validator -> Controller -> Service -> Repository (RLS) / Graph Engine -> JSON Response / Error Middleware`.

## 9. REST API Design *(Stage 2)*
Resource-oriented endpoints under `/api/projects`, `/api/projects/:projectId/modules`, `/api/projects/:projectId/dependencies`, analysis endpoints (`/build-order`, `/cycles`, `/impact/:moduleId`, `/critical-path`), and `/simulations`.

## 10. Supabase Authentication
- Passwords are never handled or stored by our custom tables; Supabase Auth manages hashing, tokens, and password resets.
- The frontend sends the session Bearer JWT; the backend verifies it with `supabase.auth.getUser(token)` and never trusts client-supplied `userId` values.

## 11. PostgreSQL Relationships
- `auth.users (1) -> (1) profiles`
- `auth.users (1) -> (N) projects`
- `projects (1) -> (N) modules`, `dependencies`, `simulations`
- Composite unique `(id, project_id)` on `modules` enforces at the database level that dependencies cannot link modules from different projects.
- Row Level Security (RLS) policies enforce per-user isolation inside PostgreSQL itself.

## 12. Frontend-to-Backend Communication *(Stage 2)*
React Flow handles visual canvas interaction only; all graph algorithms and authoritative mutations execute on the backend so frontend and backend never diverge.

## 13. Build Simulation Architecture *(Stage 3)*
Uses an explicit state machine (`Idle`, `Running`, `Paused`, `Completed`, `Failed`) and module states (`Pending`, `Ready`, `Building`, `Success`, `Failed`, `Blocked`), emitting `BuildEvent` records and propagating `Blocked` downstream on failure while allowing independent branches to proceed.

## 14. Deployment Architecture *(Stage 3)*
- **Vercel** serves the static React/Vite bundle (`VITE_*` public env vars only).
- **Render** hosts the Express TypeScript API (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `CORS_ORIGIN`).
- **Supabase** provides managed PostgreSQL (with RLS) and Authentication.
