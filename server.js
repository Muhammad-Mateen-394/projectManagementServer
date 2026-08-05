import express from "express"
import http from "http"
import mongoose from "mongoose"
import cors from "cors"
import dotenv from "dotenv"
import projectRoutes from "./queries/projects.js"
import taskRoutes from "./queries/tasks.js"
import teamMemberRoutes from "./queries/teamMembers.js"
import teamRoutes from "./queries/teams.js"
import reportRoutes from "./queries/reports.js"
import roleRoutes from "./queries/roles.js"
import departmentRoutes from "./queries/departments.js"
import notificationRoutes from "./queries/notifications.js"
import cookieParser from "cookie-parser"
import authRoutes from "./queries/auth.js"
import Role from "./schemas/Role.js"
import Department from "./schemas/Department.js"
import Team from "./schemas/Team.js"
import { initSocket } from "./socket.js"

// Used to seed a brand-new database on first boot (see seedDefaults below).
// Previously referenced without being defined anywhere, which crashed the
// server on startup against an empty database.
const DEFAULT_ROLES = ["Admin", "Manager", "Member"]
const DEFAULT_DEPARTMENTS = ["Engineering", "Design", "Marketing", "Sales"]

dotenv.config()
const app = express()
const httpServer = http.createServer(app)
const io = initSocket(httpServer)
app.set("io", io) // route handlers read this via req.app.get("io") to push notifications
app.use(cors())
app.use(express.json())
app.use(cookieParser())
app.use("/api/auth", authRoutes)
app.use("/api/projects", projectRoutes)
app.use("/api/tasks", taskRoutes)
app.use("/api/team-members", teamMemberRoutes)
app.use("/api/teams", teamRoutes)
app.use("/api/reports", reportRoutes)
app.use("/api/roles", roleRoutes)
app.use("/api/departments", departmentRoutes)
app.use("/api/notifications", notificationRoutes)

async function seedDefaults() {
  if ((await Role.countDocuments()) === 0) {
    await Role.insertMany(DEFAULT_ROLES.map((name) => ({ name })))
  }
  if ((await Department.countDocuments()) === 0) {
    await Department.insertMany(DEFAULT_DEPARTMENTS.map((name) => ({ name })))
  }

  // Backfill: teams created before "department" was required need a value
  // so they don't silently sit outside every department in the UI.
  const teamsMissingDepartment = await Team.find({
    $or: [{ department: { $exists: false } }, { department: "" }],
  })
  if (teamsMissingDepartment.length > 0) {
    const fallbackDepartment = await Department.findOne().sort({ name: 1 })
    if (fallbackDepartment) {
      await Team.updateMany(
        { $or: [{ department: { $exists: false } }, { department: "" }] },
        { $set: { department: fallbackDepartment.name } }
      )
    }
  }
}

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB connected")
    await seedDefaults()
    httpServer.listen(process.env.PORT || 5000, () => console.log("Server running"))
  })
  .catch((err) => console.error(err))