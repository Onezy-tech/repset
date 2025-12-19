/**
 * Utility for safely parsing gym amenities JSON data
 */

/**
 * Input type for amenities JSON - can be a JSON string, array, null, or undefined
 */
export type AmenitiesJsonInput = string | (string | AmenityObject)[] | null | undefined;

/**
 * Amenity object structure for enhanced amenities
 */
export interface AmenityObject {
  name: string;
  category?: string;
  isAvailable?: boolean;
}

/**
 * Output type for parsed amenities - can be strings or objects
 */
export type ParsedAmenities = (string | AmenityObject)[];

/**
 * Safely parses amenities JSON data into an array of strings or objects
 * 
 * @param amenitiesJson - The JSON data to parse, can be string, array, null or undefined
 * @returns Array of amenity strings or objects, empty array if parsing fails or input is invalid
 */
export function parseAmenitiesJson(amenitiesJson: AmenitiesJsonInput): ParsedAmenities {
  // Handle null or undefined input
  if (amenitiesJson === null || amenitiesJson === undefined) {
    return [];
  }

  // If it's already an array, validate and return it
  if (Array.isArray(amenitiesJson)) {
    // Filter to ensure all items are valid (strings or objects with name property)
    const validAmenities = amenitiesJson.filter((item): item is string | AmenityObject => {
      if (typeof item === 'string') {
        return true;
      }
      if (typeof item === 'object' && item !== null && 'name' in item && typeof item.name === 'string') {
        return true;
      }
      return false;
    });
    return validAmenities;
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
        return [];
      }

      // Filter to ensure all items are valid (strings or objects with name property)
      const validAmenities = parsed.filter((item): item is string | AmenityObject => {
        if (typeof item === 'string') {
          return true;
        }
        if (typeof item === 'object' && item !== null && 'name' in item && typeof item.name === 'string') {
          return true;
        }
        return false;
      });

      return validAmenities;
    } catch (error) {
      // Graceful fallback
      return [];
    }
  }

  // Fallback for any other type
  return [];
}

/**
 * Type guard to check if a value is a valid amenities array
 */
export function isValidAmenitiesArray(value: unknown): value is ParsedAmenities {
  return Array.isArray(value) && value.every(item => 
    typeof item === 'string' || 
    (typeof item === 'object' && item !== null && 'name' in item && typeof (item as any).name === 'string')
  );
}

/**
 * Type guard to check if an amenity is an object
 */
export function isAmenityObject(amenity: string | AmenityObject): amenity is AmenityObject {
  return typeof amenity === 'object' && amenity !== null && 'name' in amenity;
}
