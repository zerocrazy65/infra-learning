import { flushSync } from 'react-dom';

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

/**
 * Runs a React state update inside the native View Transitions API when supported
 * and when the user has not enabled reduced motion. Falls back cleanly otherwise.
 */
export function runViewTransition(update: () => void): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    update();
    return;
  }

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc = document as ViewTransitionDocument;

  if (prefersReducedMotion || typeof doc.startViewTransition !== 'function') {
    update();
    return;
  }

  doc.startViewTransition(() => {
    flushSync(update);
  });
}
