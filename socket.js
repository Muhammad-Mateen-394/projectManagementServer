import { Server } from "socket.io"
import jwt from "jsonwebtoken"
import Notification from "./schemas/Notification.js"

function normalizeName(value = "") {
  return String(value).trim().toLowerCase().replace(/\s+/g, " ")
}

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  })

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      (socket.handshake.headers.authorization || "").replace("Bearer ", "")

    if (!token) return next(new Error("Unauthorized"))

    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET)
      next()
    } catch {
      next(new Error("Unauthorized"))
    }
  })

  io.on("connection", (socket) => {
    const { sub, role, name } = socket.user
    socket.join(`user:${sub}`)
    if (name) socket.join(`name:${normalizeName(name)}`)
    socket.join(role === "admin" ? "admins" : "all-users")
  })

  return io
}

/**
 * Persist a notification and push it in realtime to whoever should see it —
 * excluding whoever triggered the action, since you don't need to be told
 * about the thing you just did yourself.
 *
 * @param {import("socket.io").Server} io
 * @param {object} opts
 * @param {"project"|"task"|"report"|"team-member"} opts.entityType
 * @param {"created"|"updated"} opts.action
 * @param {string} opts.title
 * @param {string} [opts.message]
 * @param {string} [opts.entityId]
 * @param {string[]} [opts.recipients]
 * @param {boolean} [opts.broadcastToAllUsers]
 * @param {string} opts.actorId     req.user.sub of whoever triggered this
 * @param {string} [opts.actorName] req.user.name of whoever triggered this
 */
export async function pushNotification(io, opts) {
  const { entityType, action, title, message = "", entityId = null, actorId } = opts
  const broadcastToAllUsers = opts.broadcastToAllUsers ?? false
  const actorName = normalizeName(opts.actorName || "")

  // Never notify the actor about their own action.
  const recipients = (opts.recipients ?? []).filter(
    (name) => normalizeName(name) !== actorName
  )

  const jobs = []

  jobs.push(
    Notification.create({
      audience: "admin",
      entityType,
      action,
      title,
      message,
      entityId,
      createdBy: actorId,
    }).then((doc) => {
      io.to("admins").except(`user:${actorId}`).emit("notification:new", doc)
    })
  )

  if (broadcastToAllUsers) {
    jobs.push(
      Notification.create({
        audience: "user",
        recipients: [],
        entityType,
        action,
        title,
        message,
        entityId,
        createdBy: actorId,
      }).then((doc) => {
        io.to("all-users").except(`user:${actorId}`).emit("notification:new", doc)
      })
    )
  } else if (recipients.length > 0) {
    const uniqueRecipients = [...new Set(recipients.filter(Boolean))]
    jobs.push(
      Notification.create({
        audience: "user",
        recipients: uniqueRecipients,
        entityType,
        action,
        title,
        message,
        entityId,
        createdBy: actorId,
      }).then((doc) => {
        uniqueRecipients.forEach((name) => {
          io.to(`name:${normalizeName(name)}`).emit("notification:new", doc)
        })
      })
    )
  }

  await Promise.all(jobs)
}

export { normalizeName }