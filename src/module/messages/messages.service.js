import messageModel from "../../database/model/messsage.model.js";
import userModel from "../../database/model/user.model.js";
import {
  BadRequestException,
  NotFoundException,
} from "../../common/utils/apiError.js";

export const createMessage = async ({ content, image, receiverId }) => {
  const receiver = await userModel.findById(receiverId);
  if (!receiver) {
    throw new NotFoundException("Receiver not found");
  }
  if (!content && !image) {
    throw new BadRequestException("Content or image is required");
  }
  const message = await messageModel.create({
    content,
    image,
    receiver: receiverId,
  });
  return { message: "Message sent successfully", data: message };
};

export const getMessages = async ({ receiverId }) => {
  const receiver = await userModel.findById(receiverId);
  if (!receiver) {
    throw new NotFoundException("Receiver not found");
  }

  const messages = await messageModel
    .find({ receiver: receiverId })
    .sort({ timestamp: -1 });
  return messages;
};

export const getMessageById = async ({ messageId }) => {
  const message = await messageModel.findById(messageId);
  if (!message) {
    throw new NotFoundException("Message not found");
  }
  return message;
};

export const deleteMessage = async ({ messageId }) => {
  const deletedMessage = await messageModel.findByIdAndDelete(messageId);
  if (!deletedMessage) {
    throw new NotFoundException("Message not found");
  }
  return { message: "Message deleted successfully" };
};
