import { z } from "zod"

const AVAILABILITY = ["online", "busy", "offline"]

export const createTeamMemberSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email"),
  role: z.string().trim().min(1, "Role is required"),
  department: z.string().trim().min(1, "Department is required"),
  availability: z.enum(AVAILABILITY).optional().default("online"),
  teams: z.array(z.string()).optional().default([]),
})

export const updateTeamMemberSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").optional(),
  email: z.string().trim().email("Enter a valid email").optional(),
  role: z.string().trim().min(1, "Role is required").optional(),
  department: z.string().trim().min(1, "Department is required").optional(),
  availability: z.enum(AVAILABILITY).optional(),
  teams: z.array(z.string()).optional(),
})