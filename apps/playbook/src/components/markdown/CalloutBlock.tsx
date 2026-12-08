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
    container: 'border-teal-200 border-l-teal-600 bg-teal-50/75 text-slate-800',
    title: 'text-teal-900',
    label: 'Tip',
    Icon: Lightbulb,
  },
  WARNING: {
    container: 'border-amber-200 border-l-amber-600 bg-amber-50/80 text-slate-800',
    title: 'text-amber-950',
    label: 'Warning',
    Icon: AlertTriangle,
  },
  PITFALL: {
    container: 'border-rose-200 border-l-rose-600 bg-rose-50/80 text-slate-800',
    title: 'text-rose-950',
    label: 'Common Pitfall',
    Icon: Flame,
  },
  CHECKPOINT: {
    container:
      'border-emerald-200 border-l-emerald-600 bg-emerald-50/80 text-slate-800',
    title: 'text-emerald-950',
    label: 'Checkpoint',
    Icon: CheckCircle2,
  },
};

export function CalloutBlock({ variant, children }: CalloutBlockProps) {
  const style = STYLES[variant];
  const Icon = style.Icon;

  return (
    <aside
      className={`my-6 rounded-xl border border-l-4 px-4 py-3.5 text-sm leading-[1.8] ${style.container}`}
    >
      <div className={`mb-1.5 flex items-center gap-2 font-bold ${style.title}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{style.label}</span>
      </div>
      <div className="[&>p]:my-1 [&_code]:rounded [&_code]:bg-white/80 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs">
        {children}
      </div>
    </aside>
  );
}
