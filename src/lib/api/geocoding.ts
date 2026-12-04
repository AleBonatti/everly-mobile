type NominatimResult = {
    lat: string;
    lon: string;
    display_name: string;
};

export type GeocodeResult = {
    latitude: number;
    longitude: number;
    label: string;
};

/**
 * Searches places on OpenStreetMap's Nominatim. Called only on an explicit search (button, submit, leaving the field),
 * never while typing: Nominatim's usage policy forbids autocomplete and allows about 1 request per second.
 */
export async function searchPlaces(query: string): Promise<GeocodeResult[]> {
    if (!query.trim()) return [];

    const params = new URLSearchParams({
        q: query,
        format: "json",
        limit: "5",
    });

    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
        headers: {
            "User-Agent": "everly-mobile (learning project)",
        },
    });

    if (!response.ok) {
        throw new Error("Geocoding request failed");
    }

    const results: NominatimResult[] = await response.json();

    return results.map((result) => ({
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        label: result.display_name,
    }));
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
    const params = new URLSearchParams({
        lat: String(latitude),
        lon: String(longitude),
        format: "json",
    });

    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
        headers: {
            "User-Agent": "everly-mobile (learning project)",
        },
    });

    if (!response.ok) {
        return null;
    }

    const result: { display_name?: string } = await response.json();
    return result.display_name ?? null;
}
