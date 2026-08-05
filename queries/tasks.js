import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Task from "../schemas/Task.js";
import { validate } from "../validation/validate.js";
import { createTaskSchema, updateTaskSchema } from "../validation/index.js";
import { pushNotification } from "../socket.js";

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", validate(createTaskSchema), async (req, res) => {
  try {
    const task = await Task.create(req.body);
    res.status(201).json(task);
    pushNotification(req.app.get("io"), {
      entityType: "task",
      action: "created",
      title: `New task: ${task.title}`,
      message: `You've been assigned to "${task.title}"`,
      entityId: task._id.toString(),
      recipients: task.assignees || [],
    }).catch((err) => console.error("[notify] task created:", err.message));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put("/:id", validate(updateTaskSchema), async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
    pushNotification(req.app.get("io"), {
      entityType: "task",
      action: "updated",
      title: `Task updated: ${task.title}`,
      message: `"${task.title}" was updated`,
      entityId: task._id.toString(),
      recipients: task.assignees || [],
      actorId: req.user.sub,
      actorName: req.user.name,
    }).catch((err) => console.error("[notify] task updated:", err.message));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ message: "Task deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
