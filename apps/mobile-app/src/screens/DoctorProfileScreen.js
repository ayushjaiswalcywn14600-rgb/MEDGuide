import React from "react";
import { Alert, SafeAreaView, Text, TouchableOpacity, View } from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

export default function DoctorProfileScreen({ route, navigation }) {
  const doctor = (route.params && route.params.doctor) || {
    id: "",
    full_name: "Verified Doctor",
    specialty: "General Physician",
    clinic_id: "",
  };

  async function bookNow() {
    try {
      const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      const res = await apiRequest("/api/appointments/book", {
        method: "POST",
        body: JSON.stringify({
          doctorId: doctor.id,
          clinicId: doctor.clinic_id,
          scheduledAt: tomorrow,
          mode: "video",
        }),
      });
      Alert.alert("Booked", "Appointment confirmed.");
      navigation.navigate("VideoConsultation", {
        appointmentId: res.appointment ? res.appointment.id : "",
      });
    } catch (err) {
      Alert.alert("Booking Failed", err.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>{doctor.full_name}</Text>
          <Text style={styles.subtitle}>{doctor.specialty}</Text>
          <TouchableOpacity style={[styles.btn, { marginTop: 16 }]} onPress={bookNow}>
            <Text style={styles.btnText}>Book Video Consultation</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
