import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Layout from "../components/Layout";
import ConsentModal from "../components/ConsentModal";
import TriageResultCard from "../components/TriageResultCard";
import { apiRequest, getTokens } from "../lib/apiClient";

const AGE_GROUPS = [
  { id: "infant_0_3m", label: "Infant (0 - 3 months)" },
  { id: "infant_3_12m", label: "Infant (3 - 12 months)" },
  { id: "child_1_12y", label: "Child (1 - 12 years)" },
  { id: "teen_13_17y", label: "Teen (13 - 17 years)" },
  { id: "adult_18_59y", label: "Adult (18 - 59 years)" },
  { id: "senior_60plus", label: "Senior (60+ years)" },
  { id: "pregnant", label: "Pregnant" },
];

export default function SymptomsPage() {
  const router = useRouter();
  const [lang, setLang] = useState("en");
  const [mode, setMode] = useState("guided"); // guided | freetext
  const [questionnaires, setQuestionnaires] = useState({});
  const [condition, setCondition] = useState("fever");
  const [ageGroup, setAgeGroup] = useState("adult_18_59y");
  const [durationDays, setDurationDays] = useState(1);
  const [severity, setSeverity] = useState(3);
  const [temperatureC, setTemperatureC] = useState("");
  const [selectedFlags, setSelectedFlags] = useState([]);
  const [freeText, setFreeText] = useState("");
  const [triageResult, setTriageResult] = useState(null);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (router.query.condition && typeof router.query.condition === "string") {
      setCondition(router.query.condition);
    }
  }, [router.query.condition]);

  useEffect(() => {
    apiRequest(`/api/symptom-intake/questionnaires?lang=${lang}`)
      .then((data) => {
        if (data && data.questionnaires) {
          setQuestionnaires(data.questionnaires);
        }
      })
      .catch(() => {});
  }, [lang]);

  const activeConfig = questionnaires[condition] || null;
  const availableFlags = (activeConfig && activeConfig.redFlags) || [
    { id: "breathing_difficulty", label: "Breathing difficulty" },
    { id: "chest_pain", label: "Chest pain" },
    { id: "unconsciousness", label: "Unconsciousness / fainting" },
    { id: "severe_bleeding", label: "Severe bleeding" },
    { id: "suicidal_intent", label: "Suicidal or self-harm thoughts" },
  ];

  function toggleFlag(flagId) {
    setSelectedFlags((prev) =>
      prev.includes(flagId) ? prev.filter((f) => f !== flagId) : [...prev, flagId]
    );
  }

  async function submitGuided(e) {
    e.preventDefault();
    setError("");
    const { accessToken } = getTokens();
    if (!accessToken) {
      setError("Please login with mobile OTP first to save and evaluate symptoms.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        condition,
        ageGroup,
        durationDays: Number(durationDays),
        severity: Number(severity),
        flags: selectedFlags,
        chronicConditions: [],
        currentMedicines: [],
        ...(temperatureC ? { temperatureC: Number(temperatureC) } : {}),
      };

      const sessionRes = await apiRequest("/api/symptom-intake/sessions", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const triageRes = await apiRequest("/api/triage/evaluate", {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          symptomSessionId: sessionRes.session ? sessionRes.session.id : undefined,
          consultAi: true,
        }),
      });

      setTriageResult(triageRes);
    } catch (err) {
      if (err.status === 403 && String(err.message).toLowerCase().includes("consent")) {
        setShowConsentModal(true);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function submitFreeText(e) {
    e.preventDefault();
    setError("");
    const { accessToken } = getTokens();
    if (!accessToken) {
      setError("Please login with mobile OTP first.");
      return;
    }

    setLoading(true);
    try {
      const intakeRes = await apiRequest("/api/symptom-intake/free-text", {
        method: "POST",
        body: JSON.stringify({ text: freeText, language: lang, ageGroup }),
      });

      const evaluated = await apiRequest("/api/triage/evaluate", {
        method: "POST",
        body: JSON.stringify({
          symptomSessionId: intakeRes.session ? intakeRes.session.id : undefined,
          condition: intakeRes.inferredCondition || "fever",
          ageGroup,
          durationDays: 1,
          severity: intakeRes.detectedFlags && intakeRes.detectedFlags.length ? 8 : 4,
          flags: intakeRes.detectedFlags || [],
          consultAi: true,
        }),
      });
      setTriageResult(evaluated);
    } catch (err) {
      if (err.status === 403 && String(err.message).toLowerCase().includes("consent")) {
        setShowConsentModal(true);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout lang={lang} onLangChange={setLang}>
      {showConsentModal && (
        <ConsentModal
          purpose="symptom_analysis"
          onGranted={() => setShowConsentModal(false)}
          onClose={() => setShowConsentModal(false)}
        />
      )}

      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <h1 style={{ margin: 0 }}>
            {lang === "hi" ? "लक्षण जांच और देखभाल मार्गदर्शन" : "Symptom Navigation Check"}
          </h1>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              className={`btn ${mode === "guided" ? "" : "btn-secondary"}`}
              onClick={() => setMode("guided")}
            >
              Guided Questions
            </button>
            <button
              type="button"
              className={`btn ${mode === "freetext" ? "" : "btn-secondary"}`}
              onClick={() => setMode("freetext")}
            >
              Describe Your Problem
            </button>
          </div>
        </div>

        <p style={{ color: "var(--muted)", marginTop: "0.5rem" }}>
          Rule-based emergency red-flag checks run first before any AI assistance.
        </p>

        {error && <div className="alert alert-red">{error}</div>}

        {mode === "guided" ? (
          <form onSubmit={submitGuided} className="grid" style={{ marginTop: "1rem" }}>
            <div className="grid grid-2">
              <div>
                <label className="label" htmlFor="condition">
                  Condition / Symptom Area
                </label>
                <select
                  id="condition"
                  className="select"
                  value={condition}
                  onChange={(e) => {
                    setCondition(e.target.value);
                    setSelectedFlags([]);
                  }}
                >
                  {Object.keys(questionnaires).length > 0
                    ? Object.keys(questionnaires).map((key) => (
                        <option key={key} value={key}>
                          {questionnaires[key].title || key}
                        </option>
                      ))
                    : [
                        "fever",
                        "headache",
                        "cough_cold",
                        "stomach_pain",
                        "vomiting",
                        "diarrhea",
                        "skin_issue",
                        "menstrual",
                        "stress_anxiety",
                        "allergy",
                        "minor_injury",
                      ].map((key) => (
                        <option key={key} value={key}>
                          {key.replace(/_/g, " ")}
                        </option>
                      ))}
                </select>
              </div>

              <div>
                <label className="label" htmlFor="ageGroup">
                  Age Group / Pregnancy Status
                </label>
                <select
                  id="ageGroup"
                  className="select"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                >
                  {AGE_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-3">
              <div>
                <label className="label" htmlFor="durationDays">
                  Duration (Days)
                </label>
                <input
                  id="durationDays"
                  type="number"
                  min={0}
                  step="0.5"
                  className="input"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                />
              </div>

              <div>
                <label className="label" htmlFor="severity">
                  Severity (1 = Mild, 10 = Unbearable): {severity}
                </label>
                <input
                  id="severity"
                  type="range"
                  min={1}
                  max={10}
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>

              {condition === "fever" && (
                <div>
                  <label className="label" htmlFor="temperatureC">
                    Temperature (°C, optional)
                  </label>
                  <input
                    id="temperatureC"
                    type="number"
                    step="0.1"
                    className="input"
                    placeholder="e.g. 38.5"
                    value={temperatureC}
                    onChange={(e) => setTemperatureC(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div>
              <span className="label">Warning / Red-Flag Signs (check any that apply):</span>
              <div className="grid grid-2">
                {availableFlags.map((flag) => {
                  const flagId = typeof flag === "string" ? flag : flag.id;
                  const flagLabel = typeof flag === "string" ? flag.replace(/_/g, " ") : flag.label;
                  return (
                    <label
                      key={flagId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        padding: "0.55rem 0.75rem",
                        border: "1px solid var(--border)",
                        borderRadius: "8px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedFlags.includes(flagId)}
                        onChange={() => toggleFlag(flagId)}
                      />
                      <span>{flagLabel}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Evaluating safely..." : "Check Guidance Level"}
            </button>
          </form>
        ) : (
          <form onSubmit={submitFreeText} className="grid" style={{ marginTop: "1rem" }}>
            <div>
              <label className="label" htmlFor="freetext">
                Describe how you are feeling (English, Hindi, or Hinglish)
              </label>
              <textarea
                id="freetext"
                rows={4}
                className="textarea"
                placeholder="e.g. Fever for 2 days with body ache..."
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                required
              />
            </div>
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Evaluating..." : "Analyze Description Safely"}
            </button>
          </form>
        )}
      </div>

      <TriageResultCard result={triageResult} />
    </Layout>
  );
}
