/**
 * Unit tests for useWorkoutFilters hook
 */

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkoutFilters } from '../useWorkoutFilters';
import { DifficultyLevel, WorkoutGoal } from '@/types/workout';

// Mock Next.js navigation
const mockPush = vi.fn();
const mockSearchParams = new URLSearchParams();
const mockPathname = '/workouts';

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: mockPush }),
    useSearchParams: () => mockSearchParams,
    usePathname: () => mockPathname,
}));

// Mock debounced search hook
const mockDebouncedSearch = vi.fn();
vi.mock('../useDebouncedSearch', () => ({
    useAdvancedDebouncedSearch: (value: string) => ({
        debouncedValue: mockDebouncedSearch(value) || value,
        isPending: false,
    }),
}));

describe('useWorkoutFilters', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSearchParams.clear();
        mockDebouncedSearch.mockImplementation((value) => value);
    });

    describe('Initial State', () => {
        it('should initialize with default filters when no URL params', () => {
            const { result } = renderHook(() => useWorkoutFilters());

            expect(result.current.filters).toEqual({
                page: 1,
                limit: 2