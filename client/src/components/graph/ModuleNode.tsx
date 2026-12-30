import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { ModuleDTO, ModuleStatus } from '../../types';

export type ModuleHighlightState =
  | 'default'
  | 'selected'
  | 'cyclic'
  | 'critical'
  | 'non-critical'
  | 'impact-source'
  | 'impact-direct'
  | 'impact-indirect'
  | 'sim-pending'
  | 'sim-ready'
  | 'sim-building'
  | 'sim-success'
  | 'sim-failed'
  | 'sim-blocked';

export interface ModuleNodeData extends Record<string, unknown> {
  module: ModuleDTO;
  highlight: ModuleHighlightState;
  simulationStatus?: ModuleStatus;
  inDegree: number;
  outDegree: number;
}

export type ModuleFlowNode = Node<ModuleNodeData, 'moduleNode'>;

const HIGHLIGHT_STYLES: Record<ModuleHighlightState, string> = {
  default:
    'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-brand-500/60',
  selected:
    'border-brand-600 dark:border-brand-400 bg-[var(--bg-surface)] ring-2 ring-brand-500/30',
  cyclic:
    'border-red-600 dark:border-red-500 bg-red-50/70 dark:bg-red-950/40 ring-2 ring-red-500/25',
  critical:
    'border-brand-600 dark:border-brand-400 bg-brand-50/70 dark:bg-brand-950/50 ring-2 ring-brand-500/30',
  'non-critical': 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-75',
  'impact-source':
    'border-brand-600 dark:border-brand-400 bg-brand-50/80 dark:bg-brand-950/50 ring-2 ring-brand-500/40',
  'impact-direct':
    'border-amber-600 dark:border-amber-400 bg-amber-50/80 dark:bg-amber-950/40 ring-2 ring-amber-500/25',
  'impact-indirect':
    'border-orange-500/70 dark:border-orange-400/70 bg-orange-50/60 dark:bg-orange-950/30',
  'sim-pending': 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-85',
  'sim-ready':
    'border-sky-500/70 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/20',
  'sim-building':
    'border-amber-500 bg-amber-50/80 dark:bg-amber-950/50 ring-2 ring-amber-500/35',
  'sim-success':
    'border-emerald-600 dark:border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/50 ring-2 ring-emerald-500/30',
  'sim-failed':
    'border-red-600 dark:border-red-500 bg-red-50/80 dark:bg-red-950/50 ring-2 ring-red-500/35',
  'sim-blocked':
    'border-rose-400/70 bg-rose-50/60 dark:bg-rose-950/30 opacity-80',
};

export function ModuleNode({ data, selected }: NodeProps<ModuleFlowNode>) {
  const { module, highlight, simulationStatus, inDegree, outDegree } = data;
  const effectiveHighlight = selected && highlight === 'default' ? 'selected' : highlight;

  return (
    <div
      className={`min-w-[185px] max-w-[230px] rounded-md border px-3 py-2.5 shadow-sm transition-all duration-150 ${HIGHLIGHT_STYLES[effectiveHighlight]}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        title="Incoming prerequisite"
        className="!w-2.5 !h-2.5 !bg-brand-600 dark:!bg-brand-400 !border-2 !border-[var(--bg-surface)]"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {module.name}
          </div>
          {module.description && (
            <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
              {module.description}
            </div>
          )}
        </div>
        <span className="shrink-0 font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-surface-muted)] text-[var(--text-primary)]">
          {module.duration}s
        </span>
      </div>

      <div className="mt-2 pt-1.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-secondary)] font-mono">
        <span>in:{inDegree}</span>
        {simulationStatus ? (
          <span className="uppercase font-semibold text-[10px] text-[var(--text-primary)]">
            {simulationStatus}
          </span>
        ) : (
          <span>out:{outDegree}</span>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        title="Outgoing dependent"
        className="!w-2.5 !h-2.5 !bg-brand-600 dark:!bg-brand-400 !border-2 !border-[var(--bg-surface)]"
      />
    </div>
  );
}
