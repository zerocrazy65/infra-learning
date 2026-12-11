---
id: "02-02"
module: "02-local-frontend"
moduleTitle: "สร้าง Local Frontend App"
order: 9
title: "หน้า Task Dashboard, UX อัปโหลดไฟล์ และรับมือ Cold Start"
subtitle: "สร้าง TaskForm, TaskList, FileUploader 3 ขั้นตอน, แจ้งเตือน Render Cold Start และเทสต์ UI"
estimatedMinutes: 35
difficulty: "intermediate"
tools: ["React", "Tailwind CSS", "Fetch API", "Vitest", "Testing Library"]
checklist:
  - "สร้าง TaskForm และ TaskList ที่กรองตามสถานะและสลับสถานะงานได้สะดวก"
  - "สร้าง FileUploader ที่ทำงานครบ 3 ขั้นตอนของ Presigned URL พร้อมตรวจขนาดและนามสกุลไฟล์"
  - "เพิ่มแบนเนอร์แจ้งเตือนเมื่อ Render Free-Tier ใช้เวลาปลุกเซิร์ฟเวอร์เกิน 3 วินาที"
  - "เขียนและรัน Frontend Component Test ใน src/__tests__/TaskList.test.tsx ให้ผ่าน"
---

## ทำไมเรื่องนี้ถึงสำคัญ

โครงสร้างพื้นฐานส่งผลต่อประสบการณ์ผู้ใช้ (UX) โดยตรง มี 2 เรื่องจริงจากฝั่ง Cloud ที่ต้องออกแบบรองรับในโค้ด React:
1. **การอัปโหลดตรงเข้า S3/R2 (Presigned URL):** คอมโพเนนต์ `FileUploader` ต้องตรวจชนิด/ขนาดไฟล์เบื้องต้น, ขอ Presigned `PUT` URL จาก Express, ยิง `PUT` ส่งไฟล์ดิบตรงไป R2/MinIO (โดย **ไม่** แนบ `credentials: 'include'`), แล้วค่อยแจ้ง Express ให้บันทึก Metadata ลง DB
2. **Render Free-Tier Cold Start:** เมื่อผู้สัมภาษณ์เปิดลิงก์พอร์ตโฟลิโอของคุณหลังไม่มีคนเข้าเกิน 15 นาที Request แรกจะใช้เวลา ~30–50 วินาที การขึ้นข้อความแจ้งชัดเจนหลังผ่านไป 3 วินาที (*"กำลังปลุกเซิร์ฟเวอร์ Render Free-Tier (~30 วินาที)..."*) จะเปลี่ยนอาการเหมือนเว็บค้างให้กลายเป็นจุดโชว์ความเข้าใจระบบ

## เครื่องมือและแนวคิดหลัก

- **3 ขั้นตอนการอัปโหลดจากฝั่ง Client:**
  1. `POST /api/uploads/presign` → ได้ `{ uploadUrl, objectKey }`
  2. `PUT uploadUrl` พร้อม body เป็น `file` ดิบและ header `Content-Type` ตรงกันเป๊ะ → อัปโหลดตรงเข้า MinIO / R2
  3. `POST /api/tasks/:id/attachments` → บันทึก Metadata ลง PostgreSQL
- **Client-Side Validation (เพื่อ UX ไม่ใช่ Security):** ดักไฟล์เกิน `5 MB` หรือไม่ใช่รูป/PDF ตั้งแต่หน้าบ้านเพื่อประหยัดเวลา ส่วน Backend จะตรวจซ้ำอีกครั้งเป็นด่านความปลอดภัยจริง
- **Vitest + `@testing-library/react`:** เทสต์หน้าตาและพฤติกรรมคอมโพเนนต์ใน `jsdom` ได้รวดเร็ว

## ขั้นตอนการลงมือสร้าง

### 1. สร้าง `src/components/FileUploader.tsx`

`FileUploader.tsx` คือคอมโพเนนต์ปุ่มแนบไฟล์ประจำแต่ละ Task ที่รวมขั้นตอนทั้งหมดไว้ในตัวเดียว: ตรวจชนิด/ขนาดไฟล์เบื้องต้นฝั่งเบราว์เซอร์ → ขอ Presigned `PUT` URL จาก Express → ยิงไฟล์ตรงเข้า MinIO/R2 → แจ้ง Express บันทึกข้อมูลไฟล์ลง DB แล้วรีเฟรชรายการ

```tsx
import { useState } from 'react';
import { apiFetch } from '../lib/api';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

interface Props {
  taskId: string;
  onUploaded: () => void;
}

export function FileUploader({ taskId, onUploaded }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('รองรับเฉพาะไฟล์ JPEG, PNG, WebP และ PDF เท่านั้น');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('ขนาดไฟล์ต้องไม่เกิน 5 MB');
      return;
    }

    setUploading(true);
    try {
      // ขั้นตอน 1: ขอ Presigned PUT URL จาก Express
      const { uploadUrl, objectKey } = await apiFetch<{
        uploadUrl: string;
        objectKey: string;
      }>('/api/uploads/presign', {
        method: 'POST',
        body: JSON.stringify({
          taskId,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      });

      // ขั้นตอน 2: อัปโหลดไฟล์ดิบตรงเข้า S3 / R2 / MinIO (ห้ามใส่ credentials: 'include')
      const putRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Storage upload failed (${putRes.status})`);
      }

      // ขั้นตอน 3: บันทึก Metadata ลง PostgreSQL
      await apiFetch(`/api/tasks/${taskId}/attachments`, {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          objectKey,
        }),
      });

      onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'อัปโหลดไม่สำเร็จ');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div className="mt-2">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded border px-3 py-1.5 text-sm">
        <span>{uploading ? 'กำลังอัปโหลด...' : 'แนบรูปภาพ / PDF'}</span>
        <input
          type="file"
          className="hidden"
          accept={ALLOWED_TYPES.join(',')}
          disabled={uploading}
          onChange={handleFileChange}
        />
      </label>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
