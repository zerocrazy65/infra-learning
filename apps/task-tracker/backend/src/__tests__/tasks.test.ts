import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.js";

describe("Task routes auth guard", () => {
  it("rejects unauthenticated GET /api/tasks with 401", async () => {
    const res = await request(app).get("/api/tasks");
    expect(res.status).toBe(401);
  });
});
