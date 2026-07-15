import { redisClient } from "./redis.connection.js";
export const set = async (key, value, ttl) => {
  return await redisClient.set(key, value, { EX: ttl });
};

export const get = async (key) => {
  return await redisClient.get(key);
};

export const del = async (key) => {
  return await redisClient.del(key);
};

export const ttl = async (key) => {
  return await redisClient.ttl(key);
};
export const exists = async (key) => {
  return await redisClient.exists(key);
};

export const incr = async (key) => {
  return await redisClient.incr(key);
};

export const expire = async (key, seconds) => {
  return await redisClient.expire(key, seconds);
};
//group
export const mget = async (...keys) => {
  return await redisClient.mGet(keys);
};
export const mset = async (keyValuePairs) => {
  return await redisClient.mSet(keyValuePairs);
};
