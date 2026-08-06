import { NextFunction, Request, Response } from "express";
import { InvalidTransitionError } from "../modules/actions/actionWorkflowService";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof InvalidTransitionError) {
    return res.status(409).json({ error: err.message });
  }
  if (err instanceof Error && err.name === "ZodError") {
    return res.status(400).json({ error: "Validation failed", details: err.message });
  }

  // Prisma "record not found" errors surface as P2025.
  const code = (err as { code?: string } | undefined)?.code;
  if (code === "P2025") {
    return res.status(404).json({ error: "Resource not found." });
  }
  if (code === "P2002") {
    return res.status(409).json({ error: "A record with the same unique key already exists." });
  }

  // eslint-disable-next-line no-console
  console.error(err);
  return res.status(500).json({ error: "Internal server error." });
}
