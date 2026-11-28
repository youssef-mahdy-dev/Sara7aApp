
import joi from "joi";


import { generalFields } from "../../middlewares/validation.middleware.js";
import { fileValidation } from "../../utils/multer/local-file-upload.middleware.js";

export const profileImageSchema = {
    file: joi
        .object({
            fieldname: generalFields.file.fieldname
                .valid("profileImage")
                .required(),

            originalname: generalFields.file.originalname.required(),

            encoding: generalFields.file.encoding.required(),

            mimetype: generalFields.file.mimetype
                .valid(...fileValidation.images)
                .required(),

            size: generalFields.file.size
                .max(5 * 1024 * 1024)
                .required(),

            destination: generalFields.file.destination.required(),

            filename: generalFields.file.filename.required(),

            path: generalFields.file.path.required(),

            finalPath: generalFields.file.finalPath.required(),
        })
        .required(),
};



export const coverImagesSchema = {
    files: joi
        .array()
        .items(
            joi.object({
                fieldname: generalFields.file.fieldname
                    .valid("coverImages")
                    .required(),

                originalname: generalFields.file.originalname.required(),

                encoding: generalFields.file.encoding.required(),

                mimetype: generalFields.file.mimetype
                    .valid(...fileValidation.images)
                    .required(),

                size: generalFields.file.size
                    .max(5 * 1024 * 1024)
                    .required(),

                destination: generalFields.file.destination.required(),

                filename: generalFields.file.filename.required(),

                path: generalFields.file.path.required(),

                finalPath: generalFields.file.finalPath.required(),
            })
        )
        .max(4)
        .required(),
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

export const deleteAccountSchema = {
  params: joi.object({
    userId: generalFields.id.required(),
  }),
};