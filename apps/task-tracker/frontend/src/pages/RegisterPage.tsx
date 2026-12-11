import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterPage() {
  const { register, isPreviewMode } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMinLength = password.length >= 8;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail) {
      setError('Please enter your name and email address.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await register(trimmedName, trimmedEmail, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create account. Please try again.'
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
            Create your account
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Start organizing your personal tasks and private attachments.
          </p>

          {isPreviewMode && (
            <div className="mt-4 rounded-xl border border-[var(--color-accent-border)] bg-[var(--color-accent-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-blue-950">
              UI Preview Mode — submitting enters the dashboard locally until
              Module 02 connects POST /api/auth/register.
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
                htmlFor="register-name"
                className="mb-1.5 block text-xs font-medium text-[var(--color-ink-secondary)]"
              >
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Katapat Dev"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/70 transition-colors focus:border-[var(--color-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="mb-1.5 block text-xs font-medium text-[var(--color-ink-secondary)]"
              >
                Email address
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@katapat.dev"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/70 transition-colors focus:border-[var(--color-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="mb-1.5 block text-xs font-medium text-[var(--color-ink-secondary)]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="At least 8 characters"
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
              <p
                className={`mt-1.5 flex items-center gap-1.5 text-xs ${
                  hasMinLength
                    ? 'text-[var(--color-success)]'
                    : 'text-[var(--color-ink-muted)]'
                }`}
              >
                <Check
                  className={`h-3.5 w-3.5 ${hasMinLength ? 'opacity-100' : 'opacity-40'}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>At least 8 characters</span>
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              )}
              <span>{submitting ? 'Creating account...' : 'Create account'}</span>
            </button>
          </form>

          <p className="mt-5 border-t border-[var(--color-border)] pt-4 text-center text-sm text-[var(--color-ink-muted)]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-[var(--color-accent)] underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}
