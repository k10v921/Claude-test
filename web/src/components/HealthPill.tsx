export function HealthPill({ score }: { score: number | null | undefined }) {
  if (score === null || score === undefined) return <span className="muted">—</span>;
  const cls = score >= 80 ? "good" : score >= 60 ? "warn" : "bad";
  return <span className={`health-pill ${cls}`}>{Math.round(score)}</span>;
}
