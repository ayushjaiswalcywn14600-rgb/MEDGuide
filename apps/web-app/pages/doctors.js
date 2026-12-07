import React, { useEffect, useState } from "react";
import Link from "next/link";
import Layout from "../components/Layout";
import { apiRequest } from "../lib/apiClient";

export default function DoctorsPage() {
  const [specialty, setSpecialty] = useState("");
  const [city, setCity] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [mode, setMode] = useState("video");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function searchDoctors() {
    setError("");
    try {
      const params = new URLSearchParams();
      if (specialty) params.set("specialty", specialty);
      if (city) params.set("city", city);
      const res = await apiRequest(`/api/directory/doctors?${params.toString()}`);
      setDoctors(res.doctors || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadAppointments() {
    try {
      const res = await apiRequest("/api/appointments");
      setAppointments(res.appointments || []);
    } catch {
      // unauthenticated user can still browse verified directory
    }
  }

  useEffect(() => {
    searchDoctors();
    loadAppointments();
  }, []);

  async function bookAppointment(e) {
    e.preventDefault();
    if (!selectedDoctor) return;
    setError("");
    setMessage("");
    try {
      await apiRequest("/api/appointments/book", {
        method: "POST",
        body: JSON.stringify({
          doctorId: selectedDoctor.id,
          clinicId: selectedDoctor.clinic_id,
          scheduledAt: new Date(scheduledAt).toISOString(),
          mode,
        }),
      });
      setMessage("Appointment booked successfully.");
      setSelectedDoctor(null);
      loadAppointments();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout>
      <h1>Verified Doctor &amp; Clinic Directory</h1>
      <p style={{ color: "var(--muted)" }}>
        Only KYC-verified doctors and clinics are listed here.
      </p>

      {error && <div className="alert alert-red">{error}</div>}
      {message && <div className="alert alert-green">{message}</div>}

      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="grid grid-3">
          <div>
            <label className="label">Specialty</label>
            <input
              className="input"
              placeholder="e.g. General Physician, Pediatrics"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
            />
          </div>
          <div>
            <label className="label">City</label>
            <input
              className="input"
              placeholder="e.g. Delhi, Bengaluru, Mumbai"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button type="button" className="btn" onClick={searchDoctors}>
              Search Doctors
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-2">
        {doctors.map((doc) => (
          <div key={doc.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>{doc.full_name}</h3>
              <span className="badge badge-green">Verified</span>
            </div>
            <p style={{ margin: "0.35rem 0", color: "var(--muted)" }}>
              {doc.specialty} • {doc.clinic_name} ({doc.city})
            </p>
            <p style={{ margin: "0.25rem 0", fontSize: "0.9rem" }}>
              Fee: ₹{doc.consultation_fee || 400} • Languages:{" "}
              {Array.isArray(doc.languages) ? doc.languages.join(", ") : "English, Hindi"}
            </p>
            <button
              type="button"
              className="btn"
              style={{ marginTop: "0.5rem" }}
              onClick={() => setSelectedDoctor(doc)}
            >
              Book Consultation
            </button>
          </div>
        ))}
      </div>

      {selectedDoctor && (
        <div className="card" style={{ marginTop: "1.5rem", borderColor: "var(--primary)" }}>
          <h3 style={{ marginTop: 0 }}>Book with {selectedDoctor.full_name}</h3>
          <form onSubmit={bookAppointment} className="grid grid-3">
            <div>
              <label className="label">Date &amp; Time</label>
              <input
                type="datetime-local"
                className="input"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Consultation Mode</label>
              <select className="select" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="video">Video Consultation</option>
                <option value="in_person">In-Person Visit</option>
              </select>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
              <button type="submit" className="btn">
                Confirm Booking
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedDoctor(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {appointments.length > 0 && (
        <section style={{ marginTop: "2rem" }}>
          <h2>My Appointments</h2>
          <div className="grid grid-2">
            {appointments.map((apt) => (
              <div key={apt.id} className="card">
                <strong>{apt.doctor_name || "Doctor"}</strong>
                <p style={{ margin: "0.25rem 0", fontSize: "0.9rem" }}>
                  {new Date(apt.scheduled_at).toLocaleString()} • Mode: {apt.mode} • Status:{" "}
                  <span className="badge badge-green">{apt.status}</span>
                </p>
                {apt.mode === "video" && apt.status === "booked" && (
                  <Link href={`/video?appointmentId=${apt.id}`} className="btn">
                    Join Video Room
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </Layout>
  );
}
