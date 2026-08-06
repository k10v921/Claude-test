// Mock adapter factory for syndication/listing-site partners (Zillow,
// Apartments.com, Rent.com, ApartmentFinder, HotPads, Realtor.com,
// Homes.com, Facebook Marketplace, Craigslist, and any additional
// supported syndication partner).
//
// In production each of these becomes a real integration (scraping API,
// partner feed, or syndication export) implementing ListingSourceAdapter.
// The factory pattern here keeps onboarding a new site to a single call to
// createListingSiteAdapter() plus a registry entry.

import { ListingSnapshot, ListingSourceAdapter, PropertyIdentity } from "../types";
import { seededRandom } from "../mockUtils";

export function createListingSiteAdapter(source: string): ListingSourceAdapter {
  return {
    source,
    async fetchListing(property: PropertyIdentity): Promise<ListingSnapshot | null> {
      const rnd = seededRandom(`${source}:${property.propertyId}`);

      // Simulate some properties simply not being syndicated to this site.
      if (rnd() > 0.9) return null;

      const isActive = rnd() > 0.12;
      return {
        source,
        url: `https://example-${source.toLowerCase().replace(/_/g, "-")}.test/listing/${property.propertyId}`,
        isActive,
        title: rnd() > 0.1 ? `${property.name} | ${property.city}, ${property.state}` : property.name,
        description: rnd() > 0.2 ? `${property.name} - great location in ${property.city}.` : undefined,
        photoCount: Math.floor(rnd() * 30),
        hasVideo: rnd() > 0.75,
        hasFloorPlan: rnd() > 0.4,
        hasCTA: rnd() > 0.3,
        phone: rnd() > 0.15 ? mockPhone(rnd) : undefined,
        price: Math.round((rnd() * 2500 + 900) * 100) / 100,
        reviewCount: Math.floor(rnd() * 60),
        averageRating: rnd() > 0.3 ? Math.round((rnd() * 2.5 + 2.5) * 10) / 10 : undefined,
      };
    },
  };
}

function mockPhone(rnd: () => number): string {
  const n = () => Math.floor(rnd() * 10);
  return `(${n()}${n()}${n()}) ${n()}${n()}${n()}-${n()}${n()}${n()}${n()}`;
}
