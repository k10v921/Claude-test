import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/db";
import { syncRuleCatalog } from "../../src/modules/rules/ruleService";
import { runRecommendationEngine } from "../../src/modules/recommendations/recommendationEngine";

async function makeProperty() {
  return prisma.property.create({
    data: { name: "P", address: "1 Main St", city: "Seattle", state: "WA", zip: "98101" },
  });
}

async function makeAuditRun(propertyId: string) {
  return prisma.auditRun.create({ data: { propertyId, status: "RUNNING" } });
}

beforeEach(async () => {
  await prisma.notification.deleteMany();
  await prisma.actionHistory.deleteMany();
  await prisma.actionComment.deleteMany();
  await prisma.action.deleteMany();
  await prisma.ruleResult.deleteMany();
  await prisma.auditRun.deleteMany();
  await prisma.property.deleteMany();
  await syncRuleCatalog();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("recommendation engine deduplication", () => {
  it("creates exactly one Action for a failing (property, rule, discriminator) key", async () => {
    const property = await makeProperty();
    const run = await makeAuditRun(property.id);
    await prisma.ruleResult.create({
      data: { auditRunId: run.id, ruleId: "MISSING_PHOTOS", passed: false, discriminator: "ZILLOW", details: "no photos" },
    });

    const first = await runRecommendationEngine(run.id, property.id);
    expect(first.actionsCreated).toBe(1);

    // Simulate a second audit run finding the same failure again.
    const run2 = await makeAuditRun(property.id);
    await prisma.ruleResult.create({
      data: { auditRunId: run2.id, ruleId: "MISSING_PHOTOS", passed: false, discriminator: "ZILLOW", details: "still no photos" },
    });
    const second = await runRecommendationEngine(run2.id, property.id);
    expect(second.actionsCreated).toBe(0); // no duplicate created

    const actions = await prisma.action.findMany({
      where: { propertyId: property.id, ruleId: "MISSING_PHOTOS", discriminator: "ZILLOW" },
    });
    expect(actions).toHaveLength(1);
  });

  it("auto-closes an Action once its rule passes, then reopens it (same row) if it fails again", async () => {
    const property = await makeProperty();
    const run = await makeAuditRun(property.id);
    await prisma.ruleResult.create({
      data: { auditRunId: run.id, ruleId: "MISSING_CTA", passed: false, discriminator: "ZILLOW", details: "no cta" },
    });
    await runRecommendationEngine(run.id, property.id);

    const run2 = await makeAuditRun(property.id);
    await prisma.ruleResult.create({
      data: { auditRunId: run2.id, ruleId: "MISSING_CTA", passed: true, discriminator: "ZILLOW", details: "cta present" },
    });
    const resolved = await runRecommendationEngine(run2.id, property.id);
    expect(resolved.actionsAutoResolved).toBe(1);

    let action = await prisma.action.findUniqueOrThrow({
      where: { dedupKey: { propertyId: property.id, ruleId: "MISSING_CTA", discriminator: "ZILLOW" } },
    });
    expect(action.status).toBe("CLOSED");

    const run3 = await makeAuditRun(property.id);
    await prisma.ruleResult.create({
      data: { auditRunId: run3.id, ruleId: "MISSING_CTA", passed: false, discriminator: "ZILLOW", details: "cta missing again" },
    });
    await runRecommendationEngine(run3.id, property.id);

    action = await prisma.action.findUniqueOrThrow({
      where: { dedupKey: { propertyId: property.id, ruleId: "MISSING_CTA", discriminator: "ZILLOW" } },
    });
    expect(action.status).toBe("OPEN");
    expect(action.reopenCount).toBe(1);

    // Still exactly one Action row for this key across the whole history.
    const all = await prisma.action.findMany({
      where: { propertyId: property.id, ruleId: "MISSING_CTA", discriminator: "ZILLOW" },
    });
    expect(all).toHaveLength(1);
  });

  it("treats different discriminators on the same rule as distinct issues", async () => {
    const property = await makeProperty();
    const run = await makeAuditRun(property.id);
    await prisma.ruleResult.createMany({
      data: [
        { auditRunId: run.id, ruleId: "MISSING_PHOTOS", passed: false, discriminator: "ZILLOW", details: "" },
        { auditRunId: run.id, ruleId: "MISSING_PHOTOS", passed: false, discriminator: "APARTMENTS_COM", details: "" },
      ],
    });
    const result = await runRecommendationEngine(run.id, property.id);
    expect(result.actionsCreated).toBe(2);
  });

  it("notifies property managers when a CRITICAL action is created", async () => {
    const property = await makeProperty();
    const run = await makeAuditRun(property.id);
    // GOOGLE_VISIBILITY is seeded as CRITICAL priority.
    await prisma.ruleResult.create({
      data: { auditRunId: run.id, ruleId: "GOOGLE_VISIBILITY", passed: false, discriminator: "", details: "no presence" },
    });
    await runRecommendationEngine(run.id, property.id);

    const notifications = await prisma.notification.findMany({ where: { role: "PROPERTY_MANAGER" } });
    expect(notifications).toHaveLength(1);
    expect(notifications[0].body).toContain("CRITICAL");
    expect(notifications[0].title).toContain(property.name);
  });

  it("does not notify for non-CRITICAL actions", async () => {
    const property = await makeProperty();
    const run = await makeAuditRun(property.id);
    await prisma.ruleResult.create({
      data: { auditRunId: run.id, ruleId: "MISSING_CTA", passed: false, discriminator: "ZILLOW", details: "" },
    });
    await runRecommendationEngine(run.id, property.id);

    const notifications = await prisma.notification.findMany();
    expect(notifications).toHaveLength(0);
  });
});
