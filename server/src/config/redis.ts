import Redis from "ioredis";
import config from "./db";

let redis: Redis | null = null;

export function getRedisClient(): Redis {
  if (!redis) {
    redis = new Redis(config.redisUrl, {
      maxRetriesPerRequest: null, // required by BullMQ
      lazyConnect: true,
    });
  }
  return redis;
}

export async function connectRedis(): Promise<Redis> {
  const client = getRedisClient();
  if (client.status === "wait" || client.status === "close") {
    await client.connect();
  }
  return client;
}

export default getRedisClient;
