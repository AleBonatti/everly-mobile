import type { ComponentProps } from "react";
import type { Ionicons } from "@expo/vector-icons";
import type { CategoryIcon } from "./api/schemas";

type IoniconName = ComponentProps<typeof Ionicons>["name"];

// Same Ionicons as the web app (apps/web/src/components/CategoryIconGlyph.tsx in ../everly).
const ICONS: Record<CategoryIcon, IoniconName> = {
    sport: "football-outline",
    food: "restaurant-outline",
    landscape: "image-outline",
    camera: "camera-outline",
    car: "car-outline",
    sun: "sunny-outline",
    star: "star-outline",
    instagram: "logo-instagram",
    world: "globe-outline",
    calendar: "calendar-outline",
    music: "musical-notes-outline",
    film: "film-outline",
    travel: "airplane-outline",
    book: "book-outline",
};

/** Ionicons name for a category icon; no icon (null) gives the default catch-all one. */
export function categoryIconName(icon: CategoryIcon | null | undefined): IoniconName {
    return icon ? ICONS[icon] : "pricetag-outline";
}
