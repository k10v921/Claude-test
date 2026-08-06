// Mock AppFolio adapter (Property Management system of record). Real
// integration would call AppFolio's Reports/Data API (requires an AppFolio
// API key + client ID, not available in this environment) and map their
// property export into PropertyIdentity records.
//
// Swap this for a real HTTP client implementing PropertyManagementAdapter
// and nothing downstream (Property Repository sync job) needs to change.

import { PropertyIdentity, PropertyManagementAdapter } from "../types";

export class MockAppFolioAdapter implements PropertyManagementAdapter {
  constructor(private readonly seedProperties: PropertyIdentity[] = []) {}

  async fetchProperties(): Promise<PropertyIdentity[]> {
    return this.seedProperties;
  }
}
