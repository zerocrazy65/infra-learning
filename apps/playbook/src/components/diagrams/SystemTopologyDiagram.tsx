export function SystemTopologyDiagram() {
  return (
    <figure
      data-testid="diagram-system-topology"
      className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 820 320"
          className="h-auto w-full min-w-[600px]"
          role="img"
          aria-label="Local Docker Parity vs Production Free-Tier Cloud Topology"
        >
          <defs>
            <marker id="arrow-sys" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
            </marker>
          </defs>

          {/* Local Mode Band */}
          <rect x="12" y="14" width="796" height="132" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
          <text x="28" y="38" fontSize="12" fontWeight="700" fill="#0F172A">LOCAL PARITY (Docker Compose · http://localhost)</text>

          <rect x="28" y="54" width="115" height="68" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="85" y="83" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">Browser</text>
          <text x="85" y="102" textAnchor="middle" fontSize="10" fill="#475569">Same-Origin</text>

          <rect x="184" y="54" width="130" height="68" rx="10" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          <text x="249" y="83" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0369A1">Nginx :80</text>
          <text x="249" y="102" textAnchor="middle" fontSize="10" fill="#0369A1">/ &amp; /api Proxy</text>

          <rect x="356" y="48" width="132" height="36" rx="8" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
          <text x="422" y="70" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">Frontend :8080</text>

          <rect x="356" y="92" width="132" height="36" rx="8" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.2" />
          <text x="422" y="114" textAnchor="middle" fontSize="11" fontWeight="600" fill="#166534">Express API :4000</text>

          <rect x="546" y="46" width="242" height="84" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeDasharray="4 3" />
          <text x="667" y="68" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">PostgreSQL 16 (:5432)</text>
          <text x="667" y="90" textAnchor="middle" fontSize="11" fontWeight="600" fill="#B45309">Redis 7 (:6379)</text>
          <text x="667" y="112" textAnchor="middle" fontSize="11" fontWeight="600" fill="#7C3AED">MinIO S3 (:9000)</text>

          <line x1="143" y1="88" x2="180" y2="88" stroke="#475569" strokeWidth="1.6" markerEnd="url(#arrow-sys)" />
          <line x1="314" y1="74" x2="352" y2="66" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
          <line x1="314" y1="100" x2="352" y2="108" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
          <line x1="488" y1="110" x2="542" y2="88" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />

          {/* Production Mode Band */}
          <rect x="12" y="164" width="796" height="142" rx="14" fill="#F0F9FF" stroke="#7DD3FC" strokeWidth="1.5" />
          <text x="28" y="188" fontSize="12" fontWeight="700" fill="#0C4A6E">PRODUCTION FREE-TIER CLOUD (*.katapat.dev · Same-Site HttpOnly Cookie)</text>

          <rect x="28" y="206" width="128" height="76" rx="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
          <text x="92" y="236" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">User Browser</text>
          <text x="92" y="254" textAnchor="middle" fontSize="10" fill="#0369A1">Domain=.katapat.dev</text>
          <text x="92" y="269" textAnchor="middle" fontSize="10" fill="#475569">Direct R2 PUT/GET</text>

          <rect x="200" y="204" width="150" height="36" rx="8" fill="#0F172A" />
          <text x="275" y="226" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">Vercel · tasks.katapat.dev</text>

          <rect x="200" y="250" width="150" height="38" rx="8" fill="#16A34A" />
          <text x="275" y="267" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">Render Docker API</text>
          <text x="275" y="281" textAnchor="middle" fontSize="9.5" fill="#DCFCE7">api.tasks.katapat.dev</text>

          <rect x="406" y="204" width="122" height="84" rx="10" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="1.5" />
          <text x="467" y="235" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A">Neon</text>
          <text x="467" y="253" textAnchor="middle" fontSize="10" fill="#475569">Serverless PG</text>
          <text x="467" y="269" textAnchor="middle" fontSize="9.5" fill="#0369A1">Pooled + Direct</text>

          <rect x="542" y="204" width="118" height="84" rx="10" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.5" />
          <text x="601" y="235" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400E">Upstash</text>
          <text x="601" y="253" textAnchor="middle" fontSize="10" fill="#475569">TLS Redis</text>
          <text x="601" y="269" textAnchor="middle" fontSize="9.5" fill="#B45309">60s Fallback</text>

          <rect x="674" y="204" width="118" height="84" rx="10" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="1.5" />
          <text x="733" y="235" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#5B21B6">Cloudflare R2</text>
          <text x="733" y="253" textAnchor="middle" fontSize="10" fill="#475569">Private S3</text>
          <text x="733" y="269" textAnchor="middle" fontSize="9.5" fill="#6D28D9">0 Egress Fee</text>

          <line x1="156" y1="226" x2="196" y2="222" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
          <line x1="156" y1="258" x2="196" y2="266" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
          <line x1="350" y1="266" x2="402" y2="250" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
          <line x1="350" y1="272" x2="538" y2="272" stroke="#D97706" strokeWidth="1.3" strokeDasharray="4 3" markerEnd="url(#arrow-sys)" />
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-xs text-slate-500">
        Same application code runs in both Local Docker Compose Parity and Production Free-Tier Cloud — switched strictly via environment variables.
      </figcaption>
    </figure>
  );
}
