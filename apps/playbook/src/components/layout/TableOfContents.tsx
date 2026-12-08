import type { HeadingItem } from '../../types/playbook';

interface TableOfContentsProps {
  headings: HeadingItem[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
  if (headings.length === 0) return null;

  return (
    <aside
      aria-label="หัวข้อในหน้านี้"
      className="sticky top-24 hidden w-56 shrink-0 self-start xl:block"
    >
      <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        หัวข้อในหน้านี้
      </p>
      <ul className="space-y-1.5 border-l border-[var(--color-border)] text-xs">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              className={`-ml-px block border-l-2 border-transparent py-1 leading-snug text-slate-600 transition-colors duration-150 hover:border-teal-600 hover:text-slate-950 ${
                heading.level === 3 ? 'pl-5 text-[11.5px]' : 'pl-3 font-medium'
              }`}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
