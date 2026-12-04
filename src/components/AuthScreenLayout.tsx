import { Image, ScrollView, TouchableOpacity, View, type ViewProps } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../lib/theme";

type AuthScreenLayoutProps = ViewProps & {
    /** Shows a back arrow: to the previous screen, or to Welcome when there's none. */
    showBack?: boolean;
};

export function AuthScreenLayout({ children, showBack, ...rest }: AuthScreenLayoutProps) {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    return (
        <KeyboardAvoidingView behavior="padding" className="flex-1 bg-screen">
            {showBack ? (
                <TouchableOpacity
                    onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Back"
                    className="absolute left-4 z-10"
                    style={{ top: insets.top + 12 }}
                >
                    <Ionicons name="arrow-back" size={24} color={colors.textMuted} />
                </TouchableOpacity>
            ) : null}
            <ScrollView contentContainerClassName="flex-grow items-center justify-center px-6" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
                <View className="w-full items-center" {...rest}>
                    <Image source={require("../../assets/everly-logo.png")} className="mb-12 h-20" resizeMode="contain" />
                    {children}
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
