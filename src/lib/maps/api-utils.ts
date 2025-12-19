/**
 * Maps API Utilities with Error Handling
 * 
 * Provides wrapped Maps API functions with built-in error handling and fallbacks.
 */

import { withMapsErrorHandling, type MapsErrorContext } from './error-handler';

export interface GeocodeResult {
    formatted_address: string;
    geometry: {
        location: {
            lat: number;
            lng: number;
        };
    };
    address_components: Array<{
        long_name: string;
        short_name: string;
        types: string[];
    }>;
}

export interface GeocodeResponse {
    results: GeocodeResult[];
    status: string;
}

/**
 * Geocode coordinates to address with error handling
 */
export async function reverseGeocode(
    latitude: number,
    longitude: number,
    apiKey: string
) {
    const context: MapsErrorContext = {
        operation: 'reverse_geocode',
        component: 'maps_api_utils',
        url: `https://maps.googleapis.com/maps/api/geocode/json`
    };

    return withMapsErrorHandling(async () => {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data: GeocodeResponse = await response.json();

        if (data.status !== 'OK') {
            throw new Error(`Geocoding failed: ${data.status}`);
        }

        return data;
    }, context);
}

/**
 * Forward geocode address to coordinates with error handling
 */
export async function forwardGeocode(
    address: string,
    apiKey: string
) {
    const context: MapsErrorContext = {
        operation: 'forward_geocode',
        component: 'maps_api_utils',
        url: `https://maps.googleapis.com/maps/api/geocode/json`
    };

    return withMapsErrorHandling(async () => {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data: GeocodeResponse = await response.json();

        if (data.status !== 'OK') {
            throw new Error(`Geocoding failed: ${data.status}`);
        }

        return data;
    }, context);
}

/**
 * Extract address components from geocoding result
 */
export function extractAddressComponents(result: GeocodeResult) {
    const components = result.address_components;

    const getComponent = (types: string[]) => {
        const component = components.find(comp =>
            types.some(type => comp.types.includes(type))
        );
        return component?.long_name || '';
    };

    const getShortComponent = (types: string[]) => {
        const component = components.find(comp =>
            types.some(type => comp.types.includes(type))
        );
        return component?.short_name || '';
    };

    return {
        streetNumber: getComponent(['street_number']),
        route: getComponent(['route']),
        locality: getComponent(['locality', 'sublocality']),
        administrativeAreaLevel1: getComponent(['administrative_area_level_1']),
        administrativeAreaLevel2: getComponent(['administrative_area_level_2']),
        country: getComponent(['country']),
        postalCode: getComponent(['postal_code']),
        // Short versions
        stateShort: getShortComponent(['administrative_area_level_1']),
        countryShort: getShortComponent(['country']),
    };
}

/**
 * Format address from components
 */
export function formatAddress(components: ReturnType<typeof extractAddressComponents>) {
    const street = [components.streetNumber, components.route].filter(Boolean).join(' ');
    const cityState = [components.locality, components.stateShort].filter(Boolean).join(', ');
    const full = [street, cityState, components.postalCode].filter(Boolean).join(', ');

    return {
        street,
        cityState,
        full,
        components
    };
}
