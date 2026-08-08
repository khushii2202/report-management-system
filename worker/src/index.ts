import dotenv from "dotenv";
import path from "path";
import Redis from "ioredis";
import { Worker } from "bullmq";
import fileProcessor from "./processors/fileProcessor";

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
  const worker = new Worker("file-processing", fileProcessor, {
    connection: redis,
    concurrency: 5,
  });

  worker.on("completed", (job) => {
    console.log(`[Worker] Job ${job.id} completed!`);
  });

  worker.on("failed", (job, err) => {
    console.log(`[Worker] Job ${job?.id} failed with error: ${err.message}`);
  });

  console.log(
    "Worker process started and listening to 'file-processing' queue.",
  );

  process.on("SIGINT", async () => {
    console.log("Shutting down worker...");
    await worker.close();
    await redis.quit();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await worker.close();
    await redis.quit();
    process.exit(0);
  });
}

bootstrap().catch((err) => {
  console.error("Worker failed to start:", err);
  process.exit(1);
});
