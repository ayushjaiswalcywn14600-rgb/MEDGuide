import React, { useEffect, useState } from "react";
import { SafeAreaView, ScrollView, Text, View } from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

export default function HealthRecordsScreen() {
  const [timeline, setTimeline] = useState([]);

  useEffect(() => {
    apiRequest("/api/health-records/timeline")
      .then((res) => setTimeline(res.timeline || []))
      .catch(() => {});
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Health Records Timeline</Text>
        <Text style={styles.subtitle}>AES-256 encrypted and DPDP audit-logged.</Text>
        {timeline.map((item) => (
          <View key={`${item.type}-${item.id}`} style={styles.card}>
            <Text style={{ fontWeight: "700" }}>{item.title || item.condition || item.type}</Text>
            <Text style={styles.subtitle}>{new Date(item.date).toLocaleString()}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
