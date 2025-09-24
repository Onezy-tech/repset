/**
 * Staff Invite Creation Tests
 * Tests for the comprehensive staff invitation system
 */

import { ContractType, SalaryType, ShiftType, StaffRoleType } from '@/types/staff-roles';
import { beforeEach, describe, it } from 'node:test';
import { createStaffInvite } from '../createStaffInvite';

// Mock the dependencies
jest.mock('@/db', () => ({
    prisma: {
        adminProfile: {
            findFirst: jest.fn(),
        },
        gym: {
            findFirst: jest.fn(),
            findUnique: jest.fn(),
        },
        user: {
            findUnique: jest.fn(),
            findMany: jest.fn(),
        },
        staffInvite: {
            findFirst: jest.fn(),
        },
    },
}));

jest.mock('../staffInviteDatabaseOperations', () => ({
    createStaffInvitationTransaction: jest.fn(),
    updateStaffInvitationStatus: jest.fn(),
}));

jest.mock('../employmentDetailsProcessor', () => ({
    validateEmploymentDetails: jest.fn(() => ({ isValid: true, errors: [], warnings: [] })),
    enhanceEmploymentDetailsWithDefaults: jest.fn((details) => details),
    prepareEmploymentDetailsForStorage: jest.fn((details) => details),
    mapRoleTypeToDepartment: jest.fn(() => 'Training & Fitness'),
}));

jest.mock('@/server/services/email/emailNotificationService', () => ({
    getEmailNotificationService: jest.fn(() => ({
        sendStaffInvitation: jest.fn(() => Promise.resolve(true)),
    })),
}));

describe('Staff Invite Creation', () => {
    const mockContext = {
        prisma: {
            adminProfile: {
                findFirst: jest.fn(),
            },
            gym: {
                findFirst: jest.fn(),
                findUnique: jest.fn(),
            },
            user: {
                findUnique: jest.fn(),
                findMany: jest.fn(),
            },
            staffInvite: {
                findFirst: jest.fn(),
            },
        } as any,
        user: {
            id: 'test-user-id',
        },
    };

    const validEmploymentDetails = {
        baseSalary: 50000,
        salaryType: SalaryType.MONTHLY,
        currency: 'INR',
        workingHours: {
            regularHoursPerWeek: 40,
            regularHoursPerDay: 8,
            workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            startTime: '09:00',
            endTime: '17:00',
        },
        shiftPattern: {
            type: ShiftType.FIXED,
        },
        annualLeaveEntitlement: 21,
        sickLeaveEntitlement: 10,
        contractType: ContractType.FULL_TIME,
    };

    const validStaffInviteData = {
        gymId: 'test-gym-id',
        name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        roleType: StaffRoleType.PERSONAL_TRAINER,
        department: 'Training',
        startDate: '2024-01-01',
        employmentDetails: validEmploymentDetails,
        invitedByAdminProfileId: 'test-admin-id',
    };

    beforeEach(() => {
        jest.clearAllMocks();

        // Setup default mocks
        mockContext.prisma.adminProfile.findFirst.mockResolvedValue({
            id: 'test-admin-id',
            userId: 'test-user-id',
        });

        mockContext.prisma.gym.findFirst.mockResolvedValue({
            id: 'test-gym-id',
            name: 'Test Gym',
            creator: {
                user: {
                    name: 'Admin User',
                },
            },
        });

        mockContext.prisma.gym.findUnique.mockResolvedValue({
            id: 'test-gym-id',
            name: 'Test Gym',
        });

        mockContext.prisma.user.findUnique.mockResolvedValue(null);
        mockContext.prisma.user.findMany.mockResolvedValue([]);
        mockContext.prisma.staffInvite.findFirst.mockResolvedValue(null);
    });

    describe('createStaffInvite', () => {
        it('should validate required parameters', async () => {
            const { createStaffInvitationTransaction } = require('../staffInviteDatabaseOperations');
            createStaffInvitationTransaction.mockResolvedValue({
                staffInvite: {
                    id: 'new-invite-id',
                    token: 'test-token',
                },
                staffProfile: {
                    id: 'new-staff-profile-id',
                },
                tempClerkId: 'temp-clerk-id',
            });

            await expect(createStaffInvite(mockContext, validStaffInviteData))
                .resolves.toBeDefined();
        });

        it('should reject invitation if admin profile not found', async () => {
            mockContext.prisma.adminProfile.findFirst.mockResolvedValue(null);

            await expect(createStaffInvite(mockContext, validStaffInviteData))
                .rejects.toThrow('Admin profile not found');
        });

        it('should reject invitation if gym access denied', async () => {
            mockContext.prisma.gym.findFirst.mockResolvedValue(null);

            await expect(createStaffInvite(mockContext, validStaffInviteData))
                .rejects.toThrow("You don't have permission to invite staff to this gym");
        });

        it('should reject invitation if user already has access', async () => {
            mockContext.prisma.user.findUnique.mockResolvedValue({
                id: 'existing-user',
                userRoles: [{ gymId: 'test-gym-id' }],
            });

            await expect(createStaffInvite(mockContext, validStaffInviteData))
                .rejects.toThrow('This user already has access to the gym');
        });

        it('should reject invitation if pending invite exists', async () => {
            mockContext.prisma.staffInvite.findFirst.mockResolvedValue({
                id: 'existing-invite',
                status: 'PENDING',
            });

            await expect(createStaffInvite(mockContext, validStaffInviteData))
                .rejects.toThrow('A pending invitation already exists for this email');
        });

        it('should handle employment details validation failure', async () => {
            const { validateEmploymentDetails } = require('../employmentDetailsProcessor');
            validateEmploymentDetails.mockReturnValue({
                isValid: false,
                errors: ['Invalid salary amount'],
                warnings: [],
            });

            await expect(createStaffInvite(mockContext, validStaffInviteData))
                .rejects.toThrow('Employment details validation failed: Invalid salary amount');
        });
    });
});