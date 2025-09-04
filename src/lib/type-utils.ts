/**
 * Utility functions for handling TypeScript strict optional property types
 */

/**
 * Converts undefined to null for Prisma compatibility
 */
export function undefinedToNull<T>(value: T | undefined): T | null {
  return value === undefined ? null : value;
}

/**
 * Removes undefined properties from an object
 */
export function removeUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  const result: Partial<T> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      (result as any)[key] = value;
    }
  }
  return result;
}

/**
 * Ensures a value is not undefined by providing a default
 */
export function withDefault<T>(value: T | undefined, defaultValue: T): T {
  return value !== undefined ? value : defaultValue;
}

/**
 * Type guard to check if a value is not undefined
 */
export function isDefined<T>(value: T | undefined): value is T {
  return value !== undefined;
}