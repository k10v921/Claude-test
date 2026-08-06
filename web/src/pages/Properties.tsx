import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { Property } from "../api/types";
import { HealthPill } from "../components/HealthPill";

export function Properties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [vacancy, setVacancy] = useState("");
  const [loading, setLoading] = useState(true);

  function load() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (city) params.set("city", city);
    if (vacancy) params.set("vacancy", vacancy);
    setLoading(true);
    api
      .get<Property[]>(`/properties?${params.toString()}`)
      .then(setProperties)
      .finally(() => setLoading(false));
  }

  useEffect(load, [search, city, vacancy]);

  return (
    <div>
      <h1>Properties</h1>
      <p className="muted">Search, filter, and drill into every property in the portfolio.</p>

      <div className="filters">
        <input placeholder="Search name / address / city" value={search} onChange={(e) => setSearch(e.target.value)} />
        <input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} style={{ width: 140 }} />
        <select value={vacancy} onChange={(e) => setVacancy(e.target.value)}>
          <option value="">All vacancy statuses</option>
          <option value="OCCUPIED">Occupied</option>
          <option value="VACANT">Vacant</option>
          <option value="PARTIALLY_VACANT">Partially Vacant</option>
          <option value="UNKNOWN">Unknown</option>
        </select>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Property</th>
              <th>City</th>
              <th>Units</th>
              <th>Vacancy</th>
              <th style={{ textAlign: "right" }}>Health</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="muted">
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
                  <td style={{ textAlign: "right" }}>
                    <HealthPill score={p.healthScore} />
                  </td>
                </tr>
              ))}
            {!loading && properties.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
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
