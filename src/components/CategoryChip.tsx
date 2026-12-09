import { Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { CategoryIcon } from "../lib/api/schemas";
import { categoryIconName } from "../lib/categoryIcons";

/** `icon`: omit for a chip without icon (e.g. "All"); null shows the default icon. */
export function CategoryChip({ label, color, icon, active, onPress }: { label: string; color: string; icon?: CategoryIcon | null; active: boolean; onPress: () => void }) {
    return (
        <TouchableOpacity
            onPress={onPress}
            className="flex-row items-center gap-1.5 self-start rounded-lg border px-2.5 py-1.5"
            style={{
                backgroundColor: active ? `${color}33` : "transparent",
                borderColor: active ? color : "#2e2722",
            }}>
            {icon !== undefined ? <Ionicons name={categoryIconName(icon)} size={13} color={active ? color : "#857f7a"} /> : null}
            <Text className="text-xs" style={{ color: active ? color : "#857f7a" }}>
                {label}
            </Text>
        </TouchableOpacity>
    );
}
