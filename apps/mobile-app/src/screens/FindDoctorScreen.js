import React, { useEffect, useState } from "react";
import { SafeAreaView, ScrollView, Text, TouchableOpacity } from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

export default function FindDoctorScreen({ navigation }) {
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    apiRequest("/api/directory/doctors")
      .then((res) => setDoctors(res.doctors || []))
      .catch(() => {});
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Verified Doctors &amp; Clinics</Text>
        {doctors.map((doc) => (
          <TouchableOpacity
            key={doc.id}
            style={styles.card}
            onPress={() => navigation.navigate("DoctorProfile", { doctor: doc })}
          >
            <Text style={{ fontWeight: "700", fontSize: 16 }}>{doc.full_name}</Text>
            <Text style={styles.subtitle}>
              {doc.specialty} • {doc.clinic_name} ({doc.city})
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
