import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { GraphAnalyzer } from '../graph/GraphAnalyzer.js';
import { BuildEvent } from '../models/BuildEvent.js';
import { buildGraph } from './testHelpers.js';

describe('GraphAnalyzer, BuildEvent, and Server Health', () => {
  it('coordinates traversals, cycles, and impact through GraphAnalyzer', () => {
    const analyzer = new GraphAnalyzer();
    const graph = buildGraph(
      [{ id: 'core' }, { id: 'auth' }, { id: 'api' }],
      [
        ['core', 'auth'],
        ['auth', 'api'],
      ]
    );

    expect(analyzer.traverseBfs(graph, 'core').visitedOrder).toEqual(['core', 'auth', 'api']);
    expect(analyzer.traverseDfs(graph, 'core').visitedOrder).toEqual(['core', 'auth', 'api']);
    expect(analyzer.detectCycles(graph).hasCycles).toBe(false);
    expect(analyzer.analyzeImpact(graph, 'core').directDependentIds).toEqual(['auth']);
    expect(analyzer.analyzeImpact(graph, 'core').indirectDependentIds).toEqual(['api']);
  });

  it('constructs immutable BuildEvent records', () => {
    const event = new BuildEvent({
      step: 1,
      elapsedTime: 0,
      type: 'module_ready',
      moduleId: 'core',
      moduleName: 'core',
      previousStatus: 'pending',
      newStatus: 'ready',
      batchIndex: 0,
      message: 'Module core is ready to build.',
    });

    const json = event.toJSON();
    expect(json.step).toBe(1);
    expect(json.type).toBe('module_ready');
    expect(json.newStatus).toBe('ready');
  });

  it('responds with 200 OK on GET /api/health', async () => {
    const app = createApp();
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.service).toBe('depgraph-server');
    expect(response.body.data.status).toBe('ok');
  });
});
