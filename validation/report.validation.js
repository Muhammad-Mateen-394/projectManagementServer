import { z } from "zod"
import { dateInput } from "./common.js"

export const createReportSchema = z.object({
  author: z.string().trim().min(1, "Author is required"),
  sendTo: z.string().trim().min(1, "Recipient is required"),
  title: z.string().trim().min(2, "Title must be at least 2 characters"),
  content: z.string().trim().min(2, "Report content is required"),
  date: dateInput().optional(),
})

export const updateReportSchema = createReportSchema.partial()
