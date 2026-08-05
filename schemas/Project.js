// server/schemas/Project.js
import mongoose from "mongoose"

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: "" },
  status: {
    type: String,
    enum: ["NOT STARTED", "IN PROGRESS", "ON HOLD", "COMPLETED"],
    default: "NOT STARTED",
  },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  department: { type: String, default: "" },
  lead: { type: String, required: true },
  role: { type: String, default: "Lead" },
  assignedDate: { type: Date },
  due: { type: Date },
  completedDate: { type: Date, default: null },
  team: [{ type: String }],
}, { timestamps: true })

export default mongoose.model("Project", projectSchema)