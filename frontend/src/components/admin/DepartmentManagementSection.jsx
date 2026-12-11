import { useState } from 'react';
import {
  createDepartmentRequest,
  updateDepartmentQueueStatusRequest,
  updateDepartmentRequest,
  updateDepartmentStatusRequest,
} from '../../api/departmentApi';
import { getApiErrorMessage } from '../../api/axios';

const INITIAL_DEPT_FORM = {
  name: '',
  code: '',
  description: '',
  avgConsultationMinutes: 10,
};

function DepartmentManagementSection({
  departments,
  onDataChanged,
  onFeedback,
}) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_DEPT_FORM);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const [editingDept, setEditingDept] = useState(null);
  const [editForm, setEditForm] = useState(INITIAL_DEPT_FORM);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const [confirmAction, setConfirmAction] = useState(null); // { id, type: 'status' | 'queue' }
  const [busyDeptId, setBusyDeptId] = useState(null);

  async function handleCreateSubmit(event) {
    event.preventDefault();
    if (!createForm.name.trim() || !createForm.code.trim()) {
      onFeedback({
        type: 'danger',
        message: 'Department name and code are required.',
      });
      return;
    }

    setSubmittingCreate(true);
    try {
      const res = await createDepartmentRequest({
        name: createForm.name.trim(),
        code: createForm.code.trim().toUpperCase(),
        description: createForm.description.trim(),
        avgConsultationMinutes: Number(createForm.avgConsultationMinutes),
      });
      onFeedback({
        type: 'success',
        message: `Department ${res.department.name} (${res.department.code}) created.`,
      });
      setCreateForm(INITIAL_DEPT_FORM);
      setShowCreateForm(false);
      await onDataChanged();
    } catch (err) {
      onFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to create department.'),
      });
    } finally {
      setSubmittingCreate(false);
    }
  }

  function startEditing(dept) {
    setEditingDept(dept);
    setEditForm({
      name: dept.name || '',
      code: dept.code || '',
      description: dept.description || '',
      avgConsultationMinutes: dept.avgConsultationMinutes ?? 10,
    });
  }

  async function handleEditSubmit(event) {
    event.preventDefault();
    if (!editingDept) return;

    setSubmittingEdit(true);
    try {
      const res = await updateDepartmentRequest(editingDept._id, {
        name: editForm.name.trim(),
        code: editForm.code.trim().toUpperCase(),
        description: editForm.description.trim(),
        avgConsultationMinutes: Number(editForm.avgConsultationMinutes),
      });
      onFeedback({
        type: 'success',
        message: `Department ${res.department.name} updated.`,
      });
      setEditingDept(null);
      await onDataChanged();
    } catch (err) {
      onFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to update department.'),
      });
    } finally {
      setSubmittingEdit(false);
    }
  }

  async function handleConfirmAction(dept) {
    if (!confirmAction) return;

    setBusyDeptId(dept._id);
    try {
      const res =
        confirmAction.type === 'status'
          ? await updateDepartmentStatusRequest(dept._id, !dept.isActive)
          : await updateDepartmentQueueStatusRequest(
              dept._id,
              !dept.isQueuePaused
            );

      onFeedback({
        type: 'success',
        message: res.message,
      });
      setConfirmAction(null);
      await onDataChanged();
    } catch (err) {
      onFeedback({
        type: 'danger',
        message: getApiErrorMessage(err, 'Failed to update department.'),
      });
    } finally {
      setBusyDeptId(null);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div className="ql-card-static p-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
          <div>
            <h5 className="fw-bold mb-1">Hospital Departments</h5>
            <p className="text-muted small mb-0">
              Manage active and inactive departments, consultation benchmarks,
              and queue pause state.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ql-primary btn-sm px-3"
            onClick={() => setShowCreateForm((prev) => !prev)}
          >
            <i
              className={`bi ${showCreateForm ? 'bi-x-lg' : 'bi-plus-circle'} me-1`}
            />
            {showCreateForm ? 'Close Form' : 'Add Department'}
          </button>
        </div>

        {/* Create Department Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateSubmit}
            className="mt-4 pt-4 border-top"
            noValidate
          >
            <h6 className="fw-bold mb-3">Create New Department</h6>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Department Name <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g., Cardiology"
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Code (2-5 chars) <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm text-uppercase"
                  placeholder="e.g., CA"
                  maxLength={5}
                  value={createForm.code}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, code: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Avg Consultation (mins)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  className="form-control form-control-sm"
                  value={createForm.avgConsultationMinutes}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      avgConsultationMinutes: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-medium">
                  Description
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Brief outpatient description"
                  value={createForm.description}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                />
              </div>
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
                {submittingCreate ? 'Creating...' : 'Create Department'}
              </button>
            </div>
          </form>
        )}

        {/* Edit Department Form */}
        {editingDept && (
          <form
            onSubmit={handleEditSubmit}
            className="mt-4 pt-4 border-top bg-light rounded-3 p-3"
            noValidate
          >
            <h6 className="fw-bold mb-3">
              Edit Department: {editingDept.name}
            </h6>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label small fw-medium">Name</label>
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
                <label className="form-label small fw-medium">Code</label>
                <input
                  type="text"
                  maxLength={5}
                  className="form-control form-control-sm text-uppercase"
                  value={editForm.code}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, code: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-medium">
                  Avg Consultation (mins)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  className="form-control form-control-sm"
                  value={editForm.avgConsultationMinutes}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      avgConsultationMinutes: e.target.value,
                    }))
                  }
                  required
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-medium">
                  Description
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, description: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="mt-3 d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-light border btn-sm"
                onClick={() => setEditingDept(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-ql-primary btn-sm px-3"
                disabled={submittingEdit}
              >
                {submittingEdit ? 'Saving...' : 'Save Department'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Departments Table */}
      <div className="ql-card-static p-4">
        {departments.length === 0 ? (
          <div className="text-center py-4 text-muted small">
            No departments available.
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Card List */}
            <div className="d-lg-none d-flex flex-column gap-3">
              {departments.map((dept) => {
                const isBusy = busyDeptId === dept._id;
                const isConfirming = confirmAction?.id === dept._id;

                return (
                  <div
                    key={dept._id}
                    className="p-3 rounded-4 bg-white border shadow-sm"
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div>
                        <span className="ql-dept-code me-2">{dept.code}</span>
                        <span className="fw-bold text-dark">{dept.name}</span>
                      </div>
                      <span className="small text-muted text-nowrap">
                        {dept.avgConsultationMinutes}m
                      </span>
                    </div>

                    {dept.description && (
                      <p className="small text-muted mb-2">{dept.description}</p>
                    )}

                    <div className="d-flex flex-wrap gap-2 mb-3">
                      <span
                        className={`badge rounded-pill ${
                          dept.isActive
                            ? 'bg-success-subtle text-success border border-success-subtle'
                            : 'bg-danger-subtle text-danger border border-danger-subtle'
                        }`}
                      >
                        {dept.isActive ? 'Active' : 'Inactive'}
                      </span>
                      <span
                        className={`badge rounded-pill ${
                          dept.isQueuePaused
                            ? 'bg-secondary-subtle text-secondary border'
                            : 'bg-primary-subtle text-primary border border-primary-subtle'
                        }`}
                      >
                        {dept.isQueuePaused ? 'Paused' : 'Running'}
                      </span>
                    </div>

                    <div className="pt-2 border-top d-flex flex-wrap gap-2">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm flex-grow-1"
                            disabled={isBusy}
                            onClick={() => handleConfirmAction(dept)}
                          >
                            {isBusy ? '...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-light border btn-sm flex-grow-1"
                            onClick={() => setConfirmAction(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn btn-ql-outline btn-sm flex-grow-1"
                            onClick={() => startEditing(dept)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm flex-grow-1"
                            onClick={() =>
                              setConfirmAction({
                                id: dept._id,
                                type: 'queue',
                              })
                            }
                          >
                            {dept.isQueuePaused ? 'Resume' : 'Pause'}
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm flex-grow-1 ${
                              dept.isActive
                                ? 'btn-outline-danger'
                                : 'btn-outline-success'
                            }`}
                            onClick={() =>
                              setConfirmAction({
                                id: dept._id,
                                type: 'status',
                              })
                            }
                          >
                            {dept.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="table-responsive d-none d-lg-block">
              <table className="table ql-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Avg Consult</th>
                    <th>Status</th>
                    <th>Queue</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((dept) => {
                    const isBusy = busyDeptId === dept._id;
                    const isConfirming = confirmAction?.id === dept._id;

                    return (
                      <tr key={dept._id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <span className="ql-dept-code">{dept.code}</span>
                            <span className="fw-semibold text-dark">
                              {dept.name}
                            </span>
                          </div>
                          {dept.description && (
                            <div className="small text-muted mt-1">
                              {dept.description}
                            </div>
                          )}
                        </td>
                        <td className="small text-muted">
                          {dept.avgConsultationMinutes} mins
                        </td>
                        <td>
                          <span
                            className={`badge rounded-pill ${
                              dept.isActive
                                ? 'bg-success-subtle text-success border border-success-subtle'
                                : 'bg-danger-subtle text-danger border border-danger-subtle'
                            }`}
                          >
                            {dept.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge rounded-pill ${
                              dept.isQueuePaused
                                ? 'bg-secondary-subtle text-secondary border'
                                : 'bg-primary-subtle text-primary border border-primary-subtle'
                            }`}
                          >
                            {dept.isQueuePaused ? 'Paused' : 'Running'}
                          </span>
                        </td>
                        <td className="text-end">
                          {isConfirming ? (
                            <div className="d-inline-flex align-items-center gap-1">
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={isBusy}
                                onClick={() => handleConfirmAction(dept)}
                              >
                                {isBusy ? '...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-light border btn-sm"
                                onClick={() => setConfirmAction(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="d-inline-flex flex-wrap justify-content-end gap-1">
                              <button
                                type="button"
                                className="btn btn-ql-outline btn-sm"
                                onClick={() => startEditing(dept)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm"
                                onClick={() =>
                                  setConfirmAction({
                                    id: dept._id,
                                    type: 'queue',
                                  })
                                }
                              >
                                {dept.isQueuePaused ? 'Resume' : 'Pause'}
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  dept.isActive
                                    ? 'btn-outline-danger'
                                    : 'btn-outline-success'
                                }`}
                                onClick={() =>
                                  setConfirmAction({
                                    id: dept._id,
                                    type: 'status',
                                  })
                                }
                              >
                                {dept.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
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

export default DepartmentManagementSection;
