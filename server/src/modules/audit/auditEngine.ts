import { prisma } from "../../db";
import { buildListingSourceAdapters } from "../../integrations/registry";
import { ListingSnapshot, PropertyIdentity } from "../../integrations/types";
import { RULES } from "../rules/definitions";
import { runRecommendationEngine } from "../recommendations/recommendationEngine";
import { computeHealthScore } from "../health/healthService";

const adapters = buildListingSourceAdapters();

async function refreshListings(property: PropertyIdentity, propertyDbId: string): Promise<ListingSnapshot[]> {
  const snapshots: ListingSnapshot[] = [];

  const results = await Promise.all(
    adapters.map(async (adapter) => {
      try {
        return await adapter.fetchListing(property);
      } catch {
        // A single failing data source must not fail the whole audit.
        return null;
      }
    })
  );

  for (const snapshot of results) {
    if (!snapshot) continue;
    snapshots.push(snapshot);

    await prisma.listing.upsert({
      where: {
        // No natural unique key across (propertyId, source) is declared in the
        // schema (a property can have historical rows per source over time),
        // so we look up the most recent row for this source and update it,
        // falling back to create.
        id: (await findLatestListingId(propertyDbId, snapshot.source)) ?? "__none__",
      },
      create: {
        propertyId: propertyDbId,
        source: snapshot.source as any,
        url: snapshot.url,
        isActive: snapshot.isActive,
        title: snapshot.title,
        description: snapshot.description,
        photoCount: snapshot.photoCount,
        hasVideo: snapshot.hasVideo,
        hasFloorPlan: snapshot.hasFloorPlan,
        hasCTA: snapshot.hasCTA,
        phone: snapshot.phone,
        price: snapshot.price,
        reviewCount: snapshot.reviewCount,
        averageRating: snapshot.averageRating,
        reviewVelocity: snapshot.reviewVelocity,
        responseTimeHours: snapshot.responseTimeHours,
        indexedPages: snapshot.indexedPages,
        searchRank: snapshot.searchRank,
      },
      update: {
        url: snapshot.url,
        isActive: snapshot.isActive,
        title: snapshot.title,
        description: snapshot.description,
        photoCount: snapshot.photoCount,
        hasVideo: snapshot.hasVideo,
        hasFloorPlan: snapshot.hasFloorPlan,
        hasCTA: snapshot.hasCTA,
        phone: snapshot.phone,
        price: snapshot.price,
        reviewCount: snapshot.reviewCount,
        averageRating: snapshot.averageRating,
        reviewVelocity: snapshot.reviewVelocity,
        responseTimeHours: snapshot.responseTimeHours,
        indexedPages: snapshot.indexedPages,
        searchRank: snapshot.searchRank,
        lastCheckedAt: new Date(),
      },
    });
  }

  return snapshots;
}

async function findLatestListingId(propertyId: string, source: string): Promise<string | null> {
  const existing = await prisma.listing.findFirst({
    where: { propertyId, source: source as any },
    orderBy: { lastCheckedAt: "desc" },
  });
  return existing?.id ?? null;
}

export interface AuditRunResult {
  auditRunId: string;
  findingsCount: number;
  failedCount: number;
  actionsCreated: number;
  actionsAutoResolved: number;
  healthScore: number;
}

/** Runs a full audit for a single property: fetch data, evaluate rules, generate recommendations, score health. */
export async function runAuditForProperty(propertyId: string, triggeredBy = "SYSTEM"): Promise<AuditRunResult> {
  const property = await prisma.property.findUniqueOrThrow({ where: { id: propertyId } });

  const auditRun = await prisma.auditRun.create({
    data: { propertyId, triggeredBy, status: "RUNNING" },
  });

  try {
    const identity: PropertyIdentity = {
      propertyId: property.id,
      name: property.name,
      address: property.address,
      city: property.city,
      state: property.state,
      zip: property.zip,
    };

    const listings = await refreshListings(identity, property.id);

    const enabledRules = await prisma.rule.findMany({ where: { enabled: true } });
    const enabledIds = new Set(enabledRules.map((r) => r.id));

    let failedCount = 0;
    let findingsCount = 0;

    for (const rule of RULES.filter((r) => enabledIds.has(r.id))) {
      const findings = rule.evaluate({
        property: {
          id: property.id,
          name: property.name,
          address: property.address,
          phone: property.phone,
          website: property.website,
          vacancyStatus: property.vacancyStatus,
        },
        listings,
      });

      for (const finding of findings) {
        findingsCount++;
        if (!finding.passed) failedCount++;
        await prisma.ruleResult.create({
          data: {
            auditRunId: auditRun.id,
            ruleId: rule.id,
            passed: finding.passed,
            discriminator: finding.discriminator || null,
            details: finding.details,
            metadata: finding.metadata ? JSON.stringify(finding.metadata) : null,
          },
        });
      }
    }

    const { actionsCreated, actionsAutoResolved } = await runRecommendationEngine(auditRun.id, property.id);

    await prisma.auditRun.update({
      where: { id: auditRun.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });

    const healthScore = await computeHealthScore(property.id, auditRun.id);

    return {
      auditRunId: auditRun.id,
      findingsCount,
      failedCount,
      actionsCreated,
      actionsAutoResolved,
      healthScore: healthScore.overallScore,
    };
  } catch (err) {
    await prisma.auditRun.update({
      where: { id: auditRun.id },
      data: { status: "FAILED", completedAt: new Date() },
    });
    throw err;
  }
}

/** Runs an audit across every active property in the portfolio. Failures are isolated per property. */
export async function runPortfolioAudit(triggeredBy = "SYSTEM"): Promise<{
  total: number;
  succeeded: number;
  failed: number;
}> {
  const properties = await prisma.property.findMany({ where: { active: true }, select: { id: true } });
  let succeeded = 0;
  let failed = 0;

  for (const p of properties) {
    try {
      await runAuditForProperty(p.id, triggeredBy);
      succeeded++;
    } catch {
      failed++;
    }
  }

  return { total: properties.length, succeeded, failed };
}
