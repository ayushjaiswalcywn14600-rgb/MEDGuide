import React, { useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { apiRequest } from "../api/client";
import { styles } from "../theme";

export default function PharmacyScreen() {
  const [query, setQuery] = useState("paracetamol");
  const [results, setResults] = useState([]);

  async function search() {
    try {
      const res = await apiRequest(`/api/pharmacy/search?query=${encodeURIComponent(query)}`);
      setResults(res.results || []);
    } catch (err) {
      Alert.alert("Search Failed", err.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Pharmacy &amp; Generic Finder</Text>
          <Text style={styles.subtitle}>
            Always ask a pharmacist or doctor before substituting medicines.
          </Text>
          <TextInput
            style={[styles.input, { marginTop: 10 }]}
            value={query}
            onChangeText={setQuery}
            placeholder="Search brand or salt"
          />
          <TouchableOpacity style={[styles.btn, { marginTop: 10 }]} onPress={search}>
            <Text style={styles.btnText}>Search</Text>
          </TouchableOpacity>
        </View>

        {results.map((item, idx) => (
          <View key={`${item.id}-${idx}`} style={styles.card}>
            <Text style={{ fontWeight: "700" }}>{item.brand_name}</Text>
            <Text style={styles.subtitle}>
              {item.composition} ({item.strength}) {item.price ? `• ₹${item.price}` : ""}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
