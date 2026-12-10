import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { pingRedis } from "../config/redis.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const redisOk = await pingRedis();
    res.status(200).json({
      status: "ok",
      db: "ok",
      redis: redisOk ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: "error",
      db: "down",
      redis: "unknown",
    });
  }
});
