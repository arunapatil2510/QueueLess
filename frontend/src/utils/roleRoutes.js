const ROLE_DASHBOARD_MAP = {
  patient: '/patient',
  receptionist: '/receptionist',
  doctor: '/doctor',
  admin: '/admin',
};

export function getDashboardPath(role) {
  return ROLE_DASHBOARD_MAP[role] || '/';
}
