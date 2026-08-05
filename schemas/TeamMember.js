// server/schemas/TeamMember.js
import mongoose from "mongoose"

const teamMemberSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  role: { type: String, required: true },
  department: { type: String, required: true },
  availability: { type: String, enum: ["online", "busy", "offline"], default: "online" },
}, { timestamps: true })

export default mongoose.model("TeamMember", teamMemberSchema)