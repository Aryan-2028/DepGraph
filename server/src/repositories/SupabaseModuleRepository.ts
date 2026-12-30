import type {
  CreateModuleInput,
  ModuleDTO,
  ModuleStatus,
  UpdateModuleInput,
} from '@depgraph/shared';
import { createSupabaseUserClient } from '../config/supabase.js';
import type { AuthContext, IModuleRepository } from '../interfaces/IRepositories.js';
import { ConflictError, DatabaseError } from '../models/ApiErrors.js';

interface ModuleRow {
  id: string;
  project_id: string;
  name: string;
  description: string;
  duration: number;
  status: ModuleStatus;
  position_x: number;
  position_y: number;
  created_at: string;
  updated_at: string;
}

function mapModuleRow(row: ModuleRow): ModuleDTO {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    description: row.description,
    duration: Number(row.duration),
    status: row.status,
    position: {
      x: Number(row.position_x),
      y: Number(row.position_y),
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SupabaseModuleRepository implements IModuleRepository {
  async listByProject(auth: AuthContext, projectId: string): Promise<ModuleDTO[]> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('modules')
      .select(
        'id, project_id, name, description, duration, status, position_x, position_y, created_at, updated_at'
      )
      .eq('project_id', projectId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new DatabaseError(`Failed to load modules: ${error.message}`);
    }

    return ((data ?? []) as ModuleRow[]).map(mapModuleRow);
  }

  async findById(
    auth: AuthContext,
    projectId: string,
    moduleId: string
  ): Promise<ModuleDTO | null> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('modules')
      .select(
        'id, project_id, name, description, duration, status, position_x, position_y, created_at, updated_at'
      )
      .eq('id', moduleId)
      .eq('project_id', projectId)
      .maybeSingle();

    if (error) {
      throw new DatabaseError(`Failed to load module: ${error.message}`);
    }

    return data ? mapModuleRow(data as ModuleRow) : null;
  }

  async create(
    auth: AuthContext,
    projectId: string,
    input: CreateModuleInput
  ): Promise<ModuleDTO> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('modules')
      .insert({
        project_id: projectId,
        name: input.name.trim(),
        description: (input.description ?? '').trim(),
        duration: input.duration,
        status: 'pending',
        position_x: input.position?.x ?? 0,
        position_y: input.position?.y ?? 0,
      })
      .select(
        'id, project_id, name, description, duration, status, position_x, position_y, created_at, updated_at'
      )
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new ConflictError(
          `A module named "${input.name.trim()}" already exists in this project.`
        );
      }
      throw new DatabaseError(`Failed to create module: ${error.message}`);
    }

    return mapModuleRow(data as ModuleRow);
  }

  async createMany(
    auth: AuthContext,
    projectId: string,
    inputs: CreateModuleInput[]
  ): Promise<ModuleDTO[]> {
    if (inputs.length === 0) {
      return [];
    }

    const supabase = createSupabaseUserClient(auth.accessToken);
    const rows = inputs.map((input) => ({
      project_id: projectId,
      name: input.name.trim(),
      description: (input.description ?? '').trim(),
      duration: input.duration,
      status: 'pending',
      position_x: input.position?.x ?? 0,
      position_y: input.position?.y ?? 0,
    }));

    const { data, error } = await supabase
      .from('modules')
      .insert(rows)
      .select(
        'id, project_id, name, description, duration, status, position_x, position_y, created_at, updated_at'
      );

    if (error) {
      if (error.code === '23505') {
        throw new ConflictError('One or more module names duplicate existing modules.');
      }
      throw new DatabaseError(`Failed to create modules: ${error.message}`);
    }

    return ((data ?? []) as ModuleRow[]).map(mapModuleRow);
  }

  async update(
    auth: AuthContext,
    projectId: string,
    moduleId: string,
    input: UpdateModuleInput
  ): Promise<ModuleDTO | null> {
    const supabase = createSupabaseUserClient(auth.accessToken);
    const updates: Record<string, unknown> = {};

    if (input.name !== undefined) updates.name = input.name.trim();
    if (input.description !== undefined) updates.description = input.description.trim();
    if (input.duration !== undefined) updates.duration = input.duration;
    if (input.status !== undefined) updates.status = input.status;
    if (input.position !== undefined) {
      updates.position_x = input.position.x;
      updates.position_y = input.position.y;
    }

    const { data, error } = await supabase
      .from('modules')
      .update(updates)
      .eq('id', moduleId)
      .eq('project_id', projectId)
      .select(
        'id, project_id, name, description, duration, status, position_x, position_y, created_at, updated_at'
      )
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        throw new ConflictError(
          `A module named "${input.name?.trim()}" already exists in this project.`
        );
      }
      throw new DatabaseError(`Failed to update module: ${error.message}`);
    }

    return data ? mapModuleRow(data as ModuleRow) : null;
  }

  async delete(auth: AuthContext, projectId: string, moduleId: string): Promise<boolean> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('modules')
      .delete()
      .eq('id', moduleId)
      .eq('project_id', projectId)
      .select('id');

    if (error) {
      throw new DatabaseError(`Failed to delete module: ${error.message}`);
    }

    return Array.isArray(data) && data.length > 0;
  }
}
