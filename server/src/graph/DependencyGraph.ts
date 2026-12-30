import { randomUUID } from 'node:crypto';
import type { DependencyEdgeDTO, ModuleDTO, UpdateModuleInput } from '@depgraph/shared';
import type { IReadOnlyDependencyGraph } from '../interfaces/IGraph.js';
import {
  DependencyNotFoundError,
  DuplicateDependencyError,
  DuplicateModuleError,
  ModuleNotFoundError,
  SelfDependencyError,
} from '../models/GraphErrors.js';
import { Module } from '../models/Module.js';

/**
 * Core directed graph structure representing software module dependencies.
 *
 * Edge convention: sourceModuleId -> targetModuleId
 * Meaning: targetModuleId depends on sourceModuleId (prerequisite -> dependent).
 *
 * Internal representations:
 * - modules: Map<string, Module> for O(1) average module lookup.
 * - dependents: Map<string, Set<string>> (outgoing adjacency list).
 * - prerequisites: Map<string, Set<string>> (incoming adjacency list).
 * - edgesById & edgeIdByPair: O(1) edge lookup and uniqueness enforcement.
 */
export class DependencyGraph implements IReadOnlyDependencyGraph {
  public readonly projectId: string;

  private readonly modules = new Map<string, Module>();
  private readonly dependents = new Map<string, Set<string>>();
  private readonly prerequisites = new Map<string, Set<string>>();
  private readonly edgesById = new Map<string, DependencyEdgeDTO>();
  private readonly edgeIdByPair = new Map<string, string>();

  constructor(projectId = 'default-project') {
    this.projectId = projectId;
  }

  /**
   * Adds a new module to the graph and initializes empty adjacency sets.
   * Time complexity: O(1) average.
   */
  addModule(module: Module): void {
    if (this.modules.has(module.id)) {
      throw new DuplicateModuleError(module.id);
    }

    this.modules.set(module.id, module);
    this.dependents.set(module.id, new Set<string>());
    this.prerequisites.set(module.id, new Set<string>());
  }

  /**
   * Updates an existing module's properties in place.
   * Time complexity: O(1) average.
   */
  updateModule(moduleId: string, patch: UpdateModuleInput): Module {
    const existing = this.modules.get(moduleId);
    if (!existing) {
      throw new ModuleNotFoundError(moduleId);
    }
    existing.update(patch);
    return existing;
  }

  /**
   * Removes a module and all incident incoming/outgoing dependency edges.
   * Time complexity: O(deg_in(v) + deg_out(v)) average.
   */
  removeModule(moduleId: string): { removedModule: Module; removedEdges: DependencyEdgeDTO[] } {
    const existing = this.modules.get(moduleId);
    if (!existing) {
      throw new ModuleNotFoundError(moduleId);
    }

    const removedEdges: DependencyEdgeDTO[] = [];

    // Remove incoming edges: prerequisite -> moduleId
    const incoming = Array.from(this.prerequisites.get(moduleId) ?? []);
    for (const prereqId of incoming) {
      removedEdges.push(this.removeDependency(prereqId, moduleId));
    }

    // Remove outgoing edges: moduleId -> dependent
    const outgoing = Array.from(this.dependents.get(moduleId) ?? []);
    for (const depId of outgoing) {
      removedEdges.push(this.removeDependency(moduleId, depId));
    }

    this.dependents.delete(moduleId);
    this.prerequisites.delete(moduleId);
    this.modules.delete(moduleId);

    return { removedModule: existing, removedEdges };
  }

  /**
   * Adds a directed dependency: sourceModuleId -> targetModuleId.
   * Rejects missing endpoints, self-dependencies, and duplicate edges.
   * Time complexity: O(1) average.
   */
  addDependency(
    sourceModuleId: string,
    targetModuleId: string,
    edgeId?: string,
    createdAt?: string
  ): DependencyEdgeDTO {
    if (!this.modules.has(sourceModuleId)) {
      throw new ModuleNotFoundError(sourceModuleId);
    }
    if (!this.modules.has(targetModuleId)) {
      throw new ModuleNotFoundError(targetModuleId);
    }
    if (sourceModuleId === targetModuleId) {
      throw new SelfDependencyError(sourceModuleId);
    }

    const pairKey = DependencyGraph.makePairKey(sourceModuleId, targetModuleId);
    if (this.edgeIdByPair.has(pairKey)) {
      throw new DuplicateDependencyError(sourceModuleId, targetModuleId);
    }

    const edge: DependencyEdgeDTO = {
      id: edgeId ?? randomUUID(),
      projectId: this.projectId,
      sourceModuleId,
      targetModuleId,
      createdAt: createdAt ?? new Date().toISOString(),
    };

    this.edgesById.set(edge.id, edge);
    this.edgeIdByPair.set(pairKey, edge.id);
    this.dependents.get(sourceModuleId)!.add(targetModuleId);
    this.prerequisites.get(targetModuleId)!.add(sourceModuleId);

    return { ...edge };
  }

