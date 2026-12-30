import { DependencyGraph } from '../graph/DependencyGraph.js';
import { Module } from '../models/Module.js';

export function makeModule(
  id: string,
  duration = 1,
  name = id,
  projectId = 'test-project'
): Module {
  return new Module({
    id,
    projectId,
    name,
    duration,
  });
}

export function buildGraph(
  moduleSpecs: Array<{ id: string; duration?: number; name?: string }>,
  edges: Array<[string, string]> = [],
  projectId = 'test-project'
): DependencyGraph {
  const graph = new DependencyGraph(projectId);
  for (const spec of moduleSpecs) {
    graph.addModule(makeModule(spec.id, spec.duration ?? 1, spec.name ?? spec.id, projectId));
  }
  for (const [source, target] of edges) {
    graph.addDependency(source, target);
  }
  return graph;
}
