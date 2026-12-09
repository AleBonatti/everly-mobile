// APP_VARIANT=development gives local dev builds their own app ID, so they install
// alongside the Play Store build. EAS production builds never set it.
const IS_DEV = process.env.APP_VARIANT === "development";
const APP_ID = IS_DEV ? "com.alebonatti.everly.dev" : "com.alebonatti.everly";

export default {
    expo: {
        name: IS_DEV ? "Everly (Dev)" : "Everly",
        slug: "everly-mobile",
        version: "1.4.2",
        orientation: "portrait",
        icon: "./assets/icon.png",
        userInterfaceStyle: "light",
        plugins: [
            "expo-router",
            "expo-status-bar",
            "expo-secure-store",
            [
                "expo-image-picker",
                {
                    photosPermission: "Everly uses your photo library to add photos to your items.",
                    cameraPermission: "Everly uses your camera to add photos to your items.",
                    microphonePermission: false,
                },
            ],
            [
                "expo-splash-screen",
                {
                    image: "./assets/icon.png",
                    backgroundColor: "#0e0a07",
                    imageWidth: 200,
                },
            ],
            [
                "react-native-maps",
                {
                    androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY,
                },
            ],
            [
                "expo-location",
                {
                    locationWhenInUsePermission: "Everly uses your location to center the map when adding an item's location.",
                },
            ],
        ],
        scheme: IS_DEV ? "everlymobile-dev" : "everlymobile",
        ios: {
            supportsTablet: true,
            bundleIdentifier: APP_ID,
            infoPlist: {
                ITSAppUsesNonExemptEncryption: false,
            },
        },
        android: {
            adaptiveIcon: {
                backgroundColor: "#0e0a07",
                foregroundImage: "./assets/adaptive-icon-foreground.png",
            },
            predictiveBackGestureEnabled: false,
            package: APP_ID,
            config: {
                googleMaps: {
                    apiKey: process.env.GOOGLE_MAPS_API_KEY,
                },
            },
            // Added by libraries/template but not used by Everly (P8). Keep CAMERA, WAKE_LOCK, ACCESS_NETWORK_STATE.
            blockedPermissions: [
                "android.permission.ACCESS_FINE_LOCATION",
                "android.permission.SYSTEM_ALERT_WINDOW",
                "android.permission.VIBRATE",
                "android.permission.USE_BIOMETRIC",
                "android.permission.USE_FINGERPRINT",
                "android.permission.RECEIVE_BOOT_COMPLETED",
                "android.permission.FOREGROUND_SERVICE",
            ],
        },
        web: {
            favicon: "./assets/favicon.png",
        },
        extra: {
            router: {},
            eas: {
                projectId: "af2bc046-38db-4045-b1f3-0992bbcb4d68",
            },
        },
    },
};
