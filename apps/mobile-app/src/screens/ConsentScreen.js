import React, { useEffect, useState } from "react";
import { Alert, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

export default function ConsentScreen({ navigation }) {
  const [policy, setPolicy] = useState(null);

  useEffect(() => {
    apiRequest("/api/consents/policy-text")
      .then(setPolicy)
      .catch(() => {});
  }, []);

  async function grantConsent() {
    try {
      await apiRequest("/api/consents", {
        method: "POST",
        body: JSON.stringify({
          purpose: "symptom_analysis",
          version: (policy && policy.version) || "1.0",
        }),
      });
      navigation.replace("Home");
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>DPDP Act 2023 Consent</Text>
          <Text style={styles.subtitle}>
            {(policy && (policy.summary || policy.text)) ||
              "MEDGUIDE stores your symptom entries and health records only with your explicit, revocable consent."}
          </Text>
          <TouchableOpacity style={[styles.btn, { marginTop: 16 }]} onPress={grantConsent}>
            <Text style={styles.btnText}>I Agree &amp; Continue</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
