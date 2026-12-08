export function NginxProxyDiagram() {
  return (
    <figure
      data-testid="diagram-nginx-proxy"
      className="my-7 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-xs">
        <span className="font-mono font-semibold text-slate-800">
          FIG 05 · NGINX REVERSE PROXY ROUTING &amp; HEADER FORWARDING
        </span>
        <span className="font-mono text-[11px] text-teal-800">
          Same-Origin Gateway (:80)
        </span>
      </div>
      <div className="blueprint-canvas overflow-x-auto p-4 sm:p-5">
        <svg
          viewBox="0 0 820 232"
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="Nginx Reverse Proxy Path Routing and Header Forwarding"
        >
          <defs>
            <marker id="arrow-ngx" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
            </marker>
          </defs>

          <rect x="20" y="72" width="152" height="88" rx="12" fill="#0F172A" />
          <text x="96" y="106" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Client Browser</text>
          <text x="96" y="126" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#94A3B8">http://localhost</text>
          <text x="96" y="144" textAnchor="middle" fontSize="9.5" fill="#5EEAD4">1 Origin · Zero CORS</text>

          <rect x="240" y="38" width="240" height="156" rx="14" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.8" />
          <text x="360" y="65" textAnchor="middle" fontSize="12" fontWeight="700" fill="#115E59">Nginx Reverse Proxy (:80)</text>
          <rect x="258" y="80" width="204" height="42" rx="8" fill="#FFFFFF" stroke="#99F6E4" />
          <text x="360" y="98" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#111827">location /</text>
          <text x="360" y="114" textAnchor="middle" fontSize="9.5" fill="#475569">proxy_pass http://frontend:8080</text>
          <rect x="258" y="134" width="204" height="46" rx="8" fill="#FFFFFF" stroke="#99F6E4" />
          <text x="360" y="152" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#111827">location /api/</text>
          <text x="360" y="168" textAnchor="middle" fontSize="9.5" fill="#475569">Host · X-Real-IP · X-Forwarded-For</text>

          <rect x="556" y="40" width="244" height="66" rx="12" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
          <text x="678" y="69" textAnchor="middle" fontSize="12" fontWeight="700" fill="#111827">Frontend Container (:8080)</text>
          <text x="678" y="89" textAnchor="middle" fontSize="10" fill="#475569">React SPA Static Files</text>

          <rect x="556" y="126" width="244" height="66" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
          <text x="678" y="155" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">Backend Container (:4000)</text>
          <text x="678" y="175" textAnchor="middle" fontSize="10" fill="#047857">Express API (trust proxy = 1)</text>

          <line x1="172" y1="116" x2="236" y2="116" stroke="#0F766E" strokeWidth="2" markerEnd="url(#arrow-ngx)" />
          <line x1="480" y1="98" x2="552" y2="76" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arrow-ngx)" />
          <line x1="480" y1="156" x2="552" y2="158" stroke="#059669" strokeWidth="1.8" markerEnd="url(#arrow-ngx)" />
        </svg>
      </div>
      <figcaption className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-center text-xs leading-relaxed text-slate-600">
        Nginx unites static frontend and Express API under one local origin; in production, Vercel Edge and Render Ingress replace this layer.
      </figcaption>
    </figure>
  );
}
