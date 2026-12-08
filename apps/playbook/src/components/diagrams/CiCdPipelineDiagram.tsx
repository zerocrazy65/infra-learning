export function CiCdPipelineDiagram() {
  return (
    <figure
      data-testid="diagram-cicd-pipeline"
      className="my-7 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-xs">
        <span className="font-mono font-semibold text-slate-800">
          FIG 07 · GITHUB ACTIONS CI TO VERCEL &amp; RENDER CD
        </span>
        <span className="font-mono text-[11px] text-emerald-800">
          Zero-Broken-Dockerfile Guard
        </span>
      </div>
      <div className="blueprint-canvas overflow-x-auto p-4 sm:p-5">
        <svg
          viewBox="0 0 820 214"
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="GitHub Actions CI Verification to Vercel and Render Production Deployments"
        >
          <defs>
            <marker id="arrow-ci" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
            </marker>
          </defs>

          <rect x="16" y="74" width="124" height="66" rx="12" fill="#0F172A" />
          <text x="78" y="103" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">git push / PR</text>
          <text x="78" y="122" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#5EEAD4">branch: main</text>

          <rect x="178" y="20" width="214" height="174" rx="14" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.6" />
          <text x="285" y="45" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#115E59">GitHub Actions (Parallel)</text>
          <rect x="196" y="59" width="178" height="34" rx="8" fill="#F8F7F4" stroke="#D4D0C7" />
          <text x="285" y="80" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#111827">Backend: tsc + Vitest</text>
          <rect x="196" y="102" width="178" height="34" rx="8" fill="#F8F7F4" stroke="#D4D0C7" />
          <text x="285" y="123" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#111827">Frontend: tsc + Vitest + Build</text>
          <rect x="196" y="145" width="178" height="34" rx="8" fill="#F0FDFA" stroke="#5EEAD4" />
          <text x="285" y="166" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F766E">Docker Buildx Check</text>

          <rect x="434" y="76" width="112" height="62" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth="1.6" />
          <text x="490" y="103" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#065F46">CI Green</text>
          <text x="490" y="121" textAnchor="middle" fontSize="10" fill="#047857">Merge main</text>

          <rect x="590" y="26" width="214" height="68" rx="12" fill="#0F172A" />
          <text x="697" y="55" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Vercel Auto-Deploy</text>
          <text x="697" y="75" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#5EEAD4">tasks.katapat.dev</text>

          <rect x="590" y="118" width="214" height="70" rx="12" fill="#0F766E" />
          <text x="697" y="145" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Render Docker Deploy</text>
          <text x="697" y="162" textAnchor="middle" fontSize="9.5" fill="#CCFBF1">migrate deploy + /api/health</text>
          <text x="697" y="177" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#FFFFFF">api.tasks.katapat.dev</text>

          <line x1="140" y1="107" x2="174" y2="107" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arrow-ci)" />
          <line x1="392" y1="107" x2="430" y2="107" stroke="#059669" strokeWidth="1.8" markerEnd="url(#arrow-ci)" />
          <line x1="546" y1="94" x2="586" y2="66" stroke="#0F766E" strokeWidth="1.6" markerEnd="url(#arrow-ci)" />
          <line x1="546" y1="120" x2="586" y2="148" stroke="#0F766E" strokeWidth="1.6" markerEnd="url(#arrow-ci)" />
        </svg>
      </div>
      <figcaption className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-center text-xs leading-relaxed text-slate-600">
        Every commit runs typechecks, Vitest suites, and Docker image builds before auto-deploying to Vercel and Render.
      </figcaption>
    </figure>
  );
}
