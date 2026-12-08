export function CacheAsideDiagram() {
  return (
    <figure
      data-testid="diagram-cache-aside"
      className="my-7 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-xs">
        <span className="font-mono font-semibold text-slate-800">
          FIG 03 · REDIS CACHE-ASIDE &amp; GRACEFUL FALLBACK
        </span>
        <span className="font-mono text-[11px] text-amber-800">
          TTL 60s · SCAN Invalidation
        </span>
      </div>
      <div className="blueprint-canvas overflow-x-auto p-4 sm:p-5">
        <svg
          viewBox="0 0 820 226"
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="Redis Cache-Aside Pattern with 60s TTL and PostgreSQL Fallback"
        >
          <defs>
            <marker id="arrow-cache" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
            </marker>
          </defs>

          <rect x="20" y="76" width="150" height="74" rx="12" fill="#0F172A" />
          <text x="95" y="106" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">GET /api/tasks</text>
          <text x="95" y="126" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#5EEAD4">userId + queryHash</text>

          <rect x="234" y="22" width="192" height="72" rx="12" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.6" />
          <text x="330" y="52" textAnchor="middle" fontSize="12" fontWeight="700" fill="#92400E">1. Check Redis</text>
          <text x="330" y="72" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#B45309">tasks:uid:hash (60s)</text>

          <rect x="516" y="22" width="280" height="72" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth="1.6" />
          <text x="656" y="52" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">CACHE HIT (X-Cache: HIT)</text>
          <text x="656" y="72" textAnchor="middle" fontSize="10" fill="#047857">Return JSON immediately (~3ms)</text>

          <rect x="234" y="132" width="192" height="72" rx="12" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.6" />
          <text x="330" y="162" textAnchor="middle" fontSize="12" fontWeight="700" fill="#115E59">2. Query PostgreSQL</text>
          <text x="330" y="182" textAnchor="middle" fontSize="10" fill="#0F766E">On MISS or Redis Offline</text>

          <rect x="516" y="132" width="280" height="72" rx="12" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
          <text x="656" y="160" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#111827">Write Invalidation (POST/PATCH/DEL)</text>
          <text x="656" y="180" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#475569">SCAN + DEL tasks:userId:*</text>

          <line x1="170" y1="98" x2="230" y2="64" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arrow-cache)" />
          <line x1="426" y1="58" x2="512" y2="58" stroke="#059669" strokeWidth="1.8" markerEnd="url(#arrow-cache)" />
          <line x1="330" y1="94" x2="330" y2="128" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arrow-cache)" />
          <rect x="338" y="102" width="84" height="18" rx="4" fill="#FFFFFF" />
          <text x="380" y="114" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F766E">MISS / Down</text>
          <line x1="426" y1="168" x2="512" y2="168" stroke="#64748B" strokeWidth="1.4" strokeDasharray="4 3" />
        </svg>
      </div>
      <figcaption className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-center text-xs leading-relaxed text-slate-600">
        รูปแบบ Cache-Aside เร่งความเร็วการอ่านรายการ Task (TTL 60 วิ) และ fallback กลับไปอ่าน PostgreSQL ได้อย่างปลอดภัยเมื่อ Redis ล่ม
      </figcaption>
    </figure>
  );
}
