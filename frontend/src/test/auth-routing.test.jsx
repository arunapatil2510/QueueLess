import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from '../components/auth/ProtectedRoute';
import { AuthContext } from '../context/useAuth';
import { getDashboardPath } from '../utils/roleRoutes';

function renderWithAuth(ui, authValue, initialEntries = ['/login']) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Frontend Auth, Registration & Role Routing', () => {
  it('validates empty login credentials and routes each role to its dashboard', async () => {
    const user = userEvent.setup();
    const loginMock = vi
      .fn()
      .mockResolvedValueOnce({ id: 'u1', role: 'doctor', name: 'Dr. Test' });

    renderWithAuth(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/doctor" element={<div>Doctor Workspace</div>} />
      </Routes>,
      {
        user: null,
        token: null,
        loading: false,
        isAuthenticated: false,
        login: loginMock,
        registerPatient: vi.fn(),
        logout: vi.fn(),
        getDashboardPath,
      },
      ['/login']
    );

    const submitBtn = screen.getByRole('button', { name: /sign in/i });
    await user.click(submitBtn);
    expect(
      screen.getByText(/please enter your email or phone number and password/i)
    ).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/email or phone/i), '9800000001');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        identifier: '9800000001',
        password: 'Secret123',
      });
      expect(screen.getByText('Doctor Workspace')).toBeInTheDocument();
    });
  });

  it('displays API error message when login fails', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockRejectedValueOnce({
      response: { data: { message: 'Invalid phone/email or password' } },
    });

    renderWithAuth(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      {
        user: null,
        token: null,
        loading: false,
        isAuthenticated: false,
        login: loginMock,
        registerPatient: vi.fn(),
        logout: vi.fn(),
        getDashboardPath,
      },
      ['/login']
    );

    await user.type(screen.getByLabelText(/email or phone/i), '9800000001');
    await user.type(screen.getByLabelText(/^password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText(/invalid phone\/email or password/i)
    ).toBeInTheDocument();
  });

  it('validates patient registration fields and submits valid registration', async () => {
    const user = userEvent.setup();
    const registerMock = vi
      .fn()
      .mockResolvedValueOnce({ id: 'p1', role: 'patient', name: 'Asha' });

    renderWithAuth(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/patient" element={<div>Patient Workspace</div>} />
      </Routes>,
      {
        user: null,
        token: null,
        loading: false,
        isAuthenticated: false,
        login: vi.fn(),
        registerPatient: registerMock,
        logout: vi.fn(),
        getDashboardPath,
      },
      ['/register']
    );

    await user.type(screen.getByLabelText(/full name/i), 'A');
    await user.click(screen.getByRole('button', { name: /register as patient/i }));
    expect(
      screen.getByText(/full name must be at least 2 characters/i)
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/full name/i));
    await user.type(screen.getByLabelText(/full name/i), 'Asha Nair');
    await user.type(screen.getByLabelText(/phone number/i), '9876543210');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Secret123');
    await user.click(screen.getByRole('button', { name: /register as patient/i }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        name: 'Asha Nair',
        phone: '9876543210',
        password: 'Secret123',
      });
      expect(screen.getByText('Patient Workspace')).toBeInTheDocument();
    });
  });

  it('enforces ProtectedRoute and PublicOnlyRoute redirects by role', () => {
    // 1. Unauthenticated user redirected to /login
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<div>Admin Area</div>} />
        </Route>
      </Routes>,
      { user: null, token: null, loading: false, isAuthenticated: false },
      ['/admin']
    );
    expect(screen.getByText('Login Page')).toBeInTheDocument();

    // 2. Wrong role redirected to their own dashboard
    renderWithAuth(
      <Routes>
        <Route path="/patient" element={<div>Patient Area</div>} />
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<div>Admin Area</div>} />
        </Route>
      </Routes>,
      {
        user: { id: 'p1', role: 'patient' },
        token: 'jwt',
        loading: false,
        isAuthenticated: true,
      },
      ['/admin']
    );
    expect(screen.getByText('Patient Area')).toBeInTheDocument();

    // 3. Authenticated user visiting /login redirected by PublicOnlyRoute
    renderWithAuth(
      <Routes>
        <Route path="/receptionist" element={<div>Receptionist Area</div>} />
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<div>Login Page</div>} />
        </Route>
      </Routes>,
      {
        user: { id: 'r1', role: 'receptionist' },
        token: 'jwt',
        loading: false,
        isAuthenticated: true,
      },
      ['/login']
    );
    expect(screen.getByText('Receptionist Area')).toBeInTheDocument();
  });
});
