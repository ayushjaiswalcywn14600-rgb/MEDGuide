import React, { useEffect, useState } from "react";
import { apiRequest } from "../lib/apiClient";

export default function ConsentModal({ purpose = "symptom_analysis", onGranted, onClose }) {
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/api/consents/policy-text")
      .then((res) => setPolicy(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleGrant() {
    setSubmitting(true);
    setError("");
    try {
      await apiRequest("/api/consents", {
        method: "POST",
        body: JSON.stringify({
          purpose,
          version: (policy && policy.version) || "1.0",
        }),
      });
      if (onGranted) onGranted();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
        padding: "1rem",
      }}
    >
      <div className="card" style={{ maxWidth: "560px", width: "100%" }}>
        <h2 style={{ marginTop: 0 }}>DPDP Act 2023 — Informed Health Data Consent</h2>
        {loading && <p>Loading consent policy...</p>}
        {error && <div className="alert alert-red">{error}</div>}
        {policy && (
          <div style={{ fontSize: "0.92rem", color: "#334155", marginBottom: "1rem" }}>
            <p>
              <strong>Purpose:</strong> {purpose.replace(/_/g, " ")} (Policy v{policy.version})
            </p>
            <p>{policy.summary || policy.text}</p>
            <p style={{ fontSize: "0.85rem", color: "#64748b" }}>
              You may view, export, or withdraw this consent anytime from your Profile &amp; Privacy
              settings.
            </p>
          </div>
        )}

        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
          {onClose && (
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
          )}
          <button
            type="button"
            className="btn"
            disabled={submitting || loading}
            onClick={handleGrant}
          >
            {submitting ? "Saving..." : "I Agree & Grant Consent"}
          </button>
        </div>
      </div>
    </div>
  );
}
