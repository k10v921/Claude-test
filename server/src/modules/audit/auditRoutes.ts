import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth, requireRole } from "../../middleware/auth";
import { runAuditForProperty, runPortfolioAudit } from "./auditEngine";

export const auditRouter = Router();
auditRouter.use(requireAuth);

// Run an audit for a single property.
auditRouter.post(
  "/properties/:propertyId/run",
  requireRole("ADMINISTRATOR", "PROPERTY_MANAGER", "MARKETING", "LEASING"),
  async (req, res) => {
    const result = await runAuditForProperty(req.params.propertyId, `USER:${req.user!.sub}`);
    res.status(201).json(result);
  }
);

// Run an audit across the entire portfolio.
auditRouter.post("/run-portfolio", requireRole("ADMINISTRATOR"), async (req, res) => {
  const result = await runPortfolioAudit(`USER:${req.user!.sub}`);
  res.status(201).json(result);
});

auditRouter.get("/properties/:propertyId/runs", async (req, res) => {
  const runs = await prisma.auditRun.findMany({
    where: { propertyId: req.params.propertyId },
    orderBy: { startedAt: "desc" },
    include: { results: { include: { rule: true } } },
  });
  res.json(runs);
});

auditRouter.get("/runs/:id", async (req, res) => {
  const run = await prisma.auditRun.findUniqueOrThrow({
    where: { id: req.params.id },
    include: { results: { include: { rule: true } }, property: true },
  });
  res.json(run);
});
