import { StyleSheet } from "react-native";

export const COLORS = {
  bg: "#F5F7FA",
  surface: "#FFFFFF",
  primary: "#0F766E",
  danger: "#DC2626",
  warning: "#D97706",
  success: "#16A34A",
  text: "#0F172A",
  muted: "#475569",
  border: "#E2E8F0",
};

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 16, gap: 12 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 22, fontWeight: "700", color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.muted, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    padding: 10,
    backgroundColor: "#FFFFFF",
    fontSize: 15,
  },
  btn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  btnDanger: {
    backgroundColor: COLORS.danger,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  btnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  emergencyBanner: {
    backgroundColor: "#991B1B",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  emergencyBannerText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
});
