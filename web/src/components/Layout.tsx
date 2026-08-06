import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { NotificationBell } from "./NotificationBell";

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          PVIP
          <small>Walls Property Management</small>
        </div>
        <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
          Executive Dashboard
        </NavLink>
        <NavLink to="/properties" className={({ isActive }) => (isActive ? "active" : "")}>
          Properties
        </NavLink>
        <NavLink to="/actions" className={({ isActive }) => (isActive ? "active" : "")}>
          Actions
        </NavLink>
        <NavLink to="/reports" className={({ isActive }) => (isActive ? "active" : "")}>
          Reports
        </NavLink>
        {user?.role === "ADMINISTRATOR" && (
          <>
            <div className="muted" style={{ padding: "16px 12px 4px", fontSize: 11, textTransform: "uppercase" }}>
              Admin
            </div>
            <NavLink to="/admin/rules" className={({ isActive }) => (isActive ? "active" : "")}>
              Rules
            </NavLink>
            <NavLink to="/admin/users" className={({ isActive }) => (isActive ? "active" : "")}>
              Users
            </NavLink>
          </>
        )}
      </aside>
      <main className="main">
        <div className="topbar">
          <div />
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <NotificationBell />
            <span className="who">
              {user?.name} <span className={`badge ${user?.role}`}>{user?.role.replace("_", " ")}</span>
            </span>
            <button onClick={logout}>Log out</button>
          </div>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
