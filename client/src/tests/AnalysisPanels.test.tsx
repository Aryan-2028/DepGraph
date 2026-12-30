import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BuildOrderPanel } from '../components/analysis/BuildOrderPanel';
import { CriticalPathPanel } from '../components/analysis/CriticalPathPanel';
import { CycleAnalysisPanel } from '../components/analysis/CycleAnalysisPanel';
import type {
  BuildOrderAnalysisDTO,
  CriticalPathResult,
  CycleDetectionResult,
  ModuleDTO,
} from '../types';

const sampleModules: ModuleDTO[] = [
  {
    id: 'm1',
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
    id: 'm2',
    projectId: 'p1',
    name: 'api',
    description: '',
    duration: 5,
    status: 'pending',
    position: { x: 200, y: 0 },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

describe('Analysis Panels', () => {
  it('renders build order batches and durations', () => {
    const analysis: BuildOrderAnalysisDTO = {
      topologicalOrder: {
        isValidDag: true,
        order: ['m1', 'm2'],
        batches: [['m1'], ['m2']],
        unprocessedModuleIds: [],
        steps: [],
        reasoning: ['Batch 1: [core] had in-degree 0 and unlocked [api].'],
      },
      buildPlan: {
        canExecute: true,
        blockedReason: null,
        executionOrder: ['m1', 'm2'],
        batches: [
          {
            batchIndex: 0,
            moduleIds: ['m1'],
            moduleNames: ['core'],
            estimatedBatchDuration: 2,
          },
          {
            batchIndex: 1,
            moduleIds: ['m2'],
            moduleNames: ['api'],
            estimatedBatchDuration: 5,
          },
        ],
        totalSequentialDuration: 7,
        totalParallelDuration: 7,
        reasoning: ['Batch 1: [core] had in-degree 0 and unlocked [api].'],
      },
    };

    render(<BuildOrderPanel analysis={analysis} modules={sampleModules} loading={false} />);
    expect(screen.getByText('Valid Directed Acyclic Graph')).toBeInTheDocument();
    expect(screen.getByText('Batch 1')).toBeInTheDocument();
    expect(screen.getByText('Batch 2')).toBeInTheDocument();
  });

  it('renders cycle diagnostics and highlight trigger when cycles exist', () => {
    const cycles: CycleDetectionResult = {
      hasCycles: true,
      canExecuteBuild: false,
      cyclicComponents: [
        {
          componentIndex: 0,
          moduleIds: ['m1', 'm2'],
          moduleNames: ['core', 'api'],
          edgeIds: ['e1', 'e2'],
          isSelfLoop: false,
          diagnostic: 'Circular dependency among 2 modules: core <-> api.',
        },
      ],
      cyclicNodeIds: ['m1', 'm2'],
      cyclicEdgeIds: ['e1', 'e2'],
      independentModuleIds: [],
      allComponents: [['m1', 'm2']],
      summary: 'Detected 1 circular dependency group(s).',
    };

    render(
      <CycleAnalysisPanel
        cycles={cycles}
        modules={sampleModules}
        loading={false}
        onHighlightCyclesInEditor={vi.fn()}
      />
    );

    expect(screen.getByText('Circular Dependencies Detected')).toBeInTheDocument();
    expect(
      screen.getByText('Circular dependency among 2 modules: core <-> api.')
    ).toBeInTheDocument();
  });

  it('renders critical path table with scheduling assumptions', () => {
    const cp: CriticalPathResult = {
      isValidDag: true,
      blockedReason: null,
      criticalPathModuleIds: ['m1', 'm2'],
      criticalPathModuleNames: ['core', 'api'],
      criticalPathEdgeIds: ['e1'],
      criticalModuleIds: ['m1', 'm2'],
      nonCriticalModuleIds: [],
      totalCriticalDuration: 7,
      earliestCompletionTime: 7,
      assumptions: ['Assumes unlimited parallel execution capacity.'],
      timings: {
        m1: {
          moduleId: 'm1',
          moduleName: 'core',
          duration: 2,
          earliestStart: 0,
          earliestFinish: 2,
          latestStart: 0,
          latestFinish: 2,
          slack: 0,
          isCritical: true,
        },
        m2: {
          moduleId: 'm2',
          moduleName: 'api',
          duration: 5,
          earliestStart: 2,
          earliestFinish: 7,
          latestStart: 2,
          latestFinish: 7,
          slack: 0,
          isCritical: true,
        },
      },
    };

    render(
      <CriticalPathPanel
        criticalPath={cp}
        modules={sampleModules}
        loading={false}
        onHighlightCriticalPathInEditor={vi.fn()}
      />
    );

    expect(screen.getByText('Longest Weighted Dependency Path (7s)')).toBeInTheDocument();
    expect(screen.getAllByText('7s').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('core → api')).toBeInTheDocument();
    expect(screen.getByText('Assumes unlimited parallel execution capacity.')).toBeInTheDocument();
  });
});
