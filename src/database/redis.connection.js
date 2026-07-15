import { createClient } from "redis";
import { env } from "../../config/env.service.js";
export const redisClient = createClient({
  url: env.redisUrl,
});
redisClient.on("error", (error) => {
  console.log("Error connecting to Redis", error);
});

export const connectRedis = async () => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
      console.log("Connected to Redis");
    }
  } catch (error) {
    console.log("Error connecting to Redis", error.message);
    process.exit(1);
  }
};
