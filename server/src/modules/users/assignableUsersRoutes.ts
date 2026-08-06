import { Router } from "express";
import { prisma } from "../../db";
import { requireAuth } from "../../middleware/auth";

// Lightweight, non-admin-gated user listing for assignment dropdowns —
// distinct from /admin/users, which additionally exposes email/creation
// date and is restricted to Administrators for account management.
export const assignableUsersRouter = Router();
assignableUsersRouter.use(requireAuth);

assignableUsersRouter.get("/", async (_req, res) => {
  const users = await prisma.user.findMany({
    where: { active: true },
    select: { id: true, name: true, role: true },
    orderBy: { name: "asc" },
  });
  res.json(users);
});
