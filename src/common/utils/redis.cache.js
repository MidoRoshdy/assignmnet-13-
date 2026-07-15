import {
  set as redisSet,
  get as redisGet,
  del as redisDel,
} from "../../database/redis.service.js";

const OTP_PREFIX = "otp:";
const PROFILE_PREFIX = "profile:";
const PROFILE_TTL_SECONDS = 60 * 60;

export const setOtp = async (email, otp, ttlSeconds) => {
  await redisSet(`${OTP_PREFIX}${email}`, otp, ttlSeconds);
};

export const getOtp = async (email) => {
  return redisGet(`${OTP_PREFIX}${email}`);
};

export const deleteOtp = async (email) => {
  await redisDel(`${OTP_PREFIX}${email}`);
};

export const getCachedProfile = async (userId) => {
  const data = await redisGet(`${PROFILE_PREFIX}${userId}`);

  return data ? JSON.parse(data) : null;
};

export const setCachedProfile = async (userId, profile) => {
  await redisSet(
    `${PROFILE_PREFIX}${userId}`,
    JSON.stringify(profile),
    PROFILE_TTL_SECONDS,
  );
};

export const invalidateProfileCache = async (userId) => {
  await redisDel(`${PROFILE_PREFIX}${userId}`);
};
