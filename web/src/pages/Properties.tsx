import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "../api/client";
import { Property } from "../api/types";
import { HealthPill } from "../components/HealthPill";
import { useAuth } from "../context/AuthContext";

const emptyForm = {
  name: "",
  address: "",
  city: "",
  state: "",
  zip: "",
  neighborhood: "",
  propertyType: "Multifamily",
  units: 1,
  vacancyStatus: "UNKNOWN",
  ownerName: "",
  phone: "",
  website: "",
};

type FormState = typeof emptyForm;

export function Properties() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMINISTRATOR";

  const [properties, setProperties] = useState<Property[]>([]);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [owner, setOwner] = useState("");
  const [vacancy, setVacancy] = useState("");
  const [minHealth, setMinHealth] = useState("");
  const [maxHealth, setMaxHealth] = useState("");
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);

  const [portfolioAuditRunning, setPortfolioAuditRunning] = useState(false);
  const [portfolioAuditResult, setPortfolioAuditResult] = useState<string | null>(null);

  function load() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (city) params.set("city", city);
    if (neighborhood) params.set("neighborhood", neighborhood);
    if (owner) params.set("owner", owner);
    if (vacancy) params.set("vacancy", vacancy);
    if (minHealth) params.set("minHealth", minHealth);
    if (maxHealth) params.set("maxHealth", maxHealth);
    setLoading(true);
    api
      .get<Property[]>(`/properties?${params.toString()}`)
      .then(setProperties)
      .finally(() => setLoading(false));
  }

  useEffect(load, [search, city, neighborhood, owner, vacancy, minHealth, maxHealth]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setFormOpen(true);
  }

  function openEditForm(p: Property) {
    setEditingId(p.id);
    setForm({
      name: p.name,
      address: p.address,
      city: p.city,
      state: p.state,
      zip: p.zip,
      neighborhood: p.neighborhood ?? "",
      propertyType: p.propertyType,
      units: p.units,
      vacancyStatus: p.vacancyStatus,
      ownerName: p.ownerName ?? "",
      phone: p.phone ?? "",
      website: p.website ?? "",
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function submitForm(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    try {
      const payload = { ...form, units: Number(form.units) };
      if (editingId) {
        await api.put(`/properties/${editingId}`, payload);
      } else {
        await api.post("/properties", payload);
      }
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save property");
    }
  }

  async function deleteProperty(p: Property) {
    if (!confirm(`Remove ${p.name} from the active portfolio?`)) return;
    await api.del(`/properties/${p.id}`);
    load();
  }

  async function runPortfolioAudit() {
    setPortfolioAuditRunning(true);
    setPortfolioAuditResult(null);
    try {
      const result = await api.post<{ total: number; succeeded: number; failed: number }>("/audits/run-portfolio");
      setPortfolioAuditResult(`Audited ${result.total} properties: ${result.succeeded} succeeded, ${result.failed} failed.`);
      load();
    } finally {
      setPortfolioAuditRunning(false);
    }
  }

  return (
    <div>
      <div className="section-title">
        <div>
          <h1>Properties</h1>
          <p className="muted">Search, filter, and drill into every property in the portfolio.</p>
        </div>
        {isAdmin && (
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" onClick={runPortfolioAudit} disabled={portfolioAuditRunning}>
              {portfolioAuditRunning ? "Running portfolio audit..." : "Run Portfolio Audit"}
            </button>
            <button className="btn primary" onClick={openCreateForm}>
              Add Property
            </button>
          </div>
        )}
      </div>

      {portfolioAuditResult && (
        <div className="card" style={{ marginBottom: 16 }}>
          {portfolioAuditResult}
        </div>
      )}

      {formOpen && (
        <form className="card" onSubmit={submitForm} style={{ marginBottom: 20 }}>
          <h3>{editingId ? "Edit Property" : "Add Property"}</h3>
          {formError && <div style={{ color: "var(--red)", marginBottom: 10 }}>{formError}</div>}
          <div className="grid grid-3" style={{ marginBottom: 12 }}>
            <div className="field">
              <label>Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label>Address</label>
              <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="field">
              <label>Neighborhood</label>
              <input value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} />
            </div>
            <div className="field">
              <label>City</label>
              <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="field">
              <label>State</label>
              <input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div className="field">
              <label>Zip</label>
              <input required value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} />
            </div>
            <div className="field">
              <label>Units</label>
              <input
                type="number"
                min={1}
                required
                value={form.units}
                onChange={(e) => setForm({ ...form, units: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label>Vacancy Status</label>
              <select value={form.vacancyStatus} onChange={(e) => setForm({ ...form, vacancyStatus: e.target.value })}>
                <option value="OCCUPIED">Occupied</option>
                <option value="VACANT">Vacant</option>
                <option value="PARTIALLY_VACANT">Partially Vacant</option>
                <option value="UNKNOWN">Unknown</option>
              </select>
            </div>
            <div className="field">
              <label>Owner</label>
              <input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Website</label>
              <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn primary" type="submit">
              {editingId ? "Save Changes" : "Create Property"}
            </button>
            <button className="btn" type="button" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="filters">
        <input placeholder="Search name / address / city" value={search} onChange={(e) => setSearch(e.target.value)} />
        <input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} style={{ width: 130 }} />
        <input placeholder="Neighborhood" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} style={{ width: 140 }} />
        <input placeholder="Owner" value={owner} onChange={(e) => setOwner(e.target.value)} style={{ width: 120 }} />
        <select value={vacancy} onChange={(e) => setVacancy(e.target.value)}>
          <option value="">All vacancy statuses</option>
          <option value="OCCUPIED">Occupied</option>
          <option value="VACANT">Vacant</option>
          <option value="PARTIALLY_VACANT">Partially Vacant</option>
          <option value="UNKNOWN">Unknown</option>
        </select>
        <input
          type="number"
          placeholder="Min health"
          value={minHealth}
          onChange={(e) => setMinHealth(e.target.value)}
          style={{ width: 100 }}
        />
        <input
          type="number"
          placeholder="Max health"
          value={maxHealth}
          onChange={(e) => setMaxHealth(e.target.value)}
          style={{ width: 100 }}
        />
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Property</th>
              <th>City</th>
              <th>Units</th>
              <th>Vacancy</th>
              <th>Owner</th>
              <th style={{ textAlign: "right" }}>Health</th>
              {isAdmin && <th></th>}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={isAdmin ? 7 : 6} className="muted">
                  Loading...
                </td>
              </tr>
            )}
            {!loading &&
              properties.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/properties/${p.id}`}>{p.name}</Link>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {p.address}
                    </div>
                  </td>
                  <td>
                    {p.city}, {p.state}
                  </td>
                  <td>{p.units}</td>
                  <td>{p.vacancyStatus.replace("_", " ")}</td>
                  <td className="muted">{p.ownerName ?? "—"}</td>
                  <td style={{ textAlign: "right" }}>
                    <HealthPill score={p.healthScore} />
                  </td>
                  {isAdmin && (
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn" onClick={() => openEditForm(p)}>
                          Edit
                        </button>
                        <button className="btn" onClick={() => deleteProperty(p)}>
                          Remove
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            {!loading && properties.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 7 : 6} className="muted">
                  No properties match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
