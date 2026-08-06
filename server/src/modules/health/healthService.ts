import { prisma } from "../../db";

export const CATEGORY_WEIGHTS: Record<string, number> = {
  Visibility: 0.3,
  Marketing: 0.25,
  Leasing: 0.2,
  Reputation: 0.15,
  Compliance: 0.1,
};

export interface HealthScoreBreakdown {
  visibilityScore: number;
  marketingScore: number;
  leasingScore: number;
  reputationScore: number;
  complianceScore: number;
  overallScore: number;
}

/**
 * Computes a property's health score from the rule results of a given audit
 * run (defaults to the most recently completed run for the property). Each
 * category score is a weight-adjusted pass rate (0-100); categories with no
 * evaluated rules default to 100 (neutral — "nothing observed to
 * penalize"). The overall score blends categories per the weights above.
 */
export async function computeHealthScore(propertyId: string, auditRunId?: string): Promise<HealthScoreBreakdown> {
  const latestRun = auditRunId
    ? { id: auditRunId }
    : await prisma.auditRun.findFirst({
        where: { propertyId, status: "COMPLETED" },
        orderBy: { startedAt: "desc" },
      });

  const categoryTotals: Record<string, { weightedPass: number; weightedTotal: number }> = {};
  for (const category of Object.keys(CATEGORY_WEIGHTS)) {
    categoryTotals[category] = { weightedPass: 0, weightedTotal: 0 };
  }

  if (latestRun) {
    const results = await prisma.ruleResult.findMany({
      where: { auditRunId: latestRun.id },
      include: { rule: true },
    });

    for (const r of results) {
      const category = r.rule.category;
      if (!categoryTotals[category]) categoryTotals[category] = { weightedPass: 0, weightedTotal: 0 };
      categoryTotals[category].weightedTotal += r.rule.weight;
      if (r.passed) categoryTotals[category].weightedPass += r.rule.weight;
    }
  }

  const scoreFor = (category: string): number => {
    const t = categoryTotals[category];
    if (!t || t.weightedTotal === 0) return 100;
    return Math.round((t.weightedPass / t.weightedTotal) * 100);
  };

  const visibilityScore = scoreFor("Visibility");
  const marketingScore = scoreFor("Marketing");
  const leasingScore = scoreFor("Leasing");
  const reputationScore = scoreFor("Reputation");
  const complianceScore = scoreFor("Compliance");

  const overallScore = Math.round(
    visibilityScore * CATEGORY_WEIGHTS.Visibility +
      marketingScore * CATEGORY_WEIGHTS.Marketing +
      leasingScore * CATEGORY_WEIGHTS.Leasing +
      reputationScore * CATEGORY_WEIGHTS.Reputation +
      complianceScore * CATEGORY_WEIGHTS.Compliance
  );

  await prisma.healthScoreSnapshot.create({
    data: {
      propertyId,
      visibilityScore,
      marketingScore,
      leasingScore,
      reputationScore,
      complianceScore,
      overallScore,
    },
  });

  return { visibilityScore, marketingScore, leasingScore, reputationScore, complianceScore, overallScore };
}

export async function getHealthTrend(propertyId: string, limit = 30) {
  return prisma.healthScoreSnapshot.findMany({
    where: { propertyId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
