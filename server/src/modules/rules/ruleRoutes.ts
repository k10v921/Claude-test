import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { requireAuth, requireRole } from "../../middleware/auth";

export const ruleRouter = Router();
ruleRouter.use(requireAuth);

ruleRouter.get("/", async (_req, res) => {
  res.json(await prisma.rule.findMany({ orderBy: { id: "asc" } }));
});

const updateSchema = z.object({
  enabled: z.boolean().optional(),
  weight: z.number().int().positive().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
});

ruleRouter.patch("/:id", requireRole("ADMINISTRATOR"), async (req, res) => {
  const data = updateSchema.parse(req.body);
  const rule = await prisma.rule.update({ where: { id: req.params.id }, data });
  res.json(rule);
});
