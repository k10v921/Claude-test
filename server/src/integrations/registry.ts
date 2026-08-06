import { ListingSourceAdapter } from "./types";
import {
  GoogleBusinessProfileAdapter,
  GoogleMapsAdapter,
  GoogleReviewsAdapter,
  GoogleSearchAdapter,
} from "./google/googleAdapters";
import { createListingSiteAdapter } from "./listingSites/listingSiteAdapter";

const LISTING_SITE_SOURCES = [
  "ZILLOW",
  "APARTMENTS_COM",
  "RENT_COM",
  "APARTMENT_FINDER",
  "HOTPADS",
  "REALTOR_COM",
  "HOMES_COM",
  "FACEBOOK_MARKETPLACE",
  "CRAIGSLIST",
];

/** All registered ListingSourceAdapters, keyed by ListingSource enum value. */
export function buildListingSourceAdapters(): ListingSourceAdapter[] {
  return [
    new GoogleSearchAdapter(),
    new GoogleBusinessProfileAdapter(),
    new GoogleMapsAdapter(),
    new GoogleReviewsAdapter(),
    ...LISTING_SITE_SOURCES.map(createListingSiteAdapter),
  ];
}
