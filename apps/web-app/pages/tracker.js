import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { apiRequest } from "../lib/apiClient";

export default function TrackerPage() {
  const [sleepHours, setSleepHours] = useState("7");
  const [waterMl, setWaterMl] = useState("2000");
  const [steps, setSteps] = useState("6000");
  const [bpSystolic, setBpSystolic] = useState("120");
  const [bpDiastolic, setBpDiastolic] = useState("80");
  const [mood, setMood] = useState("good");
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadHistory() {
    try {
      const res = await apiRequest("/api/tracking");
      setHistory(res.trackingHistory || []);
    } catch (err) {
      if (err.status !== 401) setError(err.message);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await apiRequest("/api/tracking", {
        method: "POST",
        body: JSON.stringify({
          sleepHours: Number(sleepHours),
          waterMl: Number(waterMl),
          steps: Number(steps),
          bpSystolic: Number(bpSystolic),
          bpDiastolic: Number(bpDiastolic),
          mood,
        }),
      });
      setMessage("Today's vitals saved.");
      loadHistory();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout>
      <h1>Daily Health &amp; Vitals Tracker</h1>
      {error && <div className="alert alert-red">{error}</div>}
      {message && <div className="alert alert-green">{message}</div>}

      <div className="grid grid-2">
        <form onSubmit={handleSave} className="card grid">
          <h2 style={{ marginTop: 0 }}>Log Today&apos;s Vitals</h2>
          <div>
            <label className="label">Sleep (hours)</label>
            <input
              type="number"
              step="0.5"
              className="input"
              value={sleepHours}
              onChange={(e) => setSleepHours(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Water Intake (ml)</label>
            <input
              type="number"
              className="input"
              value={waterMl}
              onChange={(e) => setWaterMl(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Steps</label>
            <input
              type="number"
              className="input"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
            />
          </div>
          <div className="grid grid-2">
            <div>
              <label className="label">BP Systolic</label>
              <input
                type="number"
                className="input"
                value={bpSystolic}
                onChange={(e) => setBpSystolic(e.target.value)}
              />
            </div>
            <div>
              <label className="label">BP Diastolic</label>
              <input
                type="number"
                className="input"
                value={bpDiastolic}
                onChange={(e) => setBpDiastolic(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label">Mood</label>
            <select className="select" value={mood} onChange={(e) => setMood(e.target.value)}>
              <option value="great">Great</option>
              <option value="good">Good</option>
              <option value="neutral">Neutral</option>
              <option value="tired">Tired</option>
              <option value="stressed">Stressed</option>
              <option value="pain">In Pain</option>
            </select>
          </div>
          <button type="submit" className="btn">
            Save Today&apos;s Entry
          </button>
        </form>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Recent History</h2>
          {history.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>No entries yet.</p>
          ) : (
            history.map((row) => (
              <div
                key={row.id || row.tracked_date}
                style={{ borderBottom: "1px solid var(--border)", padding: "0.5rem 0" }}
              >
                <strong>{String(row.tracked_date).slice(0, 10)}</strong> — Mood: {row.mood}
                <div style={{ fontSize: "0.86rem", color: "var(--muted)" }}>
                  Sleep: {row.sleep_hours}h • Water: {row.water_ml}ml • Steps: {row.steps} • BP:{" "}
                  {row.bp_systolic}/{row.bp_diastolic}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}
