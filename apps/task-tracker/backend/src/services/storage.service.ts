import crypto from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env.js";
import { s3Internal, s3Signer } from "../config/s3.js";
import { HttpError } from "../middleware/error.middleware.js";

export const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function createPresignedUpload(input: {
  userId: string;
  taskId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}) {
  if (!ALLOWED_MIME_TYPES.has(input.mimeType)) {
    throw new HttpError(
      400,
      "Unsupported file type (JPEG, PNG, WebP, PDF only)",
    );
  }
  if (input.sizeBytes <= 0 || input.sizeBytes > MAX_FILE_SIZE_BYTES) {
    throw new HttpError(400, "File size must be between 1 byte and 5 MB");
  }

  const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const objectKey = `users/${input.userId}/tasks/${input.taskId}/${crypto.randomUUID()}-${safeName}`;

  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: objectKey,
    ContentType: input.mimeType,
    ContentLength: input.sizeBytes,
  });

  const uploadUrl = await getSignedUrl(s3Signer, command, { expiresIn: 300 });
  return { uploadUrl, objectKey };
}

export async function createPresignedDownload(
  objectKey: string,
  fileName: string,
) {
  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: objectKey,
    ResponseContentDisposition: `inline; filename="${fileName.replace(/"/g, "")}"`,
  });
  return getSignedUrl(s3Signer, command, { expiresIn: 60 });
}

export async function deleteStoredObject(objectKey: string) {
  await s3Internal.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: objectKey,
    }),
  );
}
