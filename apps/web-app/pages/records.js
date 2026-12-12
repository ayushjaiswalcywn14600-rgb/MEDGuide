import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { apiRequest } from "../lib/apiClient";

export default function RecordsPage() {
  const [timeline, setTimeline] = useState([]);
  const [title, setTitle] = useState("");
  const [recordType, setRecordType] = useState("lab_report");
  const [file, setFile] = useState(null);
  const [shareInfo, setShareInfo] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadTimeline() {
    try {
      const res = await apiRequest("/api/health-records/timeline");
      setTimeline(res.timeline || []);
    } catch (err) {
      if (err.status !== 401) setError(err.message);
    }
  }

  useEffect(() => {
    loadTimeline();
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setMessage("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("recordType", recordType);
      formData.append("title", title || file.name);
      await apiRequest("/api/health-records/upload", {
        method: "POST",
        body: formData,
      });
      setMessage("Record uploaded and encrypted (AES-256) successfully.");
      setTitle("");
      setFile(null);
      loadTimeline();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleShare(id) {
    try {
      const res = await apiRequest(`/api/health-records/${id}/share`, { method: "POST" });
      setShareInfo(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await apiRequest(`/api/health-records/${id}`, { method: "DELETE" });
      loadTimeline();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout>
      <h1>Encrypted Health Records &amp; Timeline</h1>
      <p style={{ color: "var(--muted)" }}>
        Every record access, share, and deletion is audit-logged under DPDP Act 2023.
      </p>

      {error && <div className="alert alert-red">{error}</div>}
      {message && <div className="alert alert-green">{message}</div>}
      {shareInfo && (
        <div className="alert alert-green">
          <strong>24h Expiring Share Link:</strong> <code>{shareInfo.shareUrl}</code>
        </div>
      )}

      <div className="grid grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Upload Lab Report / Prescription</h2>
          <form onSubmit={handleUpload} className="grid">
            <div>
              <label className="label">Document Title</label>
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CBC Blood Report"
              />
            </div>
            <div>
              <label className="label">Record Type</label>
              <select
                className="select"
                value={recordType}
                onChange={(e) => setRecordType(e.target.value)}
              >
                <option value="lab_report">Lab Report</option>
                <option value="prescription">Prescription</option>
                <option value="vaccination">Vaccination</option>
                <option value="scan">Imaging / Scan</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">File (PDF, JPG, PNG, WebP — max 10MB)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setFile(e.target.files[0] || null)}
                required
              />
            </div>
            <button type="submit" className="btn">
              Upload &amp; Encrypt
            </button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Chronological Timeline</h2>
          {timeline.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>
              Login and upload a report or complete a symptom check to see your timeline.
            </p>
          ) : (
            timeline.map((item) => (
              <div
                key={`${item.type}-${item.id}`}
                style={{ borderBottom: "1px solid var(--border)", padding: "0.65rem 0" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong>{item.title || item.condition || item.doctorName || item.type}</strong>
                  <span className="badge badge-green">{item.type}</span>
                </div>
                <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                  {new Date(item.date).toLocaleString()}
                </div>
                {item.type === "HEALTH_RECORD" && (
                  <div style={{ marginTop: "0.4rem", display: "flex", gap: "0.5rem" }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: "0.25rem 0.6rem", fontSize: "0.8rem" }}
                      onClick={() => handleShare(item.id)}
                    >
                      Generate 24h Share Link
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ padding: "0.25rem 0.6rem", fontSize: "0.8rem" }}
                      onClick={() => handleDelete(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}
