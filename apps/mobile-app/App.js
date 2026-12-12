/**
 * MEDGUIDE mobile app entry point (React Native).
 */
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import SplashScreen from "./src/screens/SplashScreen";
import LoginScreen from "./src/screens/LoginScreen";
import ConsentScreen from "./src/screens/ConsentScreen";
import HomeScreen from "./src/screens/HomeScreen";
import DescribeProblemScreen from "./src/screens/DescribeProblemScreen";
import CommonProblemsHubScreen from "./src/screens/CommonProblemsHubScreen";
import GuidedQuestionnaireScreen from "./src/screens/GuidedQuestionnaireScreen";
import TriageResultScreen from "./src/screens/TriageResultScreen";
import FindDoctorScreen from "./src/screens/FindDoctorScreen";
import DoctorProfileScreen from "./src/screens/DoctorProfileScreen";
import VideoConsultationScreen from "./src/screens/VideoConsultationScreen";
import PharmacyScreen from "./src/screens/PharmacyScreen";
import HealthRecordsScreen from "./src/screens/HealthRecordsScreen";
import DailyTrackerScreen from "./src/screens/DailyTrackerScreen";
import SOSScreen from "./src/screens/SOSScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import TestimonialsScreen from "./src/screens/TestimonialsScreen";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Splash">
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: "Sign In" }} />
        <Stack.Screen
          name="Consent"
          component={ConsentScreen}
          options={{ title: "DPDP Consent" }}
        />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: "MEDGUIDE" }} />
        <Stack.Screen
          name="DescribeProblem"
          component={DescribeProblemScreen}
          options={{ title: "Describe Problem" }}
        />
        <Stack.Screen
          name="CommonProblemsHub"
          component={CommonProblemsHubScreen}
          options={{ title: "Common Problems" }}
        />
        <Stack.Screen
          name="GuidedQuestionnaire"
          component={GuidedQuestionnaireScreen}
          options={{ title: "Symptom Check" }}
        />
        <Stack.Screen
          name="TriageResult"
          component={TriageResultScreen}
          options={{ title: "Care Guidance" }}
        />
        <Stack.Screen
          name="FindDoctor"
          component={FindDoctorScreen}
          options={{ title: "Find Doctors" }}
        />
        <Stack.Screen
          name="DoctorProfile"
          component={DoctorProfileScreen}
          options={{ title: "Doctor Profile" }}
        />
        <Stack.Screen
          name="VideoConsultation"
          component={VideoConsultationScreen}
          options={{ title: "Video Consult" }}
        />
        <Stack.Screen
          name="Pharmacy"
          component={PharmacyScreen}
          options={{ title: "Pharmacy & Generics" }}
        />
        <Stack.Screen
          name="HealthRecords"
          component={HealthRecordsScreen}
          options={{ title: "Health Records" }}
        />
        <Stack.Screen
          name="DailyTracker"
          component={DailyTrackerScreen}
          options={{ title: "Daily Tracker" }}
        />
        <Stack.Screen name="SOS" component={SOSScreen} options={{ title: "Emergency SOS" }} />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ title: "Profile & Privacy" }}
        />
        <Stack.Screen
          name="Testimonials"
          component={TestimonialsScreen}
          options={{ title: "FAQ & Privacy" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
