import type {
  CreateProjectInput,
  ProjectDTO,
  ProjectSummaryDTO,
  UpdateProjectInput,
} from '@depgraph/shared';
import { createSupabaseUserClient } from '../config/supabase.js';
import type { AuthContext, IProjectRepository } from '../interfaces/IRepositories.js';
import { DatabaseError } from '../models/ApiErrors.js';

interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

function mapProjectRow(row: ProjectRow): ProjectDTO {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    isSample: row.is_sample,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SupabaseProjectRepository implements IProjectRepository {
  async listByUser(auth: AuthContext): Promise<ProjectSummaryDTO[]> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data: projects, error } = await supabase
      .from('projects')
      .select('id, user_id, name, description, is_sample, created_at, updated_at')
      .eq('user_id', auth.userId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new DatabaseError(`Failed to fetch projects: ${error.message}`);
    }

    const projectRows = (projects ?? []) as ProjectRow[];
    if (projectRows.length === 0) {
      return [];
    }

    const projectIds = projectRows.map((p) => p.id);

    const [modulesRes, depsRes] = await Promise.all([
      supabase.from('modules').select('project_id').in('project_id', projectIds),
      supabase.from('dependencies').select('project_id').in('project_id', projectIds),
    ]);

    if (modulesRes.error) {
      throw new DatabaseError(`Failed to count modules: ${modulesRes.error.message}`);
    }
    if (depsRes.error) {
      throw new DatabaseError(`Failed to count dependencies: ${depsRes.error.message}`);
    }

    const moduleCountByProject = new Map<string, number>();
    for (const row of (modulesRes.data ?? []) as Array<{ project_id: string }>) {
      moduleCountByProject.set(
        row.project_id,
        (moduleCountByProject.get(row.project_id) ?? 0) + 1
      );
    }

    const depCountByProject = new Map<string, number>();
    for (const row of (depsRes.data ?? []) as Array<{ project_id: string }>) {
      depCountByProject.set(
        row.project_id,
        (depCountByProject.get(row.project_id) ?? 0) + 1
      );
    }

    return projectRows.map((row) => ({
      ...mapProjectRow(row),
      moduleCount: moduleCountByProject.get(row.id) ?? 0,
      dependencyCount: depCountByProject.get(row.id) ?? 0,
    }));
  }

  async findById(auth: AuthContext, projectId: string): Promise<ProjectDTO | null> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('projects')
      .select('id, user_id, name, description, is_sample, created_at, updated_at')
      .eq('id', projectId)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (error) {
      throw new DatabaseError(`Failed to load project: ${error.message}`);
    }

    return data ? mapProjectRow(data as ProjectRow) : null;
  }

  async create(
    auth: AuthContext,
    input: CreateProjectInput & { isSample?: boolean }
  ): Promise<ProjectDTO> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: auth.userId,
        name: input.name.trim(),
        description: (input.description ?? '').trim(),
        is_sample: input.isSample ?? false,
      })
      .select('id, user_id, name, description, is_sample, created_at, updated_at')
      .single();

    if (error || !data) {
      throw new DatabaseError(`Failed to create project: ${error?.message ?? 'Unknown error'}`);
    }

    return mapProjectRow(data as ProjectRow);
  }

  async update(
    auth: AuthContext,
    projectId: string,
    input: UpdateProjectInput
  ): Promise<ProjectDTO | null> {
    const supabase = createSupabaseUserClient(auth.accessToken);
    const updates: Record<string, unknown> = {};

    if (input.name !== undefined) {
      updates.name = input.name.trim();
    }
    if (input.description !== undefined) {
      updates.description = input.description.trim();
    }

    const { data, error } = await supabase
      .from('projects')
      .update(updates)
      .eq('id', projectId)
      .eq('user_id', auth.userId)
      .select('id, user_id, name, description, is_sample, created_at, updated_at')
      .maybeSingle();

    if (error) {
      throw new DatabaseError(`Failed to update project: ${error.message}`);
    }

    return data ? mapProjectRow(data as ProjectRow) : null;
  }

  async delete(auth: AuthContext, projectId: string): Promise<boolean> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('projects')
      .delete()
      .eq('id', projectId)
      .eq('user_id', auth.userId)
      .select('id');

    if (error) {
      throw new DatabaseError(`Failed to delete project: ${error.message}`);
    }

    return Array.isArray(data) && data.length > 0;
  }
}
