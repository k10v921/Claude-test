import { RuleDefinition, RuleFinding } from "./types";

const LISTING_SITE_SOURCES = new Set([
  "ZILLOW",
  "APARTMENTS_COM",
  "RENT_COM",
  "APARTMENT_FINDER",
  "HOTPADS",
  "REALTOR_COM",
  "HOMES_COM",
  "FACEBOOK_MARKETPLACE",
  "CRAIGSLIST",
]);

const MIN_PHOTOS = 6;
const MIN_TITLE_LENGTH = 15;
const MIN_REVIEW_COUNT = 10;

function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : null;
}

export const RULES: RuleDefinition[] = [
  {
    id: "MISSING_PHOTOS",
    name: "Missing Photos",
    description: "Listing has fewer than the minimum recommended number of photos.",
    category: "Marketing",
    priority: "HIGH",
    weight: 3,
    evaluate({ listings }): RuleFinding[] {
      return listings
        .filter((l) => LISTING_SITE_SOURCES.has(l.source) && l.isActive)
        .map((l) => ({
          discriminator: l.source,
          passed: l.photoCount >= MIN_PHOTOS,
          details:
            l.photoCount >= MIN_PHOTOS
              ? `${l.photoCount} photos present on ${l.source}.`
              : `Only ${l.photoCount} photo(s) on ${l.source}; minimum recommended is ${MIN_PHOTOS}.`,
          metadata: { photoCount: l.photoCount },
        }));
    },
  },
  {
    id: "MISSING_CTA",
    name: "Missing Call-to-Action",
    description: "Listing lacks a clear call-to-action (apply now, schedule tour, contact).",
    category: "Marketing",
    priority: "MEDIUM",
    weight: 2,
    evaluate({ listings }): RuleFinding[] {
      return listings
        .filter((l) => LISTING_SITE_SOURCES.has(l.source) && l.isActive)
        .map((l) => ({
          discriminator: l.source,
          passed: l.hasCTA,
          details: l.hasCTA
            ? `CTA present on ${l.source}.`
            : `No call-to-action detected on ${l.source} listing.`,
        }));
    },
  },
  {
    id: "NO_FLOORPLAN",
    name: "No Floor Plan",
    description: "Listing is missing a floor plan.",
    category: "Marketing",
    priority: "MEDIUM",
    weight: 2,
    evaluate({ listings }): RuleFinding[] {
      return listings
        .filter((l) => LISTING_SITE_SOURCES.has(l.source) && l.isActive)
        .map((l) => ({
          discriminator: l.source,
          passed: l.hasFloorPlan,
          details: l.hasFloorPlan
            ? `Floor plan present on ${l.source}.`
            : `No floor plan on ${l.source} listing.`,
        }));
    },
  },
  {
    id: "POOR_TITLE",
    name: "Poor Listing Title",
    description: "Listing title is missing, too short, or generic.",
    category: "Visibility",
    priority: "MEDIUM",
    weight: 2,
    evaluate({ listings }): RuleFinding[] {
      return listings
        .filter((l) => l.isActive && (LISTING_SITE_SOURCES.has(l.source) || l.source === "GOOGLE_SEARCH"))
        .map((l) => {
          const title = l.title?.trim() ?? "";
          const passed = title.length >= MIN_TITLE_LENGTH;
          return {
            discriminator: l.source,
            passed,
            details: passed
              ? `Title quality acceptable on ${l.source}.`
              : `Title on ${l.source} is missing or too short ("${title}").`,
            metadata: { title },
          };
        });
    },
  },
  {
    id: "GOOGLE_VISIBILITY",
    name: "Low Google Visibility",
    description: "Property is not appearing in Google Search results or lacks an indexed presence.",
    category: "Visibility",
    priority: "CRITICAL",
    weight: 4,
    evaluate({ listings }): RuleFinding[] {
      const search = listings.find((l) => l.source === "GOOGLE_SEARCH");
      const gbp = listings.find((l) => l.source === "GOOGLE_BUSINESS_PROFILE");
      const passed = !!search?.isActive && (search.indexedPages ?? 0) > 0 && !!gbp;
      return [
        {
          discriminator: "",
          passed,
          details: passed
            ? "Property has an indexed Google presence and a claimed Business Profile."
            : !gbp
              ? "No Google Business Profile found for this property."
              : "Property has little to no indexed presence in Google Search.",
          metadata: {
            indexedPages: search?.indexedPages ?? 0,
            hasBusinessProfile: !!gbp,
          },
        },
      ];
    },
  },
  {
    id: "PHONE_MISMATCH",
    name: "Phone Number Mismatch",
    description: "Listing phone number does not match the property's primary phone on record.",
    category: "Compliance",
    priority: "HIGH",
    weight: 3,
    evaluate({ property, listings }): RuleFinding[] {
      const canonical = normalizePhone(property.phone);
      if (!canonical) return [];
      return listings
        .filter((l) => l.isActive && l.phone)
        .map((l) => {
          const listingPhone = normalizePhone(l.phone);
          const passed = listingPhone === canonical;
          return {
            discriminator: l.source,
            passed,
            details: passed
              ? `Phone number on ${l.source} matches property record.`
              : `Phone number on ${l.source} (${l.phone}) does not match property record (${property.phone}).`,
          };
        });
    },
  },
  {
    id: "DUPLICATE_LISTING",
    name: "Duplicate Listing",
    description: "More than one active listing was found for this property on the same source.",
    category: "Compliance",
    priority: "MEDIUM",
    weight: 2,
    evaluate({ listings }): RuleFinding[] {
      const bySource = new Map<string, number>();
      for (const l of listings.filter((l) => l.isActive)) {
        bySource.set(l.source, (bySource.get(l.source) ?? 0) + 1);
      }
      return [...bySource.entries()]
        .filter(([, count]) => count > 1)
        .map(([source, count]) => ({
          discriminator: source,
          passed: false,
          details: `${count} active listings detected on ${source}; expected exactly 1.`,
          metadata: { count },
        }));
    },
  },
  {
    id: "MISSING_CONTACT_INFO",
    name: "Missing Contact Information",
    description: "Property record or an active listing is missing a phone number, making it unreachable for prospects.",
    category: "Leasing",
    priority: "HIGH",
    weight: 3,
    evaluate({ property, listings }): RuleFinding[] {
      const findings: RuleFinding[] = [
        {
          discriminator: "",
          passed: !!property.phone,
          details: property.phone
            ? "Property has a primary contact phone number on file."
            : "Property is missing a primary contact phone number.",
        },
      ];
      for (const l of listings.filter((l) => LISTING_SITE_SOURCES.has(l.source) && l.isActive)) {
        findings.push({
          discriminator: l.source,
          passed: !!l.phone,
          details: l.phone
            ? `Contact phone present on ${l.source}.`
            : `No contact phone listed on ${l.source}; leasing agents cannot be reached from this listing.`,
        });
      }
      return findings;
    },
  },
  {
    id: "LOW_REVIEW_COUNT",
    name: "Low Review Count",
    description: "Property has fewer reviews than the recommended minimum for its reputation channel.",
    category: "Reputation",
    priority: "LOW",
    weight: 1,
    evaluate({ listings }): RuleFinding[] {
      return listings
        .filter((l) => l.source === "GOOGLE_REVIEWS" || l.source === "GOOGLE_BUSINESS_PROFILE")
        .map((l) => ({
          discriminator: l.source,
          passed: l.reviewCount >= MIN_REVIEW_COUNT,
          details:
            l.reviewCount >= MIN_REVIEW_COUNT
              ? `${l.reviewCount} reviews on ${l.source}.`
              : `Only ${l.reviewCount} reviews on ${l.source}; minimum recommended is ${MIN_REVIEW_COUNT}.`,
          metadata: { reviewCount: l.reviewCount },
        }));
    },
  },
];
