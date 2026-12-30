import type {
  CreateDependencyInput,
  CreateModuleInput,
  CreateProjectInput,
  DependencyEdgeDTO,
  ModuleDTO,
  ProfileDTO,
  ProjectDTO,
  ProjectSummaryDTO,
  SimulationResultDTO,
  UpdateModuleInput,
  UpdateProfileInput,
  UpdateProjectInput,
} from '@depgraph/shared';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import type {
  AuthContext,
  CreateSimulationRecordInput,
  IDependencyRepository,
  IModuleRepository,
  IProfileRepository,
  IProjectRepository,
  ISimulationRepository,
} from '../interfaces/IRepositories.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { ConflictError } from '../models/ApiErrors.js';

class InMemoryStore {
  projects = new Map<string, ProjectDTO>();
  modules = new Map<string, ModuleDTO>();
  dependencies = new Map<string, DependencyEdgeDTO>();
  profiles = new Map<string, ProfileDTO>();
  simulations = new Map<string, SimulationResultDTO>();
}

function createInMemoryRepos(store: InMemoryStore) {
  const projectRepo: IProjectRepository = {
    async listByUser(auth: AuthContext): Promise<ProjectSummaryDTO[]> {
      return Array.from(store.projects.values())
        .filter((p) => p.userId === auth.userId)
        .map((p) => ({
          ...p,
          moduleCount: Array.from(store.modules.values()).filter((m) => m.projectId === p.id)
            .length,
          dependencyCount: Array.from(store.dependencies.values()).filter(
            (d) => d.projectId === p.id
          ).length,
        }));
    },
    async findById(auth: AuthContext, projectId: string): Promise<ProjectDTO | null> {
      const p = store.projects.get(projectId);
      if (!p || p.userId !== auth.userId) return null;
      return p;
    },
    async create(
      auth: AuthContext,
      input: CreateProjectInput & { isSample?: boolean }
    ): Promise<ProjectDTO> {
      const now = new Date().toISOString();
      const project: ProjectDTO = {
        id: randomUUID(),
        userId: auth.userId,
        name: input.name,
        description: input.description ?? '',
        isSample: input.isSample ?? false,
        createdAt: now,
        updatedAt: now,
      };
      store.projects.set(project.id, project);
      return project;
    },
    async update(
      auth: AuthContext,
      projectId: string,
      input: UpdateProjectInput
    ): Promise<ProjectDTO | null> {
      const existing = store.projects.get(projectId);
      if (!existing || existing.userId !== auth.userId) return null;
      const updated: ProjectDTO = {
        ...existing,
        name: input.name ?? existing.name,
        description: input.description ?? existing.description,
        updatedAt: new Date().toISOString(),
      };
      store.projects.set(projectId, updated);
      return updated;
    },
    async delete(auth: AuthContext, projectId: string): Promise<boolean> {
      const existing = store.projects.get(projectId);
      if (!existing || existing.userId !== auth.userId) return false;
      store.projects.delete(projectId);
      for (const [id, m] of store.modules) {
        if (m.projectId === projectId) store.modules.delete(id);
      }
      for (const [id, d] of store.dependencies) {
        if (d.projectId === projectId) store.dependencies.delete(id);
      }
      return true;
    },
  };

  const moduleRepo: IModuleRepository = {
    async listByProject(_auth: AuthContext, projectId: string): Promise<ModuleDTO[]> {
      return Array.from(store.modules.values()).filter((m) => m.projectId === projectId);
    },
    async findById(
      _auth: AuthContext,
      projectId: string,
      moduleId: string
    ): Promise<ModuleDTO | null> {
      const m = store.modules.get(moduleId);
      return m && m.projectId === projectId ? m : null;
    },
    async create(
      _auth: AuthContext,
      projectId: string,
      input: CreateModuleInput
    ): Promise<ModuleDTO> {
      const dup = Array.from(store.modules.values()).some(
        (m) => m.projectId === projectId && m.name === input.name.trim()
      );
      if (dup) {
        throw new ConflictError(`A module named "${input.name.trim()}" already exists.`);
      }
      const now = new Date().toISOString();
      const mod: ModuleDTO = {
        id: randomUUID(),
        projectId,
        name: input.name.trim(),
        description: (input.description ?? '').trim(),
        duration: input.duration,
        status: 'pending',
        position: input.position ?? { x: 0, y: 0 },
        createdAt: now,
        updatedAt: now,
      };
      store.modules.set(mod.id, mod);
      return mod;
    },
    async createMany(
      auth: AuthContext,
      projectId: string,
      inputs: CreateModuleInput[]
    ): Promise<ModuleDTO[]> {
      const created: ModuleDTO[] = [];
      for (const input of inputs) {
        created.push(await this.create(auth, projectId, input));
      }
      return created;
    },
    async update(
      _auth: AuthContext,
      projectId: string,
      moduleId: string,
      input: UpdateModuleInput
    ): Promise<ModuleDTO | null> {
      const existing = store.modules.get(moduleId);
      if (!existing || existing.projectId !== projectId) return null;
      const updated: ModuleDTO = {
        ...existing,
        name: input.name !== undefined ? input.name.trim() : existing.name,
        description:
          input.description !== undefined ? input.description.trim() : existing.description,
        duration: input.duration !== undefined ? input.duration : existing.duration,
        status: input.status !== undefined ? input.status : existing.status,
        position: input.position !== undefined ? input.position : existing.position,
        updatedAt: new Date().toISOString(),
      };
      store.modules.set(moduleId, updated);
      return updated;
    },
    async delete(_auth: AuthContext, projectId: string, moduleId: string): Promise<boolean> {
      const existing = store.modules.get(moduleId);
      if (!existing || existing.projectId !== projectId) return false;
      store.modules.delete(moduleId);
      for (const [id, d] of store.dependencies) {
        if (d.sourceModuleId === moduleId || d.targetModuleId === moduleId) {
          store.dependencies.delete(id);
        }
      }
      return true;
    },
  };

  const dependencyRepo: IDependencyRepository = {
    async listByProject(_auth: AuthContext, projectId: string): Promise<DependencyEdgeDTO[]> {
      return Array.from(store.dependencies.values()).filter((d) => d.projectId === projectId);
    },
    async findById(
      _auth: AuthContext,
      projectId: string,
      dependencyId: string
    ): Promise<DependencyEdgeDTO | null> {
      const d = store.dependencies.get(dependencyId);
      return d && d.projectId === projectId ? d : null;
    },
    async create(
      _auth: AuthContext,
      projectId: string,
      input: CreateDependencyInput
    ): Promise<DependencyEdgeDTO> {
      const edge: DependencyEdgeDTO = {
        id: randomUUID(),
        projectId,
        sourceModuleId: input.sourceModuleId,
        targetModuleId: input.targetModuleId,
        createdAt: new Date().toISOString(),
      };
      store.dependencies.set(edge.id, edge);
      return edge;
    },
    async createMany(
      auth: AuthContext,
      projectId: string,
      inputs: CreateDependencyInput[]
    ): Promise<DependencyEdgeDTO[]> {
      const created: DependencyEdgeDTO[] = [];
      for (const input of inputs) {
        created.push(await this.create(auth, projectId, input));
      }
      return created;
    },
    async delete(_auth: AuthContext, projectId: string, dependencyId: string): Promise<boolean> {
      const existing = store.dependencies.get(dependencyId);
      if (!existing || existing.projectId !== projectId) return false;
      store.dependencies.delete(dependencyId);
      return true;
    },
  };

  const profileRepo: IProfileRepository = {
    async getOwnProfile(auth: AuthContext): Promise<ProfileDTO> {
      const existing = store.profiles.get(auth.userId);
      if (existing) return existing;
      const now = new Date().toISOString();
      const created: ProfileDTO = {
        id: auth.userId,
        displayName: auth.email?.split('@')[0] ?? 'Developer',
        email: auth.email ?? null,
        createdAt: now,
        updatedAt: now,
      };
      store.profiles.set(auth.userId, created);
      return created;
    },
    async updateOwnProfile(auth: AuthContext, input: UpdateProfileInput): Promise<ProfileDTO> {
      const current = await this.getOwnProfile(auth);
      const updated: ProfileDTO = {
        ...current,
        displayName: input.displayName.trim(),
        updatedAt: new Date().toISOString(),
      };
      store.profiles.set(auth.userId, updated);
      return updated;
    },
  };

  const simulationRepo: ISimulationRepository = {
    async listByProject(_auth: AuthContext, projectId: string): Promise<SimulationResultDTO[]> {
      return Array.from(store.simulations.values()).filter((s) => s.projectId === projectId);
    },
    async findById(
      _auth: AuthContext,
      projectId: string,
      simulationId: string
    ): Promise<SimulationResultDTO | null> {
      const sim = store.simulations.get(simulationId);
      return sim && sim.projectId === projectId ? sim : null;
    },
    async create(
      _auth: AuthContext,
      input: CreateSimulationRecordInput
    ): Promise<SimulationResultDTO> {
      const created: SimulationResultDTO = {
        id: randomUUID(),
        projectId: input.projectId,
        status: input.status,
        startedAt: input.startedAt,
        completedAt: input.completedAt,
        createdAt: new Date().toISOString(),
        ...input.results,
      };
      store.simulations.set(created.id, created);
      return created;
    },
  };

  return { projectRepo, moduleRepo, dependencyRepo, profileRepo, simulationRepo };
}

function testAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing Bearer token.' },
    });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (token === 'token-user-a') {
    (req as AuthenticatedRequest).auth = {
      userId: '11111111-1111-4111-8111-111111111111',
      email: 'alice@example.com',
      accessToken: token,
    };
    next();
    return;
  }
  if (token === 'token-user-b') {
    (req as AuthenticatedRequest).auth = {
      userId: '22222222-2222-4222-8222-222222222222',
      email: 'bob@example.com',
      accessToken: token,
    };
    next();
    return;
  }

  res.status(401).json({
    success: false,
    error: { code: 'INVALID_TOKEN', message: 'Invalid token.' },
  });
}

describe('DepGraph REST API Integration', () => {
  function setupTestApp() {
    const store = new InMemoryStore();
    const repos = createInMemoryRepos(store);
    return createApp({
      authMiddleware: testAuthMiddleware,
      ...repos,
    });
  }

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const app = setupTestApp();
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('supports project, module, dependency CRUD and computes all graph analyses', async () => {
    const app = setupTestApp();
    const authHeader = 'Bearer token-user-a';

    // Create project (ignoring any spoofed userId in request body)
    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', authHeader)
      .send({
        name: 'Backend Monorepo',
        description: 'API modules',
        userId: '22222222-2222-4222-8222-222222222222',
      });
    expect(projRes.status).toBe(201);
    expect(projRes.body.data.userId).toBe('11111111-1111-4111-8111-111111111111');
    const projectId = projRes.body.data.id as string;

    // Create modules: core(2) -> auth(4) -> api(6)
    const coreRes = await request(app)
      .post(`/api/projects/${projectId}/modules`)
      .set('Authorization', authHeader)
      .send({ name: 'core', duration: 2, position: { x: 0, y: 0 } });
    const authRes = await request(app)
      .post(`/api/projects/${projectId}/modules`)
      .set('Authorization', authHeader)
      .send({ name: 'auth', duration: 4, position: { x: 200, y: 0 } });
    const apiRes = await request(app)
      .post(`/api/projects/${projectId}/modules`)
      .set('Authorization', authHeader)
      .send({ name: 'api', duration: 6, position: { x: 400, y: 0 } });

    expect(coreRes.status).toBe(201);
    const coreId = coreRes.body.data.id as string;
    const authId = authRes.body.data.id as string;
    const apiId = apiRes.body.data.id as string;

    // Connect core -> auth -> api
    const dep1 = await request(app)
      .post(`/api/projects/${projectId}/dependencies`)
      .set('Authorization', authHeader)
      .send({ sourceModuleId: coreId, targetModuleId: authId });
    const dep2 = await request(app)
      .post(`/api/projects/${projectId}/dependencies`)
      .set('Authorization', authHeader)
      .send({ sourceModuleId: authId, targetModuleId: apiId });
    expect(dep1.status).toBe(201);
    expect(dep2.status).toBe(201);

    // Reject duplicate dependency (409) and self-dependency (400)
    const dupDep = await request(app)
      .post(`/api/projects/${projectId}/dependencies`)
      .set('Authorization', authHeader)
      .send({ sourceModuleId: coreId, targetModuleId: authId });
    expect(dupDep.status).toBe(409);

    const selfDep = await request(app)
      .post(`/api/projects/${projectId}/dependencies`)
      .set('Authorization', authHeader)
      .send({ sourceModuleId: coreId, targetModuleId: coreId });
    expect(selfDep.status).toBe(400);

    // Build order
    const buildOrderRes = await request(app)
      .get(`/api/projects/${projectId}/build-order`)
      .set('Authorization', authHeader);
    expect(buildOrderRes.status).toBe(200);
    expect(buildOrderRes.body.data.buildPlan.canExecute).toBe(true);
    expect(buildOrderRes.body.data.topologicalOrder.order).toEqual([coreId, authId, apiId]);

    // Cycle check (acyclic)
    const cyclesRes = await request(app)
      .get(`/api/projects/${projectId}/cycles`)
      .set('Authorization', authHeader);
    expect(cyclesRes.status).toBe(200);
    expect(cyclesRes.body.data.hasCycles).toBe(false);

    // Impact analysis from core
    const impactRes = await request(app)
      .get(`/api/projects/${projectId}/impact/${coreId}`)
      .set('Authorization', authHeader);
    expect(impactRes.status).toBe(200);
    expect(impactRes.body.data.directDependentIds).toEqual([authId]);
    expect(impactRes.body.data.indirectDependentIds).toEqual([apiId]);

    // Critical path
    const cpRes = await request(app)
      .get(`/api/projects/${projectId}/critical-path`)
      .set('Authorization', authHeader);
    expect(cpRes.status).toBe(200);
    expect(cpRes.body.data.totalCriticalDuration).toBe(12);
    expect(cpRes.body.data.criticalPathModuleIds).toEqual([coreId, authId, apiId]);

    // Create a cycle api -> core and verify cycle detection & build-order blocking
    await request(app)
      .post(`/api/projects/${projectId}/dependencies`)
      .set('Authorization', authHeader)
      .send({ sourceModuleId: apiId, targetModuleId: coreId });

    const cyclicRes = await request(app)
      .get(`/api/projects/${projectId}/cycles`)
      .set('Authorization', authHeader);
    expect(cyclicRes.body.data.hasCycles).toBe(true);
    expect(cyclicRes.body.data.canExecuteBuild).toBe(false);

    const blockedPlanRes = await request(app)
      .get(`/api/projects/${projectId}/build-order`)
      .set('Authorization', authHeader);
    expect(blockedPlanRes.body.data.buildPlan.canExecute).toBe(false);
  });

  it('enforces strict user ownership isolation between users', async () => {
    const app = setupTestApp();

    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', 'Bearer token-user-a')
      .send({ name: 'Private Graph' });
    const projectId = createRes.body.data.id as string;

    // User B cannot list, read, update, delete, or analyze User A's project
    const listB = await request(app)
      .get('/api/projects')
      .set('Authorization', 'Bearer token-user-b');
    expect(listB.body.data).toEqual([]);

    const getB = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', 'Bearer token-user-b');
    expect(getB.status).toBe(404);

    const patchB = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', 'Bearer token-user-b')
      .send({ name: 'Hijacked' });
    expect(patchB.status).toBe(404);

    const deleteB = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', 'Bearer token-user-b');
    expect(deleteB.status).toBe(404);

    const cyclesB = await request(app)
      .get(`/api/projects/${projectId}/cycles`)
      .set('Authorization', 'Bearer token-user-b');
    expect(cyclesB.status).toBe(404);
  });

  it('provisions a sample project with modules, edges, and a 21s critical path', async () => {
    const app = setupTestApp();
    const res = await request(app)
      .post('/api/projects/sample')
      .set('Authorization', 'Bearer token-user-a');

    expect(res.status).toBe(201);
    expect(res.body.data.project.isSample).toBe(true);
    expect(res.body.data.modules).toHaveLength(7);
    expect(res.body.data.dependencies).toHaveLength(9);

    const cpRes = await request(app)
      .get(`/api/projects/${res.body.data.project.id}/critical-path`)
      .set('Authorization', 'Bearer token-user-a');
    expect(cpRes.status).toBe(200);
    expect(cpRes.body.data.totalCriticalDuration).toBe(21);
  });

  it('reads and updates own user profile', async () => {
    const app = setupTestApp();
    const getRes = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Bearer token-user-a');
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.displayName).toBe('alice');

    const patchRes = await request(app)
      .patch('/api/profile')
      .set('Authorization', 'Bearer token-user-a')
      .send({ displayName: 'Alice Stark' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.displayName).toBe('Alice Stark');
  });

  it('executes, persists, retrieves, and isolates build simulations with failure propagation', async () => {
    const app = setupTestApp();
    const sampleRes = await request(app)
      .post('/api/projects/sample')
      .set('Authorization', 'Bearer token-user-a');
    const projectId = sampleRes.body.data.project.id as string;
    const dbClient = sampleRes.body.data.modules.find(
      (m: ModuleDTO) => m.name === 'db-client'
    ) as ModuleDTO;

    const createSimRes = await request(app)
      .post(`/api/projects/${projectId}/simulations`)
      .set('Authorization', 'Bearer token-user-a')
      .send({ injectedFailureModuleIds: [dbClient.id] });

    expect(createSimRes.status).toBe(201);
    expect(createSimRes.body.data.status).toBe('failed');
    expect(createSimRes.body.data.failedModuleIds).toEqual([dbClient.id]);
    // api-gateway, worker-queue, web-frontend are downstream of db-client -> blocked
    expect(createSimRes.body.data.blockedModuleIds).toHaveLength(3);
    // shared-types, core-utils, auth-sdk succeed
    expect(createSimRes.body.data.succeededModuleIds).toHaveLength(3);

    const simId = createSimRes.body.data.id as string;

    const listRes = await request(app)
      .get(`/api/projects/${projectId}/simulations`)
      .set('Authorization', 'Bearer token-user-a');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const getRes = await request(app)
      .get(`/api/projects/${projectId}/simulations/${simId}`)
      .set('Authorization', 'Bearer token-user-a');
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.id).toBe(simId);

    // User B cannot access User A's simulation
    const getB = await request(app)
      .get(`/api/projects/${projectId}/simulations/${simId}`)
      .set('Authorization', 'Bearer token-user-b');
    expect(getB.status).toBe(404);
  });
});
