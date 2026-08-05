import { z } from "zod"

export const createTeamSchema = z.object({
  name: z.string().trim().min(2, "Team name must be at least 2 characters"),
  members: z.array(z.string()).optional().default([]),
  lead: z.string().trim().optional().default(""),
  department: z.string().trim().min(1, "Please select a department"),
})

export const updateTeamSchema = z.object({
  name: z.string().trim().min(2, "Team name must be at least 2 characters").optional(),
  members: z.array(z.string()).optional(),
  lead: z.string().trim().optional(),
  department: z.string().trim().min(1, "Please select a department").optional(),
})
