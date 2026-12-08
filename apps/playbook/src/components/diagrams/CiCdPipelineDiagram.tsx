export function CiCdPipelineDiagram() {
  return (
    <figure
      data-testid="diagram-cicd-pipeline"
      className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 820 210"
          className="h-auto w-full min-w-[600px]"
          role="img"
          aria-label="GitHub Actions CI Verification to Vercel and Render Production Deployments"
        >
          <defs>
            <marker id="arrow-ci" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
            </marker>
          </defs>

          <rect x="16" y="72" width="122" height="66" rx="12" fill="#0F172A" />
          <text x="77" y="101" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">git push / PR</text>
          <text x="77" y="120" textAnchor="middle" fontSize="10" fill="#94A3B8">branch: main</text>

          <rect x="178" y="22" width="212" height="166" rx="14" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1.6" />
          <text x="284" y="46" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0369A1">GitHub Actions (Parallel)</text>
          <rect x="196" y="58" width="176" height="32" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
          <text x="284" y="78" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0F172A">Backend: tsc + Vitest</text>
          <rect x="196" y="100" width="176" height="32" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
          <text x="284" y="120" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0F172A">Frontend: tsc + Vitest + Build</text>
          <rect x="196" y="142" width="176" height="32" rx="8" fill="#E0F2FE" stroke="#38BDF8" />
          <text x="284" y="162" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369A1">Docker Buildx Check</text>

          <rect x="434" y="74" width="110" height="62" rx="12" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.6" />
          <text x="489" y="101" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#166534">CI Green</text>
          <text x="489" y="119" textAnchor="middle" fontSize="10" fill="#15803D">Merge main</text>

          <rect x="590" y="28" width="212" height="66" rx="12" fill="#0F172A" />
          <text x="696" y="56" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Vercel Auto-Deploy</text>
          <text x="696" y="75" textAnchor="middle" fontSize="10" fill="#38BDF8">https://tasks.katapat.dev</text>

          <rect x="590" y="116" width="212" height="68" rx="12" fill="#16A34A" />
          <text x="696" y="143" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Render Docker Deploy</text>
          <text x="696" y="160" textAnchor="middle" fontSize="9.5" fill="#DCFCE7">migrate deploy + /api/health</text>
          <text x="696" y="174" textAnchor="middle" fontSize="9.5" fill="#FFFFFF">https://api.tasks.katapat.dev</text>

          <line x1="138" y1="105" x2="174" y2="105" stroke="#475569" strokeWidth="1.8" markerEnd="url(#arrow-ci)" />
          <line x1="390" y1="105" x2="430" y2="105" stroke="#16A34A" strokeWidth="1.8" markerEnd="url(#arrow-ci)" />
          <line x1="544" y1="92" x2="586" y2="66" stroke="#475569" strokeWidth="1.6" markerEnd="url(#arrow-ci)" />
          <line x1="544" y1="118" x2="586" y2="146" stroke="#475569" strokeWidth="1.6" markerEnd="url(#arrow-ci)" />
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-xs text-slate-500">
        Every commit runs typechecks, Vitest suites, and Docker image builds before auto-deploying to Vercel and Render.
      </figcaption>
    </figure>
  );
}
