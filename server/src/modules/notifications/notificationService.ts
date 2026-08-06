import { prisma } from "../../db";

/**
 * In-app notification log. This is the extension point for outbound
 * channels (email/SMS/Slack) — hook a delivery worker onto notify() in
 * production; here it persists to the Notification table so the UI can
 * poll/display it.
 */
export async function notify(params: { userId?: string; role?: string; title: string; body: string }) {
  return prisma.notification.create({
    data: {
      userId: params.userId,
      role: params.role as any,
      title: params.title,
      body: params.body,
    },
  });
}

export async function notifyRoleOnCriticalAction(propertyName: string, actionTitle: string) {
  await notify({
    role: "PROPERTY_MANAGER",
    title: `Critical issue: ${propertyName}`,
    body: `${actionTitle} was flagged as CRITICAL priority and needs attention.`,
  });
}

export async function listNotificationsForUser(userId: string, role: string) {
  return prisma.notification.findMany({
    where: { OR: [{ userId }, { role: role as any }] },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function markNotificationRead(id: string) {
  return prisma.notification.update({ where: { id }, data: { read: true } });
}
