import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("../config/prisma.js", () => ({
  prisma: { $queryRaw: vi.fn().mockResolvedValue([{ "?column?": 1 }]) },
}));
vi.mock("../config/redis.js", () => ({
  pingRedis: vi.fn().mockResolvedValue(false),
}));

import { app } from "../app.js";

describe("GET /api/health", () => {
  it("returns 200 ok with degraded redis when DB is healthy", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.db).toBe("ok");
    expect(res.body.redis).toBe("degraded");
  });
});
