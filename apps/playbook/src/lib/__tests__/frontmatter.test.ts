import { describe, expect, it } from 'vitest';
import { parseFrontmatter } from '../frontmatter';

describe('parseFrontmatter', () => {
  it('parses LF frontmatter scalars, numbers, inline arrays, and block arrays', () => {
    const raw = `---
id: "03-01"
module: "03-storage-and-caching"
moduleTitle: "Object Storage & Caching"
order: 10
title: "S3 Presigned URL File Uploads"
subtitle: "Direct browser-to-storage uploads"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["@aws-sdk/client-s3", "MinIO", "Cloudflare R2"]
diagram: "presigned-upload"
checklist:
  - "Run local MinIO container"
  - "Implement presign endpoint"
---

## Why This Matters
Body text here.
`;

    const result = parseFrontmatter(raw);
    expect(result.data.id).toBe('03-01');
    expect(result.data.order).toBe(10);
    expect(result.data.estimatedMinutes).toBe(35);
    expect(result.data.tools).toEqual([
      '@aws-sdk/client-s3',
      'MinIO',
      'Cloudflare R2',
    ]);
    expect(result.data.checklist).toEqual([
      'Run local MinIO container',
      'Implement presign endpoint',
    ]);
    expect(result.content.trim()).toBe('## Why This Matters\nBody text here.');
  });

  it('handles CRLF line endings identically to LF', () => {
    const raw =
      '---\r\nid: "00-01"\r\norder: 1\r\ntools: ["Docker", "Nginx"]\r\nchecklist:\r\n  - "Step one"\r\n---\r\n\r\n# Hello\r\n';
    const result = parseFrontmatter(raw);
    expect(result.data.id).toBe('00-01');
    expect(result.data.order).toBe(1);
    expect(result.data.tools).toEqual(['Docker', 'Nginx']);
    expect(result.data.checklist).toEqual(['Step one']);
    expect(result.content.trim()).toBe('# Hello');
  });

  it('preserves colons inside quoted string values', () => {
    const raw = `---
title: "Auth: HttpOnly Cookie & CORS"
subtitle: "Mapping tasks.katapat.dev -> api.tasks.katapat.dev: port 443"
---

Content
`;
    const result = parseFrontmatter(raw);
    expect(result.data.title).toBe('Auth: HttpOnly Cookie & CORS');
    expect(result.data.subtitle).toBe(
      'Mapping tasks.katapat.dev -> api.tasks.katapat.dev: port 443'
    );
  });

  it('returns empty data and full content when no frontmatter fence exists', () => {
    const raw = '## Plain markdown\nNo fence here.';
    const result = parseFrontmatter(raw);
    expect(result.data).toEqual({});
    expect(result.content).toBe(raw);
  });
});
