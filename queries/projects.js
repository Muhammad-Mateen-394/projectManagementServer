import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Project from "../schemas/Project.js";
import { validate } from "../validation/validate.js";
import {
  createProjectSchema,
  updateProjectSchema,
} from "../validation/index.js";
import { pushNotification } from "../socket.js";
const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", validate(createProjectSchema), async (req, res) => {
  try {
    const project = await Project.create(req.body);
    res.status(201).json(project);
    pushNotification(req.app.get("io"), {
      entityType: "project",
      action: "created",
      title: `New project: ${project.title}`,
      message: `You've been added to "${project.title}"`,
      entityId: project._id.toString(),
      recipients: [...(project.team || []), project.lead].filter(Boolean),
    }).catch((err) => console.error("[notify] project created:", err.message));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put("/:id", validate(updateProjectSchema), async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json(project);
    pushNotification(req.app.get("io"), {
      entityType: "project",
      action: "updated",
      title: `Project updated: ${project.title}`,
      message: `"${project.title}" was updated`,
      entityId: project._id.toString(),
      recipients: [...(project.team || []), project.lead].filter(Boolean),
      actorId: req.user.sub,
      actorName: req.user.name,
    }).catch((err) => console.error("[notify] project updated:", err.message));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json({ message: "Project deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
