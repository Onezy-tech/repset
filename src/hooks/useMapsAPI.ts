/**
 * Maps API React Hook
 * 
 * Provides Maps API functionality with built-in error handling, loading states, and fallbacks.
 */

import { extractAddressComponents, formatAddress, forwardGeocode, reverseGeocode } from '@/lib/maps/api-utils';
import type { FallbackOptions, MapsError } from '@/lib/maps/error-handler';
import { useCallback, useState } from 'react';

interface UseMapsAPIState {
    loading: boolean;
    error: MapsError | null;
    fallback: FallbackOptions | null;
}

interface GeocodeResult {
    address: {
        street: string;
        cityState: string;
        full: string;
        components: ReturnType<typeof extractAddressComponents>;
    };
    coordinates: {
        lat: number;
        lng: number;
    };
}

export function useMapsAPI() {
    const [state, setState] = useState<UseMapsAPIState>({
        loading: false,
        error: null,
        fallback: null
    });

    const clearError = useCallback(() => {
        setState(prev => ({ ...prev, error: null, fallback: null }));
    }, []);

    const reverseGeocodeAddress = useCallback(async (
        latitude: number,
        longitude: number,
        apiKey?: string
    ): Promise<GeocodeResult | null> => {
        if (!apiKey) {
            const error: MapsError = {
                type: 'api_error',
                message: 'Google Maps API key not provided',
                timestamp: new Date()
            };
            setState({ loading: false, error, fallback: { showFallbackUI: true, retryable: false, userMessage: 'Map service not configured' } });
            return null;
        }

        setState({ loading: true, error: null, fallback: null });

        try {
            const result = await reverseGeocode(latitude, longitude, apiKey);

            if (result.error) {
                setState({ loading: false, error: result.error, fallback: result.fallback || null });
                return null;
            }

            if (result.data && result.data.results.length > 0) {
                const geocodeResult = result.data.results[0];
                if (!geocodeResult) {
                    const error: MapsError = {
                        type: 'api_error',
                        message: 'Invalid geocoding result',
                        timestamp: new Date()
                    };
                    setState({ loading: false, error, fallback: { showFallbackUI: true, retryable: true, userMessage: 'Unable to process location data' } });
                    return null;
                }

                const components = extractAddressComponents(geocodeResult);
                const address = formatAddress(components);

                setState({ loading: false, error: null, fallback: null });

                return {
                    address,
                    coordinates: {
                        lat: geocodeResult.geometry.location.lat,
                        lng: geocodeResult.geometry.location.lng
                    }
                };
            } else {
                const error: MapsError = {
                    type: 'api_error',
                    message: 'No results found for the given coordinates',
                    timestamp: new Date()
                };
                setState({ loading: false, error, fallback: { showFallbackUI: true, retryable: true, userMessage: 'Address not found for this location' } });
                return null;
            }
        } catch (err) {
            const error: MapsError = {
                type: 'unknown',
                message: err instanceof Error ? err.message : 'Unknown error occurred',
                originalError: err instanceof Error ? err : undefined,
                timestamp: new Date()
            };
            setState({ loading: false, error, fallback: { showFallbackUI: true, retryable: true, userMessage: 'Unable to get address for this location' } });
            return null;
        }
    }, []);

    const forwardGeocodeAddress = useCallback(async (
        address: string,
        apiKey?: string
    ): Promise<GeocodeResult | null> => {
        if (!apiKey) {
            const error: MapsError = {
                type: 'api_error',
                message: 'Google Maps API key not provided',
                timestamp: new Date()
            };
            setState({ loading: false, error, fallback: { showFallbackUI: true, retryable: false, userMessage: 'Map service not configured' } });
            return null;
        }

        setState({ loading: true, error: null, fallback: null });

        try {
            const result = await forwardGeocode(address, apiKey);

            if (result.error) {
                setState({ loading: false, error: result.error, fallback: result.fallback || null });
                return null;
            }

            if (result.data && result.data.results.length > 0) {
                const geocodeResult = result.data.results[0];
                if (!geocodeResult) {
                    const error: MapsError = {
                        type: 'api_error',
                        message: 'Invalid geocoding result',
                        timestamp: new Date()
                    };
                    setState({ loading: false, error, fallback: { showFallbackUI: true, retryable: true, userMessage: 'Unable to process address data' } });
                    return null;
                }

                const components = extractAddressComponents(geocodeResult);
                const formattedAddress = formatAddress(components);

                setState({ loading: false, error: null, fallback: null });

                return {
                    address: formattedAddress,
                    coordinates: {
                        lat: geocodeResult.geometry.location.lat,
                        lng: geocodeResult.geometry.location.lng
                    }
                };
            } else {
                const error: MapsError = {
                    type: 'api_error',
                    message: 'No results found for the given address',
                    timestamp: new Date()
                };
                setState({ loading: false, error, fallback: { showFallbackUI: true, retryable: true, userMessage: 'Address not found' } });
                return null;
            }
        } catch (err) {
            const error: MapsError = {
                type: 'unknown',
                message: err instanceof Error ? err.message : 'Unknown error occurred',
                originalError: err instanceof Error ? err : undefined,
                timestamp: new Date()
            };
            setState({ loading: false, error, fallback: { showFallbackUI: true, retryable: true, userMessage: 'Unable to find this address' } });
            return null;
        }
    }, []);

    return {
        ...state,
        reverseGeocode: reverseGeocodeAddress,
        forwardGeocode: forwardGeocodeAddress,
        clearError
    };
}
