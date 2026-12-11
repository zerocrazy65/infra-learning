import type { TaskPriority, TaskStatus } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../middleware/error.middleware.js";
import { deleteStoredObject } from "./storage.service.js";

export interface ListTasksInput {
  userId: string;
  status?: TaskStatus;
  page: number;
  limit: number;
}

export async function listTasks({
  userId,
  status,
  page,
  limit,
}: ListTasksInput) {
  const where = { userId, ...(status ? { status } : {}) };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.task.findMany({
      where,
      include: { attachments: { orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.task.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createTask(
  userId: string,
  data: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    dueDate?: string | null;
  },
) {
  return prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      status: data.status ?? "TODO",
      priority: data.priority ?? "MEDIUM",
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      userId,
    },
    include: { attachments: true },
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  data: Partial<{
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
  }>,
) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, userId },
  });
  if (!existing) throw new HttpError(404, "Task not found");

  return prisma.task.update({
    where: { id: taskId },
    data: {
      ...data,
      dueDate:
        data.dueDate === undefined
          ? existing.dueDate
          : data.dueDate
            ? new Date(data.dueDate)
            : null,
    },
    include: { attachments: true },
  });
}

export async function deleteTask(userId: string, taskId: string) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, userId },
    include: { attachments: true },
  });
  if (!existing) throw new HttpError(404, "Task not found");

  await Promise.allSettled(
    existing.attachments.map((a) => deleteStoredObject(a.objectKey)),
  );

  await prisma.task.delete({ where: { id: taskId } });
  return existing;
}
