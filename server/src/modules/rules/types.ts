import { ListingSnapshot } from "../../integrations/types";

export interface PropertyContext {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  website: string | null;
  vacancyStatus: string;
}

export interface RuleEvaluationInput {
  property: PropertyContext;
  listings: ListingSnapshot[];
}

export interface RuleFinding {
  /** Empty string for property-wide rules; a ListingSource value for per-channel rules. */
  discriminator: string;
  passed: boolean;
  details: string;
  metadata?: Record<string, unknown>;
}

export interface RuleDefinition {
  id: string;
  name: string;
  description: string;
  category: "Visibility" | "Marketing" | "Leasing" | "Reputation" | "Compliance";
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  weight: number;
  /** Returns one finding per relevant scope (property-wide, or one per listing). */
  evaluate(input: RuleEvaluationInput): RuleFinding[];
}
