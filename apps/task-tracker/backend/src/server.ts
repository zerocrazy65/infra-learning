import "dotenv/config";
import { app } from "./app.js";
import { env } from "./config/env.js";

const server = app.listen(env.PORT, () => {
  console.log(`API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
});
