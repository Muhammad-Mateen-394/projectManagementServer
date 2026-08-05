import express from "express"
import { requireAuth } from "../middleware/auth.js"
import Notification from "../schemas/Notification.js"
import { normalizeName } from "../socket.js"

const router = express.Router()
router.use(requireAuth)

// Builds the Mongo filter for "notifications this logged-in user can see":
//   - admins  -> every audience:"admin" notification (the system-wide feed)
//   - users   -> audience:"user" notifications that either broadcast to
//                everyone (empty recipients, e.g. "new team member") or
//                explicitly name them
function visibilityFilter(req) {
  if (req.user.role === "admin") {
    return { audience: "admin", createdBy: { $ne: req.user.sub } }
  }
  const name = normalizeName(req.user.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return {
    audience: "user",
    $or: [{ recipients: { $size: 0 } }, { recipients: { $regex: `^${name}$`, $options: "i" } }],
  }
}

router.get("/", async (req, res) => {
  try {
    const notifications = await Notification.find(visibilityFilter(req))
      .sort({ createdAt: -1 })
      .limit(100)
    res.json(
      notifications.map((n) => ({
        ...n.toObject(),
        read: n.readBy.includes(req.user.sub),
      }))
    )
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.patch("/:id/read", async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, ...visibilityFilter(req) },
      { $addToSet: { readBy: req.user.sub } },
      { new: true }
    )
    if (!notification) return res.status(404).json({ message: "Notification not found" })
    res.json({ ...notification.toObject(), read: true })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

router.patch("/read-all", async (req, res) => {
  try {
    await Notification.updateMany(visibilityFilter(req), {
      $addToSet: { readBy: req.user.sub },
    })
    res.json({ ok: true })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

export default router