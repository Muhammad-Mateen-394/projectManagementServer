// server/schemas/Team.js
import mongoose from "mongoose"

const teamSchema = new mongoose.Schema({
  name: { type: String, required: true },
  members: [{ type: String }],
  lead: { type: String, default: "" },
  department: { type: String, required: true },
}, { timestamps: true })

export default mongoose.model("Team", teamSchema)