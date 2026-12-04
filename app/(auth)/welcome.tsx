import { Image, ScrollView, Text, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { colors } from "../../src/lib/theme";

const FEATURES = [
    { icon: "bookmark-outline", title: "Save it", text: "Anything worth doing, right when you think of it." },
    { icon: "pricetags-outline", title: "Sort it", text: "By category and importance." },
    { icon: "map-outline", title: "Map it", text: "Pin places so you can find them again." },
] as const;

// Landing screen for logged-out users (see the redirect in app/_layout.tsx). Copy adapted from the web intro page.
export default function WelcomeScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    return (
        <ScrollView className="flex-1 bg-screen" contentContainerClassName="flex-grow justify-center gap-10 px-6" contentContainerStyle={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }}>
            <View className="items-center gap-2.5">
                <Image source={require("../../assets/everly-logo.png")} className="h-20" resizeMode="contain" />
                <Image source={require("../../assets/everly-logo-claim.png")} className="h-7" resizeMode="contain" />
            </View>

            <View className="gap-3">
                <Text className="text-[15px] leading-6 text-secondary">
                    How many times have you talked about a <Text className="font-bold text-emphasis">movie you wanted to watch</Text>, walked past a{" "}
                    <Text className="font-bold text-emphasis">new restaurant you meant to try</Text>, or thought about <Text className="font-bold text-emphasis">a place you&apos;d love to visit</Text>, only to forget about it a week later?
                </Text>
                <Text className="text-[15px] leading-6 text-secondary">Everly helps you hold onto those little &quot;I should do that&quot; moments, so they don&apos;t get lost.</Text>
            </View>

            <View className="gap-4">
                {FEATURES.map((feature) => (
                    <View key={feature.title} className="flex-row items-center gap-3.5">
                        <View className="h-10 w-10 items-center justify-center rounded-full bg-elevated">
                            <Ionicons name={feature.icon} size={20} color={colors.accent} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-[15px] font-semibold text-emphasis">{feature.title}</Text>
                            <Text className="text-[13px] text-muted">{feature.text}</Text>
                        </View>
                    </View>
                ))}
            </View>

            <View className="gap-4">
                <PrimaryButton label="Create account" onPress={() => router.push("/register")} />
                <View className="flex-row justify-center">
                    <Text className="font-semibold text-secondary">Already have an account? </Text>
                    <Link href="/(auth)/login">
                        <Text className="font-semibold text-accent">Log in</Text>
                    </Link>
                </View>
            </View>
        </ScrollView>
    );
}
