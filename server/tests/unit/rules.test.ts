import { describe, expect, it } from "vitest";
import { RULES } from "../../src/modules/rules/definitions";
import { RuleEvaluationInput } from "../../src/modules/rules/types";

function rule(id: string) {
  const r = RULES.find((r) => r.id === id);
  if (!r) throw new Error(`rule ${id} not found`);
  return r;
}

const baseProperty: RuleEvaluationInput["property"] = {
  id: "prop_1",
  name: "Test Property",
  address: "1 Test St",
  phone: "(555) 123-4567",
  website: "https://example.test",
  vacancyStatus: "OCCUPIED",
};

describe("MISSING_PHOTOS rule", () => {
  it("fails listings with fewer than the minimum photo count", () => {
    const findings = rule("MISSING_PHOTOS").evaluate({
      property: baseProperty,
      listings: [{ source: "ZILLOW", isActive: true, photoCount: 2, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0 }],
    });
    expect(findings).toHaveLength(1);
    expect(findings[0].passed).toBe(false);
    expect(findings[0].discriminator).toBe("ZILLOW");
  });

  it("passes listings meeting the minimum photo count", () => {
    const findings = rule("MISSING_PHOTOS").evaluate({
      property: baseProperty,
      listings: [{ source: "ZILLOW", isActive: true, photoCount: 12, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0 }],
    });
    expect(findings[0].passed).toBe(true);
  });

  it("ignores inactive listings", () => {
    const findings = rule("MISSING_PHOTOS").evaluate({
      property: baseProperty,
      listings: [{ source: "ZILLOW", isActive: false, photoCount: 0, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0 }],
    });
    expect(findings).toHaveLength(0);
  });
});

describe("PHONE_MISMATCH rule", () => {
  it("flags a listing phone that does not match the property record", () => {
    const findings = rule("PHONE_MISMATCH").evaluate({
      property: baseProperty,
      listings: [
        {
          source: "ZILLOW",
          isActive: true,
          photoCount: 10,
          hasVideo: false,
          hasFloorPlan: false,
          hasCTA: false,
          reviewCount: 0,
          phone: "(555) 999-0000",
        },
      ],
    });
    expect(findings[0].passed).toBe(false);
  });

  it("passes when the listing phone matches regardless of formatting", () => {
    const findings = rule("PHONE_MISMATCH").evaluate({
      property: baseProperty,
      listings: [
        {
          source: "ZILLOW",
          isActive: true,
          photoCount: 10,
          hasVideo: false,
          hasFloorPlan: false,
          hasCTA: false,
          reviewCount: 0,
          phone: "555-123-4567",
        },
      ],
    });
    expect(findings[0].passed).toBe(true);
  });

  it("emits no findings when the property has no phone on record", () => {
    const findings = rule("PHONE_MISMATCH").evaluate({
      property: { ...baseProperty, phone: null },
      listings: [{ source: "ZILLOW", isActive: true, photoCount: 10, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0, phone: "555-999-0000" }],
    });
    expect(findings).toHaveLength(0);
  });
});

describe("DUPLICATE_LISTING rule", () => {
  it("flags more than one active listing on the same source", () => {
    const findings = rule("DUPLICATE_LISTING").evaluate({
      property: baseProperty,
      listings: [
        { source: "ZILLOW", isActive: true, photoCount: 5, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0 },
        { source: "ZILLOW", isActive: true, photoCount: 5, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0 },
      ],
    });
    expect(findings).toHaveLength(1);
    expect(findings[0].passed).toBe(false);
  });

  it("does not flag a single active listing per source", () => {
    const findings = rule("DUPLICATE_LISTING").evaluate({
      property: baseProperty,
      listings: [{ source: "ZILLOW", isActive: true, photoCount: 5, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0 }],
    });
    expect(findings).toHaveLength(0);
  });
});

describe("GOOGLE_VISIBILITY rule", () => {
  it("fails when there is no Google Business Profile", () => {
    const findings = rule("GOOGLE_VISIBILITY").evaluate({
      property: baseProperty,
      listings: [{ source: "GOOGLE_SEARCH", isActive: true, photoCount: 0, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0, indexedPages: 5 }],
    });
    expect(findings[0].passed).toBe(false);
  });

  it("passes with an indexed search presence and a claimed Business Profile", () => {
    const findings = rule("GOOGLE_VISIBILITY").evaluate({
      property: baseProperty,
      listings: [
        { source: "GOOGLE_SEARCH", isActive: true, photoCount: 0, hasVideo: false, hasFloorPlan: false, hasCTA: false, reviewCount: 0, indexedPages: 5 },
        { source: "GOOGLE_BUSINESS_PROFILE", isActive: true, photoCount: 3, hasVideo: false, hasFloorPlan: false, hasCTA: true, reviewCount: 10 },
      ],
    });
    expect(findings[0].passed).toBe(true);
  });
});
