import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/db";
import { syncRuleCatalog } from "../../src/modules/rules/ruleService";
import { changeActionStatus, InvalidTransitionError } from "../../src/modules/actions/actionWorkflowService";

async function makeAction() {
  const property = await prisma.property.create({
    data: { name: "P", address: "1 Main St", city: "Seattle", state: "WA", zip: "98101" },
  });
  return prisma.action.create({
    data: {
      propertyId: property.id,
      ruleId: "MISSING_PHOTOS",
      discriminator: "ZILLOW",
      title: "Missing Photos",
      description: "desc",
      category: "Marketing",
      priority: "HIGH",
      status: "OPEN",
    },
  });
}

beforeEach(async () => {
  await prisma.actionHistory.deleteMany();
  await prisma.action.deleteMany();
  await prisma.property.deleteMany();
  await syncRuleCatalog();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("action lifecycle", () => {
  it("moves OPEN -> NEEDS_REVIEW -> CLOSED and records history", async () => {
    const action = await makeAction();
    await changeActionStatus(action.id, "NEEDS_REVIEW", null);
    const closed = await changeActionStatus(action.id, "CLOSED", null);
    expect(closed.status).toBe("CLOSED");
    expect(closed.closedAt).not.toBeNull();

    const history = await prisma.actionHistory.findMany({ where: { actionId: action.id } });
    expect(history.map((h) => h.eventType)).toEqual(["STATUS_CHANGED", "CLOSED"]);
  });

  it("allows reopening a closed action and increments reopenCount", async () => {
    const action = await makeAction();
    await changeActionStatus(action.id, "CLOSED", null);
    const reopened = await changeActionStatus(action.id, "OPEN", null);
    expect(reopened.status).toBe("OPEN");
    expect(reopened.reopenCount).toBe(1);
    expect(reopened.closedAt).toBeNull();
  });

  it("rejects an invalid transition", async () => {
    const action = await makeAction();
    await changeActionStatus(action.id, "CLOSED", null);
    // CLOSED -> NEEDS_REVIEW is not a defined transition.
    await expect(changeActionStatus(action.id, "NEEDS_REVIEW", null)).rejects.toThrow(InvalidTransitionError);
  });
});
