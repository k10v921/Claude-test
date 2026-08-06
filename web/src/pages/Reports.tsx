import { getToken } from "../api/client";

const REPORTS = [
  { label: "Open Actions (CSV)", path: "/api/reports/open-actions?format=csv", filename: "open-actions.csv" },
  { label: "Open Actions (Excel)", path: "/api/reports/open-actions?format=excel", filename: "open-actions.xls" },
  { label: "Closed Actions (CSV)", path: "/api/reports/closed-actions?format=csv", filename: "closed-actions.csv" },
  { label: "Closed Actions (Excel)", path: "/api/reports/closed-actions?format=excel", filename: "closed-actions.xls" },
  { label: "Audit History (CSV)", path: "/api/reports/audit-history", filename: "audit-history.csv" },
  { label: "Marketing Report (CSV)", path: "/api/reports/marketing", filename: "marketing-report.csv" },
  { label: "Visibility Report (CSV)", path: "/api/reports/visibility", filename: "visibility-report.csv" },
  { label: "Leasing Report (CSV)", path: "/api/reports/leasing", filename: "leasing-report.csv" },
  { label: "Executive Summary (PDF)", path: "/api/reports/executive-summary.pdf", filename: "executive-summary.pdf" },
];

async function download(path: string, filename: string) {
  const token = getToken();
  const res = await fetch(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function Reports() {
  return (
    <div>
      <h1>Reports</h1>
      <p className="muted">Export portfolio and property data for offline analysis or leadership review.</p>

      <div className="card">
        <table>
          <tbody>
            {REPORTS.map((r) => (
              <tr key={r.path}>
                <td>{r.label}</td>
                <td style={{ textAlign: "right" }}>
                  <button className="btn" onClick={() => download(r.path, r.filename)}>
                    Download
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
