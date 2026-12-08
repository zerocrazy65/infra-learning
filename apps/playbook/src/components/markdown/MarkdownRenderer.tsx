import { isValidElement, memo, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { slugifyHeading } from '../../lib/content';
import { CalloutBlock, type CalloutVariant } from './CalloutBlock';
import { CodeBlock } from './CodeBlock';
import { MermaidDiagram } from './MermaidDiagram';
import { InterviewQA, type InterviewItem } from '../learning/InterviewQA';

interface MarkdownRendererProps {
  content: string;
}

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function splitInterviewSection(markdown: string): {
  mainBody: string;
  interviewHeading: string | null;
  interviewItems: InterviewItem[];
} {
  const marker = /^##\s+((?:Interview Deep-Dive|เจาะลึกคำถามสัมภาษณ์).*)$/m;
  const match = markdown.match(marker);
  if (!match || match.index === undefined) {
    return { mainBody: markdown, interviewHeading: null, interviewItems: [] };
  }

  const mainBody = markdown.slice(0, match.index).trim();
  const interviewHeading = match[1].trim();
  const sectionText = markdown.slice(match.index + match[0].length).trim();

  const items: InterviewItem[] = [];
  const parts = sectionText.split(/^###\s+/m).filter((p) => p.trim().length > 0);
  for (const part of parts) {
    const newlineIdx = part.indexOf('\n');
    if (newlineIdx === -1) continue;
    const question = part.slice(0, newlineIdx).replace(/^Q:\s*/i, '').trim();
    const answer = part.slice(newlineIdx + 1).trim();
    if (question && answer) {
      items.push({ question, answer });
    }
  }

  return { mainBody, interviewHeading, interviewItems: items };
}

function detectCallout(children: ReactNode): {
  variant: CalloutVariant;
  cleanedText?: string;
} | null {
  const fullText = extractText(children).trim();
  const match = fullText.match(/^\[!(TIP|WARNING|PITFALL|CHECKPOINT)\]\s*/);
  if (!match) return null;
  return {
    variant: match[1] as CalloutVariant,
    cleanedText: fullText.slice(match[0].length),
  };
}

export const MarkdownRenderer = memo(function MarkdownRenderer({
  content,
}: MarkdownRendererProps) {
  const { mainBody, interviewHeading, interviewItems } =
    splitInterviewSection(content);
  const seenIds = new Map<string, number>();

  function nextHeadingId(text: string): string {
    const base = slugifyHeading(text) || 'section';
    const count = seenIds.get(base) ?? 0;
    seenIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  }

  return (
    <div className="playbook-prose space-y-4">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => {
            const text = extractText(children);
            const id = nextHeadingId(text);
            return (
              <h2
                id={id}
                className="mt-11 scroll-mt-24 border-b border-[var(--color-border)] pb-2.5 text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
              >
                {children}
              </h2>
            );
          },
          h3: ({ children }) => {
            const text = extractText(children);
            const id = nextHeadingId(text);
            return (
              <h3
                id={id}
                className="mt-7 scroll-mt-24 text-lg font-bold text-slate-900"
              >
                {children}
              </h3>
            );
          },
          p: ({ children }) => (
            <p className="text-[16px] leading-[1.82] text-slate-700">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="my-3.5 list-disc space-y-2 pl-5 text-[16px] leading-[1.8] text-slate-700 marker:text-teal-700">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-3.5 list-decimal space-y-2 pl-5 text-[16px] leading-[1.8] text-slate-700 marker:font-mono marker:font-semibold marker:text-teal-800">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-1">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-950">{children}</strong>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel={href?.startsWith('http') ? 'noreferrer noopener' : undefined}
              className="font-medium text-teal-800 underline decoration-teal-300 underline-offset-2 transition-colors hover:text-teal-950 hover:decoration-teal-600"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => {
            const callout = detectCallout(children);
            if (callout) {
              return (
                <CalloutBlock variant={callout.variant}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {callout.cleanedText ?? ''}
                  </ReactMarkdown>
                </CalloutBlock>
              );
            }
            return (
              <blockquote className="my-5 border-l-4 border-[var(--color-border-strong)] pl-4 italic text-slate-600">
                {children}
              </blockquote>
            );
          },
          table: ({ children }) => (
            <div className="my-6 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[var(--color-canvas)] text-xs font-bold uppercase tracking-wider text-slate-600">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-[var(--color-border)] px-4 py-3">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-[var(--color-border)]/60 px-4 py-3 align-top leading-relaxed text-slate-700">
              {children}
            </td>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) => {
            const match = /language-([\w-]+)/.exec(className ?? '');
            const rawCode = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || rawCode.includes('\n');

            if (!isBlock) {
              return (
                <code className="break-words [overflow-wrap:anywhere] rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[13.5px] text-slate-900">
                  {children}
                </code>
              );
            }

            const lang = match?.[1] ?? 'text';
            if (lang === 'mermaid') {
              return <MermaidDiagram chart={rawCode} />;
            }
            return <CodeBlock code={rawCode} language={lang} />;
          },
        }}
      >
        {mainBody}
      </ReactMarkdown>

      {interviewHeading && interviewItems.length > 0 && (
        <section className="mt-11">
          <h2
            id={nextHeadingId(interviewHeading)}
            className="mb-4 scroll-mt-24 border-b border-[var(--color-border)] pb-2.5 text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
          >
            {interviewHeading}
          </h2>
          <InterviewQA items={interviewItems} />
        </section>
      )}
    </div>
  );
});
