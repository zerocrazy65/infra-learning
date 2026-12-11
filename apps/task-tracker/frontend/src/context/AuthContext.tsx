import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '../types/task';

export type { User };

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  /** True while running on local preview data before Module 02 backend wiring */
  isPreviewMode: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const PREVIEW_USER: User = {
  id: 'preview-user',
  email: 'demo@katapat.dev',
  name: 'Demo Developer',
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(PREVIEW_USER);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    /**
     * TODO (Module 02 — Chapter 02-01):
     * Replace local preview state with real session bootstrap:
     *
     * setLoading(true);
     * apiFetch<{ user: User }>('/api/auth/me')
     *   .then((res) => setUser(res.user))
     *   .catch(() => setUser(null))
     *   .finally(() => setLoading(false));
     */
  }, []);

  async function login(email: string, _password: string) {
    /**
     * TODO (Module 02 — Chapter 02-01):
     * Call POST /api/auth/login via apiFetch and call setUser(res.user).
     */
    setLoading(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 200));
      setUser({
        id: 'preview-user',
        email,
        name: email.split('@')[0] || 'Demo Developer',
      });
    } finally {
      setLoading(false);
    }
  }

  async function register(name: string, email: string, _password: string) {
    /**
     * TODO (Module 02 — Chapter 02-01):
     * Call POST /api/auth/register via apiFetch and call setUser(res.user).
     */
    setLoading(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 200));
      setUser({
        id: 'preview-user',
        email,
        name,
      });
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    /**
     * TODO (Module 02 — Chapter 02-01):
     * Call POST /api/auth/logout via apiFetch before clearing user state.
     */
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isPreviewMode: true,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
