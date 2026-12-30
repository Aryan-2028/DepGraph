import { randomUUID } from 'node:crypto';
import type { BuildEventDTO, ModuleStatus } from '@depgraph/shared';

export interface BuildEventParams {
  id?: string;
  step: number;
  timestamp?: string;
  elapsedTime: number;
  type: BuildEventDTO['type'];
  moduleId?: string | null;
  moduleName?: string | null;
  previousStatus?: ModuleStatus | null;
  newStatus?: ModuleStatus | null;
  batchIndex?: number | null;
  message: string;
}

/**
 * Immutable event record produced during build simulation execution.
 */
export class BuildEvent {
  public readonly id: string;
  public readonly step: number;
  public readonly timestamp: string;
  public readonly elapsedTime: number;
  public readonly type: BuildEventDTO['type'];
  public readonly moduleId: string | null;
  public readonly moduleName: string | null;
  public readonly previousStatus: ModuleStatus | null;
  public readonly newStatus: ModuleStatus | null;
  public readonly batchIndex: number | null;
  public readonly message: string;

  constructor(params: BuildEventParams) {
    this.id = params.id ?? randomUUID();
    this.step = params.step;
    this.timestamp = params.timestamp ?? new Date().toISOString();
    this.elapsedTime = params.elapsedTime;
    this.type = params.type;
    this.moduleId = params.moduleId ?? null;
    this.moduleName = params.moduleName ?? null;
    this.previousStatus = params.previousStatus ?? null;
    this.newStatus = params.newStatus ?? null;
    this.batchIndex = params.batchIndex ?? null;
    this.message = params.message;
  }

  toJSON(): BuildEventDTO {
    return {
      id: this.id,
      step: this.step,
      timestamp: this.timestamp,
      elapsedTime: this.elapsedTime,
      type: this.type,
      moduleId: this.moduleId,
      moduleName: this.moduleName,
      previousStatus: this.previousStatus,
      newStatus: this.newStatus,
      batchIndex: this.batchIndex,
      message: this.message,
    };
  }
}
