import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import { HealthPill } from "../components/HealthPill";

interface PropertyDashboardData {
  property: {
    id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    phone?: string | null;
    website?: string | null;
    vacancyStatus: string;
    units: number;
  };
  latestHealth: {
    visibilityScore: number;
    marketingScore: number;
    leasingScore: number;
    reputationScore: number;
    complianceScore: number;
    overallScore: number;
  } | null;
  currentIssues: { id: string; title: string; category: string; priority: string; status: string; description: string }[];
  googleVisibility: { source: string; isActive: boolean; url?: string | null; reviewCount: number; averageRating?: number | null }[];
  listingSites: { source: string; isActive: boolean; url?: string | null; photoCount: number; hasFloorPlan: boolean; hasCTA: boolean }[];
  reviews: { source: string; reviewCount: number; averageRating?: number | null }[];
  timeline: { id: string; eventType: string; note?: string | null; createdAt: string; actedBy?: { name: string } | null; action: { title: string } }[];
  auditRuns: { id: string; startedAt: string; status: string; results: { passed: boolean }[] }[];
}

export function PropertyDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<PropertyDashboardData | null>(null);
  const [running, setRunning] = useState(false);

  function load() {
    if (!id) return;
    api.get<PropertyDashboardData>(`/dashboards/properties/${id}`).then(setData);
  }

  useEffect(load, [id]);

  async function runAudit() {
    if (!id) return;
    setRunning(true);
    try {
      await api.post(`/audits/properties/${id}/run`);
      load();
    } finally {
      setRunning(false);
    }
  }

  if (!data) return <div className="muted">Loading...</div>;
  const { property, latestHealth, currentIssues, googleVisibility, listingSites, reviews, timeline, auditRuns } = data;

  return (
    <div>
      <div className="section-title">
        <div>
          <h1>{property.name}</h1>
          <p className="muted">
            {property.address}, {property.city}, {property.state} · {property.units} units · {property.vacancyStatus.replace("_", " ")}
          </p>
        </div>
        <button className="btn primary" onClick={runAudit} disabled={running}>
          {running ? "Running audit..." : "Run Audit Now"}
        </button>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3>Health Score</h3>
          {latestHealth ? (
            <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
              <HealthPill score={latestHealth.overallScore} />
              <div className="muted" style={{ fontSize: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 16px" }}>
                <span>Visibility: {latestHealth.visibilityScore}</span>
                <span>Marketing: {latestHealth.marketingScore}</span>
                <span>Leasing: {latestHealth.leasingScore}</span>
                <span>Reputation: {latestHealth.reputationScore}</span>
                <span>Compliance: {latestHealth.complianceScore}</span>
              </div>
            </div>
          ) : (
            <p className="muted">No audits run yet.</p>
          )}
        </div>
        <div className="card">
          <h3>Contact Info</h3>
          <p className="muted">Phone: {property.phone ?? "—"}</p>
          <p className="muted">Website: {property.website ?? "—"}</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3>Current Issues ({currentIssues.length})</h3>
        <table>
          <thead>
            <tr>
              <th>Issue</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {currentIssues.map((i) => (
              <tr key={i.id}>
                <td>
                  <Link to={`/actions/${i.id}`}>{i.title}</Link>
                </td>
                <td>{i.category}</td>
                <td>
                  <span className={`badge ${i.priority}`}>{i.priority}</span>
                </td>
                <td>
                  <span className={`badge ${i.status}`}>{i.status.replace("_", " ")}</span>
                </td>
              </tr>
            ))}
            {currentIssues.length === 0 && (
              <tr>
                <td colSpan={4} className="muted">
                  No open issues — this property is in good standing.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3>Google Visibility</h3>
          <table>
            <tbody>
              {googleVisibility.map((g, idx) => (
                <tr key={idx}>
                  <td>{g.source.replace(/_/g, " ")}</td>
                  <td>{g.isActive ? "Active" : "Inactive"}</td>
                  <td className="muted">{g.reviewCount > 0 ? `${g.reviewCount} reviews · ${g.averageRating ?? "-"}★` : ""}</td>
                </tr>
              ))}
              {googleVisibility.length === 0 && (
                <tr>
                  <td className="muted">No Google data yet — run an audit.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Listing Sites</h3>
          <table>
            <tbody>
              {listingSites.map((l, idx) => (
                <tr key={idx}>
                  <td>{l.source.replace(/_/g, " ")}</td>
                  <td>{l.isActive ? "Active" : "Inactive"}</td>
                  <td className="muted">{l.photoCount} photos{l.hasFloorPlan ? " · floor plan" : ""}{l.hasCTA ? " · CTA" : ""}</td>
                </tr>
              ))}
              {listingSites.length === 0 && (
                <tr>
                  <td className="muted">No listing site data yet — run an audit.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Reviews</h3>
          <table>
            <tbody>
              {reviews.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.source.replace(/_/g, " ")}</td>
                  <td>{r.reviewCount} reviews</td>
                  <td className="muted">{r.averageRating ?? "-"}★</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Action Timeline</h3>
          {timeline.slice(0, 12).map((t) => (
            <div className="timeline-item" key={t.id}>
              <strong>{t.eventType.replace("_", " ")}</strong> — {t.action.title}
              <div className="meta">
                {new Date(t.createdAt).toLocaleString()} {t.actedBy ? `· ${t.actedBy.name}` : "· system"}
              </div>
            </div>
          ))}
          {timeline.length === 0 && <p className="muted">No activity yet.</p>}
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3>Audit History</h3>
        <table>
          <thead>
            <tr>
              <th>Started</th>
              <th>Status</th>
              <th>Findings</th>
              <th>Failed</th>
            </tr>
          </thead>
          <tbody>
            {auditRuns.map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.startedAt).toLocaleString()}</td>
                <td>{r.status}</td>
                <td>{r.results.length}</td>
                <td>{r.results.filter((f) => !f.passed).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
