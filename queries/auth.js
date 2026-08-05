import express from "express"
import crypto from "crypto"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { OAuth2Client } from "google-auth-library"
import User from "../schemas/User.js"
import { validate } from "../validation/validate.js"
import {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validation/user.validation.js"
import { requireAuth } from "../middleware/auth.js"
import { sendPasswordResetEmail } from "../utils/email.js"

const router = express.Router()
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)

function issueToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, name: user.name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  )
}

function toPublicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider,
    avatar: user.avatar,
  }
}

function ensureJwtSecret(res) {
  if (!process.env.JWT_SECRET) {
    res.status(500).json({ message: "JWT_SECRET is not configured in server/.env" })
    return false
  }

  return true
}

// register
router.post("/register", validate(registerSchema), async (req, res) => {
  try {
    const { name, password } = req.body
    const email = req.body.email.trim().toLowerCase()
    if (await User.findOne({ email })) return res.status(400).json({ message: "An account with this email already exists" })
    if (!ensureJwtSecret(res)) return
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await User.create({ name, email, passwordHash, authProvider: "local" })

    res.status(201).json({ user: toPublicUser(user), token: issueToken(user) })
  } catch (err) {
    res.status(500).json({ message: err.message || "Signup failed" })
  }
})

// login -> issue JWT for the frontend to store
router.post("/login", validate(loginSchema), async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase()
    const { password } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(401).json({ message: "Invalid email or password" })

    if (!user.passwordHash) {
      return res.status(401).json({
        message: "This account uses Google Sign-In. Please continue with Google, or use \"Forgot password\" to set one.",
      })
    }

    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) return res.status(401).json({ message: "Invalid email or password" })
    if (!ensureJwtSecret(res)) return

    return res.json({ user: toPublicUser(user), token: issueToken(user) })
  } catch (err) {
    res.status(500).json({ message: err.message || "Login failed" })
  }
})

// Google sign-in / sign-up. Accepts the ID token credential returned by
// Google Identity Services on the frontend, verifies it server-side, and
// finds-or-creates the matching user.
router.post("/google", validate(googleAuthSchema), async (req, res) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ message: "GOOGLE_CLIENT_ID is not configured in server/.env" })
    }
    if (!ensureJwtSecret(res)) return

    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    })
    const payload = ticket.getPayload()
    if (!payload?.email) {
      return res.status(400).json({ message: "Could not verify Google account" })
    }

    const email = payload.email.trim().toLowerCase()
    let user = await User.findOne({ email })

    if (!user) {
      user = await User.create({
        name: payload.name || email.split("@")[0],
        email,
        authProvider: "google",
        googleId: payload.sub,
        avatar: payload.picture || null,
      })
    } else if (!user.googleId) {
      // An account with this email already existed (e.g. local signup) —
      // link the Google identity instead of creating a duplicate account.
      user.googleId = payload.sub
      user.avatar = user.avatar || payload.picture || null
      await user.save()
    }

    return res.json({ user: toPublicUser(user), token: issueToken(user) })
  } catch {
    res.status(401).json({ message: "Google sign-in failed. Please try again." })
  }
})

// forgot password -> always respond generically so we don't reveal which
// emails are registered; email (or dev console log) carries the real link.
router.post("/forgot-password", validate(forgotPasswordSchema), async (req, res) => {
  const genericResponse = {
    message: "If an account exists for that email, we've sent a password reset link.",
  }

  try {
    const email = req.body.email.trim().toLowerCase()
    const user = await User.findOne({ email })

    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex")
      user.resetPasswordTokenHash = crypto.createHash("sha256").update(rawToken).digest("hex")
      user.resetPasswordExpires = Date.now() + 60 * 60 * 1000 // 1 hour
      await user.save()

      const clientUrl = process.env.CLIENT_URL || "http://localhost:5173"
      const resetUrl = `${clientUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(email)}`
      await sendPasswordResetEmail(email, resetUrl)
    }

    res.json(genericResponse)
  }  catch (err) {
    // Still return the generic message to the client — no need to leak
    // internal errors — but log it so misconfigured SMTP is debuggable.
    console.error("[forgot-password] failed:", err.message)
    res.json(genericResponse)
  }
})

// reset password -> consumes the token generated above
router.post("/reset-password", validate(resetPasswordSchema), async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase()
    const tokenHash = crypto.createHash("sha256").update(req.body.token).digest("hex")

    const user = await User.findOne({
      email,
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: Date.now() },
    })

    if (!user) {
      return res.status(400).json({ message: "This reset link is invalid or has expired. Please request a new one." })
    }

    user.passwordHash = await bcrypt.hash(req.body.password, 10)
    user.resetPasswordTokenHash = null
    user.resetPasswordExpires = null
    await user.save()

    res.json({ message: "Password updated. You can now log in." })
  } catch (err) {
    res.status(500).json({ message: err.message || "Could not reset password" })
  }
})

// logout
router.post("/logout", (req, res) => {
  res.json({ ok: true })
})

// get current user
router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.user.sub).select("-passwordHash")
  if (!user) return res.status(404).json({ message: "User not found" })
  res.json(user)
})

export default router