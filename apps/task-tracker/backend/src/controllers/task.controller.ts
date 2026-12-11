import type { Response } from "express";
import type { TaskStatus } from "@prisma/client";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "../services/task.service.js";

export async function getTasks(req: AuthenticatedRequest, res: Response) {
  const status = req.query.status as TaskStatus | undefined;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const data = await listTasks({ userId: req.user!.id, status, page, limit });
  res.status(200).json(data);
}

export async function postTask(req: AuthenticatedRequest, res: Response) {
  const task = await createTask(req.user!.id, req.body);
  res.status(201).json({ task });
}

export async function patchTask(req: AuthenticatedRequest, res: Response) {
  const task = await updateTask(
    req.user!.id,
    req.params.id as string,
    req.body,
  );
  res.status(200).json({ task });
}

export async function removeTask(req: AuthenticatedRequest, res: Response) {
  await deleteTask(req.user!.id, req.params.id as string);
  res.status(204).send();
}
