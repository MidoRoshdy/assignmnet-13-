import { Router } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { successResponse } from "../../common/utils/response.js";
import * as messagesService from "./messages.service.js";

const router = Router();

router.post(
  "/send-message",
  asyncHandler(async (req, res) => {
    const { content, image, receiverId } = req.body;
    const result = await messagesService.createMessage({
      content,
      image,
      receiverId,
    });
    return successResponse(res, result);
  }),
);

router.get(
  "/get-messages",
  asyncHandler(async (req, res) => {
    const { receiverId } = req.query;
    const result = await messagesService.getMessages({ receiverId });
    return successResponse(res, result);
  }),
);

router.get(
  "/get-message-by-id",
  asyncHandler(async (req, res) => {
    const { messageId } = req.query;
    const result = await messagesService.getMessageById({ messageId });
    return successResponse(res, result);
  }),
);

router.delete(
  "/delete-message",
  asyncHandler(async (req, res) => {
    const { messageId } = req.query;
    const result = await messagesService.deleteMessage({ messageId });
    return successResponse(res, result);
  }),
);
export default router;
