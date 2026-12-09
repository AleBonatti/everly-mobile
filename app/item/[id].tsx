import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ActivityIndicator, Alert, Image, Keyboard, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { z } from "zod";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { fetchCategories } from "../../src/lib/api/categories";
import { reverseGeocode, searchPlaces, type GeocodeResult } from "../../src/lib/api/geocoding";
import { createItem, deleteItem, updateItem, uploadItemImage } from "../../src/lib/api/items";
import { FormInput } from "../../src/components/FormInput";
import { CategoryChip } from "../../src/components/CategoryChip";
import { colors } from "../../src/lib/theme";
import type { Item, PaginatedItems } from "../../src/lib/api/schemas";
import { withMinDelay } from "../../src/lib/withMinDelay";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const formSchema = z.object({
    title: z.string().min(1, "Title is required").max(100),
    description: z.string().max(280).optional(),
    categoryId: z.string().min(1, "Pick a category"),
    importance: z.number().int().min(1).max(5),
    address: z.string().max(500).optional(),
});

type FormValues = z.infer<typeof formSchema>;

function findCachedItem(queryClient: ReturnType<typeof useQueryClient>, itemId: string): Item | undefined {
    const queries = queryClient.getQueriesData<PaginatedItems>({ queryKey: ["items"] });
    for (const [, data] of queries) {
        const found = data?.items.find((item) => item.id === itemId);
        if (found) return found;
    }
    return undefined;
}

