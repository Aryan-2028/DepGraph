import { isSupabaseConfigured } from './config/env';

/**
 * Stage 1 foundation shell.
 * Full application views, authentication screens, and the React Flow graph editor
 * will be built in Stage 2.
 */
export function App() {
  const supabaseReady = isSupabaseConfigured();

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="max-w-lg w-full rounded-lg border border-brand-200 dark:border-brand-800 bg-white dark:bg-brand-950 p-6 space-y-3">
        <h1 className="text-xl font-semibold text-brand-900 dark:text-brand-100">
          DepGraph — Stage 1 Foundation
        </h1>
        <p className="text-sm text-brand-700 dark:text-brand-300">
          Core graph engine, manual dependency algorithms, PostgreSQL schema, and TypeScript workspace are initialized.
        </p>
        <p className="text-xs text-brand-600 dark:text-brand-400">
          Supabase client configuration: {supabaseReady ? 'Configured' : 'Pending environment variables'}
        </p>
      </section>
    </main>
  );
}

export default App;
