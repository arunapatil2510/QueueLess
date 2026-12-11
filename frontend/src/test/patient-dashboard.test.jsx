import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import PatientDashboard from '../pages/patient/PatientDashboard';
import { AuthContext } from '../context/useAuth';
import { SocketContext } from '../context/useSocket';
import * as departmentApi from '../api/departmentApi';
import * as tokenApi from '../api/tokenApi';

vi.mock('../api/departmentApi', () => ({
  fetchActiveDepartments: vi.fn(),
}));

vi.mock('../api/tokenApi', () => ({
  fetchMyTokensRequest: vi.fn(),
  generateTokenRequest: vi.fn(),
  fetchTokenByIdRequest: vi.fn(),
  cancelTokenRequest: vi.fn(),
}));

function renderPatientDashboard() {
  return render(
    <AuthContext.Provider
      value={{
        user: { _id: 'p1', name: 'Pavitra', phone: '9800000001', role: 'patient' },
        token: 'jwt',
        loading: false,
        isAuthenticated: true,
        logout: vi.fn(),
      }}
    >
      <SocketContext.Provider
        value={{
          socket: null,
          isConnected: false,
          subscribeToDepartment: vi.fn(),
          unsubscribeFromDepartment: vi.fn(),
        }}
      >
        <MemoryRouter>
          <PatientDashboard />
        </MemoryRouter>
      </SocketContext.Provider>
    </AuthContext.Provider>
  );
}

describe('PatientDashboard', () => {
  it('loads departments, books a token, displays queue position, and cancels token', async () => {
    const user = userEvent.setup();

    departmentApi.fetchActiveDepartments.mockResolvedValue({
      departments: [
        {
          _id: 'd1',
          name: 'General Medicine',
          code: 'GM',
          avgConsultationMinutes: 10,
          isQueuePaused: false,
          description: 'Primary care',
        },
      ],
    });

    const bookedToken = {
      _id: 't1',
      displayCode: 'GM-001',
      dateKey: '2026-12-11',
      status: 'waiting',
      queuePosition: 2,
      patientsAhead: 1,
      estimatedWaitMinutes: 10,
      department: { _id: 'd1', name: 'General Medicine', code: 'GM', isQueuePaused: false },
    };

    tokenApi.fetchMyTokensRequest
      .mockResolvedValueOnce({ tokens: [] })
      .mockResolvedValueOnce({ tokens: [bookedToken] })
      .mockResolvedValueOnce({ tokens: [{ ...bookedToken, status: 'cancelled' }] });

    tokenApi.generateTokenRequest.mockResolvedValueOnce({
      token: bookedToken,
    });
    tokenApi.cancelTokenRequest.mockResolvedValueOnce({ success: true });

    renderPatientDashboard();

    expect(
      await screen.findByText(/general medicine/i)
    ).toBeInTheDocument();

    const bookButtons = await screen.findAllByRole('button', { name: /book token/i });
    await user.click(bookButtons[bookButtons.length - 1]);

    await waitFor(() => {
      expect(tokenApi.generateTokenRequest).toHaveBeenCalledWith('d1');
    });

    expect(await screen.findByText('GM-001')).toBeInTheDocument();
    expect(screen.getByText(/pos #2/i)).toBeInTheDocument();

    // Cancel token with confirmation step
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    await user.click(screen.getByRole('button', { name: /confirm cancel/i }));

    await waitFor(() => {
      expect(tokenApi.cancelTokenRequest).toHaveBeenCalledWith('t1');
    });
  });

  it('shows API error feedback when loading departments fails', async () => {
    departmentApi.fetchActiveDepartments.mockRejectedValueOnce({
      response: { data: { message: 'Unable to fetch departments' } },
    });
    tokenApi.fetchMyTokensRequest.mockResolvedValueOnce({ tokens: [] });

    renderPatientDashboard();

    expect(
      await screen.findByText(/unable to fetch departments/i)
    ).toBeInTheDocument();
  });
});
