import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { FolderPlus, Layers, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/common/AppShell';
import { StatusBanner } from '../components/common/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { projectApi } from '../services/projectApi';
import type { ProjectSummaryDTO } from '../types';

export function DashboardPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const token = session?.access_token ?? '';

  const [projects, setProjects] = useState<ProjectSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const loadProjects = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const list = await projectApi.listProjects(token);
      setProjects(list);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load your projects.'
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const userProjects = useMemo(() => projects.filter((p) => !p.isSample), [projects]);
  const sampleProjects = useMemo(() => projects.filter((p) => p.isSample), [projects]);

  // Real statistics computed strictly from non-sample user projects
  const userStats = useMemo(() => {
    return userProjects.reduce(
      (acc, proj) => ({
        projectCount: acc.projectCount + 1,
        moduleCount: acc.moduleCount + proj.moduleCount,
        dependencyCount: acc.dependencyCount + proj.dependencyCount,
      }),
      { projectCount: 0, moduleCount: 0, dependencyCount: 0 }
    );
  }, [userProjects]);

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !newName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await projectApi.createProject(token, {
        name: newName.trim(),
        description: newDescription.trim(),
      });
      setNewName('');
      setNewDescription('');
      navigate(`/projects/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create project.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSample = async () => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const created = await projectApi.createSampleProject(token);
      navigate(`/projects/${created.project.id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to provision sample project.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProject = async (projectId: string, name: string) => {
    if (!token) return;
    if (!window.confirm(`Delete project "${name}" and all its modules and dependencies?`)) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await projectApi.deleteProject(token, projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete project.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Dashboard</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Create dependency graphs, run structural analyses, and manage projects.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateSample}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-60 self-start sm:self-auto"
          >
            <Layers className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            Create sample project
          </button>
        </div>

        {error && <StatusBanner variant="error" message={error} />}

        <section aria-label="User workspace statistics" className="grid sm:grid-cols-3 gap-4">
          <div className="surface-card rounded-lg p-4">
            <div className="text-xs text-[var(--text-secondary)]">Your Projects</div>
            <div className="text-2xl font-semibold font-mono text-[var(--text-primary)] mt-1">
              {userStats.projectCount}
            </div>
          </div>
          <div className="surface-card rounded-lg p-4">
            <div className="text-xs text-[var(--text-secondary)]">Your Modules</div>
            <div className="text-2xl font-semibold font-mono text-[var(--text-primary)] mt-1">
              {userStats.moduleCount}
            </div>
          </div>
          <div className="surface-card rounded-lg p-4">
            <div className="text-xs text-[var(--text-secondary)]">Your Dependencies</div>
            <div className="text-2xl font-semibold font-mono text-[var(--text-primary)] mt-1">
              {userStats.dependencyCount}
            </div>
          </div>
        </section>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4 surface-card rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2">
              <FolderPlus className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                New Project
              </h2>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="proj-name"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Project name
                </label>
                <input
                  id="proj-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Payments Platform"
                  className="w-full h-9 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="proj-desc"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Description
                </label>
                <textarea
                  id="proj-desc"
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Optional architecture notes..."
                  className="w-full p-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-9 rounded-md bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60"
              >
                Create project
              </button>
            </form>
          </section>

          <div className="lg:col-span-8 space-y-6">
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Your Projects ({userProjects.length})
              </h2>

              {loading ? (
                <div className="surface-card rounded-lg p-6 text-sm text-[var(--text-secondary)]">
                  Loading projects...
                </div>
              ) : userProjects.length === 0 ? (
                <div className="surface-card rounded-lg p-6 space-y-2">
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    No user projects yet
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Create a blank project on the left to model your own system, or generate the
                    labeled sample graph to inspect topological batches and critical path analysis.
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {userProjects.map((project) => (
                    <article
                      key={project.id}
                      className="surface-card rounded-lg p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/projects/${project.id}`}
                            className="text-sm font-semibold text-[var(--text-primary)] hover:text-brand-700 dark:hover:text-brand-400"
                          >
                            {project.name}
                          </Link>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteProject(project.id, project.name)}
                            aria-label={`Delete ${project.name}`}
                            className="text-[var(--text-secondary)] hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        {project.description && (
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                            {project.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                        <span className="font-mono text-[var(--text-secondary)]">
                          {project.moduleCount} modules · {project.dependencyCount} edges
                        </span>
                        <Link
                          to={`/projects/${project.id}`}
                          className="font-medium text-brand-700 dark:text-brand-400 hover:underline"
                        >
                          Open →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {sampleProjects.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Sample Projects (Excluded from user stats)
                  </h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  {sampleProjects.map((project) => (
                    <article
                      key={project.id}
                      className="surface-muted rounded-lg p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="shrink-0 text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-brand-400/50 bg-brand-100 text-brand-900 dark:bg-brand-900/60 dark:text-brand-200">
                              Sample
                            </span>
                            <Link
                              to={`/projects/${project.id}`}
                              className="text-sm font-semibold text-[var(--text-primary)] truncate hover:text-brand-700 dark:hover:text-brand-400"
                            >
                              {project.name}
                            </Link>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteProject(project.id, project.name)}
                            aria-label={`Delete ${project.name}`}
                            className="text-[var(--text-secondary)] hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        {project.description && (
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                            {project.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                        <span className="font-mono text-[var(--text-secondary)]">
                          {project.moduleCount} modules · {project.dependencyCount} edges
                        </span>
                        <Link
                          to={`/projects/${project.id}`}
                          className="font-medium text-brand-700 dark:text-brand-400 hover:underline"
                        >
                          Explore →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
