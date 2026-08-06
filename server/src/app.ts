import "express-async-errors";
import express from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { authRouter } from "./modules/auth/authRoutes";
import { propertyRouter } from "./modules/properties/propertyRoutes";
import { auditRouter } from "./modules/audit/auditRoutes";
import { actionRouter } from "./modules/actions/actionRoutes";
import { dashboardRouter } from "./modules/dashboards/dashboardRoutes";
import { reportRouter } from "./modules/reports/reportRoutes";
import { ruleRouter } from "./modules/rules/ruleRoutes";
import { userRouter } from "./modules/users/userRoutes";
import { assignableUsersRouter } from "./modules/users/assignableUsersRoutes";
import { notificationRouter } from "./modules/notifications/notificationRoutes";
import { errorHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/api/auth", authRouter);
  app.use("/api/properties", propertyRouter);
  app.use("/api/audits", auditRouter);
  app.use("/api/actions", actionRouter);
  app.use("/api/dashboards", dashboardRouter);
  app.use("/api/reports", reportRouter);
  app.use("/api/admin/rules", ruleRouter);
  app.use("/api/admin/users", userRouter);
  app.use("/api/users", assignableUsersRouter);
  app.use("/api/notifications", notificationRouter);

  // Serve the built web app from the same process/port, so the whole
  // platform is one deployable service (see docs/DEPLOYMENT.md — this is
  // what lets a single free Render web service host both the API and the
  // UI). Only kicks in when web/dist has actually been built; local
  // `npm run dev` on the server alone, and the test suite, are unaffected.
  const webDist = path.join(__dirname, "../../web/dist");
  if (fs.existsSync(path.join(webDist, "index.html"))) {
    app.use(express.static(webDist));
    app.get(/^(?!\/api|\/health).*/, (_req, res) => {
      res.sendFile(path.join(webDist, "index.html"));
    });
  }

  app.use(errorHandler);

  return app;
}
