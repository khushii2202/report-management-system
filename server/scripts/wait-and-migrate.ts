import { execSync } from "child_process";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const MAX_RETRIES = 30;
const RETRY_DELAY_MS = 2000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForDatabase(): Promise<void> {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      await prisma.$disconnect();
      console.log("Postgres is ready.");
      return;
    } catch {
      console.log(
        `Waiting for Postgres... (attempt ${attempt}/${MAX_RETRIES})`
      );
      await sleep(RETRY_DELAY_MS);
    }
  }

  throw new Error("Postgres did not become ready in time.");
}

async function main(): Promise<void> {
  await waitForDatabase();

  const serverDir = path.resolve(__dirname, "..");
  process.chdir(serverDir);

  console.log("Running Prisma migrations...");
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: process.env,
  });
  execSync("npx prisma generate", { stdio: "inherit", env: process.env });
  console.log("Migrations applied successfully.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