export default function ItemEditScreen() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const insets = useSafeAreaInsets();
    const { id } = useLocalSearchParams<{ id: string }>();
    const isEditing = id !== "new";

    const existingItem = isEditing ? findCachedItem(queryClient, id) : undefined;

    const [pickedImage, setPickedImage] = useState<{ uri: string; mimeType: string | null } | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const [pin, setPin] = useState<{ latitude: number; longitude: number } | null>(existingItem?.latitude != null && existingItem?.longitude != null ? { latitude: existingItem.latitude, longitude: existingItem.longitude } : null);
    const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    // The address text the pin belongs to: Save only trusts the pin while the field still shows this text.
    const [pinLabel, setPinLabel] = useState(existingItem?.locationLabel ?? "");
    const [placeResults, setPlaceResults] = useState<GeocodeResult[]>([]);
    const [isSearchingPlace, setIsSearchingPlace] = useState(false);
    const [placeMessage, setPlaceMessage] = useState("");
    const lastPlaceSearch = useRef((existingItem?.locationLabel ?? "").trim());
    const scrollRef = useRef<ScrollView>(null);

    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
    });

    const {
        control,
        handleSubmit,
        setValue,
        getValues,
        formState: { errors },
    } = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: existingItem?.title ?? "",
            description: existingItem?.description ?? "",
            categoryId: existingItem?.categoryId ?? "",
            importance: existingItem?.importance ?? 3,
            address: existingItem?.locationLabel ?? "",
        },
    });

    useEffect(() => {
        if (!isEditing && categoriesQuery.data && categoriesQuery.data[0]) {
            setValue("categoryId", categoriesQuery.data[0].id);
        }
    }, [isEditing, categoriesQuery.data, setValue]);

    useEffect(() => {
        if (pin) return;

        (async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") return;

            try {
                const position = await Location.getCurrentPositionAsync({});
                setCurrentLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
            } catch {
                // Ignore — fall back to the generic wide view.
            }
        })();
    }, [pin]);

    async function pickImage() {
        Alert.alert("Add photo", "Choose a source", [
            { text: "Camera", onPress: () => launchPicker("camera") },
            { text: "Photo Library", onPress: () => launchPicker("library") },
            { text: "Cancel", style: "cancel" },
        ]);
    }

    async function launchPicker(source: "camera" | "library") {
        const permission = source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            Alert.alert("Permission needed", "Please allow access to continue.");
            return;
        }

        const result = source === "camera" ? await ImagePicker.launchCameraAsync({ quality: 0.7 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });

        if (!result.canceled && result.assets[0]) {
            const context = ImageManipulator.manipulate(result.assets[0].uri);
            const renderedImage = await context.renderAsync();
            const manipulated = await renderedImage.saveAsync({
                format: SaveFormat.JPEG,
                compress: 0.8,
            });
            setPickedImage({ uri: manipulated.uri, mimeType: "image/jpeg" });
        }
    }

    function placePin(place: { latitude: number; longitude: number }, label: string) {
        setPin({ latitude: place.latitude, longitude: place.longitude });
        setPinLabel(label);
        setPlaceResults([]);
        setPlaceMessage("");
        // Give the map a moment to move, then bring it into view.
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
    }

    /** Searches the typed address. `onlyIfChanged` (used when leaving the field) skips text that was already searched. */
    async function searchPlace(query: string, onlyIfChanged = false) {
        const trimmed = query.trim();
        if (!trimmed || (onlyIfChanged && trimmed === lastPlaceSearch.current)) return;
        lastPlaceSearch.current = trimmed;

        Keyboard.dismiss();
        setIsSearchingPlace(true);
        setPlaceResults([]);
        setPlaceMessage("");
        try {
            const results = await searchPlaces(trimmed);
            if (results.length === 0) {
                setPlaceMessage("No place found. Try another search, or tap the map to drop a pin.");
            } else if (results.length === 1) {
                placePin(results[0]!, query);
            } else {
                setPlaceResults(results);
            }
        } catch {
            lastPlaceSearch.current = "";
            setPlaceMessage("Couldn't search right now. Check your connection.");
        } finally {
            setIsSearchingPlace(false);
        }
    }

    function clearLocation() {
        setValue("address", "");
        setPin(null);
        setPinLabel("");
        setPlaceResults([]);
        setPlaceMessage("");
        lastPlaceSearch.current = "";
    }

    function pickPlace(place: GeocodeResult) {
        setValue("address", place.label);
        lastPlaceSearch.current = place.label.trim();
        placePin(place, place.label);
    }

    async function onSubmit(values: FormValues) {
        setIsSaving(true);
        try {
            await withMinDelay(
                (async () => {
                    // null (not undefined) so an emptied field clears the saved location on update.
                    let latitude: number | null = null;
                    let longitude: number | null = null;
                    let locationLabel: string | null = null;

                    const address = values.address && values.address.trim() ? values.address : null;

                    if (pin && (values.address ?? "") === pinLabel) {
                        // The pin still matches the text in the field.
                        latitude = pin.latitude;
                        longitude = pin.longitude;
                        locationLabel = address;
                    } else if (address) {
                        // Text typed but never searched: look it up now. If nothing is found (or the search fails),
                        // keep the text as a label without coordinates rather than dropping it.
                        locationLabel = address;
                        try {
                            const [first] = await searchPlaces(address);
                            if (first) {
                                latitude = first.latitude;
                                longitude = first.longitude;
                            }
                        } catch {
                            // Saved without coordinates.
                        }
                    }

                    const payload = {
                        title: values.title,
                        description: values.description || null,
                        categoryId: values.categoryId,
                        importance: values.importance,
                        latitude,
                        longitude,
                        locationLabel,
                    };

                    const savedItem = isEditing ? await updateItem(id, payload) : await createItem(payload);

                    if (pickedImage) {
                        await uploadItemImage(savedItem.id, pickedImage.uri, pickedImage.mimeType);
                    }
                })(),
            );

            router.back();
            await queryClient.invalidateQueries({ queryKey: ["items"] });
        } catch (err) {
            console.error("Save item error:", err);
            Alert.alert("Could not save", "Something went wrong. Please try again.");
        } finally {
            setIsSaving(false);
        }
    }

    function confirmDelete() {
        Alert.alert("Delete item", `Delete "${existingItem?.title ?? "this item"}"? This can't be undone.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: onDelete },
        ]);
    }

    async function onDelete() {
        setIsDeleting(true);
        try {
            await withMinDelay(deleteItem(id));
            router.back();
            await queryClient.invalidateQueries({ queryKey: ["items"] });
        } catch (err) {
            console.error("Delete item error:", err);
            Alert.alert("Could not delete", "Something went wrong. Please try again.");
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <KeyboardAvoidingView behavior="padding" className="flex-1 bg-screen pt-16">
            <View className="flex-row items-center justify-between px-4 pb-4">
                <TouchableOpacity onPress={() => router.back()}>
                    <Text className="text-lg text-secondary">Cancel</Text>
                </TouchableOpacity>
                <Text className="text-xl font-bold text-emphasis">{isEditing ? "Edit item" : "Add item"}</Text>
                <TouchableOpacity onPress={handleSubmit(onSubmit)} disabled={isSaving || isDeleting} className={`h-9 min-w-[72px] items-center justify-center rounded-full bg-accent px-4 ${isSaving || isDeleting ? "opacity-60" : ""}`}>
                    {isSaving ? <ActivityIndicator size="small" color={colors.screen} /> : <Text className="text-[15px] font-bold text-screen">Save</Text>}
                </TouchableOpacity>
            </View>

            <ScrollView ref={scrollRef} className="flex-1 px-4" contentContainerClassName="gap-4" contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
                <TouchableOpacity onPress={pickImage} className="aspect-[2/1] items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-elevated">
                    {pickedImage ? <Image source={{ uri: pickedImage.uri }} className="h-full w-full" /> : existingItem?.imageUrl ? <Image source={{ uri: existingItem.imageUrl }} className="h-full w-full" /> : <Text className="text-xs text-muted">TAP TO ADD PHOTO</Text>}
                </TouchableOpacity>

                <View className="gap-1.5">
                    <Text className="text-[13px] font-semibold text-muted">Title</Text>
                    <Controller control={control} name="title" render={({ field: { value, onChange } }) => <FormInput value={value} onChangeText={onChange} placeholder="e.g. Try the tasting menu at Lumen" maxLength={100} autoCapitalize="sentences" />} />
                    {errors.title ? <Text className="text-xs text-red-400">{errors.title.message}</Text> : null}
                </View>

                <View className="gap-1.5">
                    <Text className="text-[13px] font-semibold text-muted">Description</Text>
                    <Controller
                        control={control}
                        name="description"
                        render={({ field: { value, onChange } }) => {
                            const length = value?.length ?? 0;
                            const isNearLimit = length >= 280 - 20;
                            return (
                                <>
                                    {/* Fixed ~3-line height: the form doesn't grow while typing; longer text scrolls inside. */}
                                    <FormInput value={value} onChangeText={onChange} placeholder="Why is this worth doing?" multiline maxLength={280} textAlignVertical="top" style={{ height: 88 }} />
                                    <Text className={`self-end text-[11px] ${isNearLimit ? "text-accent" : "text-muted"}`}>
                                        {length}/{280}
                                    </Text>
                                </>
                            );
                        }}
                    />
                    {errors.description ? <Text className="text-xs text-red-400">{errors.description.message}</Text> : null}
                </View>

                <View className="gap-2">
                    <Text className="text-[13px] font-semibold text-muted">Category</Text>
                    <Controller
                        control={control}
                        name="categoryId"
                        render={({ field: { value, onChange } }) => (
                            <View className="flex-row flex-wrap gap-1.5">
                                {(categoriesQuery.data ?? []).map((category) => (
                                    <CategoryChip key={category.id} label={category.name} color={category.color} icon={category.icon} active={value === category.id} onPress={() => onChange(category.id)} />
                                ))}
                            </View>
                        )}
                    />
                    {errors.categoryId ? <Text className="text-xs text-red-400">{errors.categoryId.message}</Text> : null}
                </View>

                <View className="gap-2">
                    <Text className="text-[13px] font-semibold text-muted">Importance</Text>
                    <Controller
                        control={control}
                        name="importance"
                        render={({ field: { value, onChange } }) => (
                            <View className="-ml-1.5 flex-row">
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <TouchableOpacity key={n} onPress={() => onChange(n)} className="h-11 w-11 items-center justify-center" accessibilityRole="button" accessibilityLabel={`Importance ${n} of 5`} accessibilityState={{ selected: n === value }}>
                                        <Ionicons name={n <= value ? "star" : "star-outline"} size={30} color={n <= value ? colors.accent : colors.textMuted} />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    />
                </View>

                <View className="gap-1.5">
                    <Text className="text-[13px] font-semibold text-muted">Location (optional)</Text>
                    <Controller
                        control={control}
                        name="address"
                        render={({ field: { value, onChange, onBlur } }) => (
                            <View className="w-full justify-center">
                                <FormInput
                                    value={value}
                                    onChangeText={(text) => {
                                        onChange(text);
                                        setPlaceResults([]);
                                        setPlaceMessage("");
                                    }}
                                    onSubmitEditing={() => searchPlace(value ?? "")}
                                    onBlur={() => {
                                        onBlur();
                                        searchPlace(value ?? "", true);
                                    }}
                                    returnKeyType="search"
                                    placeholder="e.g. Kyoto, Japan"
                                    maxLength={500}
                                    style={{ paddingRight: value ? 80 : 48 }}
                                />
                                <View className="absolute right-3.5 flex-row items-center gap-3">
                                    {value && !isSearchingPlace ? (
                                        <TouchableOpacity onPress={clearLocation} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear location">
                                            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                                        </TouchableOpacity>
                                    ) : null}
                                    {isSearchingPlace ? (
                                        <ActivityIndicator size="small" color={colors.accent} />
                                    ) : (
                                        <TouchableOpacity onPress={() => searchPlace(value ?? "")} hitSlop={10} accessibilityRole="button" accessibilityLabel="Search location">
                                            <Ionicons name="search" size={20} color={colors.textMuted} />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>
                        )}
                    />
                    {placeResults.length > 0 ? (
                        <View className="overflow-hidden rounded-lg border border-border bg-elevated">
                            {placeResults.map((place, index) => (
                                <TouchableOpacity key={`${index}-${place.latitude},${place.longitude}`} onPress={() => pickPlace(place)} className={`flex-row items-center gap-2.5 px-3.5 py-2.5 ${index > 0 ? "border-t border-border" : ""}`}>
                                    <Ionicons name="location-outline" size={16} color={colors.textMuted} />
                                    <Text numberOfLines={2} className="flex-1 text-[13px] text-primary">
                                        {place.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    ) : null}
                    {placeMessage ? <Text className="text-xs text-red-400">{placeMessage}</Text> : <Text className="text-xs text-muted">Search an address, or tap the map to drop a pin.</Text>}
                    <View className="mt-2 h-40 overflow-hidden rounded-lg">
                        <MapView
                            style={{ flex: 1 }}
                            region={{
                                latitude: pin?.latitude ?? currentLocation?.latitude ?? 40.7128,
                                longitude: pin?.longitude ?? currentLocation?.longitude ?? -74.006,
                                latitudeDelta: pin ? 0.05 : currentLocation ? 0.05 : 40,
                                longitudeDelta: pin ? 0.05 : currentLocation ? 0.05 : 40,
                            }}
                            onPress={async (event) => {
                                const { latitude, longitude } = event.nativeEvent.coordinate;
                                setPin({ latitude, longitude });
                                setPinLabel(getValues("address") ?? "");
                                setPlaceResults([]);
                                setPlaceMessage("");
                                const label = await reverseGeocode(latitude, longitude);
                                if (label) {
                                    setValue("address", label);
                                    setPinLabel(label);
                                    lastPlaceSearch.current = label.trim();
                                }
                            }}>
                            {pin ? <Marker coordinate={pin} /> : null}
                        </MapView>
                    </View>
                </View>

                {isEditing ? (
                    <TouchableOpacity onPress={confirmDelete} disabled={isDeleting} className="mb-4 items-center py-3">
                        <Text className="text-sm text-red-400">{isDeleting ? "Deleting..." : "Delete item"}</Text>
                    </TouchableOpacity>
                ) : null}
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
