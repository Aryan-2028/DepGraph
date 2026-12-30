import type { ModuleStatus, SimulationResultDTO, SimulationStatus } from '@depgraph/shared';
import { createSupabaseUserClient } from '../config/supabase.js';
import type {
  AuthContext,
  CreateSimulationRecordInput,
  ISimulationRepository,
} from '../interfaces/IRepositories.js';
import { DatabaseError } from '../models/ApiErrors.js';

interface SimulationResultsJson {
  totalModules?: number;
  succeededModuleIds?: string[];
  failedModuleIds?: string[];
  blockedModuleIds?: string[];
  injectedFailureModuleIds?: string[];
  elapsedSimulatedDuration?: number;
  moduleStates?: Record<string, ModuleStatus>;
  events?: SimulationResultDTO['events'];
}

interface SimulationRow {
  id: string;
  project_id: string;
  status: SimulationStatus;
  started_at: string | null;
  completed_at: string | null;
  results: SimulationResultsJson;
  created_at: string;
}

function mapSimulationRow(row: SimulationRow): SimulationResultDTO {
  const results = row.results ?? {};
  return {
    id: row.id,
    projectId: row.project_id,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    totalModules: results.totalModules ?? 0,
    succeededModuleIds: results.succeededModuleIds ?? [],
    failedModuleIds: results.failedModuleIds ?? [],
    blockedModuleIds: results.blockedModuleIds ?? [],
    injectedFailureModuleIds: results.injectedFailureModuleIds ?? [],
    elapsedSimulatedDuration: results.elapsedSimulatedDuration ?? 0,
    moduleStates: results.moduleStates ?? {},
    events: results.events ?? [],
    createdAt: row.created_at,
  };
}

export class SupabaseSimulationRepository implements ISimulationRepository {
  async listByProject(auth: AuthContext, projectId: string): Promise<SimulationResultDTO[]> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('simulations')
      .select('id, project_id, status, started_at, completed_at, results, created_at')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new DatabaseError(`Failed to load simulations: ${error.message}`);
    }

    return ((data ?? []) as SimulationRow[]).map(mapSimulationRow);
  }

  async findById(
    auth: AuthContext,
    projectId: string,
    simulationId: string
  ): Promise<SimulationResultDTO | null> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('simulations')
      .select('id, project_id, status, started_at, completed_at, results, created_at')
      .eq('id', simulationId)
      .eq('project_id', projectId)
      .maybeSingle();

    if (error) {
      throw new DatabaseError(`Failed to load simulation: ${error.message}`);
    }

    return data ? mapSimulationRow(data as SimulationRow) : null;
  }

  async create(
    auth: AuthContext,
    input: CreateSimulationRecordInput
  ): Promise<SimulationResultDTO> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('simulations')
      .insert({
        project_id: input.projectId,
        status: input.status,
        started_at: input.startedAt,
        completed_at: input.completedAt,
        results: input.results,
      })
      .select('id, project_id, status, started_at, completed_at, results, created_at')
      .single();

    if (error || !data) {
      throw new DatabaseError(
        `Failed to save simulation: ${error?.message ?? 'Unknown error'}`
      );
    }

    return mapSimulationRow(data as SimulationRow);
  }
}
