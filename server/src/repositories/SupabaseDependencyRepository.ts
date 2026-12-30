import type { CreateDependencyInput, DependencyEdgeDTO } from '@depgraph/shared';
import { createSupabaseUserClient } from '../config/supabase.js';
import type { AuthContext, IDependencyRepository } from '../interfaces/IRepositories.js';
import { ConflictError, DatabaseError } from '../models/ApiErrors.js';

interface DependencyRow {
  id: string;
  project_id: string;
  source_module_id: string;
  target_module_id: string;
  created_at: string;
}

function mapDependencyRow(row: DependencyRow): DependencyEdgeDTO {
  return {
    id: row.id,
    projectId: row.project_id,
    sourceModuleId: row.source_module_id,
    targetModuleId: row.target_module_id,
    createdAt: row.created_at,
  };
}

export class SupabaseDependencyRepository implements IDependencyRepository {
  async listByProject(auth: AuthContext, projectId: string): Promise<DependencyEdgeDTO[]> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('dependencies')
      .select('id, project_id, source_module_id, target_module_id, created_at')
      .eq('project_id', projectId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new DatabaseError(`Failed to load dependencies: ${error.message}`);
    }

    return ((data ?? []) as DependencyRow[]).map(mapDependencyRow);
  }

  async findById(
    auth: AuthContext,
    projectId: string,
    dependencyId: string
  ): Promise<DependencyEdgeDTO | null> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('dependencies')
      .select('id, project_id, source_module_id, target_module_id, created_at')
      .eq('id', dependencyId)
      .eq('project_id', projectId)
      .maybeSingle();

    if (error) {
      throw new DatabaseError(`Failed to load dependency: ${error.message}`);
    }

    return data ? mapDependencyRow(data as DependencyRow) : null;
  }

  async create(
    auth: AuthContext,
    projectId: string,
    input: CreateDependencyInput
  ): Promise<DependencyEdgeDTO> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('dependencies')
      .insert({
        project_id: projectId,
        source_module_id: input.sourceModuleId,
        target_module_id: input.targetModuleId,
      })
      .select('id, project_id, source_module_id, target_module_id, created_at')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new ConflictError('This dependency edge already exists.');
      }
      throw new DatabaseError(`Failed to create dependency: ${error.message}`);
    }

    return mapDependencyRow(data as DependencyRow);
  }

  async createMany(
    auth: AuthContext,
    projectId: string,
    inputs: CreateDependencyInput[]
  ): Promise<DependencyEdgeDTO[]> {
    if (inputs.length === 0) {
      return [];
    }

    const supabase = createSupabaseUserClient(auth.accessToken);
    const rows = inputs.map((input) => ({
      project_id: projectId,
      source_module_id: input.sourceModuleId,
      target_module_id: input.targetModuleId,
    }));

    const { data, error } = await supabase
      .from('dependencies')
      .insert(rows)
      .select('id, project_id, source_module_id, target_module_id, created_at');

    if (error) {
      if (error.code === '23505') {
        throw new ConflictError('One or more dependency edges already exist.');
      }
      throw new DatabaseError(`Failed to create dependencies: ${error.message}`);
    }

    return ((data ?? []) as DependencyRow[]).map(mapDependencyRow);
  }

  async delete(auth: AuthContext, projectId: string, dependencyId: string): Promise<boolean> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('dependencies')
      .delete()
      .eq('id', dependencyId)
      .eq('project_id', projectId)
      .select('id');

    if (error) {
      throw new DatabaseError(`Failed to delete dependency: ${error.message}`);
    }

    return Array.isArray(data) && data.length > 0;
  }
}
