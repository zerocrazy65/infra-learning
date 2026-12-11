import { Router } from "express";
import { z } from "zod";
import {
  getTasks,
  patchTask,
  postTask,
  removeTask,
} from "../controllers/task.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";

const createTaskSchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().max(2000).optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

const updateTaskSchema = createTaskSchema.partial();

export const taskRouter = Router();
taskRouter.use(requireAuth);

taskRouter.get("/", getTasks);
taskRouter.post("/", validateBody(createTaskSchema), postTask);
taskRouter.patch("/:id", validateBody(updateTaskSchema), patchTask);
taskRouter.delete("/:id", removeTask);
