import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { requireAuth, requireRole } from "../../middleware/auth";
import { hashPassword } from "../auth/authService";

export const userRouter = Router();
userRouter.use(requireAuth);

const USER_ROLES = ["ADMINISTRATOR", "EXECUTIVE", "PROPERTY_MANAGER", "MARKETING", "LEASING", "READ_ONLY"] as const;

userRouter.get("/", requireRole("ADMINISTRATOR"), async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
    orderBy: { name: "asc" },
  });
  res.json(users);
});

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(USER_ROLES),
});

userRouter.post("/", requireRole("ADMINISTRATOR"), async (req, res) => {
  const data = createSchema.parse(req.body);
  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, role: data.role, passwordHash },
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  res.status(201).json(user);
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(USER_ROLES).optional(),
  active: z.boolean().optional(),
});

userRouter.patch("/:id", requireRole("ADMINISTRATOR"), async (req, res) => {
  const data = updateSchema.parse(req.body);
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data,
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  res.json(user);
});
