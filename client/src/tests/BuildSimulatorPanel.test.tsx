import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BuildSimulatorPanel } from '../components/simulator/BuildSimulatorPanel';
import {
  advanceSimulationStep,
  createInitialSimulationState,
  toSimulationSnapshot,
} from '../utils/simulationController';
import type { BuildOrderAnalysisDTO, DependencyEdgeDTO, ModuleDTO } from '../types';

const modules: ModuleDTO[] = [
  {
    id: 'm-core',
    projectId: 'p1',
    name: 'core',
    description: '',
    duration: 2,
    status: 'pending',
    position: { x: 0, y: 0 },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'm-api',
    projectId: 'p1',
    name: 'api',
    description: '',
    duration: 4,
    status: 'pending',
    position: { x: 200, y: 0 },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'm-solo',
    projectId: 'p1',
    name: 'solo-worker',
    description: '',
    duration: 3,
    status: 'pending',
    position: { x: 0, y: 150 },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

const dependencies: DependencyEdgeDTO[] = [
  {
    id: 'e1',
    projectId: 'p1',
    sourceModuleId: 'm-core',
    targetModuleId: 'm-api',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const buildOrder: BuildOrderAnalysisDTO = {
  topologicalOrder: {
    isValidDag: true,
    order: ['m-core', 'm-solo', 'm-api'],
    batches: [['m-core', 'm-solo'], ['m-api']],
    unprocessedModuleIds: [],
    steps: [],
    reasoning: [],
  },
  buildPlan: {
    canExecute: true,
    blockedReason: null,
    executionOrder: ['m-core', 'm-solo', 'm-api'],
    batches: [
      {
        batchIndex: 0,
        moduleIds: ['m-core', 'm-solo'],
        moduleNames: ['core', 'solo-worker'],
        estimatedBatchDuration: 3,
      },
      {
        batchIndex: 1,
        moduleIds: ['m-api'],
        moduleNames: ['api'],
        estimatedBatchDuration: 4,
      },
    ],
    totalSequentialDuration: 9,
    totalParallelDuration: 7,
    reasoning: [],
  },
};

function SimulatorHarness() {
  const [state, setState] = useState(() => createInitialSimulationState(modules));
  const [failures, setFailures] = useState<string[]>([]);

  const step = () => {
    setState((prev) => {
      const next = advanceSimulationStep(
        prev,
        modules,
        dependencies,
        buildOrder.buildPlan,
        new Set(failures)
      );
      return next.status === 'running' ? { ...next, status: 'paused' } : next;
    });
  };

  return (
    <BuildSimulatorPanel
      modules={modules}
      buildOrder={buildOrder}
      snapshot={toSimulationSnapshot(state, buildOrder.buildPlan)}
      injectedFailureIds={failures}
      speedMs={550}
      history={[]}
      saving={false}
      onToggleInjectedFailure={(id) =>
        setFailures((prev) =>
          prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        )
      }
      onStart={step}
      onPause={vi.fn()}
      onResume={step}
      onStep={step}
      onReset={() => setState(createInitialSimulationState(modules))}
      onChangeSpeed={vi.fn()}
      onSaveRun={vi.fn()}
      onViewInEditor={vi.fn()}
    />
  );
}

describe('BuildSimulatorPanel', () => {
  it('communicates simulator scope and steps through failure propagation', async () => {
    const user = userEvent.setup();
    render(<SimulatorHarness />);

    expect(
      screen.getByText(/not a real compiler or ci\/cd runner/i)
    ).toBeInTheDocument();

    // Inject failure into the first module ('core')
    const injectButtons = screen.getAllByRole('button', { name: /inject failure/i });
    await user.click(injectButtons[0]);
    expect(screen.getByRole('button', { name: /will fail/i })).toBeInTheDocument();

    // Step 1: ready, Step 2: building, Step 3: resolve batch 1 (core fails, solo-worker succeeds, api blocked)
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));

    expect(screen.getByText('State: failed')).toBeInTheDocument();
    expect(screen.getByText('failed')).toBeInTheDocument();
    expect(screen.getByText('blocked')).toBeInTheDocument();
    expect(screen.getByText('success')).toBeInTheDocument();
    expect(screen.getByText(/Blocked "api" because upstream "core" failed/i)).toBeInTheDocument();

    // Reset restores idle state
    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(screen.getByText('State: idle')).toBeInTheDocument();
  });
});
