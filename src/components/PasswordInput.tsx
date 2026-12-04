import { useState } from "react";
import { TouchableOpacity, View, type TextInputProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FormInput } from "./FormInput";
import { colors } from "../lib/theme";

/** A FormInput for passwords, with an eye button to show or hide what's typed. Starts hidden. */
export function PasswordInput(props: Omit<TextInputProps, "secureTextEntry">) {
    const [isVisible, setIsVisible] = useState(false);

    return (
        <View className="w-full justify-center">
            <FormInput autoCapitalize="none" {...props} secureTextEntry={!isVisible} style={{ paddingRight: 48 }} />
            <TouchableOpacity
                onPress={() => setIsVisible((current) => !current)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={isVisible ? "Hide password" : "Show password"}
                className="absolute right-3.5"
            >
                <Ionicons name={isVisible ? "eye-off-outline" : "eye-outline"} size={20} color={colors.textMuted} />
            </TouchableOpacity>
        </View>
    );
}
