import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { z } from "zod";
import { createCategory, deleteCategory, updateCategory } from "../../src/lib/api/categories";
import { ApiError } from "../../src/lib/api/client";
import { CATEGORY_COLORS, CATEGORY_ICONS, type Category } from "../../src/lib/api/schemas";
import { categoryIconName } from "../../src/lib/categoryIcons";
import { withMinDelay } from "../../src/lib/withMinDelay";
import { FormInput } from "../../src/components/FormInput";
import { colors } from "../../src/lib/theme";
import { CategoryChip } from "../../src/components/CategoryChip";

const formSchema = z.object({
    name: z.string().min(1, "Name is required").max(50),
    color: z.enum(CATEGORY_COLORS),
    icon: z.enum(CATEGORY_ICONS).nullable(),
});

type FormValues = z.infer<typeof formSchema>;

function findCachedCategory(queryClient: ReturnType<typeof useQueryClient>, categoryId: string): Category | undefined {
    const queries = queryClient.getQueriesData<Category[]>({ queryKey: ["categories"] });
    for (const [, data] of queries) {
        const found = data?.find((category) => category.id === categoryId);
        if (found) return found;
    }
    return undefined;
}

export default function CategoryEditScreen() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { id } = useLocalSearchParams<{ id: string }>();
    const isEditing = id !== "new";

    const existingCategory = isEditing ? findCachedCategory(queryClient, id) : undefined;

    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const {
        control,
        handleSubmit,
        watch,
        setError,
        formState: { errors },
    } = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: existingCategory?.name ?? "",
            color: existingCategory?.color ?? CATEGORY_COLORS[0],
            icon: existingCategory?.icon ?? null,
        },
    });

    const previewName = watch("name");
    const previewColor = watch("color");
    const previewIcon = watch("icon");

    async function onSubmit(values: FormValues) {
        setIsSaving(true);
        try {
            await withMinDelay(isEditing ? updateCategory(id, values) : createCategory(values));
            router.back();
            await queryClient.invalidateQueries({ queryKey: ["categories"] });
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) {
                // Duplicate name (case-insensitive): show the API's message under the Name field.
                setError("name", { message: err.message });
            } else {
                console.error("Save category error:", err);
                Alert.alert("Could not save", "Something went wrong. Please try again.");
            }
        } finally {
            setIsSaving(false);
        }
    }

    function confirmDelete() {
        Alert.alert("Delete category", `Delete "${existingCategory?.name ?? "this category"}"? This can't be undone.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: onDelete },
        ]);
    }

    async function onDelete() {
        setIsDeleting(true);
        try {
            await withMinDelay(deleteCategory(id));
            router.back();
            await queryClient.invalidateQueries({ queryKey: ["categories"] });
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) {
                Alert.alert("Can't delete", "This category still has items in it. Move or delete those items first.");
            } else {
                console.error("Delete category error:", err);
                Alert.alert("Could not delete", "Something went wrong. Please try again.");
            }
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <View className="flex-1 bg-screen pt-16">
            <View className="flex-row items-center justify-between border-b border-border px-4 pb-3.5 mb-6">
                <TouchableOpacity onPress={() => router.back()}>
                    <Text className="text-[15px] text-secondary">Cancel</Text>
                </TouchableOpacity>
                <Text className="text-xl font-bold text-emphasis">{isEditing ? "Edit category" : "Add category"}</Text>
                <TouchableOpacity onPress={handleSubmit(onSubmit)} disabled={isSaving || isDeleting} className={`h-9 min-w-[72px] items-center justify-center rounded-full bg-accent px-4 ${isSaving || isDeleting ? "opacity-60" : ""}`}>
                    {isSaving ? <ActivityIndicator size="small" color={colors.screen} /> : <Text className="text-[15px] font-bold text-screen">Save</Text>}
                </TouchableOpacity>
            </View>

            <ScrollView className="flex-1 px-4" contentContainerClassName="gap-4 pb-10">
                <View className="gap-1.5">
                    <Text className="text-[13px] font-semibold text-muted">Name</Text>
                    <Controller control={control} name="name" render={({ field: { value, onChange } }) => <FormInput value={value} onChangeText={onChange} placeholder="e.g. Restaurants" maxLength={50} autoCapitalize="sentences" />} />
                    {errors.name ? <Text className="text-xs text-red-400">{errors.name.message}</Text> : null}
                </View>

                <View className="gap-2">
                    <Text className="text-[13px] font-semibold text-muted">Color</Text>
                    <Controller
                        control={control}
                        name="color"
                        render={({ field: { value, onChange } }) => (
                            <View className="flex-row flex-wrap gap-2.5">
                                {CATEGORY_COLORS.map((color) => (
                                    <TouchableOpacity key={color} onPress={() => onChange(color)} style={{ backgroundColor: color }} className={`h-9 w-9 rounded-lg ${value === color ? "border-2 border-emphasis" : ""}`} />
                                ))}
                            </View>
                        )}
                    />
                </View>

                <View className="gap-2">
                    <Text className="text-[13px] font-semibold text-muted">Icon</Text>
                    <Controller
                        control={control}
                        name="icon"
                        render={({ field: { value, onChange } }) => (
                            <View className="flex-row flex-wrap gap-2.5">
                                {/* null first: the default icon. */}
                                {[null, ...CATEGORY_ICONS].map((icon) => {
                                    const isActive = value === icon;
                                    return (
                                        <TouchableOpacity
                                            key={icon ?? "default"}
                                            onPress={() => onChange(icon)}
                                            accessibilityRole="button"
                                            accessibilityLabel={icon ? `Icon ${icon}` : "Default icon"}
                                            accessibilityState={{ selected: isActive }}
                                            className={`h-11 w-11 items-center justify-center rounded-lg border-2 ${isActive ? "" : "border-transparent bg-elevated"}`}
                                            style={isActive ? { backgroundColor: `${previewColor}33`, borderColor: previewColor } : undefined}
                                        >
                                            <Ionicons name={categoryIconName(icon)} size={22} color={isActive ? previewColor : colors.textMuted} />
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                    />
                </View>

                {previewName ? (
                    <View className="gap-2">
                        <Text className="text-[13px] font-semibold text-muted">Preview</Text>
                        <CategoryChip label={previewName} color={previewColor} icon={previewIcon} active onPress={() => {}} />
                    </View>
                ) : null}

                {isEditing ? (
                    <TouchableOpacity onPress={confirmDelete} disabled={isDeleting} className="mt-2 items-center py-3">
                        <Text className="text-sm text-red-400">{isDeleting ? "Deleting..." : "Delete category"}</Text>
                    </TouchableOpacity>
                ) : null}
            </ScrollView>
        </View>
    );
}
