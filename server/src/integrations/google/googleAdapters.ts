// Mock implementations of Google data sources (Search, Business Profile,
// Maps, Reviews). Each is a real integration surface in production, backed
// by Google's APIs (Custom Search JSON API, Business Profile API, Places
// API). Credentials are not available in this environment, so these
// adapters simulate realistic responses deterministically per property.
//
// To go live: implement the same ListingSourceAdapter interface using the
// respective Google API client and register it in place of these in
// src/integrations/registry.ts. No other module needs to change.

import { ListingSnapshot, ListingSourceAdapter, PropertyIdentity } from "../types";
import { pick, seededRandom } from "../mockUtils";

const TITLE_TEMPLATES = [
  "{name} - Apartments in {city}",
  "{name}",
  "Apartments for Rent | {name}",
];

export class GoogleSearchAdapter implements ListingSourceAdapter {
  readonly source = "GOOGLE_SEARCH";

  async fetchListing(property: PropertyIdentity): Promise<ListingSnapshot | null> {
    const rnd = seededRandom(`google-search:${property.propertyId}`);
    return {
      source: this.source,
      url: `https://www.google.com/search?q=${encodeURIComponent(property.name)}`,
      isActive: true,
      title: pick(rnd, TITLE_TEMPLATES)
        .replace("{name}", property.name)
        .replace("{city}", property.city),
      description: rnd() > 0.15 ? `${property.name} in ${property.city}, ${property.state}.` : undefined,
      photoCount: 0,
      hasVideo: false,
      hasFloorPlan: false,
      hasCTA: false,
      reviewCount: 0,
      indexedPages: Math.floor(rnd() * 40),
      searchRank: rnd() > 0.2 ? Math.floor(rnd() * 30) + 1 : undefined,
    };
  }
}

export class GoogleBusinessProfileAdapter implements ListingSourceAdapter {
  readonly source = "GOOGLE_BUSINESS_PROFILE";

  async fetchListing(property: PropertyIdentity): Promise<ListingSnapshot | null> {
    const rnd = seededRandom(`google-gbp:${property.propertyId}`);
    const claimed = rnd() > 0.1;
    if (!claimed) return null;
    return {
      source: this.source,
      url: `https://maps.google.com/?cid=${Math.floor(rnd() * 1e12)}`,
      isActive: true,
      title: property.name,
      photoCount: Math.floor(rnd() * 25),
      hasVideo: rnd() > 0.7,
      hasFloorPlan: false,
      hasCTA: rnd() > 0.3,
      phone: rnd() > 0.2 ? mockPhone(rnd) : undefined,
      reviewCount: Math.floor(rnd() * 200),
      averageRating: Math.round((rnd() * 2 + 3) * 10) / 10,
      reviewVelocity: Math.round(rnd() * 8 * 10) / 10,
      responseTimeHours: Math.round(rnd() * 72),
    };
  }
}

export class GoogleMapsAdapter implements ListingSourceAdapter {
  readonly source = "GOOGLE_MAPS";

  async fetchListing(property: PropertyIdentity): Promise<ListingSnapshot | null> {
    const rnd = seededRandom(`google-maps:${property.propertyId}`);
    return {
      source: this.source,
      url: `https://maps.google.com/?q=${encodeURIComponent(property.address)}`,
      isActive: rnd() > 0.05,
      photoCount: Math.floor(rnd() * 15),
      hasVideo: false,
      hasFloorPlan: false,
      hasCTA: false,
      reviewCount: 0,
    };
  }
}

export class GoogleReviewsAdapter implements ListingSourceAdapter {
  readonly source = "GOOGLE_REVIEWS";

  async fetchListing(property: PropertyIdentity): Promise<ListingSnapshot | null> {
    const rnd = seededRandom(`google-reviews:${property.propertyId}`);
    return {
      source: this.source,
      isActive: true,
      photoCount: 0,
      hasVideo: false,
      hasFloorPlan: false,
      hasCTA: false,
      reviewCount: Math.floor(rnd() * 220),
      averageRating: Math.round((rnd() * 2.5 + 2.5) * 10) / 10,
      reviewVelocity: Math.round(rnd() * 6 * 10) / 10,
      responseTimeHours: Math.round(rnd() * 96),
    };
  }
}

function mockPhone(rnd: () => number): string {
  const n = () => Math.floor(rnd() * 10);
  return `(${n()}${n()}${n()}) ${n()}${n()}${n()}-${n()}${n()}${n()}${n()}`;
}
