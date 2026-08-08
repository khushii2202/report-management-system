import { createServer } from "http";
import app from "./app";
import config from "./config/db";
import { connectRedis } from "./config/redis";
import { ensureBucketExists } from "./config/s3";
import prisma from "./client/prisma";
import initSocketServer from "./sockets";

async function bootstrap(): Promise<void> {
  await connectRedis();
  console.log("Redis connected.");

  await prisma.$connect();
  console.log("Database connected.");

  await ensureBucketExists();

  const httpServer = createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(config.port, () => {
    console.log(`Server running on http://localhost:${config.port}`);
    console.log(`Health check: http://localhost:${config.port}/health`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
