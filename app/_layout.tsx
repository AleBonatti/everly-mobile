import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Image, Text, TouchableOpacity, View } from "react-native";
import "../global.css";
import { AuthProvider, useAuth } from "../src/lib/auth/AuthContext";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { colors } from "../src/lib/theme";

const queryClient = new QueryClient();

function RootNavigation() {
    const { user, isLoading, startupError, retrySession } = useAuth();
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) return;

        const inAuthGroup = segments[0] === "(auth)";

        if (!user && !inAuthGroup) {
            router.replace("/welcome");
        } else if (user && inAuthGroup) {
            router.replace("/");
        }
    }, [user, isLoading, segments, router]);

    // Same icon and background as the native splash screen, so startup looks continuous.
    if (isLoading) {
        return (
            <View className="flex-1 items-center justify-center gap-8 bg-screen">
                <Image source={require("../assets/icon.png")} style={{ width: 200, height: 200 }} />
                <ActivityIndicator color={colors.accent} />
            </View>
        );
    }

    if (startupError) {
        return (
            <View className="flex-1 items-center justify-center gap-2 bg-screen px-8">
                <Text className="text-lg text-emphasis">Can&apos;t reach Everly</Text>
                <Text className="text-center text-sm text-muted">Check your connection and try again.</Text>
                <TouchableOpacity onPress={retrySession} className="mt-4 h-10 items-center justify-center rounded-full bg-accent px-6" accessibilityRole="button">
                    <Text className="text-[15px] font-bold text-screen">Try again</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.screen } }} />;
}

export default function RootLayout() {
    return (
        <KeyboardProvider>
            <QueryClientProvider client={queryClient}>
                <AuthProvider>
                    <RootNavigation />
                </AuthProvider>
            </QueryClientProvider>
        </KeyboardProvider>
    );
}
