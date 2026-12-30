import { useEffect, useState, type FormEvent } from 'react';
import { Link2, Plus, Trash2 } from 'lucide-react';
import type { DependencyEdgeDTO, ModuleDTO } from '../../types';

interface ModuleInspectorPanelProps {
  modules: ModuleDTO[];
  dependencies: DependencyEdgeDTO[];
  selectedModule: ModuleDTO | null;
  selectedEdge: DependencyEdgeDTO | null;
  busy: boolean;
  onCreateModule: (input: { name: string; description: string; duration: number }) => Promise<void>;
  onUpdateModule: (
    moduleId: string,
    input: { name: string; description: string; duration: number }
  ) => Promise<void>;
  onDeleteModule: (moduleId: string) => Promise<void>;
  onCreateDependency: (sourceModuleId: string, targetModuleId: string) => Promise<void>;
  onDeleteDependency: (dependencyId: string) => Promise<void>;
  onInspectImpact: (moduleId: string) => void;
}

export function ModuleInspectorPanel({
  modules,
  dependencies,
  selectedModule,
  selectedEdge,
  busy,
  onCreateModule,
  onUpdateModule,
  onDeleteModule,
  onCreateDependency,
  onDeleteDependency,
  onInspectImpact,
}: ModuleInspectorPanelProps) {
  // Add module state
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDuration, setNewDuration] = useState('3');

  // Edit selected module state
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDuration, setEditDuration] = useState('1');

  // Manual dependency connection form
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');

  useEffect(() => {
    if (selectedModule) {
      setEditName(selectedModule.name);
      setEditDescription(selectedModule.description);
      setEditDuration(String(selectedModule.duration));
    }
  }, [selectedModule]);

  useEffect(() => {
    if (modules.length >= 2) {
      if (!sourceId || !modules.some((m) => m.id === sourceId)) {
        setSourceId(modules[0].id);
      }
      if (!targetId || !modules.some((m) => m.id === targetId)) {
        setTargetId(modules[1].id);
      }
    } else {
      setSourceId('');
      setTargetId('');
    }
  }, [modules, sourceId, targetId]);

  const moduleNameById = new Map(modules.map((m) => [m.id, m.name]));

  const handleAddModule = async (e: FormEvent) => {
    e.preventDefault();
    const parsedDuration = Number(newDuration);
    if (!newName.trim() || Number.isNaN(parsedDuration) || parsedDuration < 0) {
      return;
    }
    await onCreateModule({
      name: newName.trim(),
      description: newDescription.trim(),
      duration: parsedDuration,
    });
    setNewName('');
    setNewDescription('');
    setNewDuration('3');
  };

  const handleSaveSelected = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedModule) return;
    const parsedDuration = Number(editDuration);
    if (!editName.trim() || Number.isNaN(parsedDuration) || parsedDuration < 0) {
      return;
    }
    await onUpdateModule(selectedModule.id, {
      name: editName.trim(),
      description: editDescription.trim(),
      duration: parsedDuration,
    });
  };

  const handleAddEdge = async (e: FormEvent) => {
    e.preventDefault();
    if (!sourceId || !targetId) return;
    await onCreateDependency(sourceId, targetId);
  };

  return (
    <aside className="space-y-4">
      {selectedModule && (
        <section className="surface-card rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Selected Module
            </h2>
            <button
              type="button"
              disabled={busy}
              onClick={() => onInspectImpact(selectedModule.id)}
              className="text-xs font-medium text-brand-700 dark:text-brand-400 hover:underline"
            >
              Analyze impact
            </button>
          </div>

          <form onSubmit={handleSaveSelected} className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="edit-mod-name"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Name
              </label>
              <input
                id="edit-mod-name"
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-9 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="edit-mod-desc"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Description
              </label>
              <input
                id="edit-mod-desc"
                type="text"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full h-9 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="edit-mod-dur"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Estimated duration (seconds)
              </label>
              <input
                id="edit-mod-dur"
                type="number"
                min="0"
                step="0.5"
                required
                value={editDuration}
                onChange={(e) => setEditDuration(e.target.value)}
                className="w-full h-9 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono text-[var(--text-primary)]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 h-9 rounded bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 disabled:opacity-60"
              >
                Save changes
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDeleteModule(selectedModule.id)}
                className="inline-flex items-center justify-center h-9 px-3 rounded border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium"
                aria-label="Delete module"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          <div className="pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] space-y-0.5">
            <div>Created: {new Date(selectedModule.createdAt).toLocaleString()}</div>
            <div>Updated: {new Date(selectedModule.updatedAt).toLocaleString()}</div>
          </div>
        </section>
      )}

      {selectedEdge && (
        <section className="surface-card rounded-lg p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Selected Dependency Edge
          </h2>
          <p className="text-xs font-mono text-[var(--text-primary)]">
            {moduleNameById.get(selectedEdge.sourceModuleId) ?? selectedEdge.sourceModuleId} →{' '}
            {moduleNameById.get(selectedEdge.targetModuleId) ?? selectedEdge.targetModuleId}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {moduleNameById.get(selectedEdge.targetModuleId) ?? 'Target'} depends on{' '}
            {moduleNameById.get(selectedEdge.sourceModuleId) ?? 'Source'}.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDeleteDependency(selectedEdge.id)}
            className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove dependency edge
          </button>
        </section>
      )}

      <section className="surface-card rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Add Module</h2>
        <form onSubmit={handleAddModule} className="space-y-2.5">
          <input
            type="text"
            required
            placeholder="Module name (e.g. auth-service)"
            aria-label="New module name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full h-9 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
          />
          <input
            type="text"
            placeholder="Short description (optional)"
            aria-label="New module description"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            className="w-full h-9 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
          />
          <div className="flex items-center gap-2">
            <label
              htmlFor="new-mod-duration"
              className="text-xs text-[var(--text-secondary)] shrink-0"
            >
              Duration (s):
            </label>
            <input
              id="new-mod-duration"
              type="number"
              min="0"
              step="0.5"
              required
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              className="w-full h-9 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono text-[var(--text-primary)]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            Add module
          </button>
        </form>
      </section>

      {modules.length >= 2 && (
        <section className="surface-card rounded-lg p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Connect Dependency
          </h2>
          <form onSubmit={handleAddEdge} className="space-y-2.5">
            <div className="space-y-1">
              <label
                htmlFor="dep-source"
                className="block text-xs text-[var(--text-secondary)]"
              >
                Prerequisite (A)
              </label>
              <select
                id="dep-source"
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="w-full h-9 px-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label
                htmlFor="dep-target"
                className="block text-xs text-[var(--text-secondary)]"
              >
                Dependent (B)
              </label>
              <select
                id="dep-target"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full h-9 px-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={busy || !sourceId || !targetId}
              className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-xs font-medium text-[var(--text-primary)] hover:bg-brand-100 dark:hover:bg-brand-900/50"
            >
              <Link2 className="h-3.5 w-3.5" />
              Create A → B edge
            </button>
          </form>
        </section>
      )}

      {dependencies.length > 0 && (
        <section className="surface-card rounded-lg p-4 space-y-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Dependencies ({dependencies.length})
          </h2>
          <ul className="max-h-48 overflow-y-auto divide-y divide-[var(--border-subtle)] text-xs">
            {dependencies.map((edge) => (
              <li key={edge.id} className="py-1.5 flex items-center justify-between gap-2">
                <span className="font-mono truncate text-[var(--text-primary)]">
                  {moduleNameById.get(edge.sourceModuleId) ?? edge.sourceModuleId} →{' '}
                  {moduleNameById.get(edge.targetModuleId) ?? edge.targetModuleId}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDeleteDependency(edge.id)}
                  aria-label="Delete dependency"
                  className="text-[var(--text-secondary)] hover:text-red-600 dark:hover:text-red-400 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}
