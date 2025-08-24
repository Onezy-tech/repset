import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateTempClerkId,
  isTempClerkId,
  isRealClerkId,
  isValidTempClerkIdFormat,
  validateClerkIdFormat,
  ensureClerkIdUniqueness,
  generateUniqueTemporaryClerkId,
  validateClerkIdUpdate,
} from '../clerk-id-utils';

describe('Clerk ID Utilities', () => {
  describe('generateTempClerkId', () => {
    it('should generate a temporary Clerk ID with temp_ prefix', () => {
      const tempId = generateTempClerkId();
      expect(tempId).toMatch(/^temp_\d+_[a-z0-9]+$/);
    });

    it('should generate unique IDs on multiple calls', () => {
      const id1 = generateTempClerkId();
      const id2 = generateTempClerkId();
      const id3 = generateTempClerkId();
      
      expect(id1).not.toBe(id2);
      expect(id2).not.toBe(id3);
      expect(id1).not.toBe(id3);
    });

    it('should generate IDs with proper format components', () => {
      const tempId = generateTempClerkId();
      const parts = tempId.split('_');
      
      expect(parts).toHaveLength(3);
      expect(parts[0]).toBe('temp');
      expect(parts[1]).toMatch(/^\d+$/); // timestamp
      expect(parts[2]).toMatch(/^[a-z0-9]+$/); // random string
      expect(parts[2].length).toBeGreaterThanOrEqual(5);
    });

    it('should generate IDs with timestamps close to current time', () => {
      const beforeTime = Date.now();
      const tempId = generateTempClerkId();
      const afterTime = Date.now();
      
      const timestamp = parseInt(tempId.split('_')[1]);
      expect(timestamp).toBeGreaterThanOrEqual(beforeTime);
      expect(timestamp).toBeLessThanOrEqual(afterTime);
    });
  });

  describe('isTempClerkId', () => {
    it('should return true for temporary Clerk IDs', () => {
      const tempId = generateTempClerkId();
      expect(isTempClerkId(tempId)).toBe(true);
    });

    it('should return true for any string starting with temp_', () => {
      expect(isTempClerkId('temp_123_abc')).toBe(true);
      expect(isTempClerkId('temp_')).toBe(true);
      expect(isTempClerkId('temp_invalid_format')).toBe(true);
    });

    it('should return false for real Clerk IDs', () => {
      expect(isTempClerkId('user_2abc123def')).toBe(false);
      expect(isTempClerkId('real_clerk_id')).toBe(false);
      expect(isTempClerkId('abc123def')).toBe(false);
    });

    it('should return false for empty or null strings', () => {
      expect(isTempClerkId('')).toBe(false);
      expect(isTempClerkId('   ')).toBe(false);
    });
  });

  describe('isRealClerkId', () => {
    it('should return false for temporary Clerk IDs', () => {
      const tempId = generateTempClerkId();
      expect(isRealClerkId(tempId)).toBe(false);
    });

    it('should return true for real Clerk IDs', () => {
      expect(isRealClerkId('user_2abc123def')).toBe(true);
      expect(isRealClerkId('real_clerk_id')).toBe(true);
      expect(isRealClerkId('abc123def456')).toBe(true);
    });

    it('should return true for empty strings (inverse of isTempClerkId)', () => {
      expect(isRealClerkId('')).toBe(true);
      expect(isRealClerkId('   ')).toBe(true);
    });
  });

  describe('isValidTempClerkIdFormat', () => {
    it('should return true for properly formatted temporary IDs', () => {
      const tempId = generateTempClerkId();
      expect(isValidTempClerkIdFormat(tempId)).toBe(true);
    });

    it('should return true for manually created valid temp IDs', () => {
      expect(isValidTempClerkIdFormat('temp_1234567890_abcdef123')).toBe(true);
      expect(isValidTempClerkIdFormat('temp_9876543210_xyz789')).toBe(true);
    });

    it('should return false for real Clerk IDs', () => {
      expect(isValidTempClerkIdFormat('user_2abc123def')).toBe(false);
      expect(isValidTempClerkIdFormat('real_clerk_id')).toBe(false);
    });

    it('should return false for malformed temp IDs', () => {
      expect(isValidTempClerkIdFormat('temp_')).toBe(false);
      expect(isValidTempClerkIdFormat('temp_123')).toBe(false);
      expect(isValidTempClerkIdFormat('temp_abc_def')).toBe(false); // non-numeric timestamp
      expect(isValidTempClerkIdFormat('temp_123_')).toBe(false); // empty random string
      expect(isValidTempClerkIdFormat('temp_123_ab')).toBe(false); // too short random string
      expect(isValidTempClerkIdFormat('temp_123_def_extra')).toBe(false); // too many parts
    });

    it('should return false for empty or null strings', () => {
      expect(isValidTempClerkIdFormat('')).toBe(false);
      expect(isValidTempClerkIdFormat('   ')).toBe(false);
    });
  });

  describe('validateClerkIdFormat', () => {
    it('should return true for valid temporary Clerk IDs', () => {
      const tempId = generateTempClerkId();
      expect(validateClerkIdFormat(tempId)).toBe(true);
    });

    it('should return true for valid real Clerk IDs', () => {
      expect(validateClerkIdFormat('user_2abc123def')).toBe(true);
      expect(validateClerkIdFormat('abc123def456789')).toBe(true);
      expect(validateClerkIdFormat('real-clerk-id-123')).toBe(true);
    });

    it('should return false for invalid temporary IDs', () => {
      expect(validateClerkIdFormat('temp_')).toBe(false);
      expect(validateClerkIdFormat('temp_abc_def')).toBe(false);
      expect(validateClerkIdFormat('temp_123_ab')).toBe(false);
    });

    it('should return false for invalid real Clerk IDs', () => {
      expect(validateClerkIdFormat('short')).toBe(false); // too short
      expect(validateClerkIdFormat('invalid@id')).toBe(false); // invalid characters
      expect(validateClerkIdFormat('invalid id')).toBe(false); // spaces
      expect(validateClerkIdFormat('invalid#id')).toBe(false); // special characters
    });

    it('should return false for empty or null strings', () => {
      expect(validateClerkIdFormat('')).toBe(false);
      expect(validateClerkIdFormat('   ')).toBe(false);
    });
  });

  describe('ensureClerkIdUniqueness', () => {
    let existingIds: Set<string>;

    beforeEach(() => {
      existingIds = new Set([
        'user_existing1',
        'user_existing2',
        'temp_123_abc',
        'temp_456_def',
      ]);
    });

    it('should return true for unique IDs', () => {
      expect(ensureClerkIdUniqueness('user_new_id', existingIds)).toBe(true);
      expect(ensureClerkIdUniqueness('temp_789_ghi', existingIds)).toBe(true);
    });

    it('should return false for existing IDs', () => {
      expect(ensureClerkIdUniqueness('user_existing1', existingIds)).toBe(false);
      expect(ensureClerkIdUniqueness('temp_123_abc', existingIds)).toBe(false);
    });

    it('should work with empty set', () => {
      const emptySet = new Set<string>();
      expect(ensureClerkIdUniqueness('any_id', emptySet)).toBe(true);
    });

    it('should be case sensitive', () => {
      expect(ensureClerkIdUniqueness('USER_EXISTING1', existingIds)).toBe(true);
      expect(ensureClerkIdUniqueness('user_existing1', existingIds)).toBe(false);
    });
  });

  describe('generateUniqueTemporaryClerkId', () => {
    it('should generate a unique temporary ID when no conflicts exist', () => {
      const existingIds = new Set(['user_existing1', 'user_existing2']);
      const uniqueId = generateUniqueTemporaryClerkId(existingIds);
      
      expect(isTempClerkId(uniqueId)).toBe(true);
      expect(isValidTempClerkIdFormat(uniqueId)).toBe(true);
      expect(existingIds.has(uniqueId)).toBe(false);
    });

    it('should generate different IDs on multiple calls', () => {
      const existingIds = new Set<string>();
      const id1 = generateUniqueTemporaryClerkId(existingIds);
      const id2 = generateUniqueTemporaryClerkId(existingIds);
      
      expect(id1).not.toBe(id2);
      expect(isTempClerkId(id1)).toBe(true);
      expect(isTempClerkId(id2)).toBe(true);
    });

    it('should avoid conflicts with existing IDs', () => {
      const existingIds = new Set(['temp_123_abc', 'temp_456_def']);
      const uniqueId = generateUniqueTemporaryClerkId(existingIds);
      
      expect(existingIds.has(uniqueId)).toBe(false);
      expect(isTempClerkId(uniqueId)).toBe(true);
    });

    it('should work with empty existing IDs set', () => {
      const emptySet = new Set<string>();
      const uniqueId = generateUniqueTemporaryClerkId(emptySet);
      
      expect(isTempClerkId(uniqueId)).toBe(true);
      expect(isValidTempClerkIdFormat(uniqueId)).toBe(true);
    });

    it('should use default maxAttempts when not specified', () => {
      const existingIds = new Set<string>();
      const uniqueId = generateUniqueTemporaryClerkId(existingIds);
      
      expect(isTempClerkId(uniqueId)).toBe(true);
    });

    it('should respect custom maxAttempts parameter', () => {
      const existingIds = new Set<string>();
      const uniqueId = generateUniqueTemporaryClerkId(existingIds, 5);
      
      expect(isTempClerkId(uniqueId)).toBe(true);
    });

    it('should throw error when unable to generate unique ID after max attempts', () => {
      // Create a mock scenario where all generated IDs would conflict
      // This is practically impossible with real random generation, so we'll test the error path
      const existingIds = new Set<string>();
      
      // Fill the set with many IDs to make collision more likely (though still very unlikely)
      for (let i = 0; i < 1000; i++) {
        existingIds.add(`temp_${Date.now()}_${i.toString(36)}`);
      }
      
      // With maxAttempts = 1, we test the error throwing mechanism
      expect(() => {
        generateUniqueTemporaryClerkId(existingIds, 1);
      }).not.toThrow(); // In practice, this should still work due to randomness
      
      // Test with 0 attempts to force the error
      expect(() => {
        generateUniqueTemporaryClerkId(existingIds, 0);
      }).toThrow('Failed to generate unique temporary Clerk ID after 0 attempts');
    });
  });

  describe('validateClerkIdUpdate', () => {
    let existingIds: Set<string>;

    beforeEach(() => {
      existingIds = new Set([
        'user_existing1',
        'user_existing2',
        'real_clerk_id_123',
      ]);
    });

    it('should return valid for proper temp to real ID update', () => {
      const tempId = generateTempClerkId();
      const realId = 'user_new_real_id';
      
      const result = validateClerkIdUpdate(tempId, realId, existingIds);
      
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should return invalid when current ID is not temporary', () => {
      const realCurrentId = 'user_current_real';
      const newRealId = 'user_new_real_id';
      
      const result = validateClerkIdUpdate(realCurrentId, newRealId, existingIds);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Current Clerk ID is not temporary');
    });

    it('should return invalid when new ID is temporary', () => {
      const tempCurrentId = generateTempClerkId();
      const tempNewId = generateTempClerkId();
      
      const result = validateClerkIdUpdate(tempCurrentId, tempNewId, existingIds);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('New Clerk ID cannot be temporary');
    });

    it('should return invalid when new ID has invalid format', () => {
      const tempCurrentId = generateTempClerkId();
      const invalidNewId = 'invalid@id';
      
      const result = validateClerkIdUpdate(tempCurrentId, invalidNewId, existingIds);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('New Clerk ID has invalid format');
    });

    it('should return invalid when new ID already exists', () => {
      const tempCurrentId = generateTempClerkId();
      const existingRealId = 'user_existing1';
      
      const result = validateClerkIdUpdate(tempCurrentId, existingRealId, existingIds);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('New Clerk ID is already in use');
    });

    it('should handle empty existing IDs set', () => {
      const tempCurrentId = generateTempClerkId();
      const newRealId = 'user_new_real_id';
      const emptySet = new Set<string>();
      
      const result = validateClerkIdUpdate(tempCurrentId, newRealId, emptySet);
      
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should validate multiple scenarios correctly', () => {
      const tempId = generateTempClerkId();
      
      // Valid update
      expect(validateClerkIdUpdate(tempId, 'user_valid_new_id', existingIds).isValid).toBe(true);
      
      // Invalid: real to real
      expect(validateClerkIdUpdate('user_real', 'user_another_real', existingIds).isValid).toBe(false);
      
      // Invalid: temp to temp
      expect(validateClerkIdUpdate(tempId, generateTempClerkId(), existingIds).isValid).toBe(false);
      
      // Invalid: existing ID
      expect(validateClerkIdUpdate(tempId, 'user_existing1', existingIds).isValid).toBe(false);
    });
  });

  describe('Integration tests', () => {
    it('should work together in a realistic scenario', () => {
      // Simulate existing users in the system
      const existingIds = new Set([
        'user_real_clerk_id_1',
        'user_real_clerk_id_2',
        'temp_1234567890_existing1',
      ]);

      // Generate a new unique temporary ID
      const newTempId = generateUniqueTemporaryClerkId(existingIds);

      // Verify it's properly formatted
      expect(isTempClerkId(newTempId)).toBe(true);
      expect(isRealClerkId(newTempId)).toBe(false);
      expect(isValidTempClerkIdFormat(newTempId)).toBe(true);
      expect(validateClerkIdFormat(newTempId)).toBe(true);
      expect(ensureClerkIdUniqueness(newTempId, existingIds)).toBe(true);

      // Add it to existing IDs and verify it's now considered existing
      existingIds.add(newTempId);
      expect(ensureClerkIdUniqueness(newTempId, existingIds)).toBe(false);
    });

    it('should handle edge cases properly', () => {
      // Test with various edge case inputs
      const edgeCases = [
        '',
        '   ',
        'temp_',
        'temp_abc',
        'temp_123_',
        'temp_123_ab',
        'user_valid_id',
        'short',
        'invalid@id',
      ];

      edgeCases.forEach(testId => {
        const isTemp = isTempClerkId(testId);
        const isReal = isRealClerkId(testId);
        const isValidFormat = validateClerkIdFormat(testId);

        // isTempClerkId and isRealClerkId should be opposites
        expect(isTemp).toBe(!isReal);

        // If it's a temp ID, check if format is valid
        if (isTemp) {
          const isValidTempFormat = isValidTempClerkIdFormat(testId);
          // Valid format should match overall validation
          if (isValidTempFormat) {
            expect(isValidFormat).toBe(true);
          }
        }
      });
    });
  });
});