import { Clock } from 'lucide-react';

interface ColdStartBannerProps {
  visible: boolean;
}

export function ColdStartBanner({ visible }: ColdStartBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-3 rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-soft)] px-4 py-3 text-sm text-amber-950"
    >
      <Clock
        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)] animate-pulse"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="font-medium">
          Waking up the Render Free-Tier backend (~30 seconds on first load)
        </p>
        <p className="mt-0.5 text-xs text-amber-900/80">
          Free-tier containers spin down after 15 minutes of inactivity. Your tasks will appear automatically once the API responds.
        </p>
      </div>
    </div>
  );
}
