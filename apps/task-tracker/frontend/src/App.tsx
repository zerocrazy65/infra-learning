import type { ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="flex min-h-dvh items-center justify-center bg-[var(--color-surface-subtle)] px-4"
        role="status"
        aria-live="polite"
      >
        <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[var(--color-border)] bg-white p-6">
          <div className="h-4 w-1/2 rounded bg-[var(--color-surface-subtle)] animate-pulse" />
          <div className="h-3 w-3/4 rounded bg-[var(--color-surface-subtle)] animate-pulse" />
          <p className="pt-1 text-xs text-[var(--color-ink-muted)]">
            Checking session...
          </p>
        </div>
      </div>
    );
  }

  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--color-surface-subtle)] px-4 text-center">
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-white p-8">
        <p className="font-mono text-xs text-[var(--color-ink-muted)]">404</p>
        <h1 className="mt-2 text-xl font-semibold text-[var(--color-ink)]">
          Page not found
        </h1>
        <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
          The page you requested does not exist in this workspace.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)]"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
