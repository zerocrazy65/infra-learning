export function PresignedUploadDiagram() {
  return (
    <figure
      data-testid="diagram-presigned-upload"
      className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 820 260"
          className="h-auto w-full min-w-[600px]"
          role="img"
          aria-label="S3 Presigned PUT and GET Direct Upload Flow"
        >
          <defs>
            <marker id="arrow-s3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369A1" />
            </marker>
          </defs>

          {/* Actors */}
          <rect x="24" y="16" width="150" height="44" rx="10" fill="#0F172A" />
          <text x="99" y="42" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">React Browser</text>

          <rect x="335" y="16" width="150" height="44" rx="10" fill="#0369A1" />
          <text x="410" y="42" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Express API</text>

          <rect x="646" y="16" width="150" height="44" rx="10" fill="#6D28D9" />
          <text x="721" y="42" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">MinIO / R2 Bucket</text>

          {/* Lifelines */}
          <line x1="99" y1="60" x2="99" y2="242" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1.5" />
          <line x1="410" y1="60" x2="410" y2="242" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1.5" />
          <line x1="721" y1="60" x2="721" y2="242" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1.5" />

          {/* Step 1 */}
          <line x1="104" y1="92" x2="404" y2="92" stroke="#0369A1" strokeWidth="1.8" markerEnd="url(#arrow-s3)" />
          <text x="254" y="85" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">1. POST /api/uploads/presign (MIME + Size &lt;= 5MB)</text>

          {/* Step 2 */}
          <line x1="404" y1="128" x2="104" y2="128" stroke="#0369A1" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#arrow-s3)" />
          <text x="254" y="121" textAnchor="middle" fontSize="11" fill="#0369A1">2. Signed PUT URL (5m TTL) + objectKey</text>

          {/* Step 3 */}
          <line x1="104" y1="168" x2="715" y2="168" stroke="#6D28D9" strokeWidth="2.2" markerEnd="url(#arrow-s3)" />
          <text x="410" y="160" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#5B21B6">3. Direct HTTP PUT (Binary Image/PDF — Bypasses Express RAM!)</text>

          {/* Step 4 */}
          <line x1="104" y1="214" x2="404" y2="214" stroke="#16A34A" strokeWidth="1.8" markerEnd="url(#arrow-s3)" />
          <text x="254" y="207" textAnchor="middle" fontSize="11" fontWeight="600" fill="#166534">4. POST /api/tasks/:id/attachments (Save metadata to PG)</text>
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-xs text-slate-500">
        Direct-to-storage Presigned PUT uploads protect Render&apos;s 512 MB RAM ceiling while keeping buckets 100% private.
      </figcaption>
    </figure>
  );
}
