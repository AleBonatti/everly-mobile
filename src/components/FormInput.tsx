import { TextInput, type TextInputProps } from "react-native";
import { colors } from "../lib/theme";

export function FormInput(props: TextInputProps) {
    // Spellcheck, autocorrect and auto-capitalization off by default; a field can still opt back in via props.
    return <TextInput spellCheck={false} autoCorrect={false} autoCapitalize="none" placeholderTextColor={colors.textMuted} className="w-full rounded-lg border border-border bg-elevated px-3.5 py-3.5 text-[15px] text-primary" {...props} />;
}
