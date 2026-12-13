import joi from "joi";
import { Types } from "mongoose";
import { genderEnum, roleEnum } from "../DB/models/user.model.js";

export const validation = (schema) => {
  return (req, res, next) => {
    const validationError = [];

    for (const key of Object.keys(schema)) {
      const validationResults = schema[key].validate(
        req[key],
        {
          abortEarly: false,
        }
      );

      if (validationResults.error) {
        validationError.push({
          key,
          details: validationResults.error.details,
        });
      } else {
        req[key] = validationResults.value;
      }
    }

    if (validationError.length) {
      return res.status(400).json({
        message: "Validation Error",
        details: validationError,
      });
    }

    return next();
  };
};



export const generalFields = {
  firstName: joi.string().min(2).max(20).messages({
    "string.min": "First Name must be at least 2 characters long",
    "string.max": "First Name must be at most 20 characters long",
    "any.required": "First Name is Mandatory",
  }),

  lastName: joi.string().min(2).max(20).messages({
    "string.min": "Last Name must be at least 2 characters long",
    "string.max": "Last Name must be at most 20 characters long",
    "any.required": "Last Name is Mandatory",
  }),

  email: joi.string().email(),

  password: joi.string(),

  confirmPassword: joi.string().valid(joi.ref("password")),

  gender: joi.string()
    .valid(...Object.values(genderEnum))
    .default(genderEnum.MALE),

  phone: joi.string().pattern(/^01[0125][0-9]{8}$/),

  otp: joi.string(),

  id: joi.string().custom((value, helper) => {
  if (!Types.ObjectId.isValid(value)) {
    return helper.message("Invalid ObjectId Format");
  }
  return value;
}),
  role:joi.string().valid(...Object.values(roleEnum)).default(roleEnum.USER),
  file: {
    fieldname: joi.string(),
    originalname: joi.string(),
    encoding: joi.string(),
    mimetype: joi.string(),
    size: joi.number().positive(),
    destination: joi.string(),
    filename: joi.string(),
    finalPath: joi.string(),
    path: joi.string(),
},
};
