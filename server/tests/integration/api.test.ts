import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app";
import { prisma } from "../../src/db";
import { syncRuleCatalog } from "../../src/modules/rules/ruleService";
import { hashPassword } from "../../src/modules/auth/authService";

const app = createApp();

let adminToken: string;
let readOnlyToken: string;
let propertyId: string;

beforeAll(async () => {
  await prisma.notification.deleteMany();
  await prisma.actionHistory.deleteMany();
  await prisma.actionComment.deleteMany();
  await prisma.action.deleteMany();
  await prisma.ruleResult.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.auditRun.deleteMany();
  await prisma.healthScoreSnapshot.deleteMany();
  await prisma.property.deleteMany();
  await prisma.user.deleteMany();
  await syncRuleCatalog();

  const passwordHash = await hashPassword("password123");
  await prisma.user.create({
    data: { name: "Admin", email: "admin@test.com", role: "ADMINISTRATOR", passwordHash },
  });
  await prisma.user.create({
    data: { name: "Viewer", email: "viewer@test.com", role: "READ_ONLY", passwordHash },
  });

  const property = await prisma.property.create({
    data: {
      name: "Test Towers",
      address: "1 Test Ave",
      city: "Seattle",
      state: "WA",
      zip: "98101",
      phone: "(555) 123-4567",
    },
  });
  propertyId = property.id;

  const adminLogin = await request(app).post("/api/auth/login").send({ email: "admin@test.com", password: "password123" });
  adminToken = adminLogin.body.token;
  const viewerLogin = await request(app).post("/api/auth/login").send({ email: "viewer@test.com", password: "password123" });
  readOnlyToken = viewerLogin.body.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("auth", () => {
  it("rejects bad credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@test.com", password: "wrong" });
    expect(res.status).toBe(401);
  });

  it("rejects requests without a token", async () => {
    const res = await request(app).get("/api/properties");
    expect(res.status).toBe(401);
  });
});

describe("properties", () => {
  it("lists properties for an authenticated user", async () => {
    const res = await request(app).get("/api/properties").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe("Test Towers");
  });

  it("blocks non-administrators from creating properties", async () => {
    const res = await request(app)
      .post("/api/properties")
      .set("Authorization", `Bearer ${readOnlyToken}`)
      .send({ name: "X", address: "1 X St", city: "Seattle", state: "WA", zip: "98101" });
    expect(res.status).toBe(403);
  });
});

describe("audit + recommendations + dashboards", () => {
  it("runs an audit and produces actions and a health score", async () => {
    const res = await request(app)
      .post(`/api/audits/properties/${propertyId}/run`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(201);
    expect(typeof res.body.healthScore).toBe("number");
    expect(res.body.actionsCreated).toBeGreaterThan(0);
  });

  it("is idempotent: running the same audit again does not duplicate open actions", async () => {
    const before = await request(app).get(`/api/actions?propertyId=${propertyId}`).set("Authorization", `Bearer ${adminToken}`);
    const beforeCount = before.body.length;

    await request(app).post(`/api/audits/properties/${propertyId}/run`).set("Authorization", `Bearer ${adminToken}`);

    const after = await request(app).get(`/api/actions?propertyId=${propertyId}`).set("Authorization", `Bearer ${adminToken}`);
    expect(after.body.length).toBe(beforeCount);
  });

  it("exposes the property on the executive dashboard", async () => {
    const res = await request(app).get("/api/dashboards/executive").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.propertyCount).toBe(1);
    expect(res.body.openActions).toBeGreaterThan(0);
  });

  it("returns the full property dashboard", async () => {
    const res = await request(app).get(`/api/dashboards/properties/${propertyId}`).set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.property.id).toBe(propertyId);
    expect(res.body.currentIssues.length).toBeGreaterThan(0);
    expect(res.body.latestHealth).not.toBeNull();
  });
});

describe("action workflow via API", () => {
  it("transitions an action through its lifecycle", async () => {
    const list = await request(app).get(`/api/actions?propertyId=${propertyId}&status=OPEN`).set("Authorization", `Bearer ${adminToken}`);
    const actionId = list.body[0].id;

    const toReview = await request(app)
      .post(`/api/actions/${actionId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "NEEDS_REVIEW" });
    expect(toReview.status).toBe(200);
    expect(toReview.body.status).toBe("NEEDS_REVIEW");

    const closed = await request(app)
      .post(`/api/actions/${actionId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "CLOSED" });
    expect(closed.status).toBe(200);
    expect(closed.body.status).toBe("CLOSED");
  });

  it("rejects an invalid lifecycle transition with 409", async () => {
    const list = await request(app).get(`/api/actions?propertyId=${propertyId}&status=CLOSED`).set("Authorization", `Bearer ${adminToken}`);
    const actionId = list.body[0].id;

    const res = await request(app)
      .post(`/api/actions/${actionId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "NEEDS_REVIEW" });
    expect(res.status).toBe(409);
  });
});

describe("reports", () => {
  it("exports open actions as CSV", async () => {
    const res = await request(app).get("/api/reports/open-actions").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
  });
});
