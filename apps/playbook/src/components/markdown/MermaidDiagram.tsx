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
            theme: 'neutral',
            securityLevel: 'loose',
            fontFamily: 'inherit',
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
    <figure className="my-6 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div
        className="overflow-x-auto [&_svg]:mx-auto [&_svg]:max-w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </figure>
  );
}
