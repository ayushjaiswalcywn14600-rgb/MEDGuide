import React from "react";
import { Linking, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { styles } from "../theme";

export default function HomeScreen({ navigation }) {
  const navButtons = [
    { screen: "DescribeProblem", label: "Describe Your Problem" },
    { screen: "CommonProblemsHub", label: "Common Problems Hub" },
    { screen: "FindDoctor", label: "Find Verified Doctor / Clinic" },
    { screen: "Pharmacy", label: "Pharmacy & Generic Alternatives" },
    { screen: "HealthRecords", label: "Health Records & Timeline" },
    { screen: "DailyTracker", label: "Daily Health Tracker" },
    { screen: "Profile", label: "Profile, Family & DPDP Consent" },
    { screen: "Testimonials", label: "Reviews, FAQ & Privacy Policy" },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <TouchableOpacity style={styles.emergencyBanner} onPress={() => Linking.openURL("tel:112")}>
          <Text style={styles.emergencyBannerText}>
            EMERGENCY IN INDIA? TAP TO CALL 112 OR 108 IMMEDIATELY
          </Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.title}>MEDGUIDE Dashboard</Text>
          <Text style={styles.subtitle}>
            Safe health navigation (NOT a diagnostic app). Rule-based safety checks run first.
          </Text>
        </View>

        <TouchableOpacity style={styles.btnDanger} onPress={() => navigation.navigate("SOS")}>
          <Text style={styles.btnText}>SOS EMERGENCY HELP</Text>
        </TouchableOpacity>

        {navButtons.map((item) => (
          <TouchableOpacity
            key={item.screen}
            style={styles.card}
            onPress={() => navigation.navigate(item.screen)}
          >
            <Text style={{ fontWeight: "700", fontSize: 16 }}>{item.label} →</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
