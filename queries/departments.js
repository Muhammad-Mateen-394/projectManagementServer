// server/queries/departments.js
import express from "express"
import { requireAuth } from "../middleware/auth.js"
import Department from "../schemas/Department.js"
import { validate } from "../validation/validate.js"
import { createDepartmentSchema, updateDepartmentSchema } from "../validation/index.js"
const router = express.Router()
router.use(requireAuth)

router.get("/", async (req, res) => {
  try {
    const departments = await Department.find().sort({ name: 1 })
    res.json(departments)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post("/", validate(createDepartmentSchema), async (req, res) => {
  try {
    const department = await Department.create(req.body)
    res.status(201).json(department)
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "A department with this name already exists" })
    }
    res.status(400).json({ message: err.message })
  }
})

router.put("/:id", validate(updateDepartmentSchema), async (req, res) => {
  try {
    const department = await Department.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!department) return res.status(404).json({ message: "Department not found" })
    res.json(department)
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "A department with this name already exists" })
    }
    res.status(400).json({ message: err.message })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const department = await Department.findByIdAndDelete(req.params.id)
    if (!department) return res.status(404).json({ message: "Department not found" })
    res.json({ message: "Department deleted" })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router