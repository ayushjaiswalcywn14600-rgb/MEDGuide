import React, { useState } from "react";
import { useRouter } from "next/router";
import Layout from "../components/Layout";
import { apiRequest, setStoredUser, setTokens } from "../lib/apiClient";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("+91");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("request"); // request | verify
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleRequestOtp(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const data = await apiRequest("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setStep("verify");
      setMessage(
        data.devOtp
          ? `OTP sent (Dev mode OTP: ${data.devOtp})`
          : data.message || "OTP sent to your mobile number."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, otp }),
      });
      setTokens(data.accessToken, data.refreshToken);
      setStoredUser(data.user);
      router.push(data.isNewUser ? "/profile" : "/symptoms");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <div className="card" style={{ maxWidth: "460px", margin: "2rem auto" }}>
        <h1 style={{ marginTop: 0 }}>Mobile OTP Login</h1>
        <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
          Sign in securely with your Indian mobile number. Protected under DPDP Act 2023.
        </p>

        {error && <div className="alert alert-red">{error}</div>}
        {message && <div className="alert alert-green">{message}</div>}

        {step === "request" ? (
          <form onSubmit={handleRequestOtp} className="grid">
            <div>
              <label className="label" htmlFor="phone">
                Mobile Number
              </label>
              <input
                id="phone"
                className="input"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                required
              />
            </div>
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="grid">
            <div>
              <label className="label" htmlFor="otp">
                6-Digit OTP for {phone}
              </label>
              <input
                id="otp"
                className="input"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                required
              />
            </div>
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setStep("request");
                setOtp("");
              }}
            >
              Change Number
            </button>
          </form>
        )}
      </div>
    </Layout>
  );
}
