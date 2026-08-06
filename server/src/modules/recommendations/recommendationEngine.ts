import { prisma } from "../../db";
import { getRuleDefinition } from "../rules/ruleService";
import { notifyRoleOnCriticalAction } from "../notifications/notificationService";

/**
 * Converts the latest audit run's failing rule results into Actions
 * (recommendations), and auto-resolves Actions whose rule now passes.
 *
 * Deduplication: the Action table has a unique constraint on
 * (propertyId, ruleId, discriminator) — the "dedup key" from the PRD — so
 * there is never more than one Action row for a given issue on a given
 * property. Recurrences of a previously-closed issue reopen the same row
 * (with a full history trail) rather than creating a new one.
 */
export async function runRecommendationEngine(
  auditRunId: string,
  propertyId: string
): Promise<{ actionsCreated: number; actionsAutoResolved: number }> {
  const results = await prisma.ruleResult.findMany({
    where: { auditRunId },
    include: { rule: true },
  });

  let actionsCreated = 0;
  let actionsAutoResolved = 0;
  let propertyName: string | null = null;
  const getPropertyName = async () => {
    if (propertyName === null) {
      propertyName = (await prisma.property.findUniqueOrThrow({ where: { id: propertyId }, select: { name: true } })).name;
    }
    return propertyName;
  };

  // Group by (ruleId, discriminator) since a rule can emit multiple findings
  // (e.g. one per listing source) in a single audit run.
  for (const result of results) {
    const discriminator = result.discriminator ?? "";
    const existing = await prisma.action.findUnique({
      where: {
        dedupKey: { propertyId, ruleId: result.ruleId, discriminator },
      },
    });

    if (!result.passed) {
      if (!existing) {
        const def = getRuleDefinition(result.ruleId);
        const action = await prisma.action.create({
          data: {
            propertyId,
            ruleId: result.ruleId,
            discriminator,
            title: result.rule.name,
            description: result.details ?? result.rule.description,
            category: result.rule.category,
            priority: result.rule.priority as any,
            status: "OPEN",
          },
        });
        await prisma.actionHistory.create({
          data: {
            actionId: action.id,
            eventType: "CREATED",
            toValue: "OPEN",
            note: `Created by audit run ${auditRunId} (rule ${def?.id ?? result.ruleId}).`,
          },
        });
        actionsCreated++;

        if (action.priority === "CRITICAL") {
          await notifyRoleOnCriticalAction(await getPropertyName(), action.title);
        }
      } else if (existing.status === "CLOSED") {
        await prisma.action.update({
          where: { id: existing.id },
          data: {
            status: "OPEN",
            description: result.details ?? existing.description,
            closedAt: null,
            reopenCount: { increment: 1 },
          },
        });
        await prisma.actionHistory.create({
          data: {
            actionId: existing.id,
            eventType: "REOPENED",
            fromValue: "CLOSED",
            toValue: "OPEN",
            note: `Reopened: rule ${result.ruleId} failed again in audit run ${auditRunId}.`,
          },
        });

        if (existing.priority === "CRITICAL") {
          await notifyRoleOnCriticalAction(await getPropertyName(), existing.title);
        }
      }
      // If an Action already exists and is OPEN/NEEDS_REVIEW, it is left untouched —
      // it is already being tracked; no duplicate is created.
    } else if (existing && existing.status !== "CLOSED") {
      await prisma.action.update({
        where: { id: existing.id },
        data: { status: "CLOSED", closedAt: new Date() },
      });
      await prisma.actionHistory.create({
        data: {
          actionId: existing.id,
          eventType: "CLOSED",
          fromValue: existing.status,
          toValue: "CLOSED",
          note: `Automatically resolved: rule ${result.ruleId} passed in audit run ${auditRunId}.`,
        },
      });
      actionsAutoResolved++;
    }
  }

  return { actionsCreated, actionsAutoResolved };
}
