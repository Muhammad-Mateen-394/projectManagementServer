import mongoose from "mongoose"

// audience: "admin"  -> visible to every admin account (system-wide activity feed)
//           "user"   -> visible only to the names listed in `recipients`
//
// `readBy` tracks which user ids have dismissed/read this notification.
// A shared "admin" notification can be read by one admin and still show
// as unread for another, so we track read state per-viewer rather than
// with a single boolean.
const notificationSchema = new mongoose.Schema(
  {
    audience: { type: String, enum: ["admin", "user"], required: true },
    recipients: [{ type: String }], // team-member/user names this applies to (audience === "user")
    entityType: {
      type: String,
      enum: ["project", "task", "report", "team-member"],
      required: true,
    },
    action: { type: String, enum: ["created", "updated"], required: true },
    title: { type: String, required: true },
    message: { type: String, default: "" },
    entityId: { type: String, default: null },
    createdBy: { type: String, default: null },
    readBy: [{ type: String }], // user ids (JWT `sub`) who have read this
  },
  { timestamps: true }
)

notificationSchema.index({ audience: 1, recipients: 1, createdAt: -1 })

export default mongoose.model("Notification", notificationSchema)