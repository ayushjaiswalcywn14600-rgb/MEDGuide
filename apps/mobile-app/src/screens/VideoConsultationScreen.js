import React, { useState } from "react";
import { Alert, SafeAreaView, Text, TouchableOpacity, View } from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

export default function VideoConsultationScreen({ route }) {
  const appointmentId = (route.params && route.params.appointmentId) || "";
  const [session, setSession] = useState(null);

  async function startSession() {
    try {
      const res = await apiRequest("/api/video-consultation/session", {
        method: "POST",
        body: JSON.stringify({ appointmentId, teleconsultConsentGranted: true }),
      });
      setSession(res);
    } catch (err) {
      Alert.alert("Cannot Join", err.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Video Consultation Room</Text>
          <Text style={styles.subtitle}>
            Encrypted live session. No call audio or video is stored on servers.
          </Text>
          <TouchableOpacity style={[styles.btn, { marginTop: 14 }]} onPress={startSession}>
            <Text style={styles.btnText}>Join Video Session</Text>
          </TouchableOpacity>
          {session && (
            <Text style={{ marginTop: 12 }}>
              Connected via {session.provider} ({session.channelName || session.roomName})
            </Text>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
