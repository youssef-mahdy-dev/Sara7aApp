import joi from "joi";
import { generalFields } from "../../middlewares/validation.middleware.js";
import Joi from "joi";

export const signupSchema = {
  body: joi.object({
    firstName: generalFields.firstName.required(),
    lastName: generalFields.lastName.required(),
    email: generalFields.email.required(),
    password: generalFields.password.required(),
    confirmPassword: generalFields.confirmPassword.required(),
    gender: generalFields.gender,
    phone: generalFields.phone,
    role:generalFields.role
  }),
};


export const loginSchema = {
  body: joi.object({
    email: generalFields.email.required(),
    password: generalFields.password.required(),
  }),
};

export const confirmEmailSchema = {
  body: joi.object({
    email: generalFields.email.required(),
    otp: generalFields.otp.required(),
  }),
};


export const forgetPasswordSchema = {
    body:joi.object({
        email:generalFields.email.required()
    })
}


export const resetPasswordSchema = {
    body: joi.object({
        email: generalFields.email.required(),
        otp: generalFields.otp.required(),
        password: generalFields.password.required(),
        confirmPassword: generalFields.confirmPassword.required(),
    }),
};

export const loginWithGmailSchema = {
    body: joi.object({
        idToken: joi.string().required(),
    }),
};


export const freezeAccountSchema = {
  params: joi.object({
    userId: generalFields.id,
  }),
};

export const restoreAccountSchema = {
  params: joi.object({
    userId: generalFields.id.required(),
  }),
};