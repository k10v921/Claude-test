import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from "recharts";
import { api } from "../api/client";
import { ExecutiveDashboard as ExecutiveDashboardData } from "../api/types";
import { StatCard } from "../components/StatCard";
import { HealthPill } from "../components/HealthPill";

export function ExecutiveDashboard() {
  const [data, setData] = useState<ExecutiveDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<ExecutiveDashboardData>("/dashboards/executive")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="card">Failed to load dashboard: {error}</div>;
  if (!data) return <div className="muted">Loading...</div>;

  return (
    <div>
      <h1>Executive Dashboard</h1>
      <p className="muted">Portfolio-wide health, workload, and trends across all managed properties.</p>

      <div className="grid grid-4" style={{ margin: "20px 0" }}>
        <StatCard label="Portfolio Health" value={data.portfolioHealth ?? "—"} sub={`${data.propertyCount} properties`} />
        <StatCard label="Open Actions" value={data.openActions} />
        <StatCard label="Needs Review" value={data.needsReviewActions} />
        <StatCard label="Closed Actions" value={data.closedActions} sub={data.averageResolutionTimeHours != null ? `avg resolution ${data.averageResolutionTimeHours}h` : undefined} />
      </div>

      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3>Health Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data.healthTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3352" />
              <XAxis dataKey="day" stroke="#9aa5c0" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="#9aa5c0" fontSize={11} />
              <Tooltip contentStyle={{ background: "#161d2e", border: "1px solid #2a3352" }} />
              <Line type="monotone" dataKey="averageScore" stroke="#5b8cff" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Open Issues by Category</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.actionsByCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3352" />
              <XAxis dataKey="category" stroke="#9aa5c0" fontSize={11} />
              <YAxis stroke="#9aa5c0" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "#161d2e", border: "1px solid #2a3352" }} />
              <Bar dataKey="count" fill="#8a6bff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-3">
        <div className="card">
          <h3>Top Performing Properties</h3>
          <table>
            <tbody>
              {data.topPerformingProperties.map((p) => (
                <tr key={p.propertyId}>
                  <td>
                    <Link to={`/properties/${p.propertyId}`}>{p.name}</Link>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <HealthPill score={p.overallScore} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Worst Performing Properties</h3>
          <table>
            <tbody>
              {data.worstPerformingProperties.map((p) => (
                <tr key={p.propertyId}>
                  <td>
                    <Link to={`/properties/${p.propertyId}`}>{p.name}</Link>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <HealthPill score={p.overallScore} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Most Common Issues</h3>
          <table>
            <tbody>
              {data.mostCommonIssues.map((i) => (
                <tr key={i.ruleId}>
                  <td>{i.title}</td>
                  <td style={{ textAlign: "right" }}>{i.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3>Open Issues by Priority</h3>
        <div style={{ display: "flex", gap: 12 }}>
          {data.actionsByPriority.map((p) => (
            <span key={p.priority} className={`badge ${p.priority}`}>
              {p.priority}: {p.count}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
