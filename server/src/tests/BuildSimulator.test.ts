import { describe, expect, it } from 'vitest';
import { CyclicGraphError, ModuleNotFoundError } from '../models/GraphErrors.js';
import {
  BuildSimulator,
  InvalidSimulationTransitionError,
} from '../simulator/BuildSimulator.js';
import { buildGraph } from './testHelpers.js';

describe('BuildSimulator', () => {
  it('blocks initialization on graphs with circular dependencies', () => {
    const cyclic = buildGraph(
      [{ id: 'A' }, { id: 'B' }],
      [
        ['A', 'B'],
        ['B', 'A'],
      ]
    );
    expect(() => new BuildSimulator(cyclic)).toThrow(CyclicGraphError);
  });

  it('rejects unknown module IDs in injected failure configuration', () => {
    const graph = buildGraph([{ id: 'A' }]);
    expect(
      () => new BuildSimulator(graph, { injectedFailureModuleIds: ['missing'] })
    ).toThrow(ModuleNotFoundError);
  });

  it('completes an empty graph immediately on start', () => {
    const sim = new BuildSimulator(buildGraph([]));
    const snap = sim.start();

    expect(snap.status).toBe('completed');
    expect(snap.progressPercent).toBe(100);
    expect(snap.events.map((e) => e.type)).toEqual([
      'simulation_started',
      'simulation_completed',
    ]);
  });

  it('steps through ready -> building -> success and handles pause/resume/reset', () => {
    const graph = buildGraph(
      [
        { id: 'core', duration: 2 },
        { id: 'api', duration: 5 },
      ],
      [['core', 'api']]
    );

    const sim = new BuildSimulator(graph);
    expect(sim.getStatus()).toBe('idle');

    // Step 1: starts simulation + prepares batch 1 (core -> ready)
    let snap = sim.step();
    expect(snap.status).toBe('running');
    expect(snap.moduleStates['core']).toBe('ready');
    expect(snap.moduleStates['api']).toBe('pending');

    // Pause and resume
    snap = sim.pause();
    expect(snap.status).toBe('paused');
    expect(() => sim.pause()).toThrow(InvalidSimulationTransitionError);

    snap = sim.resume();
    expect(snap.status).toBe('running');

    // Step 2: core -> building
    snap = sim.step();
    expect(snap.moduleStates['core']).toBe('building');

    // Step 3: core -> success
    snap = sim.step();
    expect(snap.moduleStates['core']).toBe('success');
    expect(snap.elapsedSimulatedDuration).toBe(2);

    // Run remaining steps for api
    snap = sim.runToCompletion();
    expect(snap.status).toBe('completed');
    expect(snap.succeededModuleIds).toEqual(['core', 'api']);
    expect(snap.elapsedSimulatedDuration).toBe(7);
    expect(snap.progressPercent).toBe(100);

    // Reset returns all states to pending and status to idle
    snap = sim.reset();
    expect(snap.status).toBe('idle');
    expect(snap.moduleStates).toEqual({ core: 'pending', api: 'pending' });
    expect(snap.events).toEqual([]);
    expect(snap.elapsedSimulatedDuration).toBe(0);
  });

  it('propagates blocked state downstream on failure while allowing independent branches to continue', () => {
    // Branch 1 (fails at db): shared(2) -> db(4) -> api(5) -> web(3)
    // Branch 2 (independent):  shared(2) -> docs(3)
    // Branch 3 (rootless):     standalone(4)
    const graph = buildGraph(
      [
        { id: 'shared', duration: 2 },
        { id: 'db', duration: 4 },
        { id: 'api', duration: 5 },
        { id: 'web', duration: 3 },
        { id: 'docs', duration: 3 },
        { id: 'standalone', duration: 4 },
      ],
      [
        ['shared', 'db'],
        ['db', 'api'],
        ['api', 'web'],
        ['shared', 'docs'],
      ]
    );

    const sim = new BuildSimulator(graph, { injectedFailureModuleIds: ['db'] });
    const snap = sim.runToCompletion();

    expect(snap.status).toBe('failed');
    expect(snap.failedModuleIds).toEqual(['db']);
    expect(new Set(snap.blockedModuleIds)).toEqual(new Set(['api', 'web']));
    expect(new Set(snap.succeededModuleIds)).toEqual(
      new Set(['shared', 'standalone', 'docs'])
    );
    expect(snap.progressPercent).toBe(100);

    const blockedEvents = snap.events.filter((e) => e.type === 'module_blocked');
    expect(blockedEvents).toHaveLength(2);
  });
});
