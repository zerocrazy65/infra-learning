import { Router } from "express";
import { z } from "zod";
import {
  createAttachment,
  deleteAttachment,
  getAttachmentDownloadUrl,
  presignUpload,
} from "../controllers/upload.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { MAX_FILE_SIZE_BYTES } from "../services/storage.service.js";

const presignSchema = z.object({
  taskId: z.string().min(1),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
});

const createAttachmentSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
  objectKey: z.string().min(1),
});

export const uploadRouter = Router();

uploadRouter.post(
  "/uploads/presign",
  requireAuth,
  validateBody(presignSchema),
  presignUpload,
);
uploadRouter.post(
  "/tasks/:id/attachments",
  requireAuth,
  validateBody(createAttachmentSchema),
  createAttachment,
);
uploadRouter.get(
  "/attachments/:id/download",
  requireAuth,
  getAttachmentDownloadUrl,
);
uploadRouter.delete("/attachments/:id", requireAuth, deleteAttachment);
