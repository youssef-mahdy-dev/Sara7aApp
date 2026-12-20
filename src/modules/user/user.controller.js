
import { Router } from "express";
import * as userService from "./user.service.js";
import { authentication, authorization, tokenTypeEnum } from "../../middlewares/auth.middleware.js";
import { fileValidation, localFileUpload } from "../../utils/multer/local-file-upload.middleware.js";
import { roleEnum } from "../../DB/models/user.model.js";
import { coverImagesSchema, deleteAccountSchema, freezeAccountSchema, profileImageSchema, restoreAccountSchema } from "./user.validation.js";
import { validation } from "../../middlewares/validation.middleware.js";
import { validateMagicNumbers } from "../../utils/fileValidation/magicNumbers.util.js";
import {  cloudFileUploadMulter } from "../../utils/multer/cloud.multer.js";

const router = Router();


router.get(
  "/",
  // authentication({ tokenType: tokenTypeEnum.ACCESS }),
  // authorization({ accessRoles: [roleEnum.USER] }),
  userService.listAllUsers
);
router.patch(
    "/update",
    authentication,
    authorization({
        accessRoles: [roleEnum.ADMIN],
    }),
    userService.updateProfile
);



router.patch(
  "/profile-image",
  authentication({tokenType:tokenTypeEnum.ACCESS}),
  cloudFileUploadMulter({ validation: [...fileValidation.images] }).single(
    "profileImage"
  ),
  validateMagicNumbers
  ,
  userService.profileImage
);

router.patch(
  "/cover-images",
  authentication({tokenType:tokenTypeEnum.ACCESS}),
  cloudFileUploadMulter({ validation: [...fileValidation.images] }).array(
    "coverImages",
    4
  ),
  validation(coverImagesSchema),
  validateMagicNumbers,

  userService.coverImages
);

//{/:userId}
router.delete(
  "/freeze-account{/:userId}",
  authentication({ tokenType: tokenTypeEnum.ACCESS }),
  authorization({
  accessRoles: [roleEnum.USER, roleEnum.ADMIN],
}),
  validation(freezeAccountSchema),
  userService.freezeAccount
);

router.patch(
  "/restore-account/:userId",
  // authentication({ tokenType: tokenTypeEnum.ACCESS }),
  // authorization({
  //   accessRoles: [ roleEnum.ADMIN],
  // }),
  validation(restoreAccountSchema),
  userService.restoreAccount
);


router.delete(
  "/:userId",
  // authentication({ tokenType: tokenTypeEnum.ACCESS }),
  // authorization({ accessRoles: [roleEnum.ADMIN] }),
  validation(deleteAccountSchema),
  userService.deleteAccount
);

export default router;
