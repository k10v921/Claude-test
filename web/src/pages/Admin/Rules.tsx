import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { Rule } from "../../api/types";

export function AdminRules() {
  const [rules, setRules] = useState<Rule[]>([]);

  function load() {
    api.get<Rule[]>("/admin/rules").then(setRules);
  }

  useEffect(load, []);

  async function toggle(rule: Rule) {
    await api.patch(`/admin/rules/${rule.id}`, { enabled: !rule.enabled });
    load();
  }

  return (
    <div>
      <h1>Rule Engine</h1>
      <p className="muted">Enable or disable audit rules. Disabled rules are skipped in future audits and do not affect health scores.</p>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Rule</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Weight</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.name}
                  <div className="muted" style={{ fontSize: 12 }}>
                    {r.description}
                  </div>
                </td>
                <td>{r.category}</td>
                <td>
                  <span className={`badge ${r.priority}`}>{r.priority}</span>
                </td>
                <td>{r.weight}</td>
                <td>{r.enabled ? "Enabled" : "Disabled"}</td>
                <td>
                  <button className="btn" onClick={() => toggle(r)}>
                    {r.enabled ? "Disable" : "Enable"}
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