  /**
   * Removes a directed dependency by its endpoint pair.
   * Time complexity: O(1) average.
   */
  removeDependency(sourceModuleId: string, targetModuleId: string): DependencyEdgeDTO {
    const pairKey = DependencyGraph.makePairKey(sourceModuleId, targetModuleId);
    const edgeId = this.edgeIdByPair.get(pairKey);
    if (!edgeId) {
      throw new DependencyNotFoundError(`${sourceModuleId} -> ${targetModuleId}`);
    }
    return this.removeDependencyById(edgeId);
  }

  /**
   * Removes a directed dependency by its unique edge ID.
   * Time complexity: O(1) average.
   */
  removeDependencyById(edgeId: string): DependencyEdgeDTO {
    const edge = this.edgesById.get(edgeId);
    if (!edge) {
      throw new DependencyNotFoundError(edgeId);
    }

    const pairKey = DependencyGraph.makePairKey(edge.sourceModuleId, edge.targetModuleId);
    this.edgesById.delete(edgeId);
    this.edgeIdByPair.delete(pairKey);
    this.dependents.get(edge.sourceModuleId)?.delete(edge.targetModuleId);
    this.prerequisites.get(edge.targetModuleId)?.delete(edge.sourceModuleId);

    return { ...edge };
  }

  getModule(moduleId: string): Module | undefined {
    return this.modules.get(moduleId);
  }

  hasModule(moduleId: string): boolean {
    return this.modules.has(moduleId);
  }

  getAllModules(): Module[] {
    return Array.from(this.modules.values());
  }

  getModuleCount(): number {
    return this.modules.size;
  }

  getEdgeCount(): number {
    return this.edgesById.size;
  }

  getEdges(): DependencyEdgeDTO[] {
    return Array.from(this.edgesById.values(), (edge) => ({ ...edge }));
  }

  getDependents(moduleId: string): ReadonlySet<string> {
    const set = this.dependents.get(moduleId);
    if (!set) {
      throw new ModuleNotFoundError(moduleId);
    }
    return set;
  }

  getPrerequisites(moduleId: string): ReadonlySet<string> {
    const set = this.prerequisites.get(moduleId);
    if (!set) {
      throw new ModuleNotFoundError(moduleId);
    }
    return set;
  }

  getInDegree(moduleId: string): number {
    return this.getPrerequisites(moduleId).size;
  }

  getOutDegree(moduleId: string): number {
    return this.getDependents(moduleId).size;
  }

  hasDependency(sourceModuleId: string, targetModuleId: string): boolean {
    return this.edgeIdByPair.has(DependencyGraph.makePairKey(sourceModuleId, targetModuleId));
  }

  getEdgeBetween(sourceModuleId: string, targetModuleId: string): DependencyEdgeDTO | undefined {
    const edgeId = this.edgeIdByPair.get(DependencyGraph.makePairKey(sourceModuleId, targetModuleId));
    if (!edgeId) {
      return undefined;
    }
    const edge = this.edgesById.get(edgeId);
    return edge ? { ...edge } : undefined;
  }

  clone(): DependencyGraph {
    const copy = new DependencyGraph(this.projectId);
    for (const mod of this.modules.values()) {
      copy.addModule(mod.clone());
    }
    for (const edge of this.edgesById.values()) {
      copy.addDependency(edge.sourceModuleId, edge.targetModuleId, edge.id, edge.createdAt);
    }
    return copy;
  }

  static fromDTOs(
    projectId: string,
    modules: ModuleDTO[],
    edges: DependencyEdgeDTO[]
  ): DependencyGraph {
    const graph = new DependencyGraph(projectId);
    for (const mod of modules) {
      graph.addModule(Module.fromDTO(mod));
    }
    for (const edge of edges) {
      graph.addDependency(edge.sourceModuleId, edge.targetModuleId, edge.id, edge.createdAt);
    }
    return graph;
  }

  private static makePairKey(sourceModuleId: string, targetModuleId: string): string {
    return `${sourceModuleId}::${targetModuleId}`;
  }
}
