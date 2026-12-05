import React, { useState } from "react";
import { useRouter } from "next/router";
import { adminFetch, setAdminSession } from "../lib/apiClient";

export default function AdminLogin() {
  const router = useRouter();
  const [phone, setPhone] = useState("+91");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("request");
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");

  async function requestOtp(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await adminFetch("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setStep("verify");
      setInfo(res.devOtp ? `Dev OTP: ${res.devOtp}` : "OTP sent.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await adminFetch("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, otp }),
      });
      if (!res.user || res.user.role !== "super_admin") {
        setError("Access denied: super_admin role is required for the Admin Governance Console.");
        return;
      }
      setAdminSession(res.accessToken, res.user);
      router.push("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container" style={{ maxWidth: "460px", marginTop: "3rem" }}>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>MEDGUIDE Admin Sign-In</h1>
        <p style={{ color: "var(--muted)" }}>Restricted to super_admin role.</p>
        {error && <div className="alert-red">{error}</div>}
        {info && <p style={{ color: "var(--success)", fontWeight: 600 }}>{info}</p>}

        {step === "request" ? (
          <form onSubmit={requestOtp} style={{ display: "grid", gap: "0.75rem" }}>
            <input
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919999999999"
              required
            />
            <button type="submit" className="btn">
              Request Admin OTP
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} style={{ display: "grid", gap: "0.75rem" }}>
            <input
              className="input"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              required
            />
            <button type="submit" className="btn">
              Verify &amp; Open Console
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
