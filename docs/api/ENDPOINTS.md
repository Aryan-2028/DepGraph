# DepGraph REST API Reference

All endpoints under `/api/projects` and `/api/profile` require a valid Supabase Auth Bearer token:

```http
Authorization: Bearer <supabase_access_token>
```

All responses follow the envelope defined in `shared/src/types/api.ts`:

```json
{ "success": true, "data": ... }
```

Errors return meaningful HTTP status codes (`400`, `401`, `404`, `409`, `422`, `500`) with:

```json
{ "success": false, "error": { "code": "...", "message": "..." } }
```

---

## Health Check

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns service health and Supabase config status |

---

## Projects

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/projects` | Required | List authenticated user's projects with module & dependency counts |
| `POST` | `/api/projects` | Required | Create a new project (`name`, optional `description`) |
| `POST` | `/api/projects/sample` | Required | Provision a clearly labeled `isSample: true` microservice sample graph |
| `GET` | `/api/projects/:projectId` | Required | Get project metadata, modules, and dependency edges |
| `PATCH` | `/api/projects/:projectId` | Required | Update project `name` or `description` |
| `DELETE` | `/api/projects/:projectId` | Required | Delete project and cascade modules/dependencies/simulations |

---

## Modules & Dependencies

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/projects/:projectId/modules` | Required | Create a module (`name`, `duration`, optional `description`, `position`) |
| `PATCH` | `/api/projects/:projectId/modules/:moduleId` | Required | Update module fields or canvas `position` |
| `DELETE` | `/api/projects/:projectId/modules/:moduleId` | Required | Delete a module and its incident dependencies |
| `POST` | `/api/projects/:projectId/dependencies` | Required | Create directed edge `sourceModuleId -> targetModuleId` (rejects self-loops & duplicates) |
| `DELETE` | `/api/projects/:projectId/dependencies/:dependencyId` | Required | Delete a dependency edge |

---

## Graph Analyses

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/projects/:projectId/build-order` | Required | Runs Kahn's topological sort + `BuildScheduler` (`topologicalOrder` + `buildPlan`) |
| `GET` | `/api/projects/:projectId/cycles` | Required | Runs Tarjan's SCC cycle detector (`CycleDetectionResult`) |
| `GET` | `/api/projects/:projectId/impact/:moduleId` | Required | Runs BFS downstream impact analysis (`ImpactAnalysisResult`) |
| `GET` | `/api/projects/:projectId/critical-path` | Required | Runs weighted DAG critical path DP (`CriticalPathResult`) |

---

## Build Simulations

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/projects/:projectId/simulations` | Required | List saved build simulation runs for the project |
| `POST` | `/api/projects/:projectId/simulations` | Required | Execute or persist a build simulation run with optional `injectedFailureModuleIds` |
| `GET` | `/api/projects/:projectId/simulations/:simulationId` | Required | Fetch a specific saved simulation run and its event timeline |

---

## Profile

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/profile` | Required | Fetch authenticated user's profile (`id`, `displayName`, `email`) |
| `PATCH` | `/api/profile` | Required | Update authenticated user's `displayName` |
