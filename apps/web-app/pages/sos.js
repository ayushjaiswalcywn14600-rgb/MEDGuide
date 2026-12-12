import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { apiRequest } from "../lib/apiClient";

export default function SosPage() {
  const [nearby, setNearby] = useState(null);
  const [sosEvent, setSosEvent] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    // Default coordinates (Delhi AIIMS area) if browser geolocation is not used
    apiRequest("/api/emergency-sos/nearby-help?lat=28.5672&lng=77.2100")
      .then((res) => setNearby(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!sosEvent || sosEvent.status !== "pending_confirmation" || secondsLeft <= 0) return;
    const timer = setTimeout(() => {
      if (secondsLeft === 1) {
        apiRequest(`/api/emergency-sos/${sosEvent.eventId}/auto-escalate`, { method: "POST" })
          .then((res) => setSosEvent((prev) => ({ ...prev, status: res.status })))
          .catch(() => {});
      }
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [sosEvent, secondsLeft]);

  async function triggerSos() {
    setError("");
    try {
      const res = await apiRequest("/api/emergency-sos/trigger", {
        method: "POST",
        body: JSON.stringify({
          latitude: 28.5672,
          longitude: 77.21,
          triggeredFrom: "home_button",
        }),
      });
      setSosEvent(res);
      setSecondsLeft(res.cancellationWindowSeconds || 30);
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmSos() {
    try {
      const res = await apiRequest(`/api/emergency-sos/${sosEvent.eventId}/confirm`, {
        method: "POST",
      });
      setSosEvent((prev) => ({ ...prev, status: res.status }));
      setSecondsLeft(0);
    } catch (err) {
      setError(err.message);
    }
  }

  async function cancelSos() {
    try {
      const res = await apiRequest(`/api/emergency-sos/${sosEvent.eventId}/cancel`, {
        method: "POST",
      });
      setSosEvent((prev) => ({ ...prev, status: res.status }));
      setSecondsLeft(0);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout>
      <div className="alert alert-red">
        <h1 style={{ marginTop: 0 }}>Emergency SOS &amp; Immediate Help (India)</h1>
        <p style={{ fontWeight: 700 }}>
          If someone is unresponsive, has chest pain, cannot breathe, or has severe bleeding — call
          112 or 108 immediately.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <a href="tel:112" className="btn btn-danger">
            Call 112 (National Emergency)
          </a>
          <a href="tel:108" className="btn btn-danger">
            Call 108 (Ambulance)
          </a>
          <a href="tel:14416" className="btn btn-secondary">
            Call 14416 (Tele-MANAS Mental Health)
          </a>
        </div>
      </div>

      {error && <div className="alert alert-red">{error}</div>}

      <div className="grid grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Trigger Emergency Contact Alert</h2>
          {!sosEvent ? (
            <button type="button" className="btn btn-danger" onClick={triggerSos}>
              TRIGGER SOS ALERT (30s Safety Confirmation)
            </button>
          ) : (
            <div>
              <p>
                <strong>Status:</strong> <span className="badge badge-red">{sosEvent.status}</span>
              </p>
              {sosEvent.status === "pending_confirmation" && (
                <div>
                  <p>Auto-dispatching to emergency contacts in {secondsLeft}s...</p>
                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button type="button" className="btn btn-danger" onClick={confirmSos}>
                      Confirm SOS Now
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={cancelSos}>
                      I am safe / Cancel SOS
                    </button>
                  </div>
                </div>
              )}
              {sosEvent.shareUrl && (
                <p style={{ fontSize: "0.85rem", marginTop: "0.75rem" }}>
                  Live tracking URL: <code>{sosEvent.shareUrl}</code>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Nearest Emergency Facilities</h2>
          {nearby ? (
            <div>
              {nearby.nearestER && (
                <p>
                  <strong>Nearest ER:</strong> {nearby.nearestER.name} (
                  {nearby.nearestER.distanceKm} km) — {nearby.nearestER.phone}
                </p>
              )}
              {nearby.nearestBloodBank && (
                <p>
                  <strong>Nearest Blood Bank:</strong> {nearby.nearestBloodBank.name} (
                  {nearby.nearestBloodBank.distanceKm} km) — {nearby.nearestBloodBank.phone}
                </p>
              )}
            </div>
          ) : (
            <p>Loading emergency facility directory...</p>
          )}
        </div>
      </div>
    </Layout>
  );
}
