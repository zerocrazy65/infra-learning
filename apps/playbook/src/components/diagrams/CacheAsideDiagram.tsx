export function CacheAsideDiagram() {
  return (
    <figure
      data-testid="diagram-cache-aside"
      className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 820 220"
          className="h-auto w-full min-w-[600px]"
          role="img"
          aria-label="Redis Cache-Aside Pattern with 60s TTL and PostgreSQL Fallback"
        >
          <defs>
            <marker id="arrow-cache" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
            </marker>
          </defs>

          <rect x="20" y="72" width="146" height="72" rx="12" fill="#0F172A" />
          <text x="93" y="102" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">GET /api/tasks</text>
          <text x="93" y="122" textAnchor="middle" fontSize="10" fill="#94A3B8">userId + queryHash</text>

          <rect x="234" y="24" width="184" height="68" rx="12" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
          <text x="326" y="52" textAnchor="middle" fontSize="12" fontWeight="700" fill="#92400E">1. Check Redis</text>
          <text x="326" y="72" textAnchor="middle" fontSize="10" fill="#B45309">tasks:userId:hash (TTL 60s)</text>

          <rect x="516" y="24" width="276" height="68" rx="12" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.6" />
          <text x="654" y="52" textAnchor="middle" fontSize="12" fontWeight="700" fill="#166534">CACHE HIT (X-Cache: HIT)</text>
          <text x="654" y="72" textAnchor="middle" fontSize="10" fill="#15803D">Return JSON immediately (~3ms)</text>

          <rect x="234" y="128" width="184" height="68" rx="12" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
          <text x="326" y="156" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0369A1">2. Query PostgreSQL</text>
          <text x="326" y="176" textAnchor="middle" fontSize="10" fill="#0369A1">On MISS or Redis Error</text>

          <rect x="516" y="128" width="276" height="68" rx="12" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          <text x="654" y="154" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A">Write Invalidation (POST/PATCH/DEL)</text>
          <text x="654" y="174" textAnchor="middle" fontSize="10" fill="#475569">SCAN + DEL tasks:userId:*</text>

          <line x1="166" y1="92" x2="230" y2="62" stroke="#475569" strokeWidth="1.6" markerEnd="url(#arrow-cache)" />
          <line x1="418" y1="58" x2="512" y2="58" stroke="#16A34A" strokeWidth="1.8" markerEnd="url(#arrow-cache)" />
          <line x1="326" y1="92" x2="326" y2="124" stroke="#0284C7" strokeWidth="1.6" markerEnd="url(#arrow-cache)" />
          <text x="336" y="114" fontSize="10" fontWeight="600" fill="#0284C7">MISS / Down</text>
          <line x1="418" y1="162" x2="512" y2="162" stroke="#64748B" strokeWidth="1.4" strokeDasharray="4 3" />
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-xs text-slate-500">
        Cache-Aside accelerates repeat task reads with a 60s TTL while degrading safely to PostgreSQL if Redis is offline.
      </figcaption>
    </figure>
  );
}
