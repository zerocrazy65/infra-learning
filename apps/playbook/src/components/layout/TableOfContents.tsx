import type { HeadingItem } from '../../types/playbook';

interface TableOfContentsProps {
  headings: HeadingItem[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
  if (headings.length === 0) return null;

  return (
    <aside
      aria-label="On this page"
      className="sticky top-24 hidden w-56 shrink-0 self-start xl:block"
    >
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
        On this page
      </p>
      <ul className="space-y-2 border-l border-slate-200 text-xs">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              className={`block border-l-2 border-transparent py-0.5 text-slate-500 transition hover:border-sky-500 hover:text-slate-900 ${
                heading.level === 3 ? 'pl-5' : 'pl-3 font-medium'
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
