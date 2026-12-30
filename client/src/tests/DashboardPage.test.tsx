import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import { DashboardPage } from '../pages/DashboardPage';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', email: 'dev@example.com' },
    session: { access_token: 'mock-jwt' },
    loading: false,
    isConfigured: true,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    requestPasswordReset: vi.fn(),
    updatePassword: vi.fn(),
  }),
}));

vi.mock('../services/projectApi', () => ({
  projectApi: {
    listProjects: vi.fn().mockResolvedValue([
      {
        id: 'proj-user',
        userId: 'u1',
        name: 'Payments Core',
        description: 'Production billing graph',
        isSample: false,
        moduleCount: 3,
        dependencyCount: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'proj-sample',
        userId: 'u1',
        name: 'Sample: Microservice Build Pipeline',
        description: 'Sample graph',
        isSample: true,
        moduleCount: 7,
        dependencyCount: 9,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]),
  },
}));

describe('DashboardPage', () => {
  it('separates sample projects from user projects and excludes sample counts from stats', async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Payments Core')).toBeInTheDocument();
    });

    expect(screen.getByText('Sample: Microservice Build Pipeline')).toBeInTheDocument();
    expect(screen.getByText('Sample')).toBeInTheDocument();

    // User stats reflect only non-sample project: 1 project, 3 modules, 2 edges
    expect(screen.getByText('Your Projects (1)')).toBeInTheDocument();
    expect(screen.getByText('3 modules · 2 edges')).toBeInTheDocument();
    expect(screen.getByText('7 modules · 9 edges')).toBeInTheDocument();
  });
});
