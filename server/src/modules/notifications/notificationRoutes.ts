import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { listNotificationsForUser, markNotificationRead } from "./notificationService";

export const notificationRouter = Router();
notificationRouter.use(requireAuth);

notificationRouter.get("/", async (req, res) => {
  res.json(await listNotificationsForUser(req.user!.sub, req.user!.role));
});

notificationRouter.post("/:id/read", async (req, res) => {
  res.json(await markNotificationRead(req.params.id));
});
