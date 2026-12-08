export function MultiStageDockerDiagram() {
  return (
    <figure
      data-testid="diagram-multi-stage-docker"
      className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 820 220"
          className="h-auto w-full min-w-[600px]"
          role="img"
          aria-label="Multi-Stage Docker Build from Builder Stage to Slim Non-Root Runner"
        >
          <defs>
            <marker id="arrow-dock" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284C7" />
            </marker>
          </defs>

          {/* Stage 1 */}
          <rect x="20" y="20" width="330" height="180" rx="14" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="38" y="46" fontSize="12" fontWeight="700" fill="#0F172A">STAGE 1: AS builder (~850 MB)</text>
          <rect x="38" y="60" width="294" height="32" rx="8" fill="#E2E8F0" />
          <text x="185" y="80" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">1. COPY package*.json + RUN npm ci (Cached!)</text>
          <rect x="38" y="102" width="294" height="32" rx="8" fill="#E0F2FE" />
          <text x="185" y="122" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0369A1">2. COPY src/ + prisma generate + tsc / vite build</text>
          <rect x="38" y="144" width="294" height="36" rx="8" fill="#FEE2E2" />
          <text x="185" y="166" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#991B1B">Discarded: devDependencies, TS source, build cache</text>

          {/* Copy arrow */}
          <line x1="354" y1="114" x2="462" y2="114" stroke="#0284C7" strokeWidth="2.4" markerEnd="url(#arrow-dock)" />
          <text x="408" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369A1">COPY --from=builder</text>
          <text x="408" y="132" textAnchor="middle" fontSize="10" fill="#475569">Only dist/ artifacts</text>

          {/* Stage 2 */}
          <rect x="468" y="20" width="332" height="180" rx="14" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.8" />
          <text x="486" y="46" fontSize="12" fontWeight="700" fill="#065F46">STAGE 2: AS runner (Slim &amp; Non-Root)</text>
          <rect x="486" y="60" width="296" height="36" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
          <text x="634" y="82" textAnchor="middle" fontSize="11" fontWeight="600" fill="#065F46">Backend: node:22-alpine + prod deps (~180 MB)</text>
          <rect x="486" y="106" width="296" height="36" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
          <text x="634" y="128" textAnchor="middle" fontSize="11" fontWeight="600" fill="#065F46">Frontend: nginx:alpine + static dist/ (~50 MB)</text>
          <rect x="486" y="152" width="296" height="32" rx="8" fill="#065F46" />
          <text x="634" y="172" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">USER node / nginx (Non-Root) + HEALTHCHECK</text>
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-xs text-slate-500">
        Multi-stage builds keep compilers out of production images, speed up deploys, and drop root privileges.
      </figcaption>
    </figure>
  );
}
