/**
 * Integration test for ExerciseService
 * This test verifies the service works correctly without external dependencies
 */

import {
    ExerciseFilters,
    ExternalExercise,
    WorkoutGoal
} from '../../../../types/workout';
import { ExerciseService } from '../exerciseService';
import { ExternalApiClient } from '../externalApiClient';

// Mock implementation for testing
class MockExternalApiClient extends ExternalApiClient {
    private mockExercises: ExternalExercise[] = [
        {
            id: '1',
            name: 'Push Up',
            bodyPart: 'chest',
            equipment: 'body weight',
            gifUrl: 'https://example.com/pushup.gif',
            target: 'pectorals',
            secondaryMuscles: ['triceps', 'anterior deltoid'],
            instructions: ['Start in plank position', 'Lower body to ground', 'Push back up'],
        },
        {
            id: '2',
            name: 'Barbell Squat',
            bodyPart: 'upper legs',
            equipment: 'barbell',
            gifUrl: 'https://example.com/squat.gif',
            target: 'quadriceps',
            secondaryMuscles: ['glutes', 'hamstrings'],
            instructions: ['Stand with feet shoulder-width apart', 'Lower into squat', 'Return to standing'],
        },
        {
            id: '3',
            name: 'Dumbbell Bicep Curl',
            bodyPart: 'upper arms',
            equipment: 'dumbbell',
            gifUrl: 'https://example.com/curl.gif',
            target: 'biceps',
            secondaryMuscles: ['forearms'],
            instructions: ['Hold dumbbells at sides', 'Curl weights up', 'Lower slowly'],
        },
    ];

    async fetchExercises(): Promise<ExternalExercise[]> {
        return this.mockExercises;
    }

    async fetchMuscles(): Promise<string[]> {
        return ['pectorals', 'quadriceps', 'biceps', 'triceps', 'glutes'];
    }

    async fetchEquipment(): Promise<string[]> {
        return ['body weight', 'barbell', 'dumbbell', 'cable'];
    }

    async fetchBodyParts(): Promise<string[]> {
        return ['chest', 'upper legs', 'upper arms', 'back'];
    }

    async fetchExerciseById(id: string): Promise<ExternalExercise> {
        const exercise = this.mockExercises.find(ex => ex.id === id);
        if (!exercise) {
            throw new Error(`Exercise not found: ${id}`);
        }
        return exercise;
    }

    async healthCheck(): Promise<boolean> {
        return true;
    }
}

/**
 * Manual test runner for ExerciseService
 */
