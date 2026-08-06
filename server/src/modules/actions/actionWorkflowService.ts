import { prisma } from "../../db";

const VALID_TRANSITIONS: Record<string, string[]> = {
  OPEN: ["NEEDS_REVIEW", "CLOSED"],
  NEEDS_REVIEW: ["OPEN", "CLOSED"],
  CLOSED: ["OPEN"], // reopening
};

export class InvalidTransitionError extends Error {
  constructor(from: string, to: string) {
    super(`Cannot transition action from ${from} to ${to}.`);
    this.name = "InvalidTransitionError";
  }
}

export async function changeActionStatus(
  actionId: string,
  toStatus: "OPEN" | "NEEDS_REVIEW" | "CLOSED",
  actedById: string | null,
  note?: string
) {
  const action = await prisma.action.findUniqueOrThrow({ where: { id: actionId } });

  if (action.status !== toStatus && !VALID_TRANSITIONS[action.status]?.includes(toStatus)) {
    throw new InvalidTransitionError(action.status, toStatus);
  }

  const wasClosed = action.status === "CLOSED";
  const updated = await prisma.action.update({
    where: { id: actionId },
    data: {
      status: toStatus,
      closedAt: toStatus === "CLOSED" ? new Date() : null,
      reopenCount: wasClosed && toStatus !== "CLOSED" ? { increment: 1 } : undefined,
    },
  });

  await prisma.actionHistory.create({
    data: {
      actionId,
      eventType: toStatus === "CLOSED" ? "CLOSED" : wasClosed ? "REOPENED" : "STATUS_CHANGED",
      fromValue: action.status,
      toValue: toStatus,
      actedById: actedById ?? undefined,
      note,
    },
  });

  return updated;
}

export async function assignAction(actionId: string, assignedToId: string | null, actedById: string | null) {
  const action = await prisma.action.findUniqueOrThrow({ where: { id: actionId } });
  const updated = await prisma.action.update({
    where: { id: actionId },
    data: { assignedToId },
  });

  await prisma.actionHistory.create({
    data: {
      actionId,
      eventType: "ASSIGNED",
      fromValue: action.assignedToId,
      toValue: assignedToId,
      actedById: actedById ?? undefined,
    },
  });

  return updated;
}

export async function addActionComment(actionId: string, authorId: string, body: string) {
  const comment = await prisma.actionComment.create({
    data: { actionId, authorId, body },
  });

  await prisma.actionHistory.create({
    data: {
      actionId,
      eventType: "COMMENTED",
      actedById: authorId,
      note: body,
    },
  });

  return comment;
}
