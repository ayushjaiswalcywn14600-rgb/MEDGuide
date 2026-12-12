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

export default function DailyTrackerScreen() {
  const [waterMl, setWaterMl] = useState("2000");
  const [sleepHours, setSleepHours] = useState("7");
  const [steps, setSteps] = useState("6000");

  async function saveVitals() {
    try {
      await apiRequest("/api/tracking", {
        method: "POST",
        body: JSON.stringify({
          waterMl: Number(waterMl),
          sleepHours: Number(sleepHours),
          steps: Number(steps),
          mood: "good",
        }),
      });
      Alert.alert("Saved", "Daily vitals updated.");
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Daily Health Tracker</Text>
          <Text style={{ marginTop: 10 }}>Sleep (hours)</Text>
          <TextInput
            style={styles.input}
            value={sleepHours}
            onChangeText={setSleepHours}
            keyboardType="numeric"
          />
          <Text style={{ marginTop: 10 }}>Water (ml)</Text>
          <TextInput
            style={styles.input}
            value={waterMl}
            onChangeText={setWaterMl}
            keyboardType="numeric"
          />
          <Text style={{ marginTop: 10 }}>Steps</Text>
          <TextInput
            style={styles.input}
            value={steps}
            onChangeText={setSteps}
            keyboardType="numeric"
          />
          <TouchableOpacity style={[styles.btn, { marginTop: 14 }]} onPress={saveVitals}>
            <Text style={styles.btnText}>Save Today&apos;s Vitals</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
