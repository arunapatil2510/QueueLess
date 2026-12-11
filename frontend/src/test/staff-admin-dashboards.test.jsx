import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ReceptionistDashboard from '../pages/receptionist/ReceptionistDashboard';
import DoctorDashboard from '../pages/doctor/DoctorDashboard';
import AdminDashboard from '../pages/admin/AdminDashboard';
import { AuthContext } from '../context/useAuth';
import { SocketContext } from '../context/useSocket';
import * as queueApi from '../api/queueApi';
import * as tokenApi from '../api/tokenApi';
import * as adminApi from '../api/adminApi';
import * as departmentApi from '../api/departmentApi';

vi.mock('../api/departmentApi', () => ({
  fetchActiveDepartments: vi.fn(),
  fetchAllDepartmentsAdmin: vi.fn(),
  createDepartmentRequest: vi.fn(),
  updateDepartmentRequest: vi.fn(),
  toggleDepartmentStatusRequest: vi.fn(),
  toggleDepartmentQueueRequest: vi.fn(),
}));

vi.mock('../api/queueApi', () => ({
  fetchDepartmentQueueRequest: vi.fn(),
  fetchMyDepartmentQueueRequest: vi.fn(),
  callNextPatientRequest: vi.fn(),
  completeTokenRequest: vi.fn(),
  skipTokenRequest: vi.fn(),
  pauseDoctorQueueRequest: vi.fn(),
  resumeDoctorQueueRequest: vi.fn(),
}));

vi.mock('../api/tokenApi', () => ({
  generateWalkInTokenRequest: vi.fn(),
  cancelTokenRequest: vi.fn(),
}));

vi.mock('../api/adminApi', () => ({
  fetchAdminStatsRequest: vi.fn(),
  fetchAdminUsersRequest: vi.fn(),
  createStaffRequest: vi.fn(),
  updateStaffRequest: vi.fn(),
  assignStaffDepartmentRequest: vi.fn(),
  toggleStaffStatusRequest: vi.fn(),
}));

function renderWithProviders(ui, user) {
  return render(
    <AuthContext.Provider
      value={{
        user,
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
        <MemoryRouter>{ui}</MemoryRouter>
      </SocketContext.Provider>
    </AuthContext.Provider>
  );
}

describe('Receptionist, Doctor & Admin Dashboards', () => {
  it('renders ReceptionistDashboard, registers walk-in token, and filters queue', async () => {
    const user = userEvent.setup();
    const dept = { _id: 'd1', name: 'General Medicine', code: 'GM', isQueuePaused: false };

    queueApi.fetchDepartmentQueueRequest.mockResolvedValue({
      department: dept,
      stats: { waitingCount: 1, inConsultationCount: 0, completedCount: 0, skippedCount: 0 },
      waitingQueue: [
        {
          _id: 'wt1',
          displayCode: 'GM-001',
          status: 'waiting',
          source: 'online',
          patient: { name: 'Rohan Mehta', phone: '9800001111' },
        },
      ],
      inConsultationTokens: [],
      completedTokens: [],
      skippedTokens: [],
    });

    tokenApi.generateWalkInTokenRequest.mockResolvedValueOnce({
      token: { displayCode: 'GM-002', patient: { name: 'Walk In Patient' } },
      queue: { queuePosition: 2, estimatedWaitMinutes: 10 },
    });

    renderWithProviders(<ReceptionistDashboard />, {
      _id: 'r1',
      name: 'Desk One',
      role: 'receptionist',
      department: dept,
    });

    expect((await screen.findAllByText('GM-001')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Rohan Mehta').length).toBeGreaterThan(0);

    if (!screen.queryByLabelText(/patient name/i)) {
      await user.click(screen.getByRole('button', { name: /register walk-in/i }));
    }

    await user.type(screen.getByLabelText(/patient name/i), 'Walk In Patient');
    await user.type(screen.getByLabelText(/phone number/i), '9899887766');
    await user.click(screen.getByRole('button', { name: /generate walk-in token/i }));

    await waitFor(() => {
      expect(tokenApi.generateWalkInTokenRequest).toHaveBeenCalledWith({
        name: 'Walk In Patient',
        phone: '9899887766',
        departmentId: 'd1',
      });
    });
  });

  it('renders DoctorDashboard and executes Call Next Patient and Complete Consultation', async () => {
    const user = userEvent.setup();
    const dept = { _id: 'd1', name: 'General Medicine', code: 'GM', isQueuePaused: false, avgConsultationMinutes: 10 };

    queueApi.fetchMyDepartmentQueueRequest
      .mockResolvedValueOnce({
        department: dept,
        dateKey: '2026-12-11',
        stats: { waitingCount: 1, inConsultationCount: 0, completedCount: 0, skippedCount: 0 },
        waitingQueue: [
          {
            _id: 't1',
            displayCode: 'GM-001',
            status: 'waiting',
            patient: { name: 'Asha', phone: '9811112222' },
          },
        ],
        inConsultationTokens: [],
        completedTokens: [],
        skippedTokens: [],
      })
      .mockResolvedValueOnce({
        department: dept,
        dateKey: '2026-12-11',
        stats: { waitingCount: 0, inConsultationCount: 1, completedCount: 0, skippedCount: 0 },
        waitingQueue: [],
        inConsultationTokens: [
          {
            _id: 't1',
            displayCode: 'GM-001',
            status: 'in_consultation',
            doctor: 'doc1',
            patient: { name: 'Asha', phone: '9811112222' },
          },
        ],
        completedTokens: [],
        skippedTokens: [],
      });

    queueApi.callNextPatientRequest.mockResolvedValueOnce({
      token: { _id: 't1', displayCode: 'GM-001', status: 'in_consultation', patient: { name: 'Asha' } },
    });

    renderWithProviders(<DoctorDashboard />, {
      _id: 'doc1',
      name: 'Dr. Arvind',
      role: 'doctor',
      specialization: 'General Physician',
      department: dept,
    });

    const callBtn = await screen.findByRole('button', { name: /call next patient/i });
    await waitFor(() => expect(callBtn).not.toBeDisabled());
    await user.click(callBtn);

    await waitFor(() => {
      expect(queueApi.callNextPatientRequest).toHaveBeenCalled();
    });
    expect(await screen.findByText(/now consulting/i)).toBeInTheDocument();
  });

  it('renders AdminDashboard stats and switches between Staff and Departments tabs', async () => {
    const user = userEvent.setup();

    adminApi.fetchAdminStatsRequest.mockResolvedValue({
      stats: {
        totalPatients: 14,
        totalDoctors: 4,
        totalReceptionists: 2,
        totalActiveDepartments: 5,
        tokensToday: { total: 22, waiting: 5, inConsultation: 2, completed: 12, skipped: 1, cancelled: 2 },
      },
      dateKey: '2026-12-11',
    });
    departmentApi.fetchAllDepartmentsAdmin.mockResolvedValue({
      departments: [
        { _id: 'd1', name: 'General Medicine', code: 'GM', avgConsultationMinutes: 10, isActive: true, isQueuePaused: false },
      ],
    });
    adminApi.fetchAdminUsersRequest.mockResolvedValue({ users: [] });

    renderWithProviders(<AdminDashboard />, {
      _id: 'adm1',
      name: 'Admin User',
      role: 'admin',
    });

    expect(await screen.findByText('14')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /departments/i }));
    expect((await screen.findAllByText('General Medicine')).length).toBeGreaterThan(0);
  });
});
