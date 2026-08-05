// server/queries/teams.js
import express from "express"
import { requireAuth } from "../middleware/auth.js"
import Team from "../schemas/Team.js"
import {validate} from "../validation/validate.js"
import { createTeamSchema,updateTeamSchema } from "../validation/index.js"
const router = express.Router()
router.use(requireAuth)

router.get("/", async (req, res) => {
  try {
    const teams = await Team.find().sort({ createdAt: -1 })
    res.json(teams)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post("/",validate(createTeamSchema), async (req, res) => {
  try {
    const team = await Team.create(req.body)
    res.status(201).json(team)
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

router.put("/:id", validate(updateTeamSchema), async (req, res) => {
  try {
    const team = await Team.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!team) return res.status(404).json({ message: "Team not found" })
    res.json(team)
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const team = await Team.findByIdAndDelete(req.params.id)
    if (!team) return res.status(404).json({ message: "Team not found" })
    res.json({ message: "Team deleted" })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router