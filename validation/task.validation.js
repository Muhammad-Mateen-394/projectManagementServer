// server/validation/task.validation.js
import { z } from "zod"
import { dateInput, nullableDateInput } from "./common.js"

const TASK_STATUSES = ["todo", "in-progress", "completed"]
const TASK_PRIORITIES = ["HIGH", "MEDIUM", "LOW"]

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, "Task title must be at least 2 characters"),
  description: z.string().trim().optional().default(""),
  status: z.enum(TASK_STATUSES).optional().default("todo"),
  priority: z.enum(TASK_PRIORITIES).optional().default("MEDIUM"),
  department: z.string().trim().min(1, "Department is required"),
  assignees: z.array(z.string()).optional().default([]),
  assignedDate: dateInput().optional(),
  progress: z.coerce.number().min(0).max(100).optional().default(0),
  completedDate: nullableDateInput().optional(),
})

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2, "Task title must be at least 2 characters").optional(),
  description: z.string().trim().optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  department: z.string().trim().min(1, "Department is required").optional(),
  assignees: z.array(z.string()).optional(),
  assignedDate: dateInput().optional(),
  progress: z.coerce.number().min(0).max(100).optional(),
  completedDate: nullableDateInput().optional(),
})