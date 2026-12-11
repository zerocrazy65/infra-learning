import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileUploader } from '../components/FileUploader';

describe('FileUploader', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects unsupported MIME types before calling the backend', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { container } = render(
      <FileUploader taskId="task-1" onUploaded={vi.fn()} />
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Only JPEG, PNG, WebP, and PDF files are supported.'
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects files larger than 5 MB before calling the backend', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { container } = render(
      <FileUploader taskId="task-1" onUploaded={vi.fn()} />
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const bigFile = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.png', {
      type: 'image/png',
    });
    fireEvent.change(input, { target: { files: [bigFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'File size must be 5 MB or smaller.'
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('runs the 3-step presigned upload without sending credentials to object storage', async () => {
    const onUploaded = vi.fn();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            uploadUrl: 'https://r2.example.com/presigned-put',
            objectKey: 'u1/task-1/uuid-photo.png',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ attachment: { id: 'att-1' } }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    const { container } = render(
      <FileUploader taskId="task-1" onUploaded={onUploaded} />
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['png-bytes'], 'photo.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(onUploaded).toHaveBeenCalledTimes(1);
    });

    expect(fetchSpy).toHaveBeenCalledTimes(3);
    // Step 1: presign uses credentials: 'include'
    expect(fetchSpy.mock.calls[0][0]).toContain('/api/uploads/presign');
    expect(fetchSpy.mock.calls[0][1]?.credentials).toBe('include');

    // Step 2: direct PUT to S3/R2 MUST NOT send credentials: 'include'
    expect(fetchSpy.mock.calls[1][0]).toBe('https://r2.example.com/presigned-put');
    expect(fetchSpy.mock.calls[1][1]?.method).toBe('PUT');
    expect(fetchSpy.mock.calls[1][1]?.credentials).toBeUndefined();

    // Step 3: persist metadata uses credentials: 'include'
    expect(fetchSpy.mock.calls[2][0]).toContain('/api/tasks/task-1/attachments');
    expect(fetchSpy.mock.calls[2][1]?.credentials).toBe('include');
  });
});
