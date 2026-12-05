import React from "react";
import { Linking, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { COLORS, styles } from "../theme";

export default function TriageResultScreen({ route, navigation }) {
  const result = (route.params && route.params.result) || {
    level: "GREEN",
    reasons: ["Self-care guidance"],
    disclaimer:
      "This is not a final medical diagnosis. In an emergency, contact emergency services immediately.",
  };

  const levelColor =
    result.level === "RED"
      ? COLORS.danger
      : result.level === "YELLOW"
        ? COLORS.warning
        : COLORS.success;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.card, { borderLeftWidth: 6, borderLeftColor: levelColor }]}>
          <Text style={[styles.title, { color: levelColor }]}>TRIAGE: {result.level}</Text>
          <Text style={styles.subtitle}>Draft Care Navigation — Not a Final Diagnosis</Text>

          {result.level === "RED" && (
            <View style={{ marginTop: 12, gap: 8 }}>
              <TouchableOpacity style={styles.btnDanger} onPress={() => Linking.openURL("tel:112")}>
                <Text style={styles.btnText}>CALL 112 EMERGENCY</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnDanger} onPress={() => Linking.openURL("tel:108")}>
                <Text style={styles.btnText}>CALL 108 AMBULANCE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate("SOS")}>
                <Text style={styles.btnText}>Open SOS Screen</Text>
              </TouchableOpacity>
            </View>
          )}

          {result.mentalHealthHelpline && (
            <TouchableOpacity
              style={[styles.btnDanger, { marginTop: 10 }]}
              onPress={() => Linking.openURL("tel:14416")}
            >
              <Text style={styles.btnText}>Call Tele-MANAS 14416</Text>
            </TouchableOpacity>
          )}

          <Text style={{ marginTop: 14, fontWeight: "700" }}>Reasons:</Text>
          {(result.reasons || []).map((r, i) => (
            <Text key={i} style={{ marginTop: 4 }}>
              • {r}
            </Text>
          ))}

          {result.level !== "RED" && (
            <TouchableOpacity
              style={[styles.btn, { marginTop: 14 }]}
              onPress={() => navigation.navigate("FindDoctor")}
            >
              <Text style={styles.btnText}>Find Verified Doctor</Text>
            </TouchableOpacity>
          )}

          <Text style={{ marginTop: 14, fontSize: 12, color: COLORS.muted }}>
            {result.disclaimer}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
