import { prisma } from "../../db";
import { priorityRank } from "../actions/priority";

export async function getExecutiveDashboard() {
  const [properties, openCount, needsReviewCount, closedCount, byPriority, byCategory] = await Promise.all([
    prisma.property.findMany({ where: { active: true }, select: { id: true, name: true } }),
    prisma.action.count({ where: { status: "OPEN" } }),
    prisma.action.count({ where: { status: "NEEDS_REVIEW" } }),
    prisma.action.count({ where: { status: "CLOSED" } }),
    prisma.action.groupBy({ by: ["priority"], _count: { _all: true }, where: { status: { not: "CLOSED" } } }),
    prisma.action.groupBy({ by: ["category"], _count: { _all: true }, where: { status: { not: "CLOSED" } } }),
  ]);

  // Latest health score per property.
  const latestScores = await Promise.all(
    properties.map(async (p) => {
      const snap = await prisma.healthScoreSnapshot.findFirst({
        where: { propertyId: p.id },
        orderBy: { createdAt: "desc" },
      });
      return { propertyId: p.id, name: p.name, overallScore: snap?.overallScore ?? null };
    })
  );

  const scored = latestScores.filter((s) => s.overallScore !== null) as {
    propertyId: string;
    name: string;
    overallScore: number;
  }[];
  const sorted = [...scored].sort((a, b) => b.overallScore - a.overallScore);
  const topPerforming = sorted.slice(0, 5);
  const worstPerforming = sorted.slice(-5).reverse();

  const portfolioHealth = scored.length
    ? Math.round(scored.reduce((sum, s) => sum + s.overallScore, 0) / scored.length)
    : null;

  // Most common issues: count of open/needs-review actions grouped by rule.
  const mostCommonIssuesRaw = await prisma.action.groupBy({
    by: ["ruleId", "title"],
    _count: { _all: true },
    where: { status: { not: "CLOSED" } },
    orderBy: { _count: { ruleId: "desc" } },
    take: 10,
  });

  // Average resolution time (hours) across closed actions.
  const closedActions = await prisma.action.findMany({
    where: { status: "CLOSED", closedAt: { not: null } },
    select: { createdAt: true, closedAt: true },
  });
  const avgResolutionHours = closedActions.length
    ? Math.round(
        (closedActions.reduce(
          (sum, a) => sum + (a.closedAt!.getTime() - a.createdAt.getTime()),
          0
        ) /
          closedActions.length /
          (1000 * 60 * 60)) *
          10
      ) / 10
    : null;

  // Health trend: average overall score by day, last 30 days of snapshots.
  const recentSnapshots = await prisma.healthScoreSnapshot.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const byDay = new Map<string, { sum: number; count: number }>();
  for (const s of recentSnapshots) {
    const day = s.createdAt.toISOString().slice(0, 10);
    const entry = byDay.get(day) ?? { sum: 0, count: 0 };
    entry.sum += s.overallScore;
    entry.count += 1;
    byDay.set(day, entry);
  }
  const healthTrend = [...byDay.entries()]
    .map(([day, { sum, count }]) => ({ day, averageScore: Math.round(sum / count) }))
    .sort((a, b) => (a.day < b.day ? -1 : 1));

  return {
    portfolioHealth,
    propertyCount: properties.length,
    openActions: openCount,
    needsReviewActions: needsReviewCount,
    closedActions: closedCount,
    actionsByPriority: byPriority
      .map((p) => ({ priority: p.priority, count: p._count._all }))
      .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority)),
    actionsByCategory: byCategory.map((c) => ({ category: c.category, count: c._count._all })),
    topPerformingProperties: topPerforming,
    worstPerformingProperties: worstPerforming,
    mostCommonIssues: mostCommonIssuesRaw.map((i) => ({
      ruleId: i.ruleId,
      title: i.title,
      count: i._count._all,
    })),
    averageResolutionTimeHours: avgResolutionHours,
    healthTrend,
  };
}

export async function getPropertyDashboard(propertyId: string) {
  const property = await prisma.property.findUniqueOrThrow({
    where: { id: propertyId },
    include: {
      listings: true,
      actions: {
        include: { rule: true, assignedTo: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const [healthHistory, auditRuns] = await Promise.all([
    prisma.healthScoreSnapshot.findMany({
      where: { propertyId },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.auditRun.findMany({
      where: { propertyId },
      orderBy: { startedAt: "desc" },
      take: 10,
      include: { results: { include: { rule: true } } },
    }),
  ]);

  const latestHealth = healthHistory[0] ?? null;
  const currentIssues = property.actions.filter((a) => a.status !== "CLOSED");
  const googleVisibility = property.listings.filter((l) => l.source.startsWith("GOOGLE"));
  const listingSites = property.listings.filter((l) => !l.source.startsWith("GOOGLE"));
  const reviews = property.listings.filter((l) => l.reviewCount > 0);

  const timeline = await prisma.actionHistory.findMany({
    where: { action: { propertyId } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { actedBy: true, action: { select: { title: true } } },
  });

  return {
    property,
    latestHealth,
    healthHistory,
    currentIssues,
    recommendations: property.actions,
    googleVisibility,
    listingSites,
    reviews,
    auditRuns,
    timeline,
  };
}
