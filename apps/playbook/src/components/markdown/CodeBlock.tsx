import { useState } from 'react';
import { Check, Copy, FileCode2, Terminal } from 'lucide-react';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import typescript from 'highlight.js/lib/languages/typescript';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import yaml from 'highlight.js/lib/languages/yaml';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import nginx from 'highlight.js/lib/languages/nginx';
import sql from 'highlight.js/lib/languages/sql';
import xml from 'highlight.js/lib/languages/xml';
import plaintext from 'highlight.js/lib/languages/plaintext';

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('tsx', typescript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('json', json);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('yml', yaml);
hljs.registerLanguage('dockerfile', dockerfile);
hljs.registerLanguage('nginx', nginx);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('markdown', plaintext);
hljs.registerLanguage('prisma', typescript);
hljs.registerLanguage('text', plaintext);

const SHELL_LANGUAGES = new Set(['bash', 'sh', 'zsh', 'shell']);

interface CodeBlockProps {
  code: string;
  language?: string;
}

export function CodeBlock({ code, language = 'text' }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const lang = language.toLowerCase();
  const isShell = SHELL_LANGUAGES.has(lang);

  let highlightedHtml = '';
  try {
    if (hljs.getLanguage(lang)) {
      highlightedHtml = hljs.highlight(code, { language: lang }).value;
    } else {
      highlightedHtml = hljs.highlight(code, { language: 'text' }).value;
    }
  } catch {
    highlightedHtml = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted environments
    }
  }

  return (
    <div className="my-6 overflow-hidden rounded-xl border border-slate-800 bg-[var(--color-code-bg)] text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800/90 bg-[var(--color-code-header)] px-4 py-2 text-xs text-slate-300">
        <span className="inline-flex items-center gap-2 font-mono font-medium uppercase tracking-wider text-slate-400">
          {isShell ? (
            <Terminal className="h-3.5 w-3.5 text-teal-400" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <FileCode2 className="h-3.5 w-3.5 text-teal-400" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>{lang}</span>
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1 font-medium text-slate-200 transition-colors duration-150 hover:border-teal-500/60 hover:bg-slate-700"
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto">
        <pre className="p-4 text-[13px] leading-[1.7] sm:text-[13.5px]">
          <code
            className="font-mono hljs"
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
        </pre>
      </div>
    </div>
  );
}
