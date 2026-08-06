import { prisma } from "../../db";
import { RULES } from "./definitions";

/** Upserts the built-in rule catalog into the database. Safe to call repeatedly (e.g. on boot). */
export async function syncRuleCatalog(): Promise<void> {
  for (const rule of RULES) {
    await prisma.rule.upsert({
      where: { id: rule.id },
      create: {
        id: rule.id,
        name: rule.name,
        description: rule.description,
        category: rule.category,
        priority: rule.priority,
        weight: rule.weight,
      },
      update: {
        name: rule.name,
        description: rule.description,
        category: rule.category,
        priority: rule.priority,
        weight: rule.weight,
      },
    });
  }
}

export function getRuleDefinition(id: string) {
  return RULES.find((r) => r.id === id);
}

export function listRuleDefinitions() {
  return RULES;
}
