// server/queries/roles.js
import express from "express"
import { requireAuth } from "../middleware/auth.js"
import Role from "../schemas/Role.js"
import { validate } from "../validation/validate.js"
import { createRoleSchema, updateRoleSchema } from "../validation/index.js"
const router = express.Router()
router.use(requireAuth)

router.get("/", async (req, res) => {
  try {
    const roles = await Role.find().sort({ name: 1 })
    res.json(roles)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post("/", validate(createRoleSchema), async (req, res) => {
  try {
    const role = await Role.create(req.body)
    res.status(201).json(role)
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "A role with this name already exists" })
    }
    res.status(400).json({ message: err.message })
  }
})

router.put("/:id", validate(updateRoleSchema), async (req, res) => {
  try {
    const role = await Role.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!role) return res.status(404).json({ message: "Role not found" })
    res.json(role)
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "A role with this name already exists" })
    }
    res.status(400).json({ message: err.message })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const role = await Role.findByIdAndDelete(req.params.id)
    if (!role) return res.status(404).json({ message: "Role not found" })
    res.json({ message: "Role deleted" })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router