import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login, isPreviewMode } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to sign in. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-[var(--color-canvas)] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-[400px]">
        <div className="mb-6 text-center">
          <span className="font-brand text-4xl leading-none tracking-tight text-[var(--color-ink)]">
            Taskly
          </span>
        </div>

        <main className="rounded-2xl border border-[var(--color-border)] bg-white p-6 sm:p-7">
          <h1 className="text-xl font-semibold text-[var(--color-ink)]">
            Sign in to your workspace
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Enter your credentials to manage your tasks and private files.
          </p>

          {isPreviewMode && (
            <div className="mt-4 rounded-xl border border-[var(--color-accent-border)] bg-[var(--color-accent-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-blue-950">
              UI Preview Mode — enter any email and password to preview the
              dashboard before wiring Module 02 auth.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--color-danger)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-medium text-[var(--color-ink-secondary)]"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="demo@katapat.dev"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/70 transition-colors focus:border-[var(--color-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-medium text-[var(--color-ink-secondary)]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your password"
                  disabled={submitting}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] py-2 pl-3.5 pr-11 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/70 transition-colors focus:border-[var(--color-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition-colors hover:bg-black/5 hover:text-[var(--color-ink)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              )}
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>

          <p className="mt-5 border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-ink-muted)]">
            New here?{' '}
            <Link
              to="/register"
              className="font-medium text-[var(--color-accent)] underline-offset-4 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}
