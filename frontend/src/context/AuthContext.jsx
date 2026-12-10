import { useEffect, useState } from 'react';
import {
  fetchCurrentUserRequest,
  loginRequest,
  registerPatientRequest,
} from '../api/authApi';
import { TOKEN_STORAGE_KEY } from '../api/axios';
import { AuthContext } from './useAuth';
import { getDashboardPath } from '../utils/roleRoutes';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );

  // Restore user session on page refresh by verifying stored JWT with GET /api/auth/me
  useEffect(() => {
    let isMounted = true;

    async function loadUserSession() {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!storedToken) {
        if (isMounted) {
          setLoading(false);
        }
        return;
      }

      try {
        const data = await fetchCurrentUserRequest();
        if (isMounted) {
          setUser(data.user);
          setToken(storedToken);
        }
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (isMounted) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadUserSession();

    return () => {
      isMounted = false;
    };
  }, []);

  function saveSession(nextToken, nextUser) {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }

  async function registerPatient(formData) {
    const data = await registerPatientRequest(formData);
    saveSession(data.token, data.user);
    return data.user;
  }

  async function login(credentials) {
    const data = await loginRequest(credentials);
    saveSession(data.token, data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    registerPatient,
    login,
    logout,
    getDashboardPath,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
