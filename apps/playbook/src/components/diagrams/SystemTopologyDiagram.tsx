export function SystemTopologyDiagram() {
  return (
    <figure
      data-testid="diagram-system-topology"
      className="my-7 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-xs">
        <span className="font-mono font-semibold text-slate-800">
          FIG 01 · LOCAL PARITY VS PRODUCTION CLOUD TOPOLOGY
        </span>
        <span className="font-mono text-[11px] text-teal-800">
          *.katapat.dev · 12-Factor Parity
        </span>
      </div>
      <div className="blueprint-canvas overflow-x-auto p-4 sm:p-5">
        <svg
          viewBox="0 0 820 330"
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="Local Docker Parity vs Production Free-Tier Cloud Topology"
        >
          <defs>
            <marker id="arrow-sys" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
            </marker>
            <marker id="arrow-amb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#B45309" />
            </marker>
          </defs>

          {/* Local Mode Band */}
          <rect x="12" y="12" width="796" height="138" rx="14" fill="#FFFFFF" fillOpacity="0.92" stroke="#D4D0C7" strokeWidth="1.5" />
          <rect x="26" y="24" width="320" height="22" rx="6" fill="#F2F0EB" />
          <text x="36" y="39" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#111827">LOCAL PARITY · Docker Compose (:80)</text>

          <rect x="26" y="58" width="116" height="74" rx="10" fill="#F8F7F4" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="84" y="88" textAnchor="middle" fontSize="12" fontWeight="700" fill="#111827">Browser</text>
          <text x="84" y="106" textAnchor="middle" fontSize="10" fill="#475569">http://localhost</text>
          <text x="84" y="120" textAnchor="middle" fontSize="9.5" fill="#0F766E">Same-Origin</text>

          <rect x="182" y="58" width="132" height="74" rx="10" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.6" />
          <text x="248" y="88" textAnchor="middle" fontSize="12" fontWeight="700" fill="#115E59">Nginx :80</text>
          <text x="248" y="106" textAnchor="middle" fontSize="10" fill="#0F766E">Reverse Proxy</text>
          <text x="248" y="120" textAnchor="middle" fontSize="9.5" fill="#475569">/ &amp; /api routing</text>

          <rect x="356" y="54" width="136" height="36" rx="8" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
          <text x="424" y="76" textAnchor="middle" fontSize="11" fontWeight="600" fill="#111827">Frontend :8080</text>

          <rect x="356" y="98" width="136" height="36" rx="8" fill="#ECFDF5" stroke="#059669" strokeWidth="1.4" />
          <text x="424" y="120" textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">Express API :4000</text>

          <rect x="546" y="50" width="244" height="86" rx="10" fill="#F8F7F4" stroke="#94A3B8" strokeDasharray="4 3" />
          <text x="668" y="73" textAnchor="middle" fontSize="11" fontWeight="700" fill="#111827">PostgreSQL 16 (:5432)</text>
          <text x="668" y="95" textAnchor="middle" fontSize="11" fontWeight="600" fill="#B45309">Redis 7 (:6379)</text>
          <text x="668" y="117" textAnchor="middle" fontSize="11" fontWeight="600" fill="#4338CA">MinIO S3 (:9000)</text>

          <line x1="142" y1="95" x2="178" y2="95" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arrow-sys)" />
          <line x1="314" y1="80" x2="352" y2="72" stroke="#0F766E" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
          <line x1="314" y1="106" x2="352" y2="114" stroke="#0F766E" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
          <line x1="492" y1="114" x2="542" y2="94" stroke="#0F766E" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />

          {/* Production Mode Band */}
          <rect x="12" y="168" width="796" height="148" rx="14" fill="#F0FDFA" fillOpacity="0.72" stroke="#5EEAD4" strokeWidth="1.6" />
          <rect x="26" y="180" width="465" height="22" rx="6" fill="#0F766E" />
          <text x="36" y="195" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#FFFFFF">PRODUCTION FREE-TIER CLOUD · *.katapat.dev (HttpOnly Cookie)</text>

          <rect x="26" y="214" width="132" height="84" rx="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.6" />
          <text x="92" y="242" textAnchor="middle" fontSize="12" fontWeight="700" fill="#111827">User Browser</text>
          <text x="92" y="260" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#0F766E">.katapat.dev</text>
          <text x="92" y="278" textAnchor="middle" fontSize="9.5" fill="#475569">Direct R2 PUT/GET</text>

          <rect x="200" y="214" width="156" height="38" rx="9" fill="#0F172A" />
          <text x="278" y="237" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFFFFF">Vercel · tasks.katapat.dev</text>

          <rect x="200" y="260" width="156" height="40" rx="9" fill="#0F766E" />
          <text x="278" y="277" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFFFFF">Render Docker API</text>
          <text x="278" y="292" textAnchor="middle" fontSize="9.5" fill="#CCFBF1">api.tasks.katapat.dev</text>

          <rect x="404" y="214" width="122" height="86" rx="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.4" />
          <text x="465" y="244" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#111827">Neon</text>
          <text x="465" y="262" textAnchor="middle" fontSize="10" fill="#475569">Serverless PG</text>
          <text x="465" y="280" textAnchor="middle" fontSize="9.5" fill="#0F766E">Pooled + Direct</text>

          <rect x="540" y="214" width="120" height="86" rx="10" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.4" />
          <text x="600" y="244" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400E">Upstash</text>
          <text x="600" y="262" textAnchor="middle" fontSize="10" fill="#475569">TLS Redis</text>
          <text x="600" y="280" textAnchor="middle" fontSize="9.5" fill="#B45309">60s Fallback</text>

          <rect x="674" y="214" width="120" height="86" rx="10" fill="#FFFFFF" stroke="#4338CA" strokeWidth="1.4" />
          <text x="734" y="244" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#3730A3">Cloudflare R2</text>
          <text x="734" y="262" textAnchor="middle" fontSize="10" fill="#475569">Private S3</text>
          <text x="734" y="280" textAnchor="middle" fontSize="9.5" fill="#4338CA">0 Egress Fee</text>

          <line x1="158" y1="236" x2="196" y2="233" stroke="#0F766E" strokeWidth="1.6" markerEnd="url(#arrow-sys)" />
          <line x1="158" y1="268" x2="196" y2="278" stroke="#0F766E" strokeWidth="1.6" markerEnd="url(#arrow-sys)" />
          <line x1="356" y1="274" x2="400" y2="258" stroke="#0F766E" strokeWidth="1.6" markerEnd="url(#arrow-sys)" />
          <line x1="356" y1="284" x2="536" y2="284" stroke="#B45309" strokeWidth="1.4" strokeDasharray="4 3" markerEnd="url(#arrow-amb)" />
        </svg>
      </div>
      <figcaption className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-center text-xs leading-relaxed text-slate-600">
        Same application code runs in both Local Docker Compose Parity and Production Free-Tier Cloud — switched strictly via environment variables.
      </figcaption>
    </figure>
  );
}
