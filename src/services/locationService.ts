import * as Location from 'expo-location';

/**
 * Requests foreground permission and returns the status.
 */
export async function requestLocationPermission(): Promise<boolean> {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
}

/**
 * Gets the user's current country.
 * Returns null if permission is denied or location cannot be determined.
 */
export async function getUserCountry(): Promise<string | null> {
    try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
            return null;
        }

        const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Low, // City/Country level is enough
        });

        const reverseGeocode = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
        });

        if (reverseGeocode.length > 0) {
            const address = reverseGeocode[0];
            // Prefer country code (e.g. "US", "JP") or country name
            return address.country || address.isoCountryCode || null;
        }

        return null;
    } catch (error) {
        console.warn('[LocationService] Error getting location:', error);
        return null;
    }
}
