import { authRouter } from "./routes/auth.routes.js";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { healthRouter } from "./routes/health.routes.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { taskRouter } from "./routes/task.routes.js";
import { uploadRouter } from "./routes/upload.routes.js";

export const app = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(",").map((o) => o.trim()),
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(pinoHttp({ level: env.NODE_ENV === "test" ? "silent" : "info" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/tasks", taskRouter);
app.use("/api", uploadRouter);
app.use(errorMiddleware);
