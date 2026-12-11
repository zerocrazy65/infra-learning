/**
 * TODO (Module 02 — Chapter 02-01):
 * Implement `apiFetch` using `import.meta.env.VITE_API_URL` and `credentials: 'include'`
 * so every API call automatically sends/receives the HttpOnly JWT cookie.
 *
 * See: apps/playbook/content/02-local-frontend/01-react-vite-tailwind-setup.md
 */

export const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(
  path: string,
  _options: RequestInit = {}
): Promise<T> {
  // TODO (02-01): Replace this stub with real fetch(`${API_BASE}${path}`, { credentials: 'include', ... })
  throw new ApiError(
    501,
    `Backend API not connected yet for ${path}. Implement apiFetch in src/lib/api.ts (Module 02-01).`
  );
}