```

### 2. แจ้งเตือน Render Cold Start ใน `DashboardPage.tsx`

เราตั้งเวลาหน่วง 3 วินาทีระหว่างรอโหลดรายการงานครั้งแรก — ถ้าเซิร์ฟเวอร์ตื่นอยู่แล้วข้อมูลจะมาก่อน 3 วินาทีและข้อความนี้จะไม่ขึ้นกวนใจ แต่ถ้า Render Free-Tier กำลังตื่นจากโหมดหลับ ผู้ใช้จะเห็นแบนเนอร์อธิบายชัดเจนแทนที่จะเข้าใจผิดว่าเว็บค้าง:

```tsx
const [wakingUp, setWakingUp] = useState(false);

useEffect(() => {
  if (!loadingTasks) {
    setWakingUp(false);
    return;
  }
  const timer = window.setTimeout(() => setWakingUp(true), 3000);
  return () => window.clearTimeout(timer);
}, [loadingTasks]);
```

เมื่อ `wakingUp` เป็น `true` ให้แสดงแถบแจ้งเตือนนุ่ม ๆ ว่า *"กำลังปลุก Backend บน Render Free-Tier (~30 วินาทีสำหรับการเปิดใช้งานครั้งแรก)..."*

### 3. เขียนเทสต์คอมโพเนนต์ (`src/__tests__/TaskList.test.tsx`)

`TaskList.test.tsx` คือไฟล์ทดสอบหน้าตาและพฤติกรรมของคอมโพเนนต์ React ใน `jsdom` โดยส่งข้อมูล Task จำลองเข้าไปตรง ๆ เพื่อยืนยันว่าหน้าเว็บแสดงผลถูกต้องโดยไม่ต้องเปิดเบราว์เซอร์หรือรัน Backend จริง (และเอาไปรันบน GitHub Actions CI ได้ทันที)

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TaskList } from '../components/TaskList';

describe('TaskList', () => {
  it('renders task titles accurately', () => {
    render(
      <TaskList
        tasks={[
          {
            id: 't1',
            title: 'Configure Nginx reverse proxy',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            attachments: [],
          },
        ]}
        onToggleStatus={vi.fn()}
        onDelete={vi.fn()}
        onRefresh={vi.fn()}
      />
    );

    expect(screen.getByText('Configure Nginx reverse proxy')).toBeTruthy();
  });
});
```

## จุดตรวจสอบก่อนไปต่อ

```bash
cd apps/task-tracker/frontend
npm run typecheck && npm test && npm run build
```

ผลลัพธ์ที่คาดหวัง: Typecheck, Vitest และ `vite build` ผ่านครบทั้งหมด

## ปัญหาที่พบบ่อยและวิธีแก้

> [!PITFALL]
> **เผลอส่ง `credentials: 'include'` ไปยัง S3/R2 Presigned URL:** ห้ามใช้ `apiFetch` ในขั้นตอนที่ 2 (`PUT uploadUrl`) เพราะ S3/R2 ยืนยันสิทธิ์ด้วยลายเซ็นใน Query String อยู่แล้ว การแนบ Cookie จะทำให้ติด CORS preflight error ทันที

> [!WARNING]
> **Header `Content-Type` ตอน `PUT` ไม่ตรงกับตอนเซ็น:** ค่า `Content-Type` ใน `fetch(uploadUrl)` ต้องตรงกับ `ContentType` ที่ Backend ใช้เซ็น `PutObjectCommand` ทุกตัวอักษร ไม่อย่างนั้น S3/R2 จะตอบ `403 SignatureDoesNotMatch`

## เจาะลึกคำถามสัมภาษณ์ (Interview Deep-Dive)

### Q: Why validate file size and MIME type on both the frontend and backend? (ทำไมต้องตรวจขนาดและชนิดไฟล์ทั้ง Frontend และ Backend)
"Frontend validation ช่วยให้ผู้ใช้รู้ผลทันทีโดยไม่ต้องเสียเวลายิง Request แต่ใครก็สามารถยิง `curl` ข้ามหน้าเว็บได้ ดังนั้น Backend validation ที่ `/api/uploads/presign` (ควบคู่กับการเซ็น `ContentType` และ `ContentLength` ล็อกลงใน Presigned URL) จึงเป็นด่านความปลอดภัยที่แท้จริง"

### Q: What happens if direct upload to R2 succeeds, but the user closes the tab before saving metadata to PostgreSQL? (ถ้าอัปโหลดขึ้น R2 สำเร็จแล้วแต่ผู้ใช้ปิดแท็บก่อนบันทึก DB จะเกิดอะไรขึ้น)
"จะเกิดไฟล์ค้าง (**Orphaned Object**) ใน Bucket ในระบบ Production จริงเราจะตั้ง **Lifecycle Rule** บน S3/R2 ให้ลบไฟล์ชั่วคราวที่ยังไม่ได้ยืนยันอัตโนมัติหลัง 24 ชั่วโมง หรือมี Background Job คอยกวาดเทียบ Key ใน Bucket กับฐานข้อมูล"
