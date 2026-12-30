# PostgreSQL Schema & Security Reference

## 1. Overview

DepGraph stores relational data in Supabase PostgreSQL. All schema definitions are version-controlled in `database/migrations/`:
- `001_initial_schema.sql`: Tables, constraints, indexes, triggers, and Row Level Security (RLS) policies.
- `002_grant_authenticated_privileges.sql`: Schema usage and least-privilege table `GRANT` permissions for the `authenticated` role (while keeping `anon` and `PUBLIC` revoked).

---

## 2. Tables & Columns

### `public.profiles`
Extends Supabase `auth.users` 1:1.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY`, `REFERENCES auth.users(id) ON DELETE CASCADE` | Matches Supabase Auth user ID |
| `display_name` | `TEXT` | `NOT NULL DEFAULT ''` | User display name |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Auto-populated |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Updated via trigger |

### `public.projects`
Represents a dependency graph project owned by a user.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Project ID |
| `user_id` | `UUID` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | Owner user ID |
| `name` | `TEXT` | `NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 120)` | Project title |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Optional description |
| `is_sample` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Separates sample data from user stats |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Updated via trigger |

### `public.modules`
Represents individual nodes inside a project's dependency graph.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Module ID |
| `project_id` | `UUID` | `NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE` | Owning project |
| `name` | `TEXT` | `NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 100)` | Unique within project |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Module description |
| `duration` | `DOUBLE PRECISION` | `NOT NULL DEFAULT 1 CHECK (duration >= 0)` | Estimated duration (seconds) |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pending' CHECK (...)` | `pending`, `ready`, `building`, `success`, `failed`, `blocked` |
| `position_x` | `DOUBLE PRECISION` | `NOT NULL DEFAULT 0` | React Flow X coordinate |
| `position_y` | `DOUBLE PRECISION` | `NOT NULL DEFAULT 0` | React Flow Y coordinate |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Updated via trigger |

- **Unique constraints**: `UNIQUE (project_id, name)` and `UNIQUE (id, project_id)`.

### `public.dependencies`
Represents directed edges (`source_module_id -> target_module_id`).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Edge ID |
| `project_id` | `UUID` | `NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE` | Owning project |
| `source_module_id` | `UUID` | `NOT NULL` | Prerequisite module |
| `target_module_id` | `UUID` | `NOT NULL` | Dependent module |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation timestamp |

- **Constraints**:
  - `chk_dependencies_no_self_loop`: `CHECK (source_module_id <> target_module_id)`
  - `uq_dependencies_edge`: `UNIQUE (project_id, source_module_id, target_module_id)`
  - Composite foreign keys `FOREIGN KEY (source_module_id, project_id)` and `FOREIGN KEY (target_module_id, project_id)` referencing `modules(id, project_id)` guarantee both endpoints belong to the same project.

### `public.simulations`
Stores historical build simulation runs and JSONB event logs.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Simulation ID |
| `project_id` | `UUID` | `NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE` | Owning project |
| `status` | `TEXT` | `NOT NULL DEFAULT 'idle' CHECK (...)` | `idle`, `running`, `paused`, `completed`, `failed` |
| `started_at` | `TIMESTAMPTZ` | Nullable | Simulation start |
| `completed_at` | `TIMESTAMPTZ` | Nullable | Simulation completion |
| `results` | `JSONB` | `NOT NULL DEFAULT '{}'::jsonb` | Structured simulation summary & events |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Record creation |

---

## 3. Indexes

- `idx_projects_user_id` on `projects(user_id)`
- `idx_modules_project_id` on `modules(project_id)`
- `idx_dependencies_project_id` on `dependencies(project_id)`
- `idx_dependencies_source` on `dependencies(source_module_id)`
- `idx_dependencies_target` on `dependencies(target_module_id)`
- `idx_simulations_project_id` on `simulations(project_id)`

---

## 4. Row Level Security (RLS) & Table Privileges

Table privileges are granted explicitly to the `authenticated` role (`002_grant_authenticated_privileges.sql`) and revoked from `anon` and `PUBLIC`.

RLS is enabled on all five tables:
- `profiles` (`SELECT, INSERT, UPDATE` granted): Users may select, insert, and update only where `auth.uid() = id`.
- `projects` (`SELECT, INSERT, UPDATE, DELETE` granted): Users may select, insert, update, and delete only where `auth.uid() = user_id`.
- `modules` (`SELECT, INSERT, UPDATE, DELETE` granted), `dependencies` (`SELECT, INSERT, DELETE` granted), `simulations` (`SELECT, INSERT, UPDATE, DELETE` granted): Users may only access rows whose parent `project_id` belongs to `auth.uid()` (`EXISTS (SELECT 1 FROM public.projects p WHERE p.id = ... AND p.user_id = auth.uid())`).

---

## 5. Triggers

- `on_auth_user_created`: Automatically inserts a `profiles` row when a user signs up in `auth.users`.
- `trg_*_updated_at`: Automatically updates `updated_at` before row updates on `profiles`, `projects`, and `modules`.
