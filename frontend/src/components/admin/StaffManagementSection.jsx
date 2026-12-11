import { useCallback, useEffect, useState } from 'react';
import {
  assignStaffDepartmentRequest,
  createStaffRequest,
  fetchAdminUsersRequest,
  updateStaffRequest,
  updateStaffStatusRequest,
} from '../../api/adminApi';
import { getApiErrorMessage, resolveMediaUrl } from '../../api/axios';

const INITIAL_CREATE_FORM = {
  name: '',
  phone: '',
  email: '',
  password: '',
  role: 'doctor',
  departmentId: '',
  specialization: '',
  qualification: '',
  experienceYears: '',
  bio: '',
  availability: '',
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
  const [createPhotoFile, setCreatePhotoFile] = useState(null);
  const [createPhotoPreview, setCreatePhotoPreview] = useState('');
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const [editingStaff, setEditingStaff] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    email: '',
    departmentId: '',
    specialization: '',
    qualification: '',
    experienceYears: '',
    bio: '',
    availability: '',
  });
  const [editPhotoFile, setEditPhotoFile] = useState(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const [confirmStatusId, setConfirmStatusId] = useState(null);
  const [busyUserId, setBusyUserId] = useState(null);

  useEffect(() => {
    return () => {
      if (createPhotoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(createPhotoPreview);
      }
    };
  }, [createPhotoPreview]);

  useEffect(() => {
    return () => {
      if (editPhotoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(editPhotoPreview);
      }
    };
  }, [editPhotoPreview]);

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

  function handleCreatePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) {
      setCreatePhotoFile(null);
      setCreatePhotoPreview('');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onFeedback({
        type: 'danger',
        message: 'Please select a JPG, PNG, or WEBP photograph.',
      });
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onFeedback({
        type: 'danger',
        message: 'Profile photograph must be 3 MB or smaller.',
      });
      return;
    }
    setCreatePhotoFile(file);
    setCreatePhotoPreview(URL.createObjectURL(file));
  }

  function handleEditPhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onFeedback({
        type: 'danger',
        message: 'Please select a JPG, PNG, or WEBP photograph.',
      });
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onFeedback({
        type: 'danger',
        message: 'Profile photograph must be 3 MB or smaller.',
      });
      return;
    }
    setEditPhotoFile(file);
    setEditPhotoPreview(URL.createObjectURL(file));
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();
    if (
      !createForm.name.trim() ||
      !createForm.phone.trim() ||
      !createForm.password
    ) {
      onFeedback({
        type: 'danger',
        message: 'Name, phone number, and password are required.',
      });
      return;
    }

    if (createForm.role === 'doctor') {
      if (!createForm.departmentId) {
        onFeedback({
          type: 'danger',
          message: 'Please assign a department for the doctor.',
        });
        return;
      }
      if (!createForm.specialization.trim()) {
        onFeedback({
          type: 'danger',
          message: 'Specialization is required for doctors.',
        });
        return;
      }
      if (!createForm.qualification.trim()) {
        onFeedback({
          type: 'danger',
          message: 'Qualification (e.g., MBBS, MD) is required for doctors.',
        });
        return;
      }
      const exp = Number(createForm.experienceYears);
      if (
        createForm.experienceYears === '' ||
        Number.isNaN(exp) ||
        exp < 0
      ) {
        onFeedback({
          type: 'danger',
          message: 'Years of experience must be a valid non-negative number.',
        });
        return;
      }
      if (!createPhotoFile) {
        onFeedback({
          type: 'danger',
          message: 'Please upload a profile photograph for the doctor.',
        });
        return;
      }
    }

    setSubmittingCreate(true);
    try {
      const formData = new FormData();
      formData.append('name', createForm.name.trim());
      formData.append('phone', createForm.phone.trim());
      formData.append('password', createForm.password);
      formData.append('role', createForm.role);

      if (createForm.email.trim()) {
        formData.append('email', createForm.email.trim());
      }
      if (createForm.departmentId) {
        formData.append('departmentId', createForm.departmentId);
      }

      if (createForm.role === 'doctor') {
        formData.append('specialization', createForm.specialization.trim());
        formData.append('qualification', createForm.qualification.trim());
        formData.append('experienceYears', String(createForm.experienceYears));
        if (createForm.bio.trim()) {
          formData.append('bio', createForm.bio.trim());
        }
        if (createForm.availability.trim()) {
          formData.append('availability', createForm.availability.trim());
        }
        if (createPhotoFile) {
          formData.append('profileImage', createPhotoFile);
        }
      }

      const res = await createStaffRequest(formData);
      onFeedback({
        type: 'success',
        message: `${res.staff.name} (${res.staff.role}) created successfully.`,
      });
      setCreateForm(INITIAL_CREATE_FORM);
      setCreatePhotoFile(null);
      setCreatePhotoPreview('');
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
      qualification: staff.qualification || '',
      experienceYears:
        staff.experienceYears !== undefined ? String(staff.experienceYears) : '0',
      bio: staff.bio || '',
      availability: staff.availability || '',
    });
    setEditPhotoFile(null);
    setEditPhotoPreview(resolveMediaUrl(staff.profileImage));
  }

  async function handleEditSubmit(event) {
    event.preventDefault();
    if (!editingStaff) return;

    if (editingStaff.role === 'doctor') {
      const exp = Number(editForm.experienceYears);
      if (editForm.experienceYears === '' || Number.isNaN(exp) || exp < 0) {
        onFeedback({
          type: 'danger',
          message: 'Years of experience must be a valid non-negative number.',
        });
        return;
      }
    }

    setSubmittingEdit(true);
    try {
      const formData = new FormData();
      formData.append('name', editForm.name.trim());
      formData.append('phone', editForm.phone.trim());
      formData.append('email', editForm.email.trim());
      formData.append('departmentId', editForm.departmentId || '');

      if (editingStaff.role === 'doctor') {
        formData.append('specialization', editForm.specialization.trim());
        formData.append('qualification', editForm.qualification.trim());
        formData.append('experienceYears', String(editForm.experienceYears));
        formData.append('bio', editForm.bio.trim());
        formData.append('availability', editForm.availability.trim());
        if (editPhotoFile) {
          formData.append('profileImage', editPhotoFile);
        }
      }

      const res = await updateStaffRequest(editingStaff._id, formData);
      onFeedback({
        type: 'success',
        message: `Updated ${res.staff.name} successfully.`,
      });
      setEditingStaff(null);
      setEditPhotoFile(null);
      setEditPhotoPreview('');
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

  const isDoctorCreate = createForm.role === 'doctor';

  return (
    <div className="d-flex flex-column gap-4">
      {/* Header & Add Staff Toggle */}
      <div className="ql-card-static p-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
          <div>
            <h5 className="fw-bold mb-1">Staff &amp; User Directory</h5>
            <p className="text-muted small mb-0">
              Create doctors and receptionists, manage doctor profiles, and
              assign departments.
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
            <h6 className="fw-bold mb-3">
              {isDoctorCreate
                ? 'Create Doctor Profile'
                : 'Create Receptionist Account'}
            </h6>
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
                  Department{' '}
                  {isDoctorCreate && <span className="text-danger">*</span>}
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
                    {isDoctorCreate
                      ? 'Select Department'
                      : 'All Departments (Unassigned)'}
                  </option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              {isDoctorCreate && (
                <>
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">
                      Specialization <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g., General Physician"
                      value={createForm.specialization}
                      onChange={(e) =>
                        setCreateForm((p) => ({
                          ...p,
                          specialization: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">
                      Qualification <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g., MBBS, MD"
                      value={createForm.qualification}
                      onChange={(e) =>
                        setCreateForm((p) => ({
                          ...p,
                          qualification: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">
                      Years of Experience <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      className="form-control form-control-sm"
                      placeholder="e.g., 8"
                      value={createForm.experienceYears}
                      onChange={(e) =>
                        setCreateForm((p) => ({
                          ...p,
                          experienceYears: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">
                      Profile Photograph <span className="text-danger">*</span>
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="form-control form-control-sm"
                      onChange={handleCreatePhotoChange}
                      required
                    />
                    <small className="text-muted">
                      JPG, PNG or WEBP (max 3 MB)
                    </small>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">
                      Consultation Days / Availability{' '}
                      <span className="text-muted">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g., Mon–Sat, 9:00 AM – 2:00 PM"
                      value={createForm.availability}
                      onChange={(e) =>
                        setCreateForm((p) => ({
                          ...p,
                          availability: e.target.value,
                        }))
                      }
                    />
                  </div>
                  {createPhotoPreview && (
                    <div className="col-md-12">
                      <div className="d-inline-flex align-items-center gap-3 p-2 rounded-3 bg-light border">
                        <img
                          src={createPhotoPreview}
                          alt="Doctor preview"
                          className="rounded-circle object-fit-cover"
                          style={{ width: '56px', height: '56px' }}
                        />
                        <span className="small text-muted">
                          Photograph Preview
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="col-12">
                    <label className="form-label small fw-medium">
                      Short Professional Bio{' '}
                      <span className="text-muted">(Optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      className="form-control form-control-sm"
                      placeholder="Brief clinical background (max 300 characters)"
                      value={createForm.bio}
                      onChange={(e) =>
                        setCreateForm((p) => ({ ...p, bio: e.target.value }))
                      }
                    />
                  </div>
                </>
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
                <>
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
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">
                      Qualification
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editForm.qualification}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          qualification: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">
                      Years of Experience
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      className="form-control form-control-sm"
                      value={editForm.experienceYears}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          experienceYears: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">
                      Availability
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editForm.availability}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          availability: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">
                      Update Photograph
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="form-control form-control-sm"
                      onChange={handleEditPhotoChange}
                    />
                  </div>
                  {editPhotoPreview && (
                    <div className="col-12">
                      <div className="d-inline-flex align-items-center gap-3 p-2 rounded-3 bg-white border">
                        <img
                          src={editPhotoPreview}
                          alt={editForm.name}
                          className="rounded-circle object-fit-cover"
                          style={{ width: '52px', height: '52px' }}
                        />
                        <span className="small text-muted">
                          Current / New Photograph
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="col-12">
                    <label className="form-label small fw-medium">Bio</label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      className="form-control form-control-sm"
                      value={editForm.bio}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, bio: e.target.value }))
                      }
                    />
                  </div>
                </>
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
      <div className="ql-card-static p-4">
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
              className="spinner-border spinner-border-sm text-primary me-2"
              role="status"
            />
            <span className="small text-muted">Loading users...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-4 text-muted small">
            No matching users found.
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Card List */}
            <div className="d-lg-none d-flex flex-column gap-3">
              {users.map((item) => {
                const isStaff =
                  item.role === 'doctor' || item.role === 'receptionist';
                const isBusy = busyUserId === item._id;
                const isConfirming = confirmStatusId === item._id;
                const photoUrl = resolveMediaUrl(item.profileImage);

                return (
                  <div
                    key={item._id}
                    className="p-3 rounded-4 bg-white border shadow-sm"
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        {item.role === 'doctor' && (
                          <img
                            src={
                              photoUrl ||
                              'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" rx="20" fill="%23e2e8f0"/></svg>'
                            }
                            alt={item.name}
                            className="rounded-circle object-fit-cover flex-shrink-0 border"
                            style={{ width: '40px', height: '40px' }}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="fw-semibold text-dark text-truncate">
                            {item.name}
                          </div>
                          <div className="small text-muted text-truncate">
                            {item.phone}
                            {item.email ? ` • ${item.email}` : ''}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`badge rounded-pill flex-shrink-0 ${
                          item.isActive
                            ? 'bg-success-subtle text-success border border-success-subtle'
                            : 'bg-danger-subtle text-danger border border-danger-subtle'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-2 mb-2 small">
                      <span className="badge bg-light text-dark border text-capitalize">
                        {item.role}
                      </span>
                      {item.role === 'doctor' && item.specialization && (
                        <span className="text-muted">
                          {[
                            item.specialization,
                            item.qualification,
                            item.experienceYears !== undefined
                              ? `${item.experienceYears} yrs`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </span>
                      )}
                    </div>

                    {isStaff && (
                      <div className="mb-2">
                        <select
                          className="form-select form-select-sm"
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
                      </div>
                    )}

                    {isStaff && (
                      <div className="pt-2 border-top d-flex gap-2">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              className={`btn btn-sm flex-grow-1 ${
                                item.isActive ? 'btn-danger' : 'btn-success'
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
                              className="btn btn-light border btn-sm flex-grow-1"
                              onClick={() => setConfirmStatusId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-ql-outline btn-sm flex-grow-1"
                              onClick={() => startEditing(item)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm flex-grow-1 ${
                                item.isActive
                                  ? 'btn-outline-danger'
                                  : 'btn-outline-success'
                              }`}
                              onClick={() => setConfirmStatusId(item._id)}
                            >
                              {item.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="table-responsive d-none d-lg-block">
              <table className="table ql-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Name &amp; Profile</th>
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
                    const photoUrl = resolveMediaUrl(item.profileImage);

                    return (
                      <tr key={item._id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {item.role === 'doctor' && (
                              <img
                                src={
                                  photoUrl ||
                                  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><rect width="36" height="36" rx="18" fill="%23e2e8f0"/></svg>'
                                }
                                alt={item.name}
                                className="rounded-circle object-fit-cover flex-shrink-0 border"
                                style={{ width: '36px', height: '36px' }}
                              />
                            )}
                            <div>
                              <div className="fw-semibold text-dark">
                                {item.name}
                              </div>
                              {item.role === 'doctor' && (
                                <div className="small text-muted">
                                  {[
                                    item.specialization,
                                    item.qualification,
                                    item.experienceYears !== undefined
                                      ? `${item.experienceYears} yrs`
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' • ')}
                                </div>
                              )}
                            </div>
                          </div>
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
                                    item.isActive ? 'btn-danger' : 'btn-success'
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
          </>
        )}
      </div>
    </div>
  );
}

export default StaffManagementSection;
