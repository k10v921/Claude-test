import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { getExecutiveDashboard, getPropertyDashboard } from "./dashboardService";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get("/executive", async (_req, res) => {
  res.json(await getExecutiveDashboard());
});

dashboardRouter.get("/properties/:propertyId", async (req, res) => {
  res.json(await getPropertyDashboard(req.params.propertyId));
});
