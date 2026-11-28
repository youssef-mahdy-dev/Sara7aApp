
import joi from "joi";
import { generalFields } from "../../middlewares/validation.middleware.js";

export const sendMessageSchema = {
  body: joi.object({
    content: joi.string().min(2).max(500).required().messages({
        "string.min":"content must be at least 2 charactries"
    }),
  }),

  params: joi.object({
    receiverId: generalFields.id.required(),
  }),
};


