import React from "react";
import Link from "next/link";

export default function TriageResultCard({ result }) {
  if (!result) return null;

  const level = result.level || "GREEN";
  const isRed = level === "RED";
  const isYellow = level === "YELLOW";

  const alertClass = isRed ? "alert-red" : isYellow ? "alert-yellow" : "alert-green";
  const badgeClass = isRed ? "badge-red" : isYellow ? "badge-yellow" : "badge-green";

  const headline = isRed
    ? "URGENT EMERGENCY CARE RECOMMENDED"
    : isYellow
      ? "DOCTOR CONSULTATION RECOMMENDED"
      : "SELF-CARE & MONITORING GUIDANCE";

  return (
    <div className={`card ${alertClass}`} style={{ marginTop: "1.25rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.5rem",
        }}
      >
        <span className={`badge ${badgeClass}`}>TRIAGE LEVEL: {level}</span>
        <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>
          Draft Care Navigation — Not a Final Diagnosis
        </span>
      </div>

      <h2 style={{ margin: "0.75rem 0 0.5rem" }}>{headline}</h2>

      {isRed && (
        <div
          style={{
            background: "#fff",
            border: "2px solid #dc2626",
            borderRadius: "10px",
            padding: "1rem",
            marginBottom: "1rem",
          }}
        >
          <p style={{ margin: "0 0 0.6rem", fontWeight: 700, color: "#991b1b" }}>
            Call India Emergency Services immediately:
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <a href="tel:112" className="btn btn-danger">
              Call 112 (Emergency)
            </a>
            <a href="tel:108" className="btn btn-danger">
              Call 108 (Ambulance)
            </a>
            <Link href="/sos" className="btn btn-secondary">
              Open SOS &amp; Nearest ER
            </Link>
          </div>
        </div>
      )}

      {result.mentalHealthHelpline && (
        <div
          style={{
            background: "#fff",
            border: "1px solid #dc2626",
            borderRadius: "10px",
            padding: "0.9rem",
            marginBottom: "1rem",
          }}
        >
          <p style={{ margin: "0 0 0.35rem", fontWeight: 700 }}>
            {result.mentalHealthHelpline.name || "Tele-MANAS 24x7 Support"}
          </p>
          <p style={{ margin: "0 0 0.5rem", fontSize: "0.92rem" }}>
            {result.mentalHealthHelpline.immediateAction}
          </p>
          <a href="tel:14416" className="btn btn-danger">
            Call Tele-MANAS 14416
          </a>{" "}
          <a href="tel:18008914416" className="btn btn-secondary">
            1-800-891-4416
          </a>
        </div>
      )}

      <div>
        <strong>Why this guidance was shown:</strong>
        <ul style={{ marginTop: "0.4rem" }}>
          {(result.reasons || []).map((reason, idx) => (
            <li key={idx}>{reason}</li>
          ))}
        </ul>
      </div>

      {!isRed && (
        <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link href="/doctors" className="btn">
            Find a Verified Doctor
          </Link>
          <Link href="/tracker" className="btn btn-secondary">
            Log Daily Vitals
          </Link>
        </div>
      )}

      <p style={{ marginTop: "1rem", marginBottom: 0, fontSize: "0.85rem", fontWeight: 600 }}>
        {result.disclaimer ||
          "This is not a final medical diagnosis. In an emergency, contact emergency services immediately."}
      </p>
    </div>
  );
}
