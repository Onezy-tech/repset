import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkoutErrorCode } from '../../../../types/workout';
import { ExternalApiClient } from '../externalApiClient';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock AbortSignal.timeout
Object.defineProperty(AbortSignal, 'timeout', {
    value: vi.fn(() => ({
        aborted: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    })),
    writable: true,
});

describe('ExternalApiClient', () => {
    let client: ExternalApiClient;
    const originalEnv = process.env;

    beforeEach(() => {
        vi.clearAllMocks();
        process.env = { ...originalEnv, RAPIDAPI_KEY: 'test-api-key' };
        client = new ExternalApiClient();
    });

    afterEach(() => {
        process.env = originalEnv;
        vi.restoreAllMocks();
    });

    describe('fetchExercises', () => {
        it('should fetch exercises successfully', async () => {
            const mockExercises = [
                {
                    id: '1',
                    name: 'Push-up',
                    bodyPart: 'chest',
                    equipment: 'body weight',
                    gifUrl: 'https://example.com/pushup.gif',
                    target: 'pectorals',
                    secondaryMuscles: ['triceps'],
                    instructions: ['Get into plank position', 'Lower body', 'Push up'],
                },
            ];

            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => mockExercises,
            });

            const result = await client.fetchExercises();

            expect(result).toEqual(mockExercises);
            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/exercises'),
                expect.objectContaining({
                    method: 'GET',
                    headers: expect.objectContaining({
                        'X-RapidAPI-Key': 'test-api-key',
                        'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com',
                    }),
                })
            );
        });

        it('should handle API key missing', async () => {
            delete process.env.RAPIDAPI_KEY;
            client = new ExternalApiClient();

            await expect(client.fetchExercises()).rejects.toThrow(
                expect.objectContaining({
                    code: WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                    message: 'External API key not configured',
                })
            );
        });

        it('should handle rate limit errors', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 429,
                statusText: 'Too Many Requests',
            });

            await expect(client.fetchExercises()).rejects.toThrow(
                expect.objectContaining({
                    code: WorkoutErrorCode.RATE_LIMIT_EXCEEDED,
                    retryable: true,
                })
            );
        });

        it('should handle server errors', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 500,
                statusText: 'Internal Server Error',
            });

            await expect(client.fetchExercises()).rejects.toThrow(
                expect.objectContaining({
                    code: WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                    retryable: true,
                })
            );
        });

        it('should handle network errors', async () => {
            mockFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

            await expect(client.fetchExercises()).rejects.toThrow(
                expect.objectContaining({
                    code: WorkoutErrorCode.NETWORK_ERROR,
                    retryable: true,
                })
            );
        });

        it('should handle timeout errors', async () => {
            const abortError = new Error('The operation was aborted');
            abortError.name = 'AbortError';
            mockFetch.mockRejectedValueOnce(abortError);

            await expect(client.fetchExercises()).rejects.toThrow(
                expect.objectContaining({
                    code: WorkoutErrorCode.SEARCH_TIMEOUT,
                    retryable: true,
                })
            );
        });

        it('should build correct endpoint with body part filter', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => [],
            });

            await client.fetchExercises({ bodyPart: 'chest' });

            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/exercises/bodyPart/chest'),
                expect.any(Object)
            );
        });

        it('should build correct endpoint with equipment filter', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => [],
            });

            await client.fetchExercises({ equipment: 'dumbbell' });

            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/exercises/equipment/dumbbell'),
                expect.any(Object)
            );
        });

        it('should build correct endpoint with target filter', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => [],
            });

            await client.fetchExercises({ target: 'biceps' });

            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/exercises/target/biceps'),
                expect.any(Object)
            );
        });

        it('should include pagination parameters', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => [],
            });

            await client.fetchExercises({ limit: 10, offset: 20 });

            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('limit=10&offset=20'),
                expect.any(Object)
            );
        });
    });

    describe('fetchMuscles', () => {
        it('should fetch muscle list successfully', async () => {
            const mockMuscles = ['biceps', 'triceps', 'chest'];

            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => mockMuscles,
            });

            const result = await client.fetchMuscles();

            expect(result).toEqual(mockMuscles);
            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/exercises/targetList'),
                expect.any(Object)
            );
        });
    });

    describe('fetchEquipment', () => {
        it('should fetch equipment list successfully', async () => {
            const mockEquipment = ['dumbbell', 'barbell', 'body weight'];

            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => mockEquipment,
            });

            const result = await client.fetchEquipment();

            expect(result).toEqual(mockEquipment);
            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/exercises/equipmentList'),
                expect.any(Object)
            );
        });
    });

    describe('fetchBodyParts', () => {
        it('should fetch body parts list successfully', async () => {
            const mockBodyParts = ['chest', 'back', 'legs'];

            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => mockBodyParts,
            });

            const result = await client.fetchBodyParts();

            expect(result).toEqual(mockBodyParts);
            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/exercises/bodyPartList'),
                expect.any(Object)
            );
        });
    });

    describe('fetchExerciseById', () => {
        it('should fetch single exercise successfully', async () => {
            const mockExercise = {
                id: '1',
                name: 'Push-up',
                bodyPart: 'chest',
                equipment: 'body weight',
                gifUrl: 'https://example.com/pushup.gif',
                target: 'pectorals',
                secondaryMuscles: ['triceps'],
                instructions: ['Get into plank position', 'Lower body', 'Push up'],
            };

            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => mockExercise,
            });

            const result = await client.fetchExerciseById('1');

            expect(result).toEqual(mockExercise);
            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/exercises/exercise/1'),
                expect.any(Object)
            );
        });
    });

    describe('retry logic', () => {
        it('should retry on retryable errors', async () => {
            // First call fails with retryable error
            mockFetch
                .mockRejectedValueOnce(new TypeError('Failed to fetch'))
                .mockResolvedValueOnce({
                    ok: true,
                    status: 200,
                    json: async () => [],
                });

            const result = await client.fetchExercises();

            expect(result).toEqual([]);
            expect(mockFetch).toHaveBeenCalledTimes(2);
        });

        it('should not retry on non-retryable errors', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 404,
                statusText: 'Not Found',
            });

            await expect(client.fetchExercises()).rejects.toThrow();
            expect(mockFetch).toHaveBeenCalledTimes(1);
        });

        it('should respect maximum retry attempts', async () => {
            mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));

            await expect(client.fetchExercises()).rejects.toThrow();
            expect(mockFetch).toHaveBeenCalledTimes(4); // 1 initial + 3 retries
        });
    });

    describe('circuit breaker', () => {
        it('should open circuit breaker after multiple failures', async () => {
            // Simulate multiple failures
            mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));

            // Make multiple requests to trigger circuit breaker
            for (let i = 0; i < 5; i++) {
                try {
                    await client.fetchExercises();
                } catch (error) {
                    // Expected to fail
                }
            }

            // Next request should fail immediately with circuit breaker error
            await expect(client.fetchExercises()).rejects.toThrow(
                expect.objectContaining({
                    code: WorkoutErrorCode.CIRCUIT_BREAKER_OPEN,
                })
            );
        });
    });

    describe('rate limiting', () => {
        it('should enforce rate limits', async () => {
            mockFetch.mockResolvedValue({
                ok: true,
                status: 200,
                json: async () => [],
            });

            // Make requests up to the limit
            const promises = [];
            for (let i = 0; i < 101; i++) {
                promises.push(client.fetchExercises());
            }

            // The 101st request should be rate limited
            await expect(Promise.all(promises)).rejects.toThrow(
                expect.objectContaining({
                    code: WorkoutErrorCode.RATE_LIMIT_EXCEEDED,
                })
            );
        });
    });

    describe('healthCheck', () => {
        it('should return true when API is healthy', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => ['chest', 'back'],
            });

            const result = await client.healthCheck();

            expect(result).toBe(true);
        });

        it('should return false when API is unhealthy', async () => {
            mockFetch.mockRejectedValueOnce(new Error('API down'));

            const result = await client.healthCheck();

            expect(result).toBe(false);
        });
    });

    describe('getCircuitBreakerState', () => {
        it('should return circuit breaker state', () => {
            const state = client.getCircuitBreakerState();
            expect(state).toBe('CLOSED');
        });
    });
});