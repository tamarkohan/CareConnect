import * as React from "react";
import { NavigationContainer, DefaultTheme, DarkTheme, useNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { View, ActivityIndicator, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { AppProvider, useApp } from "./src/AppContext";
import LoginScreen from "./src/screens/LoginScreen";
import HomeDashboard from "./src/screens/HomeDashboard";
import TranslatorScreen from "./src/screens/TranslatorScreen";
import AssistantScreen from "./src/screens/AssistantScreen";
import CommunityScreen from "./src/screens/CommunityScreen";
import TasksScreen from "./src/screens/TasksScreen";
import JournalScreen from "./src/screens/JournalScreen";
import InfoScreen from "./src/screens/InfoScreen";
import RemittanceScreen from "./src/screens/RemittanceScreen";
import PayslipsScreen from "./src/screens/PayslipsScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import WelcomeGuide from "./src/components/WelcomeGuide";
import { tc } from "./src/theme";
import { startUsage, stopUsage, setUsageLang, trackPage, noteInput } from "./src/usage";

const Stack = createNativeStackNavigator();

function Screens() {
  const { ready, user, dark, lang } = useApp();
  const navRef = useNavigationContainerRef();

  // Usage (time in the app, pages viewed) is measured while someone is signed in (src/usage.ts).
  React.useEffect(() => {
    if (!user) return;
    startUsage(lang);
    return () => stopUsage();
  }, [user?.id]);
  React.useEffect(() => setUsageLang(lang), [lang]);
  const onPageChange = React.useCallback(() => {
    const route: any = navRef.getCurrentRoute();
    if (!route || route.name === "Login") return;
    // Info pages by their id ("Info:scams"), the others by name.
    const info = route.name === "Info" && typeof route.params?.page === "string" && /^[a-z0-9-]+$/.test(route.params.page);
    trackPage(info ? `Info:${route.params.page}` : route.name);
  }, [navRef]);

  // What's behind the app follows the look too: on the phone the window (seen for a moment
  // when a page opens), on the web the browser page (seen when scrolling past the end).
  React.useEffect(() => {
    if (Platform.OS !== "web") {
      SystemUI.setBackgroundColorAsync(tc("#f3faff")).catch(() => { });
      return;
    }
    if (typeof document === "undefined") return;
    document.body.style.backgroundColor = tc("#f3faff");
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [dark]);

  // Wait for the saved session so a signed-in user goes straight to Home.
  // Without an account only the login screen exists: there is no guest mode.
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: tc("#f3faff") }}>
        <ActivityIndicator color={tc("#005dac")} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navRef} onReady={onPageChange} onStateChange={onPageChange} theme={{ ...(dark ? DarkTheme : DefaultTheme), colors: { ...(dark ? DarkTheme : DefaultTheme).colors, background: tc("#f3faff") } }}>
      {/* The phone's clock and battery: light on the dark look, dark on the light one. */}
      <StatusBar style={dark ? "light" : "dark"} />
      {/* Any touch means the app is in use (on the web, src/usage.ts listens to the page itself). */}
      <View style={{ flex: 1 }} onTouchStart={Platform.OS === "web" ? undefined : noteInput}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {user ? (
            <>
              <Stack.Screen name="Home" component={HomeDashboard} />
              <Stack.Screen name="Translator" component={TranslatorScreen} />
              <Stack.Screen name="Assistant" component={AssistantScreen} />
              <Stack.Screen name="Community" component={CommunityScreen} />
              {/* Personal: Tasks and Journal, switched like tabs (no slide between them) */}
              <Stack.Screen name="Tasks" component={TasksScreen} options={{ animation: "none" }} />
              <Stack.Screen name="Journal" component={JournalScreen} options={{ animation: "none" }} />
              <Stack.Screen name="Info" component={InfoScreen} />
              <Stack.Screen name="Remittance" component={RemittanceScreen} />
              <Stack.Screen name="Payslips" component={PayslipsScreen} />
              <Stack.Screen name="Profile" component={ProfileScreen} />
              <Stack.Screen name="Settings" component={SettingsScreen} />
            </>
          ) : (
            <Stack.Screen name="Login" component={LoginScreen} />
          )}
        </Stack.Navigator>
      </View>
      {/* Short guide to the bottom-nav buttons, shown after an account's first sign-in. */}
      <WelcomeGuide />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Screens />
      </AppProvider>
    </SafeAreaProvider>
  );
}
