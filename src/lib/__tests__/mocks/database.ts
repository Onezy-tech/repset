import { vi } from 'vitest';

// Mock Prisma Client for tests
export const createMockPrisma = () => ({
    gym: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
    },
    user: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    },
    adminProfile: {
        findUnique: vi.fn(),
        create: vi.fn(),
        upsert: vi.fn(),
    },
    gymSubscription: {
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
    },
    payment: {
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
    },
    attendance: {
        findMany: vi.fn(),
        create: vi.fn(),
    },
    securityAuditLog: {
        create: vi.fn(),
        findMany: vi.fn(),
        groupBy: vi.fn(),
    },
    subscriptionAuditLog: {
        create: vi.fn(),
    },
    $transaction: vi.fn(),
});

// Mock service context for tests
export const createMockServiceContext = (overrides = {}) => ({
    prisma: createMockPrisma(),
    gymId: 'test-gym-id',
    userId: 'test-user-id',
    ...overrides,
});

// Mock external API responses
export const mockExerciseApiResponse = {
    success: true,
    data: [
        {
            id: '1',
            name: 'Push Up',
            muscle: 'chest',
            equipment: 'body weight',
            difficulty: 'BEGINNER',
            instructions: ['Start in plank position', 'Lower body', 'Push back up'],
        },
        {
            id: '2',
            name: 'Pull Up',
            muscle: 'back',
            equipment: 'pull-up bar',
            difficulty: 'INTERMEDIATE',
            instructions: ['Hang from bar', 'Pull body up', 'Lower down'],
        },
    ],
};

export const mockFilterOptions = {
    muscles: ['abs', 'back', 'biceps', 'calves', 'chest', 'deltoids', 'forearms', 'glutes', 'hamstrings', 'lats', 'legs', 'quadriceps', 'shoulders', 'traps', 'triceps'],
    equipment: ['barbell', 'bench', 'body weight', 'cable', 'dumbbell', 'kettlebell', 'leg press', 'machine', 'medicine ball', 'pull-up bar', 'resistance band', 'smith machine', 'stability ball', 'treadmill'],
    bodyParts: ['abs', 'arms', 'back', 'calves', 'cardio', 'chest', 'glutes', 'legs', 'lower arms', 'lower legs', 'neck', 'shoulders', 'upper arms', 'upper legs', 'waist'],
    difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
    goals: ['WEIGHT_LOSS', 'MUSCLE_GAIN', 'STRENGTH', 'ENDURANCE', 'FLEXIBILITY', 'GENERAL_FITNESS'],
};