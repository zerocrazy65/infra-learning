import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Flame, Lightbulb } from 'lucide-react';

export type CalloutVariant = 'TIP' | 'WARNING' | 'PITFALL' | 'CHECKPOINT';

interface CalloutBlockProps {
  variant: CalloutVariant;
  children: ReactNode;
}

const STYLES: Record<
  CalloutVariant,
  { container: string; title: string; label: string; Icon: typeof Lightbulb }
> = {
  TIP: {
    container: 'border-sky-200 bg-sky-50/80 text-slate-800',
    title: 'text-sky-800',
    label: 'Tip',
    Icon: Lightbulb,
  },
  WARNING: {
    container: 'border-amber-200 bg-amber-50/80 text-slate-800',
    title: 'text-amber-900',
    label: 'Warning',
    Icon: AlertTriangle,
  },
  PITFALL: {
    container: 'border-rose-200 bg-rose-50/80 text-slate-800',
    title: 'text-rose-900',
    label: 'Common Pitfall',
    Icon: Flame,
  },
  CHECKPOINT: {
    container: 'border-emerald-200 bg-emerald-50/80 text-slate-800',
    title: 'text-emerald-900',
    label: 'Checkpoint',
    Icon: CheckCircle2,
  },
};

export function CalloutBlock({ variant, children }: CalloutBlockProps) {
  const style = STYLES[variant];
  const Icon = style.Icon;

  return (
    <aside
      className={`my-5 rounded-xl border px-4 py-3.5 text-sm leading-relaxed ${style.container}`}
    >
      <div className={`mb-1.5 flex items-center gap-2 font-semibold ${style.title}`}>
        <Icon className="h-4 w-4 shrink-0" />
        <span>{style.label}</span>
      </div>
      <div className="[&>p]:my-1">{children}</div>
    </aside>
  );
}
