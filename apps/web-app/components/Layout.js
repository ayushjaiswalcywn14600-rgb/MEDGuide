import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { clearTokens, getStoredUser, apiRequest } from "../lib/apiClient";

const NAV_ITEMS = [
  { href: "/", en: "Home", hi: "होम" },
  { href: "/symptoms", en: "Symptom Check", hi: "लक्षण जांच" },
  { href: "/doctors", en: "Doctors", hi: "डॉक्टर" },
  { href: "/pharmacy", en: "Pharmacy", hi: "दवाइयां" },
  { href: "/records", en: "Records", hi: "रिपोर्ट्स" },
  { href: "/tracker", en: "Tracker", hi: "ट्रैकर" },
  { href: "/profile", en: "Profile", hi: "प्रोफ़ाइल" },
];

export default function Layout({ children, lang = "en", onLangChange }) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, [router.pathname]);

  async function handleLogout() {
    try {
      const refreshToken = window.localStorage.getItem("medguide_refresh_token");
      await apiRequest("/api/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // ignore network error during client logout
    }
    clearTokens();
    setUser(null);
    router.push("/login");
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div className="emergency-strip">
        <span>
          {lang === "hi"
            ? "आपातकालीन स्थिति में तुरंत कॉल करें:"
            : "Medical Emergency in India? Call immediately:"}
        </span>
        <a href="tel:112">112 (Emergency)</a>
        <a href="tel:108">108 (Ambulance)</a>
        <a href="tel:14416">14416 (Tele-MANAS)</a>
      </div>

      <header className="navbar">
        <div className="nav-inner">
          <Link href="/" className="brand">
            <span>+ MEDGUIDE</span>
          </Link>

          <nav className="nav-links">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={router.pathname === item.href ? "active" : ""}
              >
                {lang === "hi" ? item.hi : item.en}
              </Link>
            ))}
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            {onLangChange && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: "0.35rem 0.65rem", fontSize: "0.82rem" }}
                onClick={() => onLangChange(lang === "en" ? "hi" : "en")}
              >
                {lang === "en" ? "हिन्दी" : "English"}
              </button>
            )}

            <Link href="/sos" className="btn btn-danger" style={{ padding: "0.4rem 0.8rem" }}>
              SOS
            </Link>

            {user ? (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: "0.4rem 0.75rem" }}
                onClick={handleLogout}
              >
                Logout
              </button>
            ) : (
              <Link href="/login" className="btn" style={{ padding: "0.4rem 0.85rem" }}>
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="container" style={{ flex: 1, paddingTop: "1.5rem", paddingBottom: "2rem" }}>
        {children}
      </main>

      <footer className="footer">
        <div className="container">
          <p style={{ margin: "0 0 0.5rem 0", fontWeight: 700, color: "#fff" }}>
            IMPORTANT SAFETY &amp; NON-DIAGNOSTIC NOTICE
          </p>
          <p style={{ margin: "0 0 0.5rem 0" }}>
            MEDGUIDE is a health-navigation and care-access platform. It does NOT provide a medical
            diagnosis or issue prescriptions automatically. Only verified doctors may issue
            prescriptions.
          </p>
          <p style={{ margin: 0 }}>
            Emergency India Helplines: <strong>112</strong> (National Emergency) |{" "}
            <strong>108</strong> (Ambulance) | <strong>14416 / 1-800-891-4416</strong> (Tele-MANAS
            Mental Health) | DPDP Act 2023 Compliant.
          </p>
        </div>
      </footer>
    </div>
  );
}
