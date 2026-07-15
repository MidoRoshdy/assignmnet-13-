import { incr, expire } from "../../database/redis.service.js";
import { TooManyRequestsException } from "../utils/apiError.js";

export const loginRateLimiter = async (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress;
  const key = `rate-limit:login:${ip}`;
  const count = await incr(key);

  if (count === 1) {
    await expire(key, 60);
  }

  if (count > 3) {
    return next(
      new TooManyRequestsException(
        "Too many login attempts. Please try again after 1 minute.",
      ),
    );
  }

  next();
};
