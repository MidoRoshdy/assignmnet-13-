import express from "express";
import cors from "cors";
import { env } from "../config/env.service.js";
import { connectDB } from "./database/db.connection.js";
import { connectRedis } from "./database/redis.connection.js";
import { globalErrorHandler } from "./common/middleware/error.middleware.js";
import { successResponse } from "./common/utils/response.js";
import usersRouter from "./module/users/users.controller.js";
import messagesRouter from "./module/messages/messages.controller.js";

export const bootstrap = async () => {
  const app = express();
  app.use(express.json());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    }),
  );
  await connectDB();
  await connectRedis();
  app.get("/checkHealth", (req, res) => {
    successResponse(res, { message: "Server is running" });
  });
  app.use("/users", usersRouter);
  app.use("/messages", messagesRouter);
  app.use(globalErrorHandler);

  const port = env.port;
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
};
