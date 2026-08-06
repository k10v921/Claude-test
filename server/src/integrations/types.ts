// Shared contract for all external data source adapters (Google, AppFolio,
// listing/syndication sites). The Audit Engine only depends on these
// interfaces, never on a concrete vendor SDK — swap a mock adapter for a
// real API client without touching rules, engines, or routes.

export interface PropertyIdentity {
  propertyId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
}

export interface ListingSnapshot {
  source: string; // matches the Prisma ListingSource enum values
  url?: string;
  isActive: boolean;
  title?: string;
  description?: string;
  photoCount: number;
  hasVideo: boolean;
  hasFloorPlan: boolean;
  hasCTA: boolean;
  phone?: string;
  price?: number;
  reviewCount: number;
  averageRating?: number;
  reviewVelocity?: number;
  responseTimeHours?: number;
  indexedPages?: number;
  searchRank?: number;
}

/** A syndication/listing-site data source (Zillow, Apartments.com, Google, ...). */
export interface ListingSourceAdapter {
  readonly source: string;
  fetchListing(property: PropertyIdentity): Promise<ListingSnapshot | null>;
}

/** Property management system of record (AppFolio). */
export interface PropertyManagementAdapter {
  fetchProperties(): Promise<PropertyIdentity[]>;
}
