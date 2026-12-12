import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { apiRequest } from "../lib/apiClient";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState("");
  const [consents, setConsents] = useState([]);
  const [familyProfiles, setFamilyProfiles] = useState([]);
  const [memberName, setMemberName] = useState("");
  const [relationship, setRelationship] = useState("parent");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadAll() {
    try {
      const [pRes, cRes, fRes] = await Promise.all([
        apiRequest("/api/users/profile"),
        apiRequest("/api/consents"),
        apiRequest("/api/family-profiles"),
      ]);
      setProfile(pRes.user || pRes);
      setFullName((pRes.user && pRes.user.full_name) || pRes.full_name || "");
      setConsents(cRes.consents || []);
      setFamilyProfiles(fRes.profiles || []);
    } catch (err) {
      if (err.status !== 401) setError(err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveProfile(e) {
    e.preventDefault();
    try {
      await apiRequest("/api/users/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName }),
      });
      setMessage("Profile updated.");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addFamilyMember(e) {
    e.preventDefault();
    try {
      await apiRequest("/api/family-profiles", {
        method: "POST",
        body: JSON.stringify({
          fullName: memberName,
          relationship,
          ageGroup: "adult_18_59y",
        }),
      });
      setMemberName("");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function withdrawConsent(purpose) {
    try {
      await apiRequest("/api/consents/withdraw", {
        method: "POST",
        body: JSON.stringify({ purpose }),
      });
      setMessage(`Consent withdrawn for ${purpose}`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function exportData() {
    try {
      const data = await apiRequest("/api/users/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "medguide_dpdp_data_export.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout>
      <h1>Profile, Family &amp; DPDP Act 2023 Privacy</h1>
      {error && <div className="alert alert-red">{error}</div>}
      {message && <div className="alert alert-green">{message}</div>}

      <div className="grid grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Account Profile</h2>
          <form onSubmit={saveProfile} className="grid">
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={(profile && profile.phone) || ""} disabled />
            </div>
            <button type="submit" className="btn">
              Save Profile
            </button>
          </form>

          <hr style={{ margin: "1.25rem 0", borderColor: "var(--border)" }} />
          <h3>Data Rights (DPDP Act 2023)</h3>
          <button type="button" className="btn btn-secondary" onClick={exportData}>
            Download My Data (JSON Export)
          </button>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Family Profiles (Caregiver Mode)</h2>
          <form onSubmit={addFamilyMember} className="grid" style={{ marginBottom: "1rem" }}>
            <input
              className="input"
              placeholder="Family member name"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              required
            />
            <select
              className="select"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
            >
              <option value="parent">Parent</option>
              <option value="child">Child</option>
              <option value="spouse">Spouse</option>
              <option value="other">Other</option>
            </select>
            <button type="submit" className="btn">
              Add Family Profile
            </button>
          </form>
          <ul>
            {familyProfiles.map((fp) => (
              <li key={fp.id}>
                {fp.full_name} ({fp.relationship})
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card" style={{ marginTop: "1.25rem" }}>
        <h2 style={{ marginTop: 0 }}>Active Consents</h2>
        {consents.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>No consents recorded yet.</p>
        ) : (
          consents.map((c) => (
            <div
              key={c.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.5rem 0",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <span>
                <strong>{c.purpose}</strong> (v{c.version}) —{" "}
                {c.granted && !c.withdrawn_at ? "Active" : "Withdrawn"}
              </span>
              {c.granted && !c.withdrawn_at && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => withdrawConsent(c.purpose)}
                >
                  Withdraw Consent
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}
