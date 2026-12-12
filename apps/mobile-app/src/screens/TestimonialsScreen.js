import React from "react";
import { SafeAreaView, ScrollView, Text, View } from "react-native";
import { styles } from "../theme";

export default function TestimonialsScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>About, FAQ &amp; Privacy (DPDP 2023)</Text>
          <Text style={styles.subtitle}>
            MEDGUIDE is a health-navigation platform and is NOT a medical diagnostic tool. Verified
            patient reviews are moderated prior to publication. Your health data is encrypted and
            governed by revocable DPDP Act 2023 consent.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
