import mongoose from "mongoose";

export const genderEnum = {
  MALE: "MALE",
  FEMALE: "FEMALE",
};

export const providerEnum = {
  SYSTEM: "SYSTEM",
  GOOGLE: "GOOGLE",
};

export const roleEnum = {
  USER: "USER",
  ADMIN: "ADMIN",
};
const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      minLength: [2, "First Name must be at least 2 characters long"],
      maxLength: [20, "First Name must be at most 20 characters long"],
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
      minLength: [2, "Last Name must be at least 2 characters long"],
      maxLength: [20, "Last Name must be at most 20 characters long"],
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    password: {
      type: String,
      required: true,
    },

    gender: {
      type: String,
      enum: {
        values: Object.values(genderEnum),
        message: "{VALUE} is not a valid gender",
      },
      default: genderEnum.MALE,
    },

    providers: {
      type: String,
      enum: Object.values(providerEnum),
      default: providerEnum.SYSTEM,
    },

    password: {
      type: String,
      required: function () {
        return this.providesr === providerEnum.SYSTEM;
      },
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    role: {
      type: String,
      enum: {
        values: Object.values(roleEnum),
        message: "{VALUE} is not a valid role",
      },
      default: roleEnum.USER,
    },
    cloudProfileImage: { public_id: String, secure_url: String },
    cloudCoverImages: [{ public_id: String, secure_url: String }],

    phone: String,

    confirmEmail: Date,
    confirmEmailOTPExpireAt: Date,
    confirmEmailOTP: String,
    forgetPasswordOTP: String,
    forgetPasswordOTPExpiresAt: Date,

    freezedAt: Date,

    freezedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    restoredAt: Date,

    restoredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

userSchema.virtual("messages", {
  localField: "_id",
  foreignField: "receiverId",
  ref: "Message",
});

const UserModel = mongoose.models.User || mongoose.model("User", userSchema);

export default UserModel;
