import dotenv from "dotenv";
import path from "path";
import Redis from "ioredis";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

async function bootstrap(): Promise<void> {
  const redis = new Redis(REDIS_URL, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
  });

  await redis.connect();
  const pong = await redis.ping();
  console.log(`Redis connected: ${pong}`);

  // BullMQ worker processors will be registered here
  console.log("Worker process started (no processors registered yet).");

  process.on("SIGINT", async () => {
    console.log("Shutting down worker...");
    await redis.quit();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await redis.quit();
    process.exit(0);
  });
}

bootstrap().catch((err) => {
  console.error("Worker failed to start:", err);
  process.exit(1);
});
