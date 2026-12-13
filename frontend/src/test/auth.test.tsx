import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { authService } from '@/services/auth.service';

vi.mock('@/services/auth.service', () => ({
  authService: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

function renderWithProviders(initialPath = '/login') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/" element={<div>Protected Dashboard</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Authentication UI & Route Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated users from protected routes to /login', async () => {
    vi.mocked(authService.getMe).mockRejectedValue(new Error('Unauthorized'));

    renderWithProviders('/');

    await waitFor(() => {
      expect(screen.getByText('Sign in to TaskFlow')).toBeInTheDocument();
    });
  });

  it('displays server error on failed login and navigates on valid login', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.getMe).mockRejectedValue(new Error('Unauthorized'));
    vi.mocked(authService.login).mockRejectedValueOnce(
      new Error('Invalid email or password'),
    );

    renderWithProviders('/login');

    await waitFor(() => {
      expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Email Address'), 'alex@taskflow.dev');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    });

    vi.mocked(authService.login).mockResolvedValueOnce({
      id: 'u1',
      name: 'Alex Morgan',
      email: 'alex@taskflow.dev',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByText('Protected Dashboard')).toBeInTheDocument();
    });
  });
});

