import { useEffect, useId, useState } from 'react';

let initialized = false;

interface MermaidDiagramProps {
  chart: string;
}

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const reactId = useId().replace(/:/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    import('mermaid')
      .then(async (mod) => {
        const mermaid = mod.default ?? mod;
        if (!initialized) {
          mermaid.initialize({
            startOnLoad: false,
            theme: 'base',
            themeVariables: {
              primaryColor: '#f0fdfa',
              primaryBorderColor: '#0f766e',
              primaryTextColor: '#111827',
              lineColor: '#475569',
              secondaryColor: '#f8f7f4',
              tertiaryColor: '#ffffff',
            },
            securityLevel: 'loose',
            fontFamily: 'IBM Plex Sans, IBM Plex Sans Thai, sans-serif',
          });
          initialized = true;
        }
        const res = await mermaid.render(`mmd-${reactId}`, chart);
        if (active) {
          setSvg(res.svg);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError('Unable to render Mermaid diagram.');
        }
      });

    return () => {
      active = false;
    };
  }, [chart, reactId]);

  if (error) {
    return (
      <div className="my-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        {error}
      </div>
    );
  }

  return (
    <figure className="blueprint-canvas my-6 overflow-hidden rounded-2xl border border-[var(--color-border)] p-4 shadow-2xs sm:p-5">
      <div
        className="overflow-x-auto [&_svg]:mx-auto [&_svg]:max-w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </figure>
  );
}
