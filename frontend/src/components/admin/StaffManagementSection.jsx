import { useCallback, useEffect, useState } from 'react';
import {
  assignStaffDepartmentRequest,
  createStaffRequest,
  fetchAdminUsersRequest,
  updateStaffRequest,
  updateStaffStatusRequest,
} from '../../api/adminApi';
import { getApiErrorMessage } from '../../api/axios';

const INITIAL_CREATE_FORM = {
  name: '',
  phone: '',
  email: '',
  password: '',
  role: 'doctor',
  departmentId: '',
  specialization: '',
};

function StaffManagementSection({ departments, onDataChanged, onFeedback }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [roleFilter, setRoleFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_CREATE_FORM);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const [editingStaff, setEditingStaff] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    email: '',
    departmentId: '',
    specialization: '',
  });
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const [confirmStatusId, setConfirmStatusId] = useState(null);
  const [busyUserId, setBusyUserId] = useState(null);

  const loadUsers = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      try {
        const params = {};
        const r = overrides.role !== undefined ? overrides.role : roleFilter;
        const d =
          overrides.departmentId !== undefined
            ? overrides.departmentId
            : deptFilter;
        const a =
          overrides.isActive !== undefined ? overrides.isActive : statusFilter;
        const s =
          overrides.search !== undefined ? overrides.search : searchInput;

        if (r) params.role = r;
        if (d) params.departmentId = d;
        if (a) params.isActive = a;
        if (s.trim()) params.search = s.trim();

        const data = await fetchAdminUsersRequest(params);
        setUsers(data.users || []);
      } catch (err) {
        onFeedback({
          type: 'danger',
          message: getApiErrorMessage(err, 'Failed to load user directory.'),
        });
      } finally {
        setLoading(false);
      }
    },
    [roleFilter, deptFilter, statusFilter, searchInput, onFeedback]
  );

  useEffect(() => {
    let isMounted = true;
    async function init() {
      try {
        const data = await fetchAdminUsersRequest({});
        if (isMounted) setUsers(data.users || []);
      } catch (err) {
        if (isMounted) {
          onFeedback({
            type: 'danger',
            message: getApiErrorMessage(err, 'Failed to load users.'),
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    init();
    return () => {
      isMounted = false;
    };
  }, [onFeedback]);

  async function handleCreateSubmit(event) {
    event.preventDefault();
    if (!createForm.name.trim() || !createForm.phone.trim() || !createForm.password) {
      onFeedback({
        type: 'danger',
        message: 'Name, phone number, and password are required.',
      });
      return;
    }

    setSubmittingCreate(true);
    try {
      const payload = {
        name: createForm.name.trim(),
        phone: createForm.phone.trim(),
        password: createForm.password,
        role: createForm.role,
      };
      if (createForm.email.trim()) payload.email = createForm.email.trim();
      if (createForm.departmentId) payload.departmentId = createForm.departmentId;
      if (createForm.role === 'doctor' && createForm.specialization.trim()) {
        payload.specialization = createForm.specialization.trim();
      }

      const res = await createStaffRequest(payload);
      onFeedback({
        type: 'success',
        message: `${res.staff.name} (${res.staff.role}) created successfully.`,
      });
      setCreateForm(INITIAL_CREATE_FORM);
      setShowCreateForm(false);
      await loadUsers();
      await onDataChanged();
    } catch (err) {
      onFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to create staff account.'),
      });
    } finally {
      setSubmittingCreate(false);
    }
  }

  function startEditing(staff) {
    setEditingStaff(staff);
    setEditForm({
      name: staff.name || '',
      phone: staff.phone || '',
      email: staff.email || '',
      departmentId: staff.department?._id || '',
      specialization: staff.specialization || '',
    });
  }

  async function handleEditSubmit(event) {
    event.preventDefault();
    if (!editingStaff) return;

    setSubmittingEdit(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email.trim(),
        departmentId: editForm.departmentId || null,
      };
      if (editingStaff.role === 'doctor') {
        payload.specialization = editForm.specialization.trim();
      }

      const res = await updateStaffRequest(editingStaff._id, payload);
      onFeedback({
        type: 'success',
        message: `Updated ${res.staff.name} successfully.`,
      });
      setEditingStaff(null);
      await loadUsers();
      await onDataChanged();
    } catch (err) {
      onFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to update staff account.'),
      });
    } finally {
      setSubmittingEdit(false);
    }
  }

  async function handleQuickReassign(staffId, departmentId) {
    setBusyUserId(staffId);
    try {
      const res = await assignStaffDepartmentRequest(
        staffId,
        departmentId || null
      );
      onFeedback({
        type: 'success',
        message: `Department assignment updated for ${res.staff.name}.`,
      });
      await loadUsers();
      await onDataChanged();
    } catch (err) {
      onFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to reassign department.'),
      });
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleToggleStatus(staff) {
    setBusyUserId(staff._id);
    try {
      const res = await updateStaffStatusRequest(staff._id, !staff.isActive);
      onFeedback({
        type: 'success',
        message: `${res.staff.name} is now ${
          res.staff.isActive ? 'active' : 'inactive'
        }.`,
      });
      setConfirmStatusId(null);
      await loadUsers();
      await onDataChanged();
    } catch (err) {
      onFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to update staff status.'),
      });
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      {/* Header & Add Staff Toggle */}
      <div className="ql-card p-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
          <div>
            <h5 className="fw-bold mb-1">Staff &amp; User Directory</h5>
            <p className="text-muted small mb-0">
              Create doctors and receptionists, assign departments, and manage
              account status.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ql-primary btn-sm px-3"
            onClick={() => setShowCreateForm((prev) => !prev)}
          >
            <i
              className={`bi ${showCreateForm ? 'bi-x-lg' : 'bi-person-plus'} me-1`}
            />
            {showCreateForm ? 'Close Form' : 'Add Staff Account'}
          </button>
        </div>

        {/* Create Staff Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateSubmit}
            className="mt-4 pt-4 border-top"
            noValidate
          >
            <h6 className="fw-bold mb-3">Create Doctor or Receptionist</h6>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Role <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select form-select-sm"
                  value={createForm.role}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, role: e.target.value }))
                  }
                >
                  <option value="doctor">Doctor</option>
                  <option value="receptionist">Receptionist</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Full Name <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g., Dr. Kavita Rao"
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Phone Number <span className="text-danger">*</span>
                </label>
                <input
                  type="tel"
                  className="form-control form-control-sm"
                  placeholder="10-digit phone"
                  value={createForm.phone}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">Email</label>
                <input
                  type="email"
                  className="form-control form-control-sm"
                  placeholder="staff@hospital.com"
                  value={createForm.email}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, email: e.target.value }))
                  }
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Password <span className="text-danger">*</span>
                </label>
                <input
                  type="password"
                  className="form-control form-control-sm"
                  placeholder="Min 6 characters"
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, password: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Assign Department
                </label>
                <select
                  className="form-select form-select-sm"
                  value={createForm.departmentId}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      departmentId: e.target.value,
                    }))
                  }
                >
                  <option value="">
                    {createForm.role === 'receptionist'
                      ? 'All Departments (Unassigned)'
                      : 'Select Department'}
                  </option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              {createForm.role === 'doctor' && (
                <div className="col-md-4">
                  <label className="form-label small fw-medium">
                    Specialization
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="e.g., Senior Physician"
                    value={createForm.specialization}
                    onChange={(e) =>
                      setCreateForm((p) => ({
                        ...p,
                        specialization: e.target.value,
                      }))
                    }
                  />
                </div>
              )}
            </div>
            <div className="mt-3 d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-light border btn-sm"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-ql-primary btn-sm px-3"
                disabled={submittingCreate}
              >
                {submittingCreate ? 'Creating...' : 'Create Staff Account'}
              </button>
            </div>
          </form>
        )}

        {/* Edit Staff Form */}
        {editingStaff && (
          <form
            onSubmit={handleEditSubmit}
            className="mt-4 pt-4 border-top bg-light rounded-3 p-3"
            noValidate
          >
            <h6 className="fw-bold mb-3">
              Edit {editingStaff.role}: {editingStaff.name}
            </h6>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label small fw-medium">Full Name</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">Phone</label>
                <input
                  type="tel"
                  className="form-control form-control-sm"
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">Email</label>
                <input
                  type="email"
                  className="form-control form-control-sm"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, email: e.target.value }))
                  }
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">Department</label>
                <select
                  className="form-select form-select-sm"
                  value={editForm.departmentId}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, departmentId: e.target.value }))
                  }
                >
                  <option value="">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              {editingStaff.role === 'doctor' && (
                <div className="col-md-4">
                  <label className="form-label small fw-medium">
                    Specialization
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={editForm.specialization}
                    onChange={(e) =>
                      setEditForm((p) => ({
                        ...p,
                        specialization: e.target.value,
                      }))
                    }
                  />
                </div>
              )}
            </div>
            <div className="mt-3 d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-light border btn-sm"
                onClick={() => setEditingStaff(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-ql-primary btn-sm px-3"
                disabled={submittingEdit}
              >
                {submittingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Filters & User Table */}
      <div className="ql-card p-4">
        <div className="row g-2 pb-3 mb-3 border-bottom">
          <div className="col-sm-6 col-md-3">
            <select
              className="form-select form-select-sm"
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                const val = e.target.value;
                setRoleFilter(val);
                loadUsers({ role: val });
              }}
            >
              <option value="">All Roles (Users &amp; Staff)</option>
              <option value="doctor">Doctors</option>
              <option value="receptionist">Receptionists</option>
              <option value="patient">Patients</option>
            </select>
          </div>
          <div className="col-sm-6 col-md-3">
            <select
              className="form-select form-select-sm"
              aria-label="Filter by department"
              value={deptFilter}
              onChange={(e) => {
                const val = e.target.value;
                setDeptFilter(val);
                loadUsers({ departmentId: val });
              }}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-6 col-md-2">
            <select
              className="form-select form-select-sm"
              aria-label="Filter by active status"
              value={statusFilter}
              onChange={(e) => {
                const val = e.target.value;
                setStatusFilter(val);
                loadUsers({ isActive: val });
              }}
            >
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div className="col-sm-6 col-md-4">
            <div className="input-group input-group-sm">
              <input
                type="search"
                className="form-control"
                placeholder="Search name, phone, email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    loadUsers();
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-ql-outline"
                onClick={() => loadUsers()}
              >
                Search
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <div
              className="spinner-border spinner-border-sm text-success me-2"
              role="status"
            />
            <span className="small text-muted">Loading users...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-4 text-muted small">
            No matching users found.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead className="table-light">
                <tr className="small text-muted">
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const isStaff =
                    item.role === 'doctor' || item.role === 'receptionist';
                  const isBusy = busyUserId === item._id;
                  const isConfirming = confirmStatusId === item._id;

                  return (
                    <tr key={item._id}>
                      <td>
                        <div className="fw-semibold text-dark">{item.name}</div>
                        {item.specialization && (
                          <div className="small text-muted">
                            {item.specialization}
                          </div>
                        )}
                      </td>
                      <td className="small">
                        <div>{item.phone}</div>
                        <div className="text-muted">{item.email || '—'}</div>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border text-capitalize">
                          {item.role}
                        </span>
                      </td>
                      <td>
                        {isStaff ? (
                          <select
                            className="form-select form-select-sm"
                            style={{ minWidth: '155px' }}
                            aria-label={`Department for ${item.name}`}
                            value={item.department?._id || ''}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleQuickReassign(item._id, e.target.value)
                            }
                          >
                            {item.role === 'receptionist' && (
                              <option value="">All Departments</option>
                            )}
                            {item.role === 'doctor' && !item.department && (
                              <option value="">Unassigned</option>
                            )}
                            {departments.map((d) => (
                              <option key={d._id} value={d._id}>
                                {d.name} ({d.code})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="small text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill ${
                            item.isActive
                              ? 'bg-success-subtle text-success border border-success-subtle'
                              : 'bg-danger-subtle text-danger border border-danger-subtle'
                          }`}
                        >
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end">
                        {isStaff ? (
                          isConfirming ? (
                            <div className="d-inline-flex align-items-center gap-1">
                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  item.isActive
                                    ? 'btn-danger'
                                    : 'btn-success'
                                }`}
                                disabled={isBusy}
                                onClick={() => handleToggleStatus(item)}
                              >
                                {item.isActive
                                  ? 'Confirm Deactivate'
                                  : 'Confirm Activate'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-light border btn-sm"
                                onClick={() => setConfirmStatusId(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="d-inline-flex gap-1">
                              <button
                                type="button"
                                className="btn btn-ql-outline btn-sm"
                                onClick={() => startEditing(item)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  item.isActive
                                    ? 'btn-outline-danger'
                                    : 'btn-outline-success'
                                }`}
                                onClick={() => setConfirmStatusId(item._id)}
                              >
                                {item.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          )
                        ) : (
                          <span className="small text-muted">Patient</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default StaffManagementSection;
