import React from "react";
import { SafeAreaView, ScrollView, Text, TouchableOpacity } from "react-native";
import { styles } from "../theme";

const CONDITIONS = [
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
];

export default function CommonProblemsHubScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Common Problems Hub</Text>
        {CONDITIONS.map((c) => (
          <TouchableOpacity
            key={c}
            style={styles.card}
            onPress={() => navigation.navigate("GuidedQuestionnaire", { condition: c })}
          >
            <Text style={{ fontWeight: "700", fontSize: 16 }}>
              {c.replace(/_/g, " ").toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
