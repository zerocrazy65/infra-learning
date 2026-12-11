import crypto from "node:crypto";
import type { Response } from "express";
import type { TaskStatus } from "@prisma/client";
import {
  cacheGet,
  cacheSet,
  invalidateUserTaskCache,
} from "../config/redis.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "../services/task.service.js";

function taskCacheKey(
  userId: string,
  query: { status?: string; page: number; limit: number },
) {
  const hash = crypto
    .createHash("sha1")
    .update(JSON.stringify(query))
    .digest("hex")
    .slice(0, 12);
  return `tasks:${userId}:${hash}`;
}

export async function getTasks(req: AuthenticatedRequest, res: Response) {
  const status = req.query.status as TaskStatus | undefined;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const key = taskCacheKey(req.user!.id, { status, page, limit });
  const cached = await cacheGet(key);
  if (cached) {
    res.setHeader("X-Cache", "HIT");
    res.status(200).json(cached);
    return;
  }

  const data = await listTasks({ userId: req.user!.id, status, page, limit });
  await cacheSet(key, data, 60);
  res.setHeader("X-Cache", "MISS");
  res.status(200).json(data);
}

export async function postTask(req: AuthenticatedRequest, res: Response) {
  const task = await createTask(req.user!.id, req.body);
  await invalidateUserTaskCache(req.user!.id);
  res.status(201).json({ task });
}

export async function patchTask(req: AuthenticatedRequest, res: Response) {
  const task = await updateTask(
    req.user!.id,
    req.params.id as string,
    req.body,
  );
  await invalidateUserTaskCache(req.user!.id);
  res.status(200).json({ task });
}

export async function removeTask(req: AuthenticatedRequest, res: Response) {
  await deleteTask(req.user!.id, req.params.id as string);
  await invalidateUserTaskCache(req.user!.id);
  res.status(204).send();
}
