import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema(
    {
        jwtid: {
            type: String,
            required: true,
            unique: true,
        },

        expiresIn: {
            type: Date,
            required: true,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    { timestamps: true }
);

const TokenModel =
    mongoose.models.token || mongoose.model("token", tokenSchema);

export default TokenModel;