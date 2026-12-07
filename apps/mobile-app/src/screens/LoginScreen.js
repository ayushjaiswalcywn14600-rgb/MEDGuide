import React, { useState } from "react";
import { Alert, SafeAreaView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { apiRequest, setSession } from "../api/client";
import { styles } from "../theme";

export default function LoginScreen({ navigation }) {
  const [phone, setPhone] = useState("+91");
  const [otp, setOtp] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);

  async function requestOtp() {
    try {
      const res = await apiRequest("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setOtpRequested(true);
      if (res.devOtp) {
        Alert.alert("Dev OTP", `Use OTP: ${res.devOtp}`);
      }
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }

  async function verifyOtp() {
    try {
      const res = await apiRequest("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, otp }),
      });
      setSession({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      navigation.replace(res.isNewUser ? "Consent" : "Home");
    } catch (err) {
      Alert.alert("Verification Failed", err.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Mobile OTP Sign-In</Text>
          <Text style={styles.subtitle}>Enter your 10-digit Indian mobile number</Text>
          <TextInput
            style={[styles.input, { marginTop: 12 }]}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+919876543210"
          />
          {!otpRequested ? (
            <TouchableOpacity style={[styles.btn, { marginTop: 12 }]} onPress={requestOtp}>
              <Text style={styles.btnText}>Send OTP</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TextInput
                style={[styles.input, { marginTop: 12 }]}
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                placeholder="6-digit OTP"
              />
              <TouchableOpacity style={[styles.btn, { marginTop: 12 }]} onPress={verifyOtp}>
                <Text style={styles.btnText}>Verify OTP</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
