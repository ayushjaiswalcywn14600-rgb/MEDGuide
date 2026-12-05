import React, { useState } from "react";
import { useRouter } from "next/router";
import Layout from "../components/Layout";
import { apiRequest } from "../lib/apiClient";

export default function VideoPage() {
  const router = useRouter();
  const appointmentId = router.query.appointmentId || "";
  const [session, setSession] = useState(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [error, setError] = useState("");

  async function joinRoom() {
    setError("");
    try {
      const res = await apiRequest("/api/video-consultation/session", {
        method: "POST",
        body: JSON.stringify({
          appointmentId,
          teleconsultConsentGranted: consentChecked,
        }),
      });
      setSession(res);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout>
      <div className="card" style={{ maxWidth: "700px", margin: "0 auto" }}>
        <h1 style={{ marginTop: 0 }}>Teleconsultation Video Room</h1>
        <p style={{ color: "var(--muted)" }}>
          Peer-to-peer encrypted audio/video consultation. Call media is NEVER recorded or stored.
        </p>

        {error && <div className="alert alert-red">{error}</div>}

        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
            />
            <span>I give informed consent for live teleconsultation with my verified doctor.</span>
          </label>
        </div>

        <button
          type="button"
          className="btn"
          disabled={!appointmentId || !consentChecked}
          onClick={joinRoom}
        >
          Initialize Video Session
        </button>

        {session && (
          <div className="alert alert-green" style={{ marginTop: "1.25rem" }}>
            <p>
              <strong>Provider:</strong> {session.provider} | <strong>Room:</strong>{" "}
              {session.channelName || session.roomName}
            </p>
            <p style={{ marginBottom: 0 }}>{session.privacyNotice}</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
