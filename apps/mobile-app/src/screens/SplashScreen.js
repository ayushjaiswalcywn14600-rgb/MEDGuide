import React, { useState } from "react";
import { SafeAreaView, Text, TouchableOpacity, View } from "react-native";
import { COLORS, styles } from "../theme";

export default function SplashScreen({ navigation }) {
  const [language, setLanguage] = useState("en");

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.container, { flex: 1, justifyContent: "center" }]}>
        <View style={styles.card}>
          <Text style={[styles.title, { color: COLORS.primary, fontSize: 28 }]}>MEDGUIDE</Text>
          <Text style={styles.subtitle}>
            India Health Navigation &amp; Care Access Platform (Not a diagnostic app)
          </Text>

          <Text style={{ marginTop: 16, fontWeight: "600" }}>Select Preferred Language:</Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
            <TouchableOpacity
              style={[styles.btn, { flex: 1, opacity: language === "en" ? 1 : 0.6 }]}
              onPress={() => setLanguage("en")}
            >
              <Text style={styles.btnText}>English</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, { flex: 1, opacity: language === "hi" ? 1 : 0.6 }]}
              onPress={() => setLanguage("hi")}
            >
              <Text style={styles.btnText}>हिन्दी</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.btn, { marginTop: 20 }]}
            onPress={() => navigation.navigate("Login", { language })}
          >
            <Text style={styles.btnText}>Continue</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnDanger, { marginTop: 10 }]}
            onPress={() => navigation.navigate("SOS")}
          >
            <Text style={styles.btnText}>Emergency SOS (112 / 108)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