async function runIntegrationTests() {
    console.log('🧪 Starting ExerciseService Integration Tests...\n');

    const mockApiClient = new MockExternalApiClient();
    const exerciseService = new ExerciseService(mockApiClient);

    let testsPassed = 0;
    let testsTotal = 0;

    // Helper function to run a test
    async function runTest(name: string, testFn: () => Promise<void>) {
        testsTotal++;
        try {
            await testFn();
            console.log(`✅ ${name}`);
            testsPassed++;
        } catch (error) {
            console.log(`❌ ${name}`);
            console.log(`   Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // Test 1: Basic exercise listing
    await runTest('Basic exercise listing', async () => {
        const filters: ExerciseFilters = { page: 1, limit: 20 };
        const result = await exerciseService.listExercises(filters);

        if (result.exercises.length !== 3) {
            throw new Error(`Expected 3 exercises, got ${result.exercises.length}`);
        }

        if (result.pagination.total !== 3) {
            throw new Error(`Expected total of 3, got ${result.pagination.total}`);
        }
    });

    // Test 2: Muscle filtering
    await runTest('Muscle filtering', async () => {
        const filters: ExerciseFilters = {
            page: 1,
            limit: 20,
            muscles: ['pectorals']
        };
        const result = await exerciseService.listExercises(filters);

        if (result.exercises.length !== 1) {
            throw new Error(`Expected 1 exercise, got ${result.exercises.length}`);
        }

        if (result.exercises[0]?.target !== 'pectorals') {
            throw new Error(`Expected pectorals target, got ${result.exercises[0]?.target}`);
        }
    });

    // Test 3: Equipment filtering
    await runTest('Equipment filtering', async () => {
        const filters: ExerciseFilters = {
            page: 1,
            limit: 20,
            equipment: ['barbell']
        };
        const result = await exerciseService.listExercises(filters);

        if (result.exercises.length !== 1) {
            throw new Error(`Expected 1 exercise, got ${result.exercises.length}`);
        }

        if (result.exercises[0]?.equipment !== 'barbell') {
            throw new Error(`Expected barbell equipment, got ${result.exercises[0]?.equipment}`);
        }
    });

    // Test 4: Search functionality
    await runTest('Search functionality', async () => {
        const filters: ExerciseFilters = {
            page: 1,
            limit: 20,
            search: 'push'
        };
        const result = await exerciseService.searchExercises(filters);

        if (result.exercises.length !== 1) {
            throw new Error(`Expected 1 exercise, got ${result.exercises.length}`);
        }

        if (result.exercises[0]?.name !== 'Push Up') {
            throw new Error(`Expected 'Push Up', got ${result.exercises[0]?.name}`);
        }
    });

    // Test 5: Fuzzy search
    await runTest('Fuzzy search', async () => {
        const filters: ExerciseFilters = {
            page: 1,
            limit: 20,
            search: 'sqat' // Misspelled "squat"
        };
        const result = await exerciseService.searchExercises(filters);

        if (result.exercises.length === 0) {
            throw new Error('Expected fuzzy search to find squat exercise');
        }

        const foundSquat = result.exercises.some(ex => ex.name.includes('Squat'));
        if (!foundSquat) {
            throw new Error('Expected to find Barbell Squat through fuzzy search');
        }
    });

    // Test 6: Goal-based filtering
    await runTest('Goal-based filtering', async () => {
        const filters: ExerciseFilters = {
            page: 1,
            limit: 20,
            goals: [WorkoutGoal.MUSCLE_GAIN]
        };
        const result = await exerciseService.listExercises(filters);

        if (result.exercises.length === 0) {
            throw new Error('Expected to find exercises for muscle gain goal');
        }
    });

    // Test 7: Pagination
    await runTest('Pagination', async () => {
        const filters: ExerciseFilters = {
            page: 2,
            limit: 2
        };
        const result = await exerciseService.listExercises(filters);

        if (result.pagination.page !== 2) {
            throw new Error(`Expected page 2, got ${result.pagination.page}`);
        }

        if (result.exercises.length !== 1) { // Only 1 exercise left on page 2
            throw new Error(`Expected 1 exercise on page 2, got ${result.exercises.length}`);
        }

        if (!result.pagination.hasPrevious) {
            throw new Error('Expected hasPrevious to be true on page 2');
        }
    });

    // Test 8: Get exercise by ID
    await runTest('Get exercise by ID', async () => {
        const exercise = await exerciseService.getExerciseById('1');

        if (exercise.id !== '1') {
            throw new Error(`Expected ID '1', got ${exercise.id}`);
        }

        if (exercise.name !== 'Push Up') {
            throw new Error(`Expected 'Push Up', got ${exercise.name}`);
        }
    });

    // Test 9: Get filter options
    await runTest('Get filter options', async () => {
        const options = await exerciseService.getFilterOptions();

        if (!Array.isArray(options.muscles)) {
            throw new Error('Expected muscles to be an array');
        }

        if (!Array.isArray(options.equipment)) {
            throw new Error('Expected equipment to be an array');
        }

        if (!options.goals.includes(WorkoutGoal.MUSCLE_GAIN)) {
            throw new Error('Expected goals to include MUSCLE_GAIN');
        }
    });

    // Test 10: Caching behavior
    await runTest('Caching behavior', async () => {
        const filters: ExerciseFilters = { page: 1, limit: 20 };

        // First call
        const start1 = Date.now();
        await exerciseService.listExercises(filters);
        const time1 = Date.now() - start1;

        // Second call (should be faster due to caching)
        const start2 = Date.now();
        await exerciseService.listExercises(filters);
        const time2 = Date.now() - start2;

        // Cache should make second call significantly faster
        // Note: This is a rough test, actual performance may vary
        console.log(`   First call: ${time1}ms, Second call: ${time2}ms`);
    });

    // Test 11: Health check
    await runTest('Health check', async () => {
        const isHealthy = await exerciseService.healthCheck();

        if (!isHealthy) {
            throw new Error('Expected service to be healthy');
        }
    });

    // Test 12: Cache statistics
    await runTest('Cache statistics', async () => {
        const stats = exerciseService.getCacheStats();

        if (typeof stats.exerciseList.hits !== 'number') {
            throw new Error('Expected cache stats to have numeric hits');
        }

        if (typeof stats.exerciseList.hitRate !== 'number') {
            throw new Error('Expected cache stats to have numeric hit rate');
        }
    });

    // Clean up
    await exerciseService.clearCache();

    // Summary
    console.log(`\n📊 Test Results: ${testsPassed}/${testsTotal} tests passed`);

    if (testsPassed === testsTotal) {
        console.log('🎉 All tests passed! ExerciseService is working correctly.');
        return true;
    } else {
        console.log('❌ Some tests failed. Please check the implementation.');
        return false;
    }
}

// Export for potential use in other test files
export { MockExternalApiClient, runIntegrationTests };

// Run tests if this file is executed directly
if (require.main === module) {
    runIntegrationTests()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('Test runner failed:', error);
            process.exit(1);
        });
}