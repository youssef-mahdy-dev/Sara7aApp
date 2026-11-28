import { customAlphabet } from "nanoid";
import * as dbService from "../../DB/dbService.js";
import UserModel, { providerEnum } from "../../DB/models/user.model.js";
import { v4 as uuid } from "uuid";
import { asymmetricEncrypt } from "../../utils/encryption/encryption.utils.js";
import { eventEmitter } from "../../utils/events/email.event.utils.js";

import { compare, hash } from "../../utils/hashing/hashing.utils.js";

import { successResponse } from "../../utils/successResponse.utils.js";
import { generateToken, getNewLoginCredentials, verifyToken } from "../../utils/token/token.utils.js";
import TokenModel from "../../DB/models/token.model.js";
import { OAuth2Client } from "google-auth-library";


export const signup = async (req, res, next) => {
  const { firstName, lastName, email, password, gender, phone ,role} = req.body;

  const checkUser = await dbService.findOne({
    model: UserModel,
    filter: { email },
  });

  if (checkUser) {
    return next(new Error("User Already Exists", { cause: 409 }));
  }

  const otp = customAlphabet("0123456789", 6)();
  console.log("otp :",otp);
  
  const hashedOTP = await hash({ plaintext: otp });
  const hashedPassword = await hash({ plaintext: password });
  const encryptedData = asymmetricEncrypt(phone);


  const user = await dbService.create({
    model: UserModel,
    data: [
      {
        firstName,
        lastName,
        email,
        password: hashedPassword,
        gender,
        phone: encryptedData,
        confirmEmailOTP: hashedOTP,
        confirmEmailOTPExpireAt: new Date(Date.now() + 5 * 60 * 1000),
        role
      },
    ],
  });

  eventEmitter.emit("confirmEmail", {
    to: email,
    otp,
    firstName,
  });


  return successResponse({
    res,
    statusCode: 201,
    message: "User Created Successfully",
    data: { user },
  });
};

export const login = async (req, res, next) => {
  const { email, password } = req.body;

  const checkUser = await dbService.findOne({
    model: UserModel,
    filter: { email },
  });

  if (!checkUser) {
    return next(new Error("Invalid Email or Password", { cause: 404 }));
  }

  if (!(await compare({ plaintext: password, hash: checkUser.password })))
    return next(new Error("Invalid Email or Password", { cause: 400 }));

  if (!checkUser.confirmEmail) {
    return next(new Error("Confirm Your Email", { cause: 400 }));
  }

 const {accessToken,refreshToken} = await getNewLoginCredentials(checkUser)
  return successResponse({
    res,
    statusCode: 200,
    message: "User LoggedIn Successfully",
    data: { accessToken, refreshToken },
  });
};

export const confirmEmail = async (req, res, next) => {
  const { email, otp } = req.body;

  const checkUser = await dbService.findOne({
    model: UserModel,
    filter: {
      email,
      confirmEmail: { $exists: false },
      confirmEmailOTP: { $exists: true },
    },
  });

  if (!checkUser) {
    return next(
      new Error("User not found or email already confirmed", { cause: 404 }),
    );
  }

  if (
    !checkUser.confirmEmailOTPExpireAt ||
    checkUser.confirmEmailOTPExpireAt < new Date()
  ) {
    return next(
      new Error("OTP Expired. Please Resend OTP", {
        cause: 400,
      }),
    );
  }

  const isMatch = await compare({
    plaintext: otp,
    hash: checkUser.confirmEmailOTP,
  });

  if (!isMatch) {
    return next(new Error("Invalid OTP", { cause: 400 }));
  }

  await dbService.updateOne({
    model: UserModel,
    filter: { _id: checkUser._id },
    data: {
      confirmEmail: new Date(),
      $unset: {
        confirmEmailOTP: "",
        confirmEmailOTPExpireAt: "",
      },
      $inc: {
        __v: 1,
      },
    },
  });

  return successResponse({
    res,
    statusCode: 200,
    message: "Email confirmed successfully",
  });
};

export const resendOTP = async (req, res, next) => {
  const { email } = req.body;

  const checkUser = await dbService.findOne({
    model: UserModel,
    filter: {
      email,
      confirmEmail: { $exists: false },
    },
  });

  if (!checkUser) {
    return next(
      new Error("User not found or email already confirmed", { cause: 404 }),
    );
  }

  const otp = customAlphabet("0123456789qwertyuiopasdfghjkl", 6)();

  const hashedOTP = await hash({
    plaintext: otp,
  });

  await dbService.updateOne({
    model: UserModel,
    filter: { email },
    data: {
      $set: {
        confirmEmailOTP: hashedOTP,
        confirmEmailOTPExpireAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    },
  });

  eventEmitter.emit("confirmEmail", {
    to: email,
    otp,
    firstName: checkUser.firstName,
  });

  return successResponse({
    res,
    statusCode: 200,
    message: "OTP Resent Successfully",
  });
};

export const logout = async (req, res, next) => {
  await dbService.create({
    model: TokenModel,
    data: [
      {
        jwtid: req.decoded.jti,
        expiresIn: new Date(req.decoded.exp * 1000),
        userId: req.user._id,
      },
    ],
  });

  return successResponse({
    res,
    statusCode: 200,
    message: "Logged out Successfully",
  });
};

export const refreshToken = async (req, res, next) => {
  const { refreshtoken } = req.headers;

  const decoded = verifyToken({
    token: refreshtoken,
    secretKey: process.env.TOKEN_REFRESH_SECRET,
  });

  const accessToken = generateToken({
    payload: {
      id: decoded.id,
      email: decoded.email,
    },
    secretKey: process.env.TOKEN_ACCESS_SECRET,
    options: {
      expiresIn: parseInt(process.env.ACCESS_TOKEN_EXPIRES_IN),
      jwtid: uuid(),
    },
  });

  return successResponse({
    res,
    statusCode: 200,
    message: "Token Refreshed Successfully",
    data: {
      accessToken,
    },
  });
};

export const forgetPassword = async (req, res, next) => {
  const { email } = req.body;

  const normalizedEmail = email?.trim().toLowerCase();

  const user = await dbService.findOne({
    model: UserModel,
    filter: { email: normalizedEmail },
  });

  if (!user) {
    return next(
      new Error("User not found or email not confirmed", { cause: 404 }),
    );
  }

  const otp = customAlphabet("123456789", 5)();

  const hashedOTP = await hash({ plaintext: otp });

  const updateuser = await dbService.updateOne({
    model: UserModel,
    filter: { email },
    data: {
      forgetPasswordOTP: hashedOTP,
      forgetPasswordOTPExpiresAt: new Date(Date.now() + 1000 * 60 * 5),
    },
  });

  const { firstName } = user;

  eventEmitter.emit("resetPassword", { to: email, otp, firstName });

  return successResponse({
    res,
    message: "Reset password OTP sent successfully",
  });
};

export const resetPassword = async (req, res, next) => {
  const { email, otp, password } = req.body;

  if (!email || !otp || !password) {
    return next(
      new Error("Email, OTP, and new password are required", { cause: 400 }),
    );
  }

  const normalizedEmail = email?.trim().toLowerCase();

  const user = await dbService.findOne({
    model: UserModel,
    filter: { email: normalizedEmail },
  });
  if (!user || !user.forgetPasswordOTP) {
    return next(new Error("Invalid or expired OTP", { cause: 400 }));
  }

  if (
    !user.forgetPasswordOTPExpiresAt ||
    user.forgetPasswordOTPExpiresAt < new Date()
  ) {
    return next(new Error("OTP has expired", { cause: 400 }));
  }

  const isOTPValid = await compare({
    hash: user.forgetPasswordOTP,
    plaintext: otp,
  });

  if (!isOTPValid) {
    return next(new Error("Invalid OTP", { cause: 400 }));
  }

  const hashedPassword = await hash({ plaintext: password });

  const updatedUser = await dbService.updateOne({
    model: UserModel,
    filter: { _id: user._id },
    data: {
      password: hashedPassword,
      $unset: {
        forgetPasswordOTPExpiresAt: 1,
        forgetPasswordOTP: 1,
      },
    },
  });

  return successResponse({
    res,
    statusCode: 200,
    message: "Password reset successfully",
  });
};

const client = new OAuth2Client(process.env.CLIENT_ID);


export const loginWithGmail = async (req, res, next) => {
    try {
        const { idToken } = req.body;

        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.CLIENT_ID,
        });

        const payload = ticket.getPayload();

        if (!payload || !payload.email || !payload.email_verified) {
            return next(
                new Error("Google email is not verified", { cause: 401 })
            );
        }

        const {
            sub: googleId,
            email,
            given_name,
            family_name,
        } = payload;

        let user = await dbService.findOne({
            model: UserModel,
            filter: {
                googleId,
                providers: providerEnum.GOOGLE,
            },
        });

        if (!user) {
            const existingUser = await dbService.findOne({
                model: UserModel,
                filter: { email },
            });

            if (existingUser) {
                if (existingUser.providers === providerEnum.SYSTEM) {
                    return next(
                        new Error(
                            "This email is already registered. Please login using your password.",
                            { cause: 409 }
                        )
                    );
                }

                return next(
                    new Error("Google account does not match the registered account", {
                        cause: 409,
                    })
                );
            }

            const [newUser] = await dbService.create({
                model: UserModel,
                data: [{
                    firstName: given_name || "Google",
                    lastName: family_name || "User",
                    email,
                    googleId,
                    providers: providerEnum.GOOGLE,
                    confirmEmail: new Date(),
                }],
            });

            user = newUser;
        }

        const accessToken = generateToken({
            payload: {
                id: user._id,
                email: user.email,
            },
            secretKey: process.env.TOKEN_ACCESS_SECRET,
            options: {
                expiresIn: parseInt(process.env.ACCESS_TOKEN_EXPIRES_IN),
                jwtid: uuid(),
            },
        });

        const refreshToken = generateToken({
            payload: {
                id: user._id,
                email: user.email,
            },
            secretKey: process.env.TOKEN_REFRESH_SECRET,
            options: {
                expiresIn: parseInt(process.env.REFRESH_TOKEN_EXPIRES_IN),
                jwtid: uuid(),
            },
        });

        return res.status(200).json({
            message: "Google login successful",
            data: {
                accessToken,
                refreshToken,
            },
        });

    } catch (error) {
        return next(
            new Error("Google login failed: " + error.message, {
                cause: 401,
            })
        );
    }
};