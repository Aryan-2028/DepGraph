import type { ModuleDTO, ModuleStatus, NodePosition, UpdateModuleInput } from '@depgraph/shared';
import { InvalidModuleDataError } from './GraphErrors.js';

const VALID_STATUSES = new Set<ModuleStatus>([
  'pending',
  'ready',
  'building',
  'success',
  'failed',
  'blocked',
]);

export interface ModuleConstructorParams {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  duration: number;
  status?: ModuleStatus;
  position?: NodePosition;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Represents an individual software module in a dependency graph.
 * Encapsulates module state, validates invariants on creation/update,
 * and exposes controlled mutation methods.
 */
export class Module {
  private readonly _id: string;
  private readonly _projectId: string;
  private _name: string;
  private _description: string;
  private _duration: number;
  private _status: ModuleStatus;
  private _position: NodePosition;
  private readonly _createdAt: string;
  private _updatedAt: string;

  constructor(params: ModuleConstructorParams) {
    if (!params.id || !params.id.trim()) {
      throw new InvalidModuleDataError('Module id must be a non-empty string.');
    }
    if (!params.projectId || !params.projectId.trim()) {
      throw new InvalidModuleDataError('Module projectId must be a non-empty string.');
    }

    this._id = params.id.trim();
    this._projectId = params.projectId.trim();
    this._name = Module.validateName(params.name);
    this._description = (params.description ?? '').trim();
    this._duration = Module.validateDuration(params.duration);
    this._status = Module.validateStatus(params.status ?? 'pending');
    this._position = Module.validatePosition(params.position ?? { x: 0, y: 0 });

    const now = new Date().toISOString();
    this._createdAt = params.createdAt ?? now;
    this._updatedAt = params.updatedAt ?? this._createdAt;
  }

  get id(): string {
    return this._id;
  }

  get projectId(): string {
    return this._projectId;
  }

  get name(): string {
    return this._name;
  }

  get description(): string {
    return this._description;
  }

  get duration(): number {
    return this._duration;
  }

  get status(): ModuleStatus {
    return this._status;
  }

  get position(): NodePosition {
    return { ...this._position };
  }

  get createdAt(): string {
    return this._createdAt;
  }

  get updatedAt(): string {
    return this._updatedAt;
  }

  setName(name: string): void {
    this._name = Module.validateName(name);
    this.touch();
  }

  setDescription(description: string): void {
    this._description = description.trim();
    this.touch();
  }

  setDuration(duration: number): void {
    this._duration = Module.validateDuration(duration);
    this.touch();
  }

  setStatus(status: ModuleStatus): void {
    this._status = Module.validateStatus(status);
    this.touch();
  }

  setPosition(position: NodePosition): void {
    this._position = Module.validatePosition(position);
    this.touch();
  }

  /**
   * Validates and applies a partial update atomically so invalid input
   * never leaves the module partially mutated.
   */
  update(patch: UpdateModuleInput): void {
    const nextName = patch.name !== undefined ? Module.validateName(patch.name) : this._name;
    const nextDescription =
      patch.description !== undefined ? patch.description.trim() : this._description;
    const nextDuration =
      patch.duration !== undefined ? Module.validateDuration(patch.duration) : this._duration;
    const nextStatus =
      patch.status !== undefined ? Module.validateStatus(patch.status) : this._status;
    const nextPosition =
      patch.position !== undefined ? Module.validatePosition(patch.position) : this._position;

    this._name = nextName;
    this._description = nextDescription;
    this._duration = nextDuration;
    this._status = nextStatus;
    this._position = nextPosition;
    this.touch();
  }

  clone(): Module {
    return new Module(this.toJSON());
  }

  toJSON(): ModuleDTO {
    return {
      id: this._id,
      projectId: this._projectId,
      name: this._name,
      description: this._description,
      duration: this._duration,
      status: this._status,
      position: { ...this._position },
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
    };
  }

  static fromDTO(dto: ModuleDTO): Module {
    return new Module(dto);
  }

  private touch(): void {
    this._updatedAt = new Date().toISOString();
  }

  private static validateName(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new InvalidModuleDataError('Module name must be a non-empty string.');
    }
    if (trimmed.length > 100) {
      throw new InvalidModuleDataError('Module name cannot exceed 100 characters.');
    }
    return trimmed;
  }

  private static validateDuration(duration: number): number {
    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 0) {
      throw new InvalidModuleDataError('Module duration must be a finite non-negative number.');
    }
    return duration;
  }

  private static validateStatus(status: ModuleStatus): ModuleStatus {
    if (!VALID_STATUSES.has(status)) {
      throw new InvalidModuleDataError(`Invalid module status "${String(status)}".`);
    }
    return status;
  }

  private static validatePosition(position: NodePosition): NodePosition {
    if (
      typeof position.x !== 'number' ||
      !Number.isFinite(position.x) ||
      typeof position.y !== 'number' ||
      !Number.isFinite(position.y)
    ) {
      throw new InvalidModuleDataError('Module position coordinates must be finite numbers.');
    }
    return { x: position.x, y: position.y };
  }
}
