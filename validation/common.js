import { z } from "zod"

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid id format")

export const idParamsSchema = z.object({
  id: objectIdSchema,
})

export const dateInput = () => z.coerce.date()

export const nullableDateInput = () => z.coerce.date().nullable()
