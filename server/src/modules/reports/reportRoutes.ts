import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import {
  buildExecutiveSummaryPDF,
  getAuditHistoryReport,
  getCategoryReport,
  getClosedActionsReport,
  getOpenActionsReport,
  ReportCategory,
  toCSV,
  toExcelXml,
} from "./reportingService";
import { getExecutiveDashboard } from "../dashboards/dashboardService";
import { prisma } from "../../db";

export const reportRouter = Router();
reportRouter.use(requireAuth);

function actionRows(actions: Awaited<ReturnType<typeof getOpenActionsReport>>) {
  return actions.map((a) => ({
    property: a.property.name,
    address: a.property.address,
    rule: a.rule.name,
    category: a.category,
    priority: a.priority,
    status: a.status,
    assignedTo: a.assignedTo?.name ?? "",
    createdAt: a.createdAt.toISOString(),
    closedAt: a.closedAt?.toISOString() ?? "",
  }));
}

reportRouter.get("/open-actions", async (req, res) => {
  const format = (req.query.format as string) ?? "csv";
  const rows = actionRows(await getOpenActionsReport());
  if (format === "excel") {
    const xml = toExcelXml("Open Actions", Object.keys(rows[0] ?? {}), rows.map((r) => Object.values(r)));
    res.setHeader("Content-Type", "application/vnd.ms-excel");
    res.setHeader("Content-Disposition", "attachment; filename=open-actions.xls");
    return res.send(xml);
  }
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=open-actions.csv");
  res.send(toCSV(rows));
});

reportRouter.get("/closed-actions", async (req, res) => {
  const format = (req.query.format as string) ?? "csv";
  const rows = actionRows(await getClosedActionsReport());
  if (format === "excel") {
    const xml = toExcelXml("Closed Actions", Object.keys(rows[0] ?? {}), rows.map((r) => Object.values(r)));
    res.setHeader("Content-Type", "application/vnd.ms-excel");
    res.setHeader("Content-Disposition", "attachment; filename=closed-actions.xls");
    return res.send(xml);
  }
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=closed-actions.csv");
  res.send(toCSV(rows));
});

reportRouter.get("/audit-history", async (req, res) => {
  const propertyId = req.query.propertyId as string | undefined;
  const runs = await getAuditHistoryReport(propertyId);
  const rows = runs.flatMap((run) =>
    run.results.map((r) => ({
      property: run.property.name,
      auditRunId: run.id,
      startedAt: run.startedAt.toISOString(),
      rule: r.rule.name,
      passed: r.passed,
      discriminator: r.discriminator ?? "",
      details: r.details ?? "",
    }))
  );
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=audit-history.csv");
  res.send(toCSV(rows));
});

reportRouter.get("/property/:propertyId", async (req, res) => {
  const property = await prisma.property.findUniqueOrThrow({
    where: { id: req.params.propertyId },
    include: { actions: { include: { rule: true } }, listings: true },
  });
  const rows = property.actions.map((a) => ({
    rule: a.rule.name,
    category: a.category,
    priority: a.priority,
    status: a.status,
    createdAt: a.createdAt.toISOString(),
  }));
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename=property-${property.id}.csv`);
  res.send(toCSV(rows));
});

const CATEGORY_REPORTS: { path: string; category: ReportCategory; filename: string }[] = [
  { path: "/marketing", category: "Marketing", filename: "marketing-report.csv" },
  { path: "/visibility", category: "Visibility", filename: "visibility-report.csv" },
  { path: "/leasing", category: "Leasing", filename: "leasing-report.csv" },
];

for (const { path, category, filename } of CATEGORY_REPORTS) {
  reportRouter.get(path, async (_req, res) => {
    const rows = await getCategoryReport(category);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
    res.send(toCSV(rows));
  });
}

reportRouter.get("/executive-summary.pdf", async (_req, res) => {
  const pdf = await buildExecutiveSummaryPDF();
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=executive-summary.pdf");
  res.send(pdf);
});

reportRouter.get("/executive-summary.json", async (_req, res) => {
  res.json(await getExecutiveDashboard());
});
