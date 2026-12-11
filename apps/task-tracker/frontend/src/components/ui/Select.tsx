import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  dotClass?: string;
}

interface SelectProps<T extends string = string> {
  value: T;
  onValueChange: (value: T) => void;
  options: SelectOption<T>[];
  ariaLabel: string;
  placeholder?: string;
  className?: string;
  /** Optional deprecated prop kept for backwards compatibility */
  transitionName?: string;
}

/**
 * Reusable Radix UI Select dropdown styled for Taskly.
 * Renders via Portal so it never clips inside overflow-hidden cards,
 * with full keyboard navigation and optional colored indicator dots.
 */
export function Select<T extends string = string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  placeholder = 'Select...',
  className = '',
}: SelectProps<T>) {
  const selected = options.find((opt) => opt.value === value);

  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
    >
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={`group inline-flex min-h-[36px] items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-canvas)] focus:border-[var(--color-accent)] focus:outline-none data-[state=open]:border-[var(--color-accent)] data-[state=open]:ring-2 data-[state=open]:ring-blue-500/15 ${className}`}
      >
        <span className="flex items-center gap-2 truncate">
          {selected?.dotClass && (
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${selected.dotClass}`}
              aria-hidden="true"
            />
          )}
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown
            className="h-3.5 w-3.5 shrink-0 text-[var(--color-ink-muted)] transition-transform duration-150 group-data-[state=open]:rotate-180"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          align="end"
          className="animate-popover-in z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-white p-1 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14)]"
        >
          <SelectPrimitive.Viewport className="space-y-0.5">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                className="relative flex min-h-[34px] cursor-pointer select-none items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] outline-none transition-colors data-[highlighted]:bg-[var(--color-surface-subtle)] data-[highlighted]:text-[var(--color-ink)] data-[state=checked]:bg-[var(--color-accent-soft)] data-[state=checked]:text-[var(--color-accent)]"
              >
                <span className="flex items-center gap-2">
                  {opt.dotClass && (
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`}
                      aria-hidden="true"
                    />
                  )}
                  <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                </span>
                <SelectPrimitive.ItemIndicator>
                  <Check
                    className="h-3.5 w-3.5 text-[var(--color-accent)]"
                    strokeWidth={2}
                  />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
