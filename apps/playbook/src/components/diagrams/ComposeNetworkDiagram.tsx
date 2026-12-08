export function ComposeNetworkDiagram() {
  return (
    <figure
      data-testid="diagram-compose-network"
      className="my-7 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-xs">
        <span className="font-mono font-semibold text-slate-800">
          FIG 06 · 6-SERVICE DOCKER COMPOSE NETWORK &amp; VOLUMES
        </span>
        <span className="font-mono text-[11px] text-teal-800">
          docker compose up --build
        </span>
      </div>
      <div className="blueprint-canvas overflow-x-auto p-4 sm:p-5">
        <svg
          viewBox="0 0 820 264"
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="6-Service Docker Compose Bridge Network and Named Volumes"
        >
          <rect x="16" y="14" width="788" height="236" rx="16" fill="#FFFFFF" fillOpacity="0.92" stroke="#94A3B8" strokeDasharray="6 4" strokeWidth="1.6" />
          <text x="34" y="38" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#111827">Docker Bridge Network (Internal Service-Name DNS)</text>

          <rect x="34" y="64" width="144" height="128" rx="12" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.6" />
          <text x="106" y="110" textAnchor="middle" fontSize="13" fontWeight="700" fill="#115E59">nginx</text>
          <text x="106" y="130" textAnchor="middle" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#0F766E">Exposed :80</text>
          <text x="106" y="150" textAnchor="middle" fontSize="9.5" fill="#475569">Public Entry</text>

          <rect x="234" y="60" width="182" height="56" rx="10" fill="#F8F7F4" stroke="#475569" strokeWidth="1.5" />
          <text x="325" y="84" textAnchor="middle" fontSize="12" fontWeight="700" fill="#111827">frontend (:8080)</text>
          <text x="325" y="102" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#475569">VITE_API_URL=&quot;&quot;</text>

          <rect x="234" y="134" width="182" height="64" rx="10" fill="#ECFDF5" stroke="#059669" strokeWidth="1.6" />
          <text x="325" y="160" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">backend (:4000)</text>
          <text x="325" y="179" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#047857">service_healthy</text>

          <rect x="476" y="54" width="152" height="54" rx="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
          <text x="552" y="78" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#111827">postgres (:5432)</text>
          <text x="552" y="95" textAnchor="middle" fontSize="9.5" fill="#0F766E">pg_isready health</text>

          <rect x="476" y="118" width="152" height="48" rx="10" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
          <text x="552" y="140" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400E">redis (:6379)</text>
          <text x="552" y="155" textAnchor="middle" fontSize="9.5" fill="#B45309">redis-cli ping</text>

          <rect x="476" y="176" width="152" height="54" rx="10" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.5" />
          <text x="552" y="199" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#3730A3">minio (:9000/:9001)</text>
          <text x="552" y="216" textAnchor="middle" fontSize="9.5" fill="#4338CA">+ minio-init bucket</text>

          <rect x="658" y="61" width="128" height="40" rx="8" fill="#0F172A" />
          <text x="722" y="85" textAnchor="middle" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace" fill="#5EEAD4">vol: pg_data</text>

          <rect x="658" y="183" width="128" height="40" rx="8" fill="#0F172A" />
          <text x="722" y="207" textAnchor="middle" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace" fill="#C7D2FE">vol: minio_data</text>

          <line x1="178" y1="100" x2="234" y2="88" stroke="#475569" strokeWidth="1.5" />
          <line x1="178" y1="146" x2="234" y2="164" stroke="#475569" strokeWidth="1.5" />
          <line x1="416" y1="152" x2="476" y2="82" stroke="#0F766E" strokeWidth="1.5" />
          <line x1="416" y1="164" x2="476" y2="142" stroke="#D97706" strokeWidth="1.5" />
          <line x1="416" y1="176" x2="476" y2="202" stroke="#4338CA" strokeWidth="1.5" />
          <line x1="628" y1="81" x2="658" y2="81" stroke="#0F172A" strokeWidth="1.6" />
          <line x1="628" y1="203" x2="658" y2="203" stroke="#0F172A" strokeWidth="1.6" />
        </svg>
      </div>
      <figcaption className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-center text-xs leading-relaxed text-slate-600">
        Six containers communicate by service name DNS inside Docker&apos;s private network; named volumes preserve data across restarts.
      </figcaption>
    </figure>
  );
}
