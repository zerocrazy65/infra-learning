import type { ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  OctagonAlert,
} from 'lucide-react';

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
    container: 'border-teal-200 bg-teal-50/70 text-slate-800',
    title: 'text-teal-900',
    label: 'เคล็ดลับ (Tip)',
    Icon: Lightbulb,
  },
  WARNING: {
    container: 'border-amber-200 bg-amber-50/75 text-slate-800',
    title: 'text-amber-950',
    label: 'ข้อควรระวัง (Warning)',
    Icon: AlertTriangle,
  },
  PITFALL: {
    container: 'border-rose-200 bg-rose-50/75 text-slate-800',
    title: 'text-rose-950',
    label: 'กับดักที่พบบ่อย (Pitfall)',
    Icon: OctagonAlert,
  },
  CHECKPOINT: {
    container: 'border-emerald-200 bg-emerald-50/75 text-slate-800',
    title: 'text-emerald-950',
    label: 'จุดตรวจสอบ (Checkpoint)',
    Icon: CheckCircle2,
  },
};

export function CalloutBlock({ variant, children }: CalloutBlockProps) {
  const style = STYLES[variant];
  const Icon = style.Icon;

  return (
    <aside
      className={`my-6 rounded-xl border px-4 py-3.5 text-sm leading-[1.8] ${style.container}`}
    >
      <div className={`mb-1.5 flex items-center gap-2 font-bold ${style.title}`}>
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{style.label}</span>
      </div>
      <div className="[&>p]:my-1 [&_code]:break-words [&_code]:[overflow-wrap:anywhere] [&_code]:rounded [&_code]:bg-white/85 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs">
        {children}
      </div>
    </aside>
  );
}
