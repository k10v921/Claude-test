import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { requireAuth } from "../../middleware/auth";
import { addActionComment, assignAction, changeActionStatus } from "./actionWorkflowService";
import { sortByPriorityThenCreatedAtDesc } from "./priority";

export const actionRouter = Router();
actionRouter.use(requireAuth);

// Search & filter actions: /actions?status=&priority=&category=&assignedTo=&propertyId=&search=
actionRouter.get("/", async (req, res) => {
  const { status, priority, category, assignedTo, propertyId, search } = req.query as Record<
    string,
    string | undefined
  >;

  const actions = await prisma.action.findMany({
    where: {
      ...(status ? { status: status as any } : {}),
      ...(priority ? { priority: priority as any } : {}),
      ...(category ? { category } : {}),
      ...(assignedTo ? { assignedToId: assignedTo } : {}),
      ...(propertyId ? { propertyId } : {}),
      ...(search
        ? {
            OR: [{ title: { contains: search } }, { description: { contains: search } }],
          }
        : {}),
    },
    include: { property: true, rule: true, assignedTo: true },
    orderBy: { createdAt: "desc" },
  });

  res.json(sortByPriorityThenCreatedAtDesc(actions));
});

actionRouter.get("/:id", async (req, res) => {
  const action = await prisma.action.findUniqueOrThrow({
    where: { id: req.params.id },
    include: {
      property: true,
      rule: true,
      assignedTo: true,
      comments: { include: { author: true }, orderBy: { createdAt: "asc" } },
      history: { include: { actedBy: true }, orderBy: { createdAt: "desc" } },
    },
  });
  res.json(action);
});

const statusSchema = z.object({
  status: z.enum(["OPEN", "NEEDS_REVIEW", "CLOSED"]),
  note: z.string().optional(),
});

actionRouter.post("/:id/status", async (req, res) => {
  const { status, note } = statusSchema.parse(req.body);
  const action = await changeActionStatus(req.params.id, status, req.user!.sub, note);
  res.json(action);
});

const assignSchema = z.object({ assignedToId: z.string().nullable() });

actionRouter.post("/:id/assign", async (req, res) => {
  const { assignedToId } = assignSchema.parse(req.body);
  const action = await assignAction(req.params.id, assignedToId, req.user!.sub);
  res.json(action);
});

const commentSchema = z.object({ body: z.string().min(1) });

actionRouter.post("/:id/comments", async (req, res) => {
  const { body } = commentSchema.parse(req.body);
  const comment = await addActionComment(req.params.id, req.user!.sub, body);
  res.status(201).json(comment);
});
