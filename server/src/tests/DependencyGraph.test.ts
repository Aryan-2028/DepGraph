import { describe, expect, it } from 'vitest';
import { DependencyGraph } from '../graph/DependencyGraph.js';
import {
  DependencyNotFoundError,
  DuplicateDependencyError,
  DuplicateModuleError,
  ModuleNotFoundError,
  SelfDependencyError,
} from '../models/GraphErrors.js';
import { buildGraph, makeModule } from './testHelpers.js';

describe('DependencyGraph', () => {
  it('supports O(1) module lookup and edge queries', () => {
    const graph = buildGraph(
      [{ id: 'A' }, { id: 'B' }, { id: 'C' }],
      [
        ['A', 'B'],
        ['B', 'C'],
      ]
    );

    expect(graph.getModuleCount()).toBe(3);
    expect(graph.getEdgeCount()).toBe(2);
    expect(graph.getModule('A')?.id).toBe('A');
    expect(graph.hasDependency('A', 'B')).toBe(true);
    expect(graph.hasDependency('B', 'A')).toBe(false);
    expect(graph.getInDegree('B')).toBe(1);
    expect(graph.getOutDegree('B')).toBe(1);
    expect(Array.from(graph.getDependents('A'))).toEqual(['B']);
    expect(Array.from(graph.getPrerequisites('C'))).toEqual(['B']);
  });

  it('rejects duplicate modules, duplicate dependencies, self-loops, and missing endpoints', () => {
    const graph = new DependencyGraph('p1');
    graph.addModule(makeModule('A'));
    graph.addModule(makeModule('B'));

    expect(() => graph.addModule(makeModule('A'))).toThrow(DuplicateModuleError);
    expect(() => graph.addDependency('A', 'A')).toThrow(SelfDependencyError);
    expect(() => graph.addDependency('A', 'MISSING')).toThrow(ModuleNotFoundError);
    expect(() => graph.addDependency('MISSING', 'A')).toThrow(ModuleNotFoundError);

    graph.addDependency('A', 'B');
    expect(() => graph.addDependency('A', 'B')).toThrow(DuplicateDependencyError);
  });

  it('cleans up all incident edges when removing a module', () => {
    const graph = buildGraph(
      [{ id: 'A' }, { id: 'B' }, { id: 'C' }],
      [
        ['A', 'B'],
        ['B', 'C'],
      ]
    );

    const { removedModule, removedEdges } = graph.removeModule('B');
    expect(removedModule.id).toBe('B');
    expect(removedEdges).toHaveLength(2);
    expect(graph.getModuleCount()).toBe(2);
    expect(graph.getEdgeCount()).toBe(0);
    expect(graph.getOutDegree('A')).toBe(0);
    expect(graph.getInDegree('C')).toBe(0);
  });

  it('throws DependencyNotFoundError when removing non-existent edges', () => {
    const graph = buildGraph([{ id: 'A' }, { id: 'B' }]);
    expect(() => graph.removeDependency('A', 'B')).toThrow(DependencyNotFoundError);
    expect(() => graph.removeDependencyById('missing-edge')).toThrow(DependencyNotFoundError);
  });
});
