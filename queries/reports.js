import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Report from "../schemas/Report.js";
import { validate } from "../validation/validate.js";
import { createReportSchema } from "../validation/index.js";
import { pushNotification } from "../socket.js";
const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const reports = await Report.find().sort({ date: -1 });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", validate(createReportSchema), async (req, res) => {
  try {
    const report = await Report.create(req.body);
    res.status(201).json(report);
    pushNotification(req.app.get("io"), {
      entityType: "report",
      action: "created",
      title: `New report: ${report.title}`,
      message: `${report.author} sent you a report`,
      entityId: report._id.toString(),
      recipients: [report.sendTo].filter(Boolean),
      actorId: req.user.sub,
      actorName: req.user.name,
    }).catch((err) => console.error("[notify] report created:", err.message));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const report = await Report.findByIdAndDelete(req.params.id);
    if (!report) return res.status(404).json({ message: "Report not found" });
    res.json({ message: "Report deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
