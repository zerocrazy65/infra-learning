import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/config/prisma.js";

async function main() {
  const passwordHash = await bcrypt.hash("DemoPass123!", 10);
  const user = await prisma.user.upsert({
    where: { email: "demo@katapat.dev" },
    update: {},
    create: {
      email: "demo@katapat.dev",
      name: "Demo Developer",
      passwordHash,
    },
  });

  await prisma.task.createMany({
    data: [
      {
        title: "Write multi-stage Dockerfile",
        description: "Build backend as non-root node user",
        status: "IN_PROGRESS",
        priority: "HIGH",
        userId: user.id,
      },
      {
        title: "Configure Cloudflare R2 CORS policy",
        status: "TODO",
        priority: "MEDIUM",
        userId: user.id,
      },
    ],
    skipDuplicates: true,
  });
}

main().finally(() => prisma.$disconnect());
