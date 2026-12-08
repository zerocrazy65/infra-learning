export function NginxProxyDiagram() {
  return (
    <figure
      data-testid="diagram-nginx-proxy"
      className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 820 230"
          className="h-auto w-full min-w-[600px]"
          role="img"
          aria-label="Nginx Reverse Proxy Path Routing and Header Forwarding"
        >
          <defs>
            <marker id="arrow-ngx" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369A1" />
            </marker>
          </defs>

          <rect x="20" y="72" width="150" height="84" rx="12" fill="#0F172A" />
          <text x="95" y="106" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Client Browser</text>
          <text x="95" y="126" textAnchor="middle" fontSize="10" fill="#94A3B8">http://localhost</text>
          <text x="95" y="142" textAnchor="middle" fontSize="9.5" fill="#38BDF8">1 Origin · Zero CORS</text>

          <rect x="242" y="40" width="234" height="150" rx="14" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
          <text x="359" y="66" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#0369A1">Nginx Reverse Proxy (:80)</text>
          <rect x="260" y="80" width="198" height="40" rx="8" fill="#FFFFFF" stroke="#7DD3FC" />
          <text x="359" y="98" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">location /</text>
          <text x="359" y="112" textAnchor="middle" fontSize="9.5" fill="#475569">proxy_pass http://frontend:8080</text>
          <rect x="260" y="132" width="198" height="44" rx="8" fill="#FFFFFF" stroke="#7DD3FC" />
          <text x="359" y="150" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">location /api/</text>
          <text x="359" y="166" textAnchor="middle" fontSize="9.5" fill="#475569">Host · X-Real-IP · X-Forwarded-For</text>

          <rect x="556" y="42" width="240" height="62" rx="12" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <text x="676" y="70" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">Frontend Container (:8080)</text>
          <text x="676" y="88" textAnchor="middle" fontSize="10" fill="#475569">React SPA Static Files</text>

          <rect x="556" y="126" width="240" height="62" rx="12" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
          <text x="676" y="154" textAnchor="middle" fontSize="12" fontWeight="700" fill="#166534">Backend Container (:4000)</text>
          <text x="676" y="172" textAnchor="middle" fontSize="10" fill="#15803D">Express API (trust proxy = 1)</text>

          <line x1="170" y1="114" x2="238" y2="114" stroke="#0369A1" strokeWidth="2" markerEnd="url(#arrow-ngx)" />
          <line x1="476" y1="96" x2="552" y2="76" stroke="#0369A1" strokeWidth="1.8" markerEnd="url(#arrow-ngx)" />
          <line x1="476" y1="154" x2="552" y2="156" stroke="#16A34A" strokeWidth="1.8" markerEnd="url(#arrow-ngx)" />
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-xs text-slate-500">
        Nginx unites static frontend and Express API under one local origin; in production, Vercel Edge and Render Ingress replace this layer.
      </figcaption>
    </figure>
  );
}
