export function ComposeNetworkDiagram() {
  return (
    <figure
      data-testid="diagram-compose-network"
      className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 820 260"
          className="h-auto w-full min-w-[600px]"
          role="img"
          aria-label="6-Service Docker Compose Bridge Network and Named Volumes"
        >
          <rect x="16" y="16" width="788" height="228" rx="16" fill="#F8FAFC" stroke="#94A3B8" strokeDasharray="6 4" strokeWidth="1.6" />
          <text x="34" y="40" fontSize="12" fontWeight="700" fill="#0F172A">Docker Bridge Network (Internal DNS by Service Name)</text>

          {/* Edge */}
          <rect x="34" y="64" width="144" height="122" rx="12" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
          <text x="106" y="108" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0369A1">nginx</text>
          <text x="106" y="128" textAnchor="middle" fontSize="10.5" fill="#0369A1">Exposed :80</text>
          <text x="106" y="148" textAnchor="middle" fontSize="9.5" fill="#475569">Public Entry</text>

          {/* App Tier */}
          <rect x="234" y="60" width="180" height="54" rx="10" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
          <text x="324" y="84" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">frontend (:8080)</text>
          <text x="324" y="102" textAnchor="middle" fontSize="10" fill="#64748B">VITE_API_URL=""</text>

          <rect x="234" y="132" width="180" height="62" rx="10" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.6" />
          <text x="324" y="157" textAnchor="middle" fontSize="12" fontWeight="700" fill="#166534">backend (:4000)</text>
          <text x="324" y="176" textAnchor="middle" fontSize="9.5" fill="#15803D">depends_on: service_healthy</text>

          {/* Data Tier */}
          <rect x="476" y="54" width="150" height="52" rx="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
          <text x="551" y="77" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A">postgres (:5432)</text>
          <text x="551" y="94" textAnchor="middle" fontSize="9.5" fill="#0284C7">pg_isready health</text>

          <rect x="476" y="116" width="150" height="46" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <text x="551" y="137" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400E">redis (:6379)</text>
          <text x="551" y="152" textAnchor="middle" fontSize="9.5" fill="#B45309">redis-cli ping</text>

          <rect x="476" y="172" width="150" height="54" rx="10" fill="#F3E8FF" stroke="#7C3AED" strokeWidth="1.5" />
          <text x="551" y="195" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#5B21B6">minio (:9000/:9001)</text>
          <text x="551" y="212" textAnchor="middle" fontSize="9.5" fill="#6D28D9">+ minio-init bucket</text>

          {/* Volumes */}
          <rect x="656" y="60" width="128" height="40" rx="8" fill="#0F172A" />
          <text x="720" y="84" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#FFFFFF">vol: pg_data</text>

          <rect x="656" y="178" width="128" height="40" rx="8" fill="#0F172A" />
          <text x="720" y="202" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#FFFFFF">vol: minio_data</text>

          {/* Connectors */}
          <line x1="178" y1="100" x2="234" y2="88" stroke="#475569" strokeWidth="1.5" />
          <line x1="178" y1="142" x2="234" y2="160" stroke="#475569" strokeWidth="1.5" />
          <line x1="414" y1="150" x2="476" y2="82" stroke="#0284C7" strokeWidth="1.4" />
          <line x1="414" y1="162" x2="476" y2="139" stroke="#D97706" strokeWidth="1.4" />
          <line x1="414" y1="174" x2="476" y2="198" stroke="#7C3AED" strokeWidth="1.4" />
          <line x1="626" y1="80" x2="656" y2="80" stroke="#0F172A" strokeWidth="1.5" />
          <line x1="626" y1="198" x2="656" y2="198" stroke="#0F172A" strokeWidth="1.5" />
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-xs text-slate-500">
        Six containers communicate by service name DNS inside Docker&apos;s private network; named volumes preserve data across restarts.
      </figcaption>
    </figure>
  );
}
