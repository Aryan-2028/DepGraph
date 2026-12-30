import { AppShell } from '../components/common/AppShell';

export function PrivacyPage() {
  return (
    <AppShell>
      <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2 border-b border-[var(--border-subtle)] pb-4">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Privacy Policy</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            How DepGraph stores and protects account and dependency graph data.
          </p>
        </div>

        <section className="space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            1. Authentication & Credentials
          </h2>
          <p>
            User authentication, password hashing, and session tokens are managed by Supabase Auth.
            DepGraph never stores plaintext passwords or password hashes in custom application tables.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            2. Graph & Project Data
          </h2>
          <p>
            Projects, modules, dependency edges, and simulation records are stored in PostgreSQL
            with Row Level Security (RLS) enabled so each authenticated user can access only their
            own data.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            3. Account Deletion
          </h2>
          <p>
            Deleting a project removes its associated modules, dependency edges, and simulation logs
            via cascading foreign key constraints.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
