/**
 * Utility functions for handling temporary and real Clerk IDs
 * Used in the pre-populated member onboarding feature
 */

/**
 * Generates a unique temporary Clerk ID with 'temp_' prefix
 * Format: temp_{timestamp}_{randomString}
 * @returns A unique temporary Clerk ID
 */
export function generateTempClerkId(): string {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 11); // 9 characters
  return `temp_${timestamp}_${randomString}`;
}

/**
 * Checks if a Clerk ID is temporary (has 'temp_' prefix)
 * @param clerkId - The Clerk ID to check
 * @returns True if the ID is temporary, false otherwise
 */
export function isTempClerkId(clerkId: string): boolean {
  return clerkId.startsWith('temp_');
}

/**
 * Checks if a Clerk ID is a real Clerk ID (not temporary)
 * @param clerkId - The Clerk ID to check
 * @returns True if the ID is real, false if temporary
 */
export function isRealClerkId(clerkId: string): boolean {
  return !isTempClerkId(clerkId);
}

/**
 * Validates the format of a temporary Clerk ID
 * Expected format: temp_{timestamp}_{randomString}
 * @param clerkId - The Clerk ID to validate
 * @returns True if the format is valid, false otherwise
 */
export function isValidTempClerkIdFormat(clerkId: string): boolean {
  if (!isTempClerkId(clerkId)) {
    return false;
  }
  
  // Remove 'temp_' prefix and split by '_'
  const parts = clerkId.substring(5).split('_');
  
  // Should have exactly 2 parts: timestamp and random string
  if (parts.length !== 2) {
    return false;
  }
  
  const [timestamp, randomString] = parts;
  
  // Validate timestamp is a number
  if (!timestamp || isNaN(Number(timestamp))) {
    return false;
  }
  
  // Validate random string exists and has reasonable length
  if (!randomString || randomString.length < 5) {
    return false;
  }
  
  return true;
}

/**
 * Validates that a Clerk ID doesn't conflict with existing patterns
 * Ensures temporary IDs don't look like real Clerk IDs and vice versa
 * @param clerkId - The Clerk ID to validate
 * @returns True if there are no format conflicts, false otherwise
 */
export function validateClerkIdFormat(clerkId: string): boolean {
  // Empty or null IDs are invalid
  if (!clerkId || clerkId.trim().length === 0) {
    return false;
  }
  
  // If it's a temporary ID, validate its format
  if (isTempClerkId(clerkId)) {
    return isValidTempClerkIdFormat(clerkId);
  }
  
  // For real Clerk IDs, ensure they don't start with 'temp_'
  // and have a reasonable format (Clerk IDs are typically alphanumeric)
  const realClerkIdPattern = /^[a-zA-Z0-9_-]+$/;
  return realClerkIdPattern.test(clerkId) && clerkId.length >= 10;
}

/**
 * Ensures uniqueness by checking against a provided set of existing IDs
 * @param clerkId - The Clerk ID to check for uniqueness
 * @param existingIds - Set of existing Clerk IDs to check against
 * @returns True if the ID is unique, false if it already exists
 */
export function ensureClerkIdUniqueness(clerkId: string, existingIds: Set<string>): boolean {
  return !existingIds.has(clerkId);
}

/**
 * Generates a unique temporary Clerk ID that doesn't conflict with existing IDs
 * @param existingIds - Set of existing Clerk IDs to avoid conflicts
 * @param maxAttempts - Maximum number of generation attempts (default: 10)
 * @returns A unique temporary Clerk ID
 * @throws Error if unable to generate unique ID after maxAttempts
 */
export function generateUniqueTemporaryClerkId(
  existingIds: Set<string>, 
  maxAttempts: number = 10
): string {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const tempId = generateTempClerkId();
    if (ensureClerkIdUniqueness(tempId, existingIds)) {
      return tempId;
    }
  }
  
  throw new Error(`Failed to generate unique temporary Clerk ID after ${maxAttempts} attempts`);
}

/**
 * Validates that a Clerk ID update is safe and won't cause conflicts
 * @param currentClerkId - The current Clerk ID (should be temporary)
 * @param newClerkId - The new Clerk ID (should be real)
 * @param existingIds - Set of existing Clerk IDs to check against
 * @returns Validation result with success flag and error message if applicable
 */
export function validateClerkIdUpdate(
  currentClerkId: string,
  newClerkId: string,
  existingIds: Set<string>
): { isValid: boolean; error?: string } {
  // Current ID should be temporary
  if (!isTempClerkId(currentClerkId)) {
    return { isValid: false, error: "Current Clerk ID is not temporary" };
  }

  // New ID should be real (not temporary)
  if (isTempClerkId(newClerkId)) {
    return { isValid: false, error: "New Clerk ID cannot be temporary" };
  }

  // New ID should have valid format
  if (!validateClerkIdFormat(newClerkId)) {
    return { isValid: false, error: "New Clerk ID has invalid format" };
  }

  // New ID should not already exist (excluding the current record)
  if (existingIds.has(newClerkId)) {
    return { isValid: false, error: "New Clerk ID is already in use" };
  }

  return { isValid: true };
}