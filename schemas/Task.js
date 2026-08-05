// server/schemas/Task.js
import mongoose from "mongoose"

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: "" },
  status: {
    type: String,
    enum: ["todo", "in-progress", "completed"],
    default: "todo",
  },
  priority: { type: String, enum: ["HIGH", "MEDIUM", "LOW"], default: "MEDIUM" },
  department: { type: String, default: "" },
  assignees: [{ type: String }],
  assignedDate: { type: Date },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  completedDate: { type: Date, default: null },
}, { timestamps: true })

export default mongoose.model("Task", taskSchema)