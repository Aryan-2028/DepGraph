# Development Log — DepGraph

## Current Stage

**Stage 2 — Full-Stack Application** (Completed — awaiting explicit user approval to start Stage 3)

---

## Completed Tasks

### Stage 1 — Foundation and Core Engine
- [x] Initialized Git repository on `main` and created `.gitignore` and `.env.example`.
- [x] Configured npm workspaces (`shared`, `server`, `client`) with strict TypeScript configurations.
- [x] Defined shared canonical DTOs and result contracts in `shared/src/types/`.
- [x] Implemented `Module`, `BuildEvent`, `DependencyGraph`, `GraphAnalyzer`, `BuildPlanner`, `CriticalPathAnalyzer`, and typed `GraphErrors`.
- [x] Implemented manual algorithms: `BFS`, `DFS`, `KahnsTopologicalSort`, `CycleDetector` (Tarjan's SCC), `ImpactAnalyzer`, `CriticalPathAlgorithm`, and `BuildScheduler`.
- [x] Created PostgreSQL schema migration (`database/migrations/001_initial_schema.sql`) with composite FK integrity, triggers, indexes, and RLS policies.
- [x] Wrote Vitest unit test suites covering all graph structures and algorithmic edge cases.
- [x] Wrote `README.md`, `ARCHITECTURE.md`, `docs/algorithms/*`, `docs/database/SCHEMA.md`, and `docs/LEARNING_GUIDE.md`.

### Stage 2 — Full-Stack Application
- [x] Extended `@depgraph/shared` with `ProjectSummaryDTO`, `ProjectGraphDTO`, `ProfileDTO`, and `BuildOrderAnalysisDTO`.
- [x] Implemented backend repository interfaces (`IRepositories.ts`) and Supabase RLS-scoped repositories (`SupabaseProjectRepository`, `SupabaseModuleRepository`, `SupabaseDependencyRepository`, `SupabaseProfileRepository`).
- [x] Implemented Zod request/param validators (`graphSchemas.ts`, `validate.ts`) and API domain errors (`ApiErrors.ts`).
- [x] Implemented `ProjectService`, `AnalysisService`, and `ProfileService` enforcing ownership verification and domain invariants (`DependencyGraph` + `Module`) before persistence.
- [x] Implemented controllers (`ProjectController`, `AnalysisController`, `ProfileController`) and modular Express routers (`/api/projects`, `/api/profile`).
- [x] Built sample project provisioning endpoint (`POST /api/projects/sample`) creating a clearly labeled `isSample: true` microservice build graph.
- [x] Implemented React frontend with green light/dark theme (`ThemeContext` + `ThemeToggle` persisted to `localStorage`), Supabase `AuthContext`, `ProtectedRoute`, and typed `projectApi`.
- [x] Built public pages: `LandingPage`, `LoginPage`, `RegisterPage`, `PasswordResetPage`, `PrivacyPage`, `TermsPage`.
- [x] Built authenticated pages: `DashboardPage` (user stats excluding sample projects), `AccountSettingsPage`, and `ProjectWorkspacePage`.
- [x] Built React Flow visual graph editor (`GraphEditorCanvas`, `ModuleNode`, `ModuleInspectorPanel`) supporting node creation/editing/deletion, edge creation/deletion, drag position persistence, fit view, zoom/pan, and visual overlays for cycles, impact, and critical path.
- [x] Built backend-driven analysis views: `BuildOrderPanel`, `CycleAnalysisPanel`, `ImpactAnalysisPanel`, `CriticalPathPanel`.
- [x] Added Supertest API integration tests (`ApiIntegration.test.ts`), Supabase user-client JWT forwarding tests (`SupabaseClient.test.ts`), and React Testing Library UI tests (`ThemeToggle.test.tsx`, `AnalysisPanels.test.tsx`, `DashboardPage.test.tsx`).
- [x] Added numbered migration `database/migrations/002_grant_authenticated_privileges.sql` granting least-privilege table privileges to `authenticated` while keeping `anon` and `PUBLIC` revoked.

---

## Pending Tasks

### Stage 3 — Simulation, Visual Engineering Redesign, Polish, and Deployment
- **Core Simulation Engine & Persistence**:
  - Implement `BuildSimulator` state machine (`Idle`, `Running`, `Paused`, `Completed`, `Failed`) and module states (`Pending`, `Ready`, `Building`, `Success`, `Failed`, `Blocked`).
  - Implement parallel execution batch stepping, start/pause/resume/step/reset, module failure injection, downstream failure propagation & blocking (allowing independent branches to proceed), execution timeline (`BuildEvent`), and build progress tracking.
  - Implement simulation persistence endpoints (`POST /api/projects/:projectId/simulations`, `GET /api/projects/:projectId/simulations/:simulationId`) and Supabase repository (`SupabaseSimulationRepository`) with RLS.
- **Visual Engineering Redesign (Retaining Green Identity & De-AI-ified Tool Aesthetic)**:
  - Upgrade surface hierarchy across both dark (deep charcoal, near-black, forest-green accents) and light themes consistently across Landing, Dashboard, Project Workspace, Graph Editor, Analysis Panels, Account Settings, Auth pages, and Footer.
  - Build a lightweight, `prefers-reduced-motion`-aware engineering background canvas/SVG system (connected graph nodes, fine dependency edges, subtle pulses, hover node/edge illumination) applied selectively to Landing/hero/section backgrounds without cluttering the Graph Editor or hurting readability/CPU.
  - Add restrained engineering micro-interactions (border/elevation hover highlights, nav indicators, node responses, smooth section/tab/simulation transitions).
  - Add a "Meet the Developer" profile section on the Landing page for **Aryan Mahendru** (Electrical Engineering Student, Punjab Engineering College, Chandigarh; GitHub `https://github.com/Aryan-2028/`, LinkedIn `https://www.linkedin.com/in/aryan-mahendru-324433215`).
  - Implement a complete, consistent application Footer (DepGraph branding, short description, product navigation, documentation link, GitHub repo link, Meet the Developer anchor, Privacy Policy, Terms & Conditions, copyright).
- **SEO, Assets, Testing, & Live Deployment**:
  - Add custom 404 page, SEO metadata, favicon, Open Graph image, `robots.txt`, `sitemap.xml`, and finalized legal/README/architecture docs.
  - Add comprehensive unit, API integration, and frontend interaction tests for `BuildSimulator`, failure propagation, and UI flows.
  - Configure and verify live production deployment on Vercel (frontend), Render (backend), and Supabase (auth & PostgreSQL).

---

## Important Development Decisions

1. **Defense-in-Depth Ownership Isolation**: Backend repositories query PostgreSQL with a user-scoped Supabase JWT client (`createSupabaseUserClient`) so RLS enforces ownership at the DB layer, while `ProjectService.ensureOwnedProject` also explicitly verifies `project.userId === auth.userId` and returns `404` on mismatch to avoid ID enumeration.
2. **Authoritative Backend Algorithms**: React Flow (`@xyflow/react`) is restricted strictly to canvas rendering and user interactions; topological sort, Tarjan's SCC, BFS impact analysis, and critical path are executed exclusively on the Express backend.
3. **Sample Data Isolation**: `DashboardPage` separates `isSample: true` projects from user projects and computes workspace statistics exclusively over non-sample projects.
4. **Dependency Injection in `createApp`**: `createApp(deps?)` accepts optional repository and auth middleware overrides so Supertest integration tests run deterministically in CI/local environments without mutating production Supabase tables.
5. **Sample Graph Critical Path**: In the 7-module sample project, `core-utils (3s) -> db-client (5s) -> api-gateway (6s) -> web-frontend (7s)` yields the true weighted critical path of `21s`.

---

## Known Issues / Notes

- `BuildSimulator` execution engine and `/simulations` endpoints are intentionally scoped for Stage 3.
- Live end-to-end verification against the deployed Supabase + Render + Vercel stack will be executed in Stage 3 (local server & client tests pass against deterministic test harnesses).
