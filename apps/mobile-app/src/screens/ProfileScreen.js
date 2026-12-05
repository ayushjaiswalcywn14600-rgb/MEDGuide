import React, { useEffect, useState } from "react";
import { Alert, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { apiRequest, clearSession } from "../api/client";
import { styles } from "../theme";

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    apiRequest("/api/users/profile")
      .then((res) => setProfile(res.user || res))
      .catch(() => {});
  }, []);

  async function logout() {
    clearSession();
    navigation.replace("Login");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Profile &amp; DPDP Privacy</Text>
          <Text style={styles.subtitle}>
            Name: {(profile && profile.full_name) || "User"} | Phone:{" "}
            {(profile && profile.phone) || "Signed out"}
          </Text>
          <TouchableOpacity
            style={[styles.btn, { marginTop: 12 }]}
            onPress={() => navigation.navigate("Consent")}
          >
            <Text style={styles.btnText}>Manage Consents</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnDanger, { marginTop: 10 }]}
            onPress={() => {
              Alert.alert("Logged out");
              logout();
            }}
          >
            <Text style={styles.btnText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
