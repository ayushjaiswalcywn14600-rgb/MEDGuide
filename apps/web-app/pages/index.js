import React, { useState } from "react";
import Link from "next/link";
import Layout from "../components/Layout";

const COMMON_PROBLEMS = [
  { id: "fever", en: "Fever", hi: "बुखार" },
  { id: "headache", en: "Headache", hi: "सिरदर्द" },
  { id: "cough_cold", en: "Cough & Cold", hi: "खांसी-जुकाम" },
  { id: "stomach_pain", en: "Stomach Pain", hi: "पेट दर्द" },
  { id: "vomiting", en: "Vomiting", hi: "उल्टी" },
  { id: "diarrhea", en: "Diarrhea", hi: "दस्त" },
  { id: "skin_issue", en: "Skin Issue", hi: "त्वचा की समस्या" },
  { id: "menstrual", en: "Menstrual Health", hi: "मासिक धर्म" },
  { id: "stress_anxiety", en: "Stress & Anxiety", hi: "तनाव और चिंता" },
  { id: "allergy", en: "Allergies", hi: "एलर्जी" },
  { id: "minor_injury", en: "Minor Injury", hi: "सामान्य चोट" },
];

export default function Home() {
  const [lang, setLang] = useState("en");

  return (
    <Layout lang={lang} onLangChange={setLang}>
      <section className="card" style={{ marginBottom: "1.5rem", background: "#f0fdfa" }}>
        <span className="badge badge-green">Health Navigation &amp; Care Access — India</span>
        <h1 style={{ margin: "0.75rem 0 0.5rem", fontSize: "2rem" }}>
          {lang === "hi"
            ? "MEDGUIDE — सुरक्षित स्वास्थ्य मार्गदर्शन"
            : "MEDGUIDE — Safe Health Navigation & Care Access"}
        </h1>
        <p style={{ color: "#334155", maxWidth: "720px", marginTop: 0 }}>
          {lang === "hi"
            ? "अपने लक्षणों की जांच करें, सत्यापित डॉक्टर खोजें, जेनेरिक दवाइयों की कीमत जानें और आपातकालीन सहायता पाएं। यह निदान ऐप नहीं है।"
            : "Check red-flag symptoms safely, connect with verified doctors and clinics, compare generic medicine prices by chemical salt, and access emergency 112/108 SOS help."}
        </p>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
          <Link href="/symptoms" className="btn">
            {lang === "hi"
              ? "अपनी समस्या बताएं / लक्षण जांचें"
              : "Describe Your Problem / Check Symptoms"}
          </Link>
          <Link href="/doctors" className="btn btn-secondary">
            {lang === "hi" ? "डॉक्टर खोजें" : "Find Verified Doctors"}
          </Link>
          <Link href="/sos" className="btn btn-danger">
            {lang === "hi" ? "आपातकालीन SOS (112 / 108)" : "Emergency SOS (112 / 108)"}
          </Link>
        </div>
      </section>

      <section style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ marginBottom: "0.75rem" }}>
          {lang === "hi" ? "सामान्य स्वास्थ्य समस्याएं" : "Common Problems Hub"}
        </h2>
        <div className="grid grid-3">
          {COMMON_PROBLEMS.map((item) => (
            <Link
              key={item.id}
              href={`/symptoms?condition=${item.id}`}
              className="card"
              style={{ display: "block", borderLeft: "4px solid var(--primary)" }}
            >
              <strong>{lang === "hi" ? item.hi : item.en}</strong>
              <p style={{ margin: "0.35rem 0 0", fontSize: "0.85rem", color: "var(--muted)" }}>
                {lang === "hi" ? "गाइडेड जांच शुरू करें →" : "Start guided triage check →"}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid grid-3">
        <Link href="/pharmacy" className="card">
          <h3 style={{ marginTop: 0 }}>Generic Medicine Finder</h3>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Compare branded vs generic alternatives with exact salt composition &amp; savings.
          </p>
        </Link>
        <Link href="/records" className="card">
          <h3 style={{ marginTop: 0 }}>Encrypted Health Records</h3>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Upload lab reports &amp; prescriptions with AES-256 encryption and 24h expiring share
            links.
          </p>
        </Link>
        <Link href="/tracker" className="card">
          <h3 style={{ marginTop: 0 }}>Daily Vitals Tracker</h3>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Log sleep, hydration, blood pressure, sugar, temperature, and pain score trends.
          </p>
        </Link>
      </section>
    </Layout>
  );
}
