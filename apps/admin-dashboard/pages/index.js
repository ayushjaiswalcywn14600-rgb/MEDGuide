import React, { useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch, clearAdminSession, getAdminToken } from "../lib/apiClient";

const TABS = [
  { id: "doctors", label: "Doctor KYC Queue" },
  { id: "reviews", label: "Review Moderation" },
  { id: "sos", label: "Live SOS Monitor" },
  { id: "audit", label: "Immutable Audit Logs" },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("doctors");
  const [hasToken, setHasToken] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [sosEvents, setSosEvents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [error, setError] = useState("");

  async function loadTabData(tab) {
    setError("");
    try {
      if (tab === "doctors") {
        const res = await adminFetch("/api/admin/verification/doctors?status=pending");
        setDoctors(res.doctors || []);
      } else if (tab === "reviews") {
        const res = await adminFetch("/api/reviews/pending");
        setReviews(res.pendingReviews || []);
      } else if (tab === "sos") {
        const res = await adminFetch("/api/emergency-sos/admin/events");
        setSosEvents(res.events || []);
      } else if (tab === "audit") {
        const q = actionFilter ? `?action=${encodeURIComponent(actionFilter)}` : "";
        const res = await adminFetch(`/api/admin/verification/audit-logs${q}`);
        setAuditLogs(res.logs || []);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    const token = getAdminToken();
    setHasToken(Boolean(token));
    if (token) loadTabData(activeTab);
  }, [activeTab]);

  async function decideDoctor(id, status) {
    setError("");
    try {
      await adminFetch(`/api/admin/verification/doctors/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          ...(status === "rejected" ? { reason: rejectReason || "KYC documents incomplete" } : {}),
        }),
      });
      loadTabData("doctors");
    } catch (err) {
      setError(err.message);
    }
  }

  async function moderateReview(id, status) {
    setError("");
    try {
      await adminFetch(`/api/reviews/${id}/moderate`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      loadTabData("reviews");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <header className="topbar">
        <strong>MEDGUIDE Admin Governance &amp; Safety Console</strong>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <span style={{ fontSize: "0.85rem", color: "#fca5a5" }}>
            India Emergency: 112 / 108 / 14416
          </span>
          {hasToken ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                clearAdminSession();
                setHasToken(false);
              }}
            >
              Logout
            </button>
          ) : (
            <Link href="/login" className="btn">
              Admin Login
            </Link>
          )}
        </div>
      </header>

      <main className="container">
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn ${activeTab === t.id ? "" : "btn-secondary"}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {!hasToken && (
          <div className="card">
            <p>
              Please <Link href="/login">sign in with a super_admin account</Link> to review doctor
              KYC, moderate patient reviews, monitor SOS events, and inspect immutable audit logs.
            </p>
          </div>
        )}

        {error && <div className="alert-red">{error}</div>}

        {hasToken && activeTab === "doctors" && (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Pending Doctor KYC Verifications</h2>
            <div style={{ marginBottom: "0.75rem" }}>
              <input
                className="input"
                placeholder="Rejection reason (required if rejecting)"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                style={{ width: "320px", maxWidth: "100%" }}
              />
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Specialty</th>
                  <th>License #</th>
                  <th>Clinic</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((d) => (
                  <tr key={d.id}>
                    <td>{d.full_name}</td>
                    <td>{d.specialty}</td>
                    <td>{d.license_number}</td>
                    <td>{d.clinic_name || "Independent"}</td>
                    <td style={{ display: "flex", gap: "0.4rem" }}>
                      <button
                        type="button"
                        className="btn btn-success"
                        onClick={() => decideDoctor(d.id, "verified")}
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => decideDoctor(d.id, "rejected")}
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
                {doctors.length === 0 && (
                  <tr>
                    <td colSpan={5}>No pending doctor verifications.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {hasToken && activeTab === "reviews" && (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Review Moderation Queue</h2>
            {reviews.map((r) => (
              <div
                key={r.id}
                style={{ borderBottom: "1px solid var(--border)", padding: "0.75rem 0" }}
              >
                <strong>
                  Rating: {r.rating}/5 {r.verified_patient ? "(Verified Patient)" : ""}
                </strong>
                <p style={{ margin: "0.3rem 0" }}>{r.body}</p>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="btn btn-success"
                    onClick={() => moderateReview(r.id, "approved")}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => moderateReview(r.id, "rejected")}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
            {reviews.length === 0 && <p>No reviews pending moderation.</p>}
          </div>
        )}

        {hasToken && activeTab === "sos" && (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Live SOS Event Monitor</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Patient</th>
                  <th>Triggered From</th>
                  <th>Location</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {sosEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <span
                        className={`badge ${ev.status === "dispatched" ? "badge-red" : "badge-green"}`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td>{ev.patient_name || ev.patient_phone || ev.user_id}</td>
                    <td>{ev.triggered_from}</td>
                    <td>{ev.address || `${ev.latitude}, ${ev.longitude}`}</td>
                    <td>{new Date(ev.created_at).toLocaleString()}</td>
                  </tr>
                ))}
                {sosEvents.length === 0 && (
                  <tr>
                    <td colSpan={5}>No SOS events recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {hasToken && activeTab === "audit" && (
          <div className="card">
            <div
              style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}
            >
              <h2 style={{ margin: 0 }}>Immutable Append-Only Audit Trail</h2>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <input
                  className="input"
                  placeholder="Filter by action (e.g. DOCTOR, SOS)"
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                />
                <button type="button" className="btn" onClick={() => loadTabData("audit")}>
                  Filter
                </button>
              </div>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Actor Role</th>
                  <th>Target</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <strong>{log.action}</strong>
                    </td>
                    <td>{log.actor_role}</td>
                    <td>
                      {log.target_type} {log.target_id ? `(${log.target_id})` : ""}
                    </td>
                    <td>{new Date(log.created_at).toLocaleString()}</td>
                  </tr>
                ))}
                {auditLogs.length === 0 && (
                  <tr>
                    <td colSpan={4}>No matching audit log rows.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
