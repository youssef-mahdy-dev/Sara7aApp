import { Router } from "express";
import * as messageService from "./message.service.js";
import { validation } from "../../middlewares/validation.middleware.js";
import { sendMessageSchema } from "./message.validation.js";
import { authentication } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post(
  "/send-message/:receiverId",
  validation(sendMessageSchema),
  messageService.sendMessage
);

router.get(
  "/get-message",
  authentication(),
  messageService.getMessages
);

export default router;