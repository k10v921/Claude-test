export interface Property {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  neighborhood?: string | null;
  propertyType: string;
  units: number;
  vacancyStatus: string;
  ownerName?: string | null;
  phone?: string | null;
  website?: string | null;
  externalId?: string | null;
  healthScore?: number | null;
}

export interface Rule {
  id: string;
  name: string;
  description: string;
  category: string;
  priority: string;
  weight: number;
  enabled: boolean;
}

export interface ActionItem {
  id: string;
  propertyId: string;
  property?: Property;
  ruleId: string;
  rule?: Rule;
  discriminator: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assignedToId?: string | null;
  assignedTo?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  closedAt?: string | null;
  reopenCount: number;
}

export interface ActionComment {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string };
}

export interface ActionHistoryEntry {
  id: string;
  eventType: string;
  fromValue?: string | null;
  toValue?: string | null;
  note?: string | null;
  createdAt: string;
  actedBy?: { id: string; name: string } | null;
}

export interface ActionDetail extends ActionItem {
  comments: ActionComment[];
  history: ActionHistoryEntry[];
}

export interface AssignableUser {
  id: string;
  name: string;
  role: string;
}

export interface ExecutiveDashboard {
  portfolioHealth: number | null;
  propertyCount: number;
  openActions: number;
  needsReviewActions: number;
  closedActions: number;
  actionsByPriority: { priority: string; count: number }[];
  actionsByCategory: { category: string; count: number }[];
  topPerformingProperties: { propertyId: string; name: string; overallScore: number }[];
  worstPerformingProperties: { propertyId: string; name: string; overallScore: number }[];
  mostCommonIssues: { ruleId: string; title: string; count: number }[];
  averageResolutionTimeHours: number | null;
  healthTrend: { day: string; averageScore: number }[];
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}
