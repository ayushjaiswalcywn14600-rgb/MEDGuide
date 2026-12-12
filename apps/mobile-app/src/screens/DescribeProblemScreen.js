import React, { useState } from "react";
import { Alert, SafeAreaView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

export default function DescribeProblemScreen({ navigation }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitProblem() {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const intake = await apiRequest("/api/symptom-intake/free-text", {
        method: "POST",
        body: JSON.stringify({ text, language: "auto", ageGroup: "adult_18_59y" }),
      });
      const evaluated = await apiRequest("/api/triage/evaluate", {
        method: "POST",
        body: JSON.stringify({
          symptomSessionId: intake.session ? intake.session.id : undefined,
          condition: intake.inferredCondition || "fever",
          ageGroup: "adult_18_59y",
          durationDays: 1,
          severity: intake.detectedFlags && intake.detectedFlags.length ? 8 : 4,
          flags: intake.detectedFlags || [],
          consultAi: true,
        }),
      });
      navigation.navigate("TriageResult", { result: evaluated });
    } catch (err) {
      Alert.alert("Notice", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Describe Your Problem</Text>
          <Text style={styles.subtitle}>Write in English, Hindi, or Hinglish.</Text>
          <TextInput
            style={[styles.input, { height: 110, textAlignVertical: "top", marginTop: 12 }]}
            multiline
            placeholder="e.g. Fever for 2 days, mild headache..."
            value={text}
            onChangeText={setText}
          />
          <TouchableOpacity
            style={[styles.btn, { marginTop: 12 }]}
            disabled={loading}
            onPress={submitProblem}
          >
            <Text style={styles.btnText}>{loading ? "Checking..." : "Evaluate Safely"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
