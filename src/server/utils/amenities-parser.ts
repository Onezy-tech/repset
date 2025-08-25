/**
 * Utility for safely parsing gym amenities JSON data
 */

/**
 * Input type for amenities JSON - can be a JSON string, array, null, or undefined
 */
export type AmenitiesJsonInput = string | string[] | null | undefined;

/**
 * Output type for parsed amenities - always a string array
 */
export type ParsedAmenities = string[];

/**
 * Safely parses amenities JSON data into a string array
 * 
 * @param amenitiesJson - The JSON data to parse, can be string, array, null or undefined
 * @returns Array of amenity strings, empty array if parsing fails or input is invalid
 */
export function parseAmenitiesJson(amenitiesJson: AmenitiesJsonInput): ParsedAmenities {
  // Handle null or undefined input
  if (amenitiesJson === null || amenitiesJson === undefined) {
    return [];
  }

  // If it's already an array, validate and return it
  if (Array.isArray(amenitiesJson)) {
    // Filter to ensure all items are strings and remove any non-string values
    const stringAmenities = amenitiesJson.filter((item): item is string => {
      if (typeof item === 'string') {
        return true;
      }
      console.warn('Non-string amenity found and filtered out:', item);
      return false;
    });
    return stringAmenities;
  }

  // Handle empty string
  if (amenitiesJson === '') {
    return [];
  }

  // Handle string input (legacy format)
  if (typeof amenitiesJson === 'string') {
    try {
      // Attempt to parse the JSON string
      const parsed = JSON.parse(amenitiesJson);
      
      // Ensure the parsed result is an array
      if (!Array.isArray(parsed)) {
        console.warn('Amenities JSON is not an array, returning empty array:', parsed);
        return [];
      }

      // Filter to ensure all items are strings and remove any non-string values
      const stringAmenities = parsed.filter((item): item is string => {
        if (typeof item === 'string') {
          return true;
        }
        console.warn('Non-string amenity found and filtered out:', item);
        return false;
      });

      return stringAmenities;
    } catch (error) {
      // Log the error for debugging but don't throw - graceful fallback
      console.warn('Failed to parse amenities JSON, returning empty array:', {
        input: amenitiesJson,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return [];
    }
  }

  // Fallback for any other type
  console.warn('Unexpected amenities input type, returning empty array:', typeof amenitiesJson);
  return [];
}

/**
 * Type guard to check if a value is a valid amenities array
 */
export function isValidAmenitiesArray(value: unknown): value is ParsedAmenities {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}