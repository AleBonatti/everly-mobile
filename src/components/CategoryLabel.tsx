import { Text, View } from "react-native";

// Lighter text shades of the category palette, readable on the label's dark background.
// Written out in full because NativeWind only picks up class names it can see in the source.
const CATEGORY_COLOR_TEXT: Record<string, string> = {
    "#ef4444": "text-red-400",
    "#f97316": "text-orange-400",
    "#f59e0b": "text-amber-400",
    "#22c55e": "text-green-400",
    "#14b8a6": "text-teal-400",
    "#3b82f6": "text-blue-400",
    "#a855f7": "text-purple-400",
    "#ec4899": "text-pink-400",
};

export function categoryTextClass(color: string): string {
    return CATEGORY_COLOR_TEXT[color] ?? "text-neutral-400";
}

/** Category colour at ~20% opacity, used as the background of cards without a picture. */
export function categoryBgTint(color: string): string {
    return color ? `${color}33` : "transparent";
}

type CategoryLabelProps = {
    name: string | undefined;
    color: string | undefined;
    variant: "list" | "grid";
};

/** Dark chip with the category name, laid over the bottom of a card's picture or placeholder. */
export function CategoryLabel({ name, color, variant }: CategoryLabelProps) {
    const isGrid = variant === "grid";
    return (
        <View className={`absolute rounded bg-black/70 py-1 ${isGrid ? "bottom-1.5 left-1.5 right-1.5" : "bottom-1 left-1 right-1"}`}>
            <Text numberOfLines={1} className={`text-center text-xs ${isGrid ? "font-semibold uppercase tracking-wide" : "lowercase"} ${categoryTextClass(color ?? "")}`}>
                {name ?? "Uncategorized"}
            </Text>
        </View>
    );
}
