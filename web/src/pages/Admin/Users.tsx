import { FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "../../api/client";
import { AppUser } from "../../api/types";

const ROLES = ["ADMINISTRATOR", "EXECUTIVE", "PROPERTY_MANAGER", "MARKETING", "LEASING", "READ_ONLY"];

export function AdminUsers() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("READ_ONLY");
  const [error, setError] = useState<string | null>(null);

  function load() {
    api.get<AppUser[]>("/admin/users").then(setUsers);
  }

  useEffect(load, []);

  async function createUser(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/admin/users", { name, email, password, role });
      setName("");
      setEmail("");
      setPassword("");
      setRole("READ_ONLY");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create user");
    }
  }

  async function toggleActive(user: AppUser) {
    await api.patch(`/admin/users/${user.id}`, { active: !user.active });
    load();
  }

  return (
    <div>
      <h1>User Management</h1>
      <p className="muted">Administrators, executives, and functional teams with role-based access.</p>

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <h3>Users</h3>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${u.role}`}>{u.role.replace("_", " ")}</span>
                  </td>
                  <td>{u.active ? "Active" : "Disabled"}</td>
                  <td>
                    <button className="btn" onClick={() => toggleActive(u)}>
                      {u.active ? "Disable" : "Enable"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="card" onSubmit={createUser}>
          <h3>Add User</h3>
          {error && <div className="error" style={{ color: "var(--red)", marginBottom: 10 }}>{error}</div>}
          <div className="field" style={{ marginBottom: 10 }}>
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required style={{ width: "100%" }} />
          </div>
          <div className="field" style={{ marginBottom: 10 }}>
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ width: "100%" }} />
          </div>
          <div className="field" style={{ marginBottom: 10 }}>
            <label>Temporary Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} style={{ width: "100%" }} />
          </div>
          <div className="field" style={{ marginBottom: 14 }}>
            <label>Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} style={{ width: "100%" }}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <button className="btn primary" type="submit">
            Create User
          </button>
        </form>
      </div>
    </div>
  );
}
