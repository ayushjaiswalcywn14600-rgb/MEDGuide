import React, { useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

const COMMON_RED_FLAGS = [
  "breathing_difficulty",
  "chest_pain",
  "unconsciousness",
  "severe_bleeding",
  "suicidal_intent",
];

export default function GuidedQuestionnaireScreen({ route, navigation }) {
  const condition = (route.params && route.params.condition) || "fever";
  const [durationDays, setDurationDays] = useState("1");
  const [severity, setSeverity] = useState("4");
  const [flags, setFlags] = useState([]);

  function toggleFlag(flag) {
    setFlags((prev) => (prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]));
  }

  async function submit() {
    try {
      const payload = {
        condition,
        ageGroup: "adult_18_59y",
        durationDays: Number(durationDays) || 1,
        severity: Math.min(10, Math.max(1, Number(severity) || 4)),
        flags,
      };
      const sessionRes = await apiRequest("/api/symptom-intake/sessions", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const result = await apiRequest("/api/triage/evaluate", {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          symptomSessionId: sessionRes.session ? sessionRes.session.id : undefined,
          consultAi: true,
        }),
      });
      navigation.navigate("TriageResult", { result });
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Guided Check: {condition.replace(/_/g, " ")}</Text>
          <Text style={{ marginTop: 12, fontWeight: "600" }}>Duration (Days)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={durationDays}
            onChangeText={setDurationDays}
          />
          <Text style={{ marginTop: 12, fontWeight: "600" }}>Severity (1-10)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={severity}
            onChangeText={setSeverity}
          />
          <Text style={{ marginTop: 12, fontWeight: "600" }}>Tap any warning signs present:</Text>
          {COMMON_RED_FLAGS.map((flag) => (
            <TouchableOpacity
              key={flag}
              style={[
                styles.card,
                {
                  marginTop: 8,
                  backgroundColor: flags.includes(flag) ? "#FEE2E2" : "#FFFFFF",
                },
              ]}
              onPress={() => toggleFlag(flag)}
            >
              <Text>
                {flags.includes(flag) ? "[SELECTED] " : ""}
                {flag.replace(/_/g, " ")}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={[styles.btn, { marginTop: 16 }]} onPress={submit}>
            <Text style={styles.btnText}>Evaluate Care Level</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
