import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import { ActionDetail as ActionDetailData, AssignableUser } from "../api/types";

const NEXT_STATUS: Record<string, string[]> = {
  OPEN: ["NEEDS_REVIEW", "CLOSED"],
  NEEDS_REVIEW: ["OPEN", "CLOSED"],
  CLOSED: ["OPEN"],
};

export function ActionDetail() {
  const { id } = useParams<{ id: string }>();
  const [action, setAction] = useState<ActionDetailData | null>(null);
  const [users, setUsers] = useState<AssignableUser[]>([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  function load() {
    if (!id) return;
    api.get<ActionDetailData>(`/actions/${id}`).then(setAction);
  }

  useEffect(load, [id]);
  useEffect(() => {
    api.get<AssignableUser[]>("/users").then(setUsers);
  }, []);

  async function transition(newStatus: string) {
    if (!id) return;
    setBusy(true);
    try {
      await api.post(`/actions/${id}/status`, { status: newStatus });
      load();
    } finally {
      setBusy(false);
    }
  }

  async function assign(userId: string) {
    if (!id) return;
    await api.post(`/actions/${id}/assign`, { assignedToId: userId || null });
    load();
  }

  async function submitComment(e: FormEvent) {
    e.preventDefault();
    if (!id || !comment.trim()) return;
    await api.post(`/actions/${id}/comments`, { body: comment });
    setComment("");
    load();
  }

  if (!action) return <div className="muted">Loading...</div>;

  return (
    <div>
      <div className="section-title">
        <div>
          <h1>{action.title}</h1>
          <p className="muted">
            {action.property && <Link to={`/properties/${action.propertyId}`}>{action.property.name}</Link>} ·{" "}
            {action.category}
            {action.discriminator && ` · ${action.discriminator.replace(/_/g, " ")}`}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className={`badge ${action.priority}`}>{action.priority}</span>
          <span className={`badge ${action.status}`}>{action.status.replace("_", " ")}</span>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3>Details</h3>
          <p>{action.description}</p>
          <p className="muted" style={{ fontSize: 12 }}>
            Created {new Date(action.createdAt).toLocaleString()}
            {action.reopenCount > 0 && ` · reopened ${action.reopenCount}x`}
            {action.closedAt && ` · closed ${new Date(action.closedAt).toLocaleString()}`}
          </p>

          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            {NEXT_STATUS[action.status]?.map((s) => (
              <button key={s} className="btn primary" onClick={() => transition(s)} disabled={busy}>
                Move to {s.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <h3>Assignment</h3>
          <select value={action.assignedToId ?? ""} onChange={(e) => assign(e.target.value)} style={{ width: "100%" }}>
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role.replace("_", " ")})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Comments</h3>
          <div className="comment-list">
            {action.comments.map((c) => (
              <div key={c.id} className="comment-item">
                <div className="meta">
                  {c.author.name} · {new Date(c.createdAt).toLocaleString()}
                </div>
                {c.body}
              </div>
            ))}
            {action.comments.length === 0 && <p className="muted">No comments yet.</p>}
          </div>
          <form className="comment-form" onSubmit={submitComment}>
            <textarea
              placeholder="Add a comment..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <button className="btn primary" type="submit">
              Post
            </button>
          </form>
        </div>

        <div className="card">
          <h3>History</h3>
          {action.history.map((h) => (
            <div className="timeline-item" key={h.id}>
              <strong>{h.eventType.replace("_", " ")}</strong>
              {h.fromValue && h.toValue && ` (${h.fromValue} → ${h.toValue})`}
              {h.note && <div className="muted">{h.note}</div>}
              <div className="meta">
                {new Date(h.createdAt).toLocaleString()} {h.actedBy ? `· ${h.actedBy.name}` : "· system"}
              </div>
            </div>
          ))}
          {action.history.length === 0 && <p className="muted">No history yet.</p>}
        </div>
      </div>
    </div>
  );
}
