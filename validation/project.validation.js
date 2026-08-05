// server/validation/project.validation.js
import { z } from "zod"
import { dateInput, nullableDateInput } from "./common.js"

const PROJECT_STATUSES = ["NOT STARTED", "IN PROGRESS", "ON HOLD", "COMPLETED"]

function normalizeProjectStatus(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : value
}

function projectStatusSchema(optional = false) {
  const schema = z.preprocess(normalizeProjectStatus, z.enum(PROJECT_STATUSES))
  return optional ? schema.optional() : schema
}

export const createProjectSchema = z.object({
  title: z.string().trim().min(2, "Project name must be at least 2 characters"),
  description: z.string().trim().optional().default(""),
  status: projectStatusSchema(true).default("NOT STARTED"),
  progress: z.coerce.number().min(0).max(100).optional().default(0),
  department: z.string().trim().min(1, "Department is required"),
  lead: z.string().trim().min(1, "Lead is required"),
  role: z.string().trim().optional().default("Lead"),
  assignedDate: dateInput().optional(),
  due: dateInput().optional(),
  completedDate: nullableDateInput().optional(),
  team: z.array(z.string()).optional().default([]),
})

export const updateProjectSchema = z.object({
  title: z.string().trim().min(2, "Project name must be at least 2 characters").optional(),
  description: z.string().trim().optional(),
  status: projectStatusSchema(true),
  progress: z.coerce.number().min(0).max(100).optional(),
  department: z.string().trim().min(1, "Department is required").optional(),
  lead: z.string().trim().min(1, "Lead is required").optional(),
  role: z.string().trim().optional(),
  assignedDate: dateInput().optional(),
  due: dateInput().optional(),
  completedDate: nullableDateInput().optional(),
  team: z.array(z.string()).optional(),
})