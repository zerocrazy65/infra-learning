export function MultiStageDockerDiagram() {
  return (
    <figure
      data-testid="diagram-multi-stage-docker"
      className="my-7 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-xs">
        <span className="font-mono font-semibold text-slate-800">
          FIG 04 · MULTI-STAGE NON-ROOT DOCKER BUILD
        </span>
        <span className="font-mono text-[11px] text-emerald-800">
          ~850 MB Builder → ~50–180 MB Runner
        </span>
      </div>
      <div className="blueprint-canvas overflow-x-auto p-4 sm:p-5">
        <svg
          viewBox="0 0 820 226"
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="Multi-Stage Docker Build from Builder Stage to Slim Non-Root Runner"
        >
          <defs>
            <marker id="arrow-dock" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
            </marker>
          </defs>

          <rect x="20" y="18" width="332" height="188" rx="14" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="38" y="45" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#111827">STAGE 1: AS builder (~850 MB)</text>
          <rect x="38" y="59" width="296" height="34" rx="8" fill="#F2F0EB" />
          <text x="186" y="80" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1E293B">1. COPY package*.json + npm ci (Cached)</text>
          <rect x="38" y="103" width="296" height="34" rx="8" fill="#F0FDFA" stroke="#99F6E4" />
          <text x="186" y="124" textAnchor="middle" fontSize="11" fontWeight="600" fill="#115E59">2. COPY src/ + prisma generate + build</text>
          <rect x="38" y="147" width="296" height="38" rx="8" fill="#FFF1F2" stroke="#FECDD3" />
          <text x="186" y="170" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#9F1239">Discarded: devDependencies, TS source, cache</text>

          <line x1="356" y1="116" x2="462" y2="116" stroke="#0F766E" strokeWidth="2.4" markerEnd="url(#arrow-dock)" />
          <text x="409" y="103" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0F766E">COPY --from=builder</text>
          <text x="409" y="135" textAnchor="middle" fontSize="10" fill="#475569">Only dist/ artifacts</text>

          <rect x="468" y="18" width="332" height="188" rx="14" fill="#ECFDF5" stroke="#059669" strokeWidth="1.8" />
          <text x="486" y="45" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#065F46">STAGE 2: AS runner (Slim)</text>
          <rect x="486" y="59" width="296" height="36" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
          <text x="634" y="81" textAnchor="middle" fontSize="11" fontWeight="600" fill="#065F46">Backend: node:22-alpine + prod (~180 MB)</text>
          <rect x="486" y="105" width="296" height="36" rx="8" fill="#FFFFFF" stroke="#6EE7B7" />
          <text x="634" y="127" textAnchor="middle" fontSize="11" fontWeight="600" fill="#065F46">Frontend: nginx:alpine + dist/ (~50 MB)</text>
          <rect x="486" y="151" width="296" height="36" rx="8" fill="#065F46" />
          <text x="634" y="173" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#FFFFFF">USER node / nginx + HEALTHCHECK</text>
        </svg>
      </div>
      <figcaption className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-center text-xs leading-relaxed text-slate-600">
        Multi-stage build แยกคอมไพเลอร์ออกจาก runtime image ทำให้ขนาด image เล็กลงมาก ดีพลอยไวขึ้น และรันด้วย non-root user
      </figcaption>
    </figure>
  );
}
