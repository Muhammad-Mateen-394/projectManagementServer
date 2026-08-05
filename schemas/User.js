import mongoose from "mongoose"

const userSchema = new mongoose.Schema({
  name: { type: String, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, default: null },
  authProvider: { type: String, enum: ["local", "google"], default: "local" },
  googleId: { type: String, default: null },
  avatar: { type: String, default: null },
  role: { type: String, default: "user" },
  resetPasswordTokenHash: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },
}, { timestamps: true })

export default mongoose.model("User", userSchema)