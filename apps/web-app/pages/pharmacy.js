import React, { useState } from "react";
import Layout from "../components/Layout";
import { apiRequest } from "../lib/apiClient";

export default function PharmacyPage() {
  const [query, setQuery] = useState("paracetamol");
  const [results, setResults] = useState([]);
  const [alternativesData, setAlternativesData] = useState(null);
  const [brandPrice, setBrandPrice] = useState("120");
  const [altPrice, setAltPrice] = useState("35");
  const [savings, setSavings] = useState(null);
  const [error, setError] = useState("");

  async function handleSearch(e) {
    e.preventDefault();
    setError("");
    setAlternativesData(null);
    try {
      const res = await apiRequest(`/api/pharmacy/search?query=${encodeURIComponent(query)}`);
      setResults(res.results || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadAlternatives(medicineId) {
    setError("");
    try {
      const res = await apiRequest(`/api/pharmacy/alternatives/${medicineId}`);
      setAlternativesData(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function calculateSavings(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/api/pharmacy/savings-calculator", {
        method: "POST",
        body: JSON.stringify({
          brandMedicinePrice: Number(brandPrice),
          alternativeMedicinePrice: Number(altPrice),
        }),
      });
      setSavings(res);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout>
      <h1>Pharmacy &amp; Generic Medicine Finder</h1>
      <div className="alert alert-yellow">
        <strong>Substitution Safety Caution:</strong> A pharmacist or doctor must confirm any
        substitution before you switch, especially for modified-release, combination, insulin,
        inhaler, or narrow-therapeutic-index medicines.
      </div>

      {error && <div className="alert alert-red">{error}</div>}

      <div className="grid grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Search Brand or Salt</h2>
          <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.5rem" }}>
            <input
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Brand or chemical salt (e.g. Dolo, Metformin)"
            />
            <button type="submit" className="btn">
              Search
            </button>
          </form>

          <div style={{ marginTop: "1rem" }}>
            {results.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                style={{
                  borderBottom: "1px solid var(--border)",
                  padding: "0.65rem 0",
                }}
              >
                <strong>{item.brand_name}</strong> ({item.strength})
                <div style={{ fontSize: "0.88rem", color: "var(--muted)" }}>
                  Salt: {item.composition} {item.price ? `• ₹${item.price}` : ""}{" "}
                  {item.clinic_name ? `• ${item.clinic_name}` : ""}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ marginTop: "0.4rem", padding: "0.3rem 0.7rem", fontSize: "0.82rem" }}
                  onClick={() => loadAlternatives(item.id)}
                >
                  Compare Exact-Salt Alternatives
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Savings Calculator</h2>
          <form onSubmit={calculateSavings} className="grid">
            <div>
              <label className="label">Branded Price (₹)</label>
              <input
                type="number"
                step="0.5"
                className="input"
                value={brandPrice}
                onChange={(e) => setBrandPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Generic / Alternative Price (₹)</label>
              <input
                type="number"
                step="0.5"
                className="input"
                value={altPrice}
                onChange={(e) => setAltPrice(e.target.value)}
              />
            </div>
            <button type="submit" className="btn">
              Calculate Estimated Savings
            </button>
          </form>

          {savings && (
            <div className="alert alert-green" style={{ marginTop: "1rem" }}>
              <p style={{ margin: "0 0 0.4rem", fontWeight: 700 }}>
                Estimated Savings: ₹{savings.savings} ({savings.savingsPercent}%)
              </p>
              <p style={{ margin: 0, fontSize: "0.85rem" }}>{savings.note}</p>
            </div>
          )}
        </div>
      </div>

      {alternativesData && (
        <div className="card" style={{ marginTop: "1.25rem" }}>
          <h3 style={{ marginTop: 0 }}>
            Exact-Salt Alternatives for {alternativesData.medicine.brand_name} (
            {alternativesData.medicine.composition})
          </h3>
          <p
            className={alternativesData.isSensitiveClass ? "alert alert-red" : "alert alert-yellow"}
          >
            {alternativesData.advice}
          </p>
          <ul>
            {alternativesData.alternatives.map((alt) => (
              <li key={alt.id}>
                <strong>{alt.brand_name}</strong> ({alt.strength}) —{" "}
                {alt.lowest_price ? `From ₹${alt.lowest_price}` : "Check clinic stock"}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Layout>
  );
}
