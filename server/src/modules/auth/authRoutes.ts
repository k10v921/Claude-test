import { Router } from "express";
import { z } from "zod";
import { login } from "./authService";
import { requireAuth } from "../../middleware/auth";
import { prisma } from "../../db";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const result = await login(email, password);
  if (!result) return res.status(401).json({ error: "Invalid credentials." });
  res.json(result);
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.user!.sub },
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  res.json(user);
});
