import { ExternalLink, GitFork } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const REPO_URL = 'https://github.com/Aryan-2028/DepGraph';
export const DOCS_URL = 'https://github.com/Aryan-2028/DepGraph#readme';

export function Footer() {
  const { user } = useAuth();

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link
              to={user ? '/dashboard' : '/'}
              className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)] tracking-tight"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-brand-700 text-white">
                <GitFork className="h-4 w-4" />
              </span>
              <span>DepGraph</span>
            </Link>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-xs">
              Dependency Analysis &amp; Intelligent Build Simulation Platform for modeling module
              graphs, topological build waves, circular dependencies, and failure propagation.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Product
            </h3>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              <li>
                <Link to="/" className="hover:text-[var(--text-primary)] transition-colors">
                  Overview
                </Link>
              </li>
              <li>
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  {user ? 'Dashboard' : 'Workspace Sign In'}
                </Link>
              </li>
              <li>
                <Link
                  to={user ? '/settings' : '/register'}
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  {user ? 'Account Settings' : 'Create Account'}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Engineering
            </h3>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              <li>
                <a
                  href={DOCS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
                >
                  Documentation
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
                >
                  GitHub Repository
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <Link
                  to="/#developer"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  Meet the Developer
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Legal
            </h3>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              <li>
                <Link
                  to="/privacy"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span>&copy; 2026 DepGraph. All rights reserved.</span>
          <span>Engineered by Aryan Mahendru</span>
        </div>
      </div>
    </footer>
  );
}
