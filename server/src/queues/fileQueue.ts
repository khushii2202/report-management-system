import { Queue } from "bullmq";
import { getRedisClient } from "../config/redis";

export const FILE_QUEUE_NAME = "file-processing";

let fileQueue: Queue | null = null;

export function getFileQueue(): Queue {
  if (!fileQueue) {
    fileQueue = new Queue(FILE_QUEUE_NAME, {
      connection: getRedisClient(),
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: true, // Keep DB as source of truth
        removeOnFail: false, // Keep in dead letter for admin retry
      },
    });
  }
  return fileQueue;
}

export default getFileQueue;
