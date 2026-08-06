import { Parser as CsvParser } from "json2csv";
import PDFDocument from "pdfkit";
import { prisma } from "../../db";
import { sortByPriorityThenCreatedAtDesc } from "../actions/priority";

export function toCSV(records: Record<string, unknown>[]): string {
  if (records.length === 0) return "";
  const parser = new CsvParser({ fields: Object.keys(records[0]) });
  return parser.parse(records);
}

/** Minimal SpreadsheetML (Excel-native XML) writer — no extra dependency required. */
export function toExcelXml(sheetName: string, headers: string[], rows: (string | number | null)[][]): string {
  const esc = (v: unknown) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const headerRow = `<Row>${headers.map((h) => `<Cell><Data ss:Type="String">${esc(h)}</Data></Cell>`).join("")}</Row>`;
  const dataRows = rows
    .map(
      (row) =>
        `<Row>${row
          .map((cell) => {
            const isNumber = typeof cell === "number";
            return `<Cell><Data ss:Type="${isNumber ? "Number" : "String"}">${esc(cell)}</Data></Cell>`;
          })
          .join("")}</Row>`
    )
    .join("");

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="${esc(sheetName)}">
  <Table>${headerRow}${dataRows}</Table>
 </Worksheet>
</Workbook>`;
}

export async function buildExecutiveSummaryPDF(): Promise<Buffer> {
  const { getExecutiveDashboard } = await import("../dashboards/dashboardService");
  const data = await getExecutiveDashboard();

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(20).text("WPM Portfolio Executive Summary", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown();

    doc.fontSize(14).text("Portfolio Overview");
    doc.fontSize(11);
    doc.text(`Properties: ${data.propertyCount}`);
    doc.text(`Portfolio Health: ${data.portfolioHealth ?? "N/A"}`);
    doc.text(`Open Actions: ${data.openActions}`);
    doc.text(`Needs Review: ${data.needsReviewActions}`);
    doc.text(`Closed Actions: ${data.closedActions}`);
    doc.text(`Average Resolution Time (hrs): ${data.averageResolutionTimeHours ?? "N/A"}`);
    doc.moveDown();

    doc.fontSize(14).text("Most Common Issues");
    doc.fontSize(11);
    for (const issue of data.mostCommonIssues) {
      doc.text(`- ${issue.title}: ${issue.count}`);
    }
    doc.moveDown();

    doc.fontSize(14).text("Worst Performing Properties");
    doc.fontSize(11);
    for (const p of data.worstPerformingProperties) {
      doc.text(`- ${p.name}: ${p.overallScore}`);
    }

    doc.end();
  });
}

export async function getOpenActionsReport() {
  const actions = await prisma.action.findMany({
    where: { status: { not: "CLOSED" } },
    include: { property: true, rule: true, assignedTo: true },
  });
  return sortByPriorityThenCreatedAtDesc(actions);
}

export async function getClosedActionsReport() {
  return prisma.action.findMany({
    where: { status: "CLOSED" },
    include: { property: true, rule: true, assignedTo: true },
    orderBy: { closedAt: "desc" },
  });
}

export async function getAuditHistoryReport(propertyId?: string) {
  return prisma.auditRun.findMany({
    where: propertyId ? { propertyId } : undefined,
    include: { property: true, results: { include: { rule: true } } },
    orderBy: { startedAt: "desc" },
    take: 200,
  });
}

const CATEGORY_SCORE_FIELD = {
  Visibility: "visibilityScore",
  Marketing: "marketingScore",
  Leasing: "leasingScore",
} as const;

export type ReportCategory = keyof typeof CATEGORY_SCORE_FIELD;

/**
 * A category-scoped rollup (PRD §16 — Marketing Report, Visibility Report,
 * Leasing Report): for every active property, its latest score in that
 * category plus every open/needs-review issue the audit engine has
 * currently flagged in that category. One row per property, not per
 * action, since these reports are meant to answer "how is each property
 * doing on X" rather than duplicate the open-actions export.
 */
export async function getCategoryReport(category: ReportCategory) {
  const properties = await prisma.property.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  const scoreField = CATEGORY_SCORE_FIELD[category];

  return Promise.all(
    properties.map(async (property) => {
      const [snapshot, openIssues] = await Promise.all([
        prisma.healthScoreSnapshot.findFirst({
          where: { propertyId: property.id },
          orderBy: { createdAt: "desc" },
        }),
        prisma.action.findMany({
          where: { propertyId: property.id, category, status: { not: "CLOSED" } },
        }),
      ]);
      const sortedIssues = sortByPriorityThenCreatedAtDesc(openIssues);

      return {
        property: property.name,
        address: property.address,
        city: property.city,
        categoryScore: snapshot ? snapshot[scoreField] : null,
        openIssueCount: sortedIssues.length,
        openIssues: sortedIssues.map((a) => a.title).join("; "),
      };
    })
  );
}
