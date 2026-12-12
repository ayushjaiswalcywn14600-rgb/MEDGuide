import React, { useState } from "react";
import {
  Alert,
  Linking,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

export default function SOSScreen() {
  const [event, setEvent] = useState(null);

  async function trigger() {
    try {
      const res = await apiRequest("/api/emergency-sos/trigger", {
        method: "POST",
        body: JSON.stringify({ latitude: 28.5672, longitude: 77.21, triggeredFrom: "home_button" }),
      });
      setEvent(res);
    } catch (err) {
      Alert.alert("SOS Error", err.message);
    }
  }

  async function cancel() {
    if (!event) return;
    try {
      const res = await apiRequest(`/api/emergency-sos/${event.eventId}/cancel`, {
        method: "POST",
      });
      setEvent((prev) => ({ ...prev, status: res.status }));
    } catch (err) {
      Alert.alert("Cancel Failed", err.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.card, { borderColor: "#DC2626", borderWidth: 2 }]}>
          <Text style={[styles.title, { color: "#DC2626" }]}>EMERGENCY SOS (INDIA)</Text>
          <Text style={styles.subtitle}>
            In any emergency, call India emergency numbers immediately:
          </Text>
          <TouchableOpacity
            style={[styles.btnDanger, { marginTop: 12 }]}
            onPress={() => Linking.openURL("tel:112")}
          >
            <Text style={styles.btnText}>CALL 112 (NATIONAL EMERGENCY)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnDanger, { marginTop: 8 }]}
            onPress={() => Linking.openURL("tel:108")}
          >
            <Text style={styles.btnText}>CALL 108 (AMBULANCE)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, { marginTop: 8 }]}
            onPress={() => Linking.openURL("tel:14416")}
          >
            <Text style={styles.btnText}>CALL 14416 (TELE-MANAS MENTAL HEALTH)</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          {!event ? (
            <TouchableOpacity style={styles.btnDanger} onPress={trigger}>
              <Text style={styles.btnText}>TRIGGER SOS TO CONTACTS</Text>
            </TouchableOpacity>
          ) : (
            <>
              <Text style={{ fontWeight: "700" }}>Status: {event.status}</Text>
              {event.status === "pending_confirmation" && (
                <TouchableOpacity style={[styles.btn, { marginTop: 10 }]} onPress={cancel}>
                  <Text style={styles.btnText}>I am safe / Cancel SOS</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
