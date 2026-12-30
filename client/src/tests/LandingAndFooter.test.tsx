import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import { LandingPage } from '../pages/LandingPage';
import { NotFoundPage } from '../pages/NotFoundPage';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    session: null,
    loading: false,
    isConfigured: true,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    requestPasswordReset: vi.fn(),
    updatePassword: vi.fn(),
  }),
}));

describe('LandingPage, Footer, and NotFoundPage', () => {
  it('renders Meet the Developer section with verified profile details and links', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText('Aryan Mahendru')).toBeInTheDocument();
    expect(screen.getByText('Electrical Engineering Student')).toBeInTheDocument();
    expect(screen.getByText('Punjab Engineering College, Chandigarh')).toBeInTheDocument();

    const githubLink = screen.getByRole('link', { name: /github profile/i });
    expect(githubLink).toHaveAttribute('href', 'https://github.com/Aryan-2028/');
    expect(githubLink).toHaveAttribute('rel', 'noopener noreferrer');

    const linkedinLink = screen.getByRole('link', { name: /linkedin profile/i });
    expect(linkedinLink).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/aryan-mahendru-324433215'
    );
    expect(linkedinLink).toHaveAttribute('rel', 'noopener noreferrer');

    // Footer links
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute(
      'href',
      '/privacy'
    );
    expect(screen.getByRole('link', { name: /terms & conditions/i })).toHaveAttribute(
      'href',
      '/terms'
    );
    expect(screen.getByRole('link', { name: /github repository/i })).toHaveAttribute(
      'href',
      'https://github.com/Aryan-2028/DepGraph'
    );
  });

  it('renders custom 404 page with home navigation', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <NotFoundPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText('Error 404')).toBeInTheDocument();
    expect(screen.getByText('Route not found in graph')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /return home/i })).toHaveAttribute('href', '/');
  });
});
