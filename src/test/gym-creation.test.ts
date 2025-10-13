import { featureAccessService } from '@/server/services/features/featureAccessService';
import { PermissionLevel } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the prisma client
const mockPrisma = {
    user: {
        findUnique: vi.fn(),
    },
    adminProfile: {
        findUnique: vi.fn(),
        create: vi.fn(),
    },
};

// Mock the prisma import
vi.mock('@/db', () => ({
    prisma: mockPrisma,
}));

describe('Gym Creation Feature Access', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should allow gym creation for users without admin profile', async () => {
        // Mock user without superadmin role
        mockPrisma.user.findUnique.mockResolvedValue({
            id: 'user-1',
            platformRoles: null,
        });

        // Mock no existing admin profile
        mockPrisma.adminProfile.findUnique.mockResolvedValue(null);

        // Mock admin profile creation
        mockPrisma.adminProfile.create.mockResolvedValue({
            id: 'admin-1',
            userId: 'user-1',
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        const result = await featureAccessService.checkConsolidatedFeatureAccess(
            'user-1',
            'GYM_CREATION'
        );

        expect(result.hasAccess).toBe(true);
        expect(result.permissionLevel).toBe(PermissionLevel.FULL);
        expect(mockPrisma.adminProfile.create).toHaveBeenCalledWith({
            data: { userId: 'user-1' }
        });
    });

    it('should allow gym creation for users with existing admin profile', async () => {
        // Mock user without superadmin role
        mockPrisma.user.findUnique.mockResolvedValue({
            id: 'user-1',
            platformRoles: null,
        });

        // Mock existing admin profile
        mockPrisma.adminProfile.findUnique.mockResolvedValue({
            id: 'admin-1',
            userId: 'user-1',
            createdGyms: [],
            managedGyms: [],
            platformSubscription: null,
        });

        const result = await featureAccessService.checkConsolidatedFeatureAccess(
            'user-1',
            'GYM_CREATION'
        );

        expect(result.hasAccess).toBe(true);
        expect(mockPrisma.adminProfile.create).not.toHaveBeenCalled();
    });

    it('should allow gym creation for superadmin users', async () => {
        // Mock superadmin user
        mockPrisma.user.findUnique.mockResolvedValue({
            id: 'user-1',
            platformRoles: 'SUPERADMIN',
        });

        const result = await featureAccessService.checkConsolidatedFeatureAccess(
            'user-1',
            'GYM_CREATION'
        );

        expect(result.hasAccess).toBe(true);
        expect(result.permissionLevel).toBe(PermissionLevel.FULL);
        // Should not check admin profile for superadmins
        expect(mockPrisma.adminProfile.findUnique).not.toHaveBeenCalled();
    });
});