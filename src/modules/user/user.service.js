
import * as dbService from "../../DB/dbService.js";

import { asymmetricDecrypt } from "../../utils/encryption/encryption.utils.js";

import { successResponse } from "../../utils/successResponse.utils.js";
import { verifyToken } from "../../utils/token/token.utils.js";
import UserModel, { roleEnum } from "../../DB/models/user.model.js";
import { cloudBinaryConfig } from "../../utils/cloudinary/cloudinary.util.js";

export const listAllUsers = async (req, res, next) => {
  const users = await dbService.find({
    model: UserModel,
    populate: [
      {
        path: "messages",
        select: "-_id",
      },
    ],
  });
  return successResponse({
    res,
    statusCode: 200,
    message: "Done",
    data: { users },
  });
};

export const updateProfile = async (req, res, next) => {
  const { firstName, lastName, gender } = req.body;

  const user = await dbService.findByIdAndUpdate({
    model: UserModel,
    id: req.user._id,
    data: {
      firstName,
      lastName,
      gender,
      $inc: { __v: 1 },
    },
  });

  return successResponse({
    res,
    statusCode: 200,
    message: "User updated successfully",
    data: { user },
  });
};

export const uploadProfileImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(
        new Error("Please upload a profile image", {
          cause: 400,
        }),
      );
    }

    const imagePath = `/uploads/${req.file.filename}`;

    const user = await dbService.findOneAndUpdate({
      model: UserModel,
      filter: {
        _id: req.user._id,
      },
      data: {
        profileImage: imagePath,
      },
      options: {
        new: true,
      },
    });

    return res.status(200).json({
      message: "Profile image uploaded successfully",
      profileImage: user.profileImage,
    });
  } catch (error) {
    return next(error);
  }
};

export const profileImage = async (req, res, next) => {
  const { public_id, secure_url } = await cloudninaryConfig().uploader.upload(
    req.file.path,
    {
      folder: `Sera7aApp/Users/${req.user._id}`,
    },
  );

  const user = await dbService.findOneAndUpdate({
    model: UserModel,
    filter: { _id: req.user._id },
    data: { cloudProfileImage: { public_id, secure_url } },
  });


  if (req.user.cloudProfileImage?.public_id) {
    await cloudninaryConfig().uploader.destroy(
      req.user.cloudProfileImage.public_id,
    );
  }

  return successResponse({
    res,
    statusCode: 200,
    message: "Profile Image",
    data: { user },
  });
};

export const coverImages = async (req, res, next) => {
  const attachments = [];
  for (const file of req.files) {
    const { public_id, secure_url } = await cloudninaryConfig().uploader.upload(
      file.path,
      {
        folder: `Sera7aApp/Users/${req.user._id}`,
      },
    );
    attachments.push({ public_id, secure_url });
  }

  const user = await dbService.findOneAndUpdate({
    model: UserModel,
    filter: { _id: req.user._id },
    data: { cloudCoverImages: attachments },
  });

  return successResponse({
    res,
    statusCode: 200,
    message: "Cover Images Updated Successfully",
    data: { user },
  });
};

export const freezeAccount = async (req, res, next) => {
  const { userId } = req.params;

  if (userId && req.user.role !== roleEnum.ADMIN) {
    return next(
      new Error("You are not authorized to freeze account")
    );
  }

const updatedUser = await dbService.findOneAndUpdate({
    model: UserModel,

    filter: {
      _id: userId || req.user._id,
      freezedAt: { $exists: false },
    },

    data: {
      freezedAt: Date.now(),
      freezedBy: req.user._id,
    },
  });

  

  return updatedUser
    ? successResponse({
        res,
        statusCode: 200,
        message: "Profile Freezed Successfully",
        data: { user: updatedUser },
      })
    : next(new Error("Invalid Account"));
};

export const restoreAccount = async (req, res, next) => {
  const { userId } = req.params;

console.log("userId",userId);

  const updatedUser = await dbService.findOneAndUpdate({
    model: UserModel,
    filter: {
      _id: userId,
      freezedAt: { $exists: true },
      freezedBy: userId,
    },
    data: {
      $unset: {
        freezedAt: true,
        freezedBy: true,
      },
      restoredAt: Date.now(),
      restoredBy: userId,
    },
  });

  console.log(updatedUser);
  
  return updatedUser
    ? successResponse({
        res,
        statusCode: 200,
        message: "Profile Restored Successfully",
        data: { user: updatedUser },
      })
    : next(new Error("Invalid Account"));
};

export const deleteAccount = async (req, res, next) => {
  const { userId } = req.params;

  const deletedUser = await dbService.findOneAndDelete({
    model: UserModel,
    filter: {
      _id: userId,
      freezedAt: { $exists: true },
    },
  });

  return deletedUser
    ? successResponse({
        res,
        statusCode: 200,
        message: "Account Deleted Successfully",
        data: { user: deletedUser },
      })
    : next(new Error("Invalid Account"));
};
