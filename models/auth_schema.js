import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema({
    userName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true },
    password: { type: String, trim: true, minlength: 8, required: function () {
        return this.provider === "email/password"
    } },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    provider: { type: String, enum: ["email/password", "google"], default: "email/password" },
    providerId: { type: String, unique: true, sparse: true },
    isEmailVerified: { type: Boolean, default: false },
    profilePicture: { type: String, default: "" },
    passwordResetToken: { type: String },
    passwordResetExpires: { type: Date }
}, { timestamps: true })

userSchema.methods.getSignedJwtToken = function() {
    return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
        expiresIn: "7d"
    });
}

const User = new mongoose.model("User", userSchema);
export default User;