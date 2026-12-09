import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { CategoryIcon } from "../lib/api/schemas";
import { categoryIconName } from "../lib/categoryIcons";
import { colors } from "../lib/theme";

/** Category colour at ~20% opacity, used as the background of cards without a picture. */
export function categoryBgTint(color: string): string {
    return color ? `${color}33` : "transparent";
}

type CategoryLabelProps = {
    icon: CategoryIcon | null | undefined;
    color: string | undefined;
    variant: "list" | "grid";
};

/** Small dark badge with the category icon, laid over the top-left corner of a card's picture. */
export function CategoryLabel({ icon, color, variant }: CategoryLabelProps) {
    const isGrid = variant === "grid";
    return (
        <View className={`absolute rounded-full bg-black/70 ${isGrid ? "left-1.5 top-1.5 p-1.5" : "left-1 top-1 p-1"}`}>
            <Ionicons name={categoryIconName(icon)} size={isGrid ? 16 : 14} color={color ?? colors.textMuted} />
        </View>
    );
}
