import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    env: {
      NODE_ENV: "test",
      DATABASE_URL:
        "postgresql://postgres:postgres@localhost:5432/task_tracker",
      JWT_SECRET: "test-secret-key-at-least-32-characters-long",
      S3_ENDPOINT: "http://localhost:9000",
      S3_BUCKET: "task-attachments",
      S3_ACCESS_KEY_ID: "test",
      S3_SECRET_ACCESS_KEY: "test",
    },
  },
});
