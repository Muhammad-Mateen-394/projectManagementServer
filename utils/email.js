import nodemailer from "nodemailer"

let cachedTransporter = null

function getTransporter() {
  if (!process.env.SMTP_HOST) return null

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    })
  }

  return cachedTransporter
}

// Sends the reset link by email when SMTP is configured. Otherwise, logs it
// to the server console so the flow still works end-to-end in local dev
// without requiring email credentials up front.
export async function sendPasswordResetEmail(to, resetUrl) {
  const transporter = getTransporter()

  if (!transporter) {
    console.log(`\n[password reset] SMTP not configured — link for ${to}:\n${resetUrl}\n`)
    return { delivered: false }
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "no-reply@example.com",
    to,
    subject: "Reset your password",
    html: `
      <p>We received a request to reset your password.</p>
      <p><a href="${resetUrl}">Click here to choose a new password</a>. This link expires in 1 hour.</p>
      <p>If you didn't request this, you can safely ignore this email.</p>
    `,
  })

  return { delivered: true }
}