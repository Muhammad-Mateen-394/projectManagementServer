// server/queries/teamMembers.js
import express from "express";
import { requireAuth } from "../middleware/auth.js";
import TeamMember from "../schemas/TeamMember.js";
import { validate } from "../validation/validate.js";
import {
  createTeamMemberSchema,
  updateTeamMemberSchema,
} from "../validation/index.js";
import { pushNotification } from "../socket.js";
const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const members = await TeamMember.find().sort({ createdAt: -1 });
    res.json(members);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", validate(createTeamMemberSchema), async (req, res) => {
  try {
    const member = await TeamMember.create(req.body);
    res.status(201).json(member);
    pushNotification(req.app.get("io"), {
      entityType: "team-member",
      action: "created",
      title: `New team member: ${member.name}`,
      message: `${member.name} joined as ${member.role} in ${member.department}`,
      entityId: member._id.toString(),
      broadcastToAllUsers: true,
    }).catch((err) =>
      console.error("[notify] team member created:", err.message),
    );
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put("/:id", validate(updateTeamMemberSchema), async (req, res) => {
  try {
    const member = await TeamMember.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!member) return res.status(404).json({ message: "Member not found" });
    res.json(member);
    // Admin-only: edits to a team member's details aren't broadcast to
    // every user, just logged to the admin activity feed.
    pushNotification(req.app.get("io"), {
      entityType: "team-member",
      action: "updated",
      title: `Team member updated: ${member.name}`,
      message: `${member.name}'s details were updated`,
      entityId: member._id.toString(),
      actorId: req.user.sub,
      actorName: req.user.name,
    }).catch((err) =>
      console.error("[notify] team member updated:", err.message),
    );
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const member = await TeamMember.findByIdAndDelete(req.params.id);
    if (!member) return res.status(404).json({ message: "Member not found" });
    res.json({ message: "Member deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
