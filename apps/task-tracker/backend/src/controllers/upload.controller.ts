import type { Response } from "express";
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import {
  createPresignedDownload,
  createPresignedUpload,
  deleteStoredObject,
} from "../services/storage.service.js";
import { invalidateUserTaskCache } from "../config/redis.js";

export async function presignUpload(req: AuthenticatedRequest, res: Response) {
  const { taskId, fileName, mimeType, sizeBytes } = req.body;

  const task = await prisma.task.findFirst({
    where: { id: taskId, userId: req.user!.id },
    select: { id: true },
  });
  if (!task) {
    throw new HttpError(404, "Task not found");
  }

  const data = await createPresignedUpload({
    userId: req.user!.id,
    taskId,
    fileName,
    mimeType,
    sizeBytes,
  });

  res.status(200).json(data);
}

export async function createAttachment(
  req: AuthenticatedRequest,
  res: Response,
) {
  const taskId = req.params.id as string;
  const { fileName, mimeType, sizeBytes, objectKey } = req.body;

  const task = await prisma.task.findFirst({
    where: { id: taskId, userId: req.user!.id },
    select: { id: true },
  });
  if (!task) {
    throw new HttpError(404, "Task not found");
  }

  const expectedPrefix = `users/${req.user!.id}/tasks/${taskId}/`;
  if (!objectKey.startsWith(expectedPrefix)) {
    throw new HttpError(400, "Invalid object key prefix");
  }

  const attachment = await prisma.attachment.create({
    data: { taskId, fileName, mimeType, sizeBytes, objectKey },
  });

  await invalidateUserTaskCache(req.user!.id);

  res.status(201).json({ attachment });
}

export async function getAttachmentDownloadUrl(
  req: AuthenticatedRequest,
  res: Response,
) {
  const attachmentId = req.params.id as string;
  const attachment = await prisma.attachment.findUnique({
    where: { id: attachmentId },
    include: { task: { select: { userId: true } } },
  });

  if (!attachment || attachment.task.userId !== req.user!.id) {
    throw new HttpError(404, "Attachment not found");
  }

  const downloadUrl = await createPresignedDownload(
    attachment.objectKey,
    attachment.fileName,
  );

  res.status(200).json({ downloadUrl });
}

export async function deleteAttachment(
  req: AuthenticatedRequest,
  res: Response,
) {
  const attachmentId = req.params.id as string;
  const attachment = await prisma.attachment.findUnique({
    where: { id: attachmentId },
    include: { task: { select: { userId: true } } },
  });

  if (!attachment || attachment.task.userId !== req.user!.id) {
    throw new HttpError(404, "Attachment not found");
  }

  await deleteStoredObject(attachment.objectKey);
  await prisma.attachment.delete({ where: { id: attachmentId } });

  await invalidateUserTaskCache(req.user!.id);

  res.status(204).send();
}
