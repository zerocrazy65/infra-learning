export function PresignedUploadDiagram() {
  return (
    <figure
      data-testid="diagram-presigned-upload"
      className="my-7 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-xs">
        <span className="font-mono font-semibold text-slate-800">
          FIG 02 · DIRECT-TO-STORAGE S3 PRESIGNED UPLOAD SEQUENCE
        </span>
        <span className="font-mono text-[11px] text-teal-800">
          Max 5 MB · Private Bucket
        </span>
      </div>
      <div className="blueprint-canvas overflow-x-auto p-4 sm:p-5">
        <svg
          viewBox="0 0 820 268"
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="S3 Presigned PUT and GET Direct Upload Flow"
        >
          <defs>
            <marker id="arrow-s3-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
            </marker>
            <marker id="arrow-s3-ind" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#4338CA" />
            </marker>
          </defs>

          <rect x="24" y="14" width="156" height="46" rx="10" fill="#0F172A" />
          <text x="102" y="41" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">React Browser</text>

          <rect x="332" y="14" width="156" height="46" rx="10" fill="#0F766E" />
          <text x="410" y="41" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Express API</text>

          <rect x="640" y="14" width="156" height="46" rx="10" fill="#4338CA" />
          <text x="718" y="41" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">MinIO / R2 Bucket</text>

          <line x1="102" y1="60" x2="102" y2="250" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1.6" />
          <line x1="410" y1="60" x2="410" y2="250" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1.6" />
          <line x1="718" y1="60" x2="718" y2="250" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1.6" />

          <line x1="108" y1="96" x2="404" y2="96" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arrow-s3-teal)" />
          <rect x="130" y="74" width="256" height="18" rx="4" fill="#FFFFFF" />
          <text x="258" y="87" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#111827">1. POST /api/uploads/presign (MIME &lt;= 5MB)</text>

          <line x1="404" y1="136" x2="108" y2="136" stroke="#0F766E" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#arrow-s3-teal)" />
          <rect x="148" y="114" width="220" height="18" rx="4" fill="#F0FDFA" />
          <text x="258" y="127" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0F766E">2. Signed PUT URL (5m TTL) + objectKey</text>

          <line x1="108" y1="180" x2="712" y2="180" stroke="#4338CA" strokeWidth="2.4" markerEnd="url(#arrow-s3-ind)" />
          <rect x="210" y="156" width="400" height="20" rx="5" fill="#EEF2FF" stroke="#C7D2FE" />
          <text x="410" y="170" textAnchor="middle" fontSize="11" fontWeight="700" fill="#3730A3">3. Direct HTTP PUT (Binary Image/PDF — Bypasses Express RAM)</text>

          <line x1="108" y1="226" x2="404" y2="226" stroke="#059669" strokeWidth="1.8" markerEnd="url(#arrow-s3-teal)" />
          <rect x="128" y="204" width="260" height="18" rx="4" fill="#ECFDF5" />
          <text x="258" y="217" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#065F46">4. POST /api/tasks/:id/attachments (Save DB)</text>
        </svg>
      </div>
      <figcaption className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-center text-xs leading-relaxed text-slate-600">
        Direct-to-storage Presigned PUT uploads protect Render&apos;s 512 MB RAM ceiling while keeping buckets 100% private.
      </figcaption>
    </figure>
  );
}
