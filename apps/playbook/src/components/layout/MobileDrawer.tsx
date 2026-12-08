import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { ProgressState } from '../../types/playbook';
import { SidebarNav } from './SidebarNav';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  progress: ProgressState;
}

export function MobileDrawer({ open, onClose, progress }: MobileDrawerProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile chapter menu"
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-[85vw] max-w-xs flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <span className="text-sm font-bold text-slate-900">
            Build Playbook Menu
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <SidebarNav progress={progress} onNavigate={onClose} />
        </div>
      </aside>
    </div>
  );
}
