// SQLite has no native enum type (see prisma/schema.prisma), so `priority`
// is a plain string column — Prisma's `orderBy: { priority: "desc" }` would
// sort it alphabetically (MEDIUM, LOW, HIGH, CRITICAL) rather than by actual
// severity. Sort in application code using this rank instead.

const PRIORITY_RANK: Record<string, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function priorityRank(priority: string): number {
  return PRIORITY_RANK[priority] ?? 99;
}

export function sortByPriorityThenCreatedAtDesc<T extends { priority: string; createdAt: Date }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const rankDiff = priorityRank(a.priority) - priorityRank(b.priority);
    if (rankDiff !== 0) return rankDiff;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}
