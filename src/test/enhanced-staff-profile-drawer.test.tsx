/**
 * Enhanced Staff Profile Drawer Component Tests
 * Tests for the comprehensive staff profile display and editing functionality
 */

import EnhancedStaffProfileDrawer from '@/components/admin/management/staff/EnhancedStaffProfileDrawer';
import { api } from '@/trpc';
import { EnhancedStaffProfile } from '@/types/enhanced-staff';
import { ContractType, SalaryType, ShiftType, StaffRoleType, StaffStatus } from '@/types/staff-roles';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock tRPC
vi.mock('@/trpc', () => ({
    api: {
        gym: {
            enhancedStaff: {
                getStaffProfile: {
                    useQuery: vi.fn()
                },
                updateStaffProfile: {
                    useMutation: vi.fn()
                }
            }
        }
    }
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>
    },
    AnimatePresence: ({ children }: any) => children
}));

// Mock sonner
vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn()
    }
}));

const mockStaffProfile: EnhancedStaffProfile = {
    id: 'staff-1',
    userId: 'user-1',
    gymId: 'gym-1',
    employeeId: 'EMP-001',
    startDate: new Date('2024-01-01'),
    status: StaffStatus.ACTIVE,
    roleType: StaffRoleType.PERSONAL_TRAINER,
    department: 'Fitness',
    employmentDetails: {
        baseSalary: 50000,
        salaryType: SalaryType.MONTHLY,
        currency: 'INR',
        workingHours: {
            regularHoursPerWeek: 40,
            regularHoursPerDay: 8,
            workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            startTime: '09:00',
            endTime: '17:00'
        },
        shiftPattern: {
            type: ShiftType.FIXED
        },
        overtimeRate: 1.5,
        annualLeaveEntitlement: 21,
        sickLeaveEntitlement: 10,
        paidHolidays: ['New Year', 'Christmas', 'Diwali'],
        deductionPolicies: [
            {
                id: 'policy-1',
                name: 'Late Penalty',
                description: 'Penalty for late arrival',
                type: 'LATE_PENALTY' as any,
                amount: 100,
                isActive: true
            }
        ],
        benefits: ['Health Insurance', 'Gym Membership'],
        contractType: ContractType.FULL_TIME,
        probationPeriod: 90,
        noticePeriod: 30
    },
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
};

describe('EnhancedStaffProfileDrawer', () => {
    const mockProps = {
        staffId: 'staff-1',
        isOpen: true,
        onClose: vi.fn(),
        onUpdate: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should render staff profile information correctly', async () => {
        const mockUseQuery = vi.fn().mockReturnValue({
            data: { data: mockStaffProfile },
            isLoading: false,
            error: null,
            refetch: vi.fn()
        });

        const mockUseMutation = vi.fn().mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        (api.gym.enhancedStaff.getStaffProfile.useQuery as any).mockImplementation(mockUseQuery);
        (api.gym.enhancedStaff.updateStaffProfile.useMutation as any).mockImplementation(mockUseMutation);

        render(<EnhancedStaffProfileDrawer {...mockProps} />);

        await waitFor(() => {
            expect(screen.getByText('Enhanced Staff Profile')).toBeInTheDocument();
            expect(screen.getByText('Employee #EMP-001')).toBeInTheDocument();
            expect(screen.getByText('Fitness')).toBeInTheDocument();
            expect(screen.getByText('Personal Trainer')).toBeInTheDocument();
            expect(screen.getByText('Active')).toBeInTheDocument();
        });
    });

    it('should display employment details correctly', async () => {
        const mockUseQuery = vi.fn().mockReturnValue({
            data: { data: mockStaffProfile },
            isLoading: false,
            error: null,
            refetch: vi.fn()
        });

        const mockUseMutation = vi.fn().mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        (api.gym.enhancedStaff.getStaffProfile.useQuery as any).mockImplementation(mockUseQuery);
        (api.gym.enhancedStaff.updateStaffProfile.useMutation as any).mockImplementation(mockUseMutation);

        render(<EnhancedStaffProfileDrawer {...mockProps} />);

        // Click on Employment Details tab
        fireEvent.click(screen.getByText('Employment Details'));

        await waitFor(() => {
            expect(screen.getByText('Salary Information')).toBeInTheDocument();
            expect(screen.getByText('₹50,000')).toBeInTheDocument();
            expect(screen.getByText('Monthly')).toBeInTheDocument();
            expect(screen.getByText('40 hours')).toBeInTheDocument();
            expect(screen.getByText('21 days/year')).toBeInTheDocument();
            expect(screen.getByText('Full Time')).toBeInTheDocument();
        });
    });

    it('should enable editing mode when edit button is clicked', async () => {
        const mockUseQuery = vi.fn().mockReturnValue({
            data: { data: mockStaffProfile },
            isLoading: false,
            error: null,
            refetch: vi.fn()
        });

        const mockUseMutation = vi.fn().mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        (api.gym.enhancedStaff.getStaffProfile.useQuery as any).mockImplementation(mockUseQuery);
        (api.gym.enhancedStaff.updateStaffProfile.useMutation as any).mockImplementation(mockUseMutation);

        render(<EnhancedStaffProfileDrawer {...mockProps} />);

        await waitFor(() => {
            expect(screen.getByText('Edit Profile')).toBeInTheDocument();
        });

        // Click edit button
        fireEvent.click(screen.getByText('Edit Profile'));

        await waitFor(() => {
            expect(screen.getByText('Save Changes')).toBeInTheDocument();
            expect(screen.getByText('Cancel')).toBeInTheDocument();
            expect(screen.getByText('Editing Mode')).toBeInTheDocument();
        });
    });

    it('should show loading state correctly', () => {
        const mockUseQuery = vi.fn().mockReturnValue({
            data: null,
            isLoading: true,
            error: null,
            refetch: vi.fn()
        });

        const mockUseMutation = vi.fn().mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        (api.gym.enhancedStaff.getStaffProfile.useQuery as any).mockImplementation(mockUseQuery);
        (api.gym.enhancedStaff.updateStaffProfile.useMutation as any).mockImplementation(mockUseMutation);

        render(<EnhancedStaffProfileDrawer {...mockProps} />);

        expect(screen.getByText('Loading staff profile...')).toBeInTheDocument();
    });

    it('should show error state correctly', () => {
        const mockUseQuery = vi.fn().mockReturnValue({
            data: null,
            isLoading: false,
            error: { message: 'Failed to load profile' },
            refetch: vi.fn()
        });

        const mockUseMutation = vi.fn().mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        (api.gym.enhancedStaff.getStaffProfile.useQuery as any).mockImplementation(mockUseQuery);
        (api.gym.enhancedStaff.updateStaffProfile.useMutation as any).mockImplementation(mockUseMutation);

        render(<EnhancedStaffProfileDrawer {...mockProps} />);

        expect(screen.getByText('Failed to Load Profile')).toBeInTheDocument();
        expect(screen.getByText('Failed to load profile')).toBeInTheDocument();
    });

    it('should not render when not open', () => {
        const mockUseQuery = vi.fn().mockReturnValue({
            data: { data: mockStaffProfile },
            isLoading: false,
            error: null,
            refetch: vi.fn()
        });

        (api.gym.enhancedStaff.getStaffProfile.useQuery as any).mockImplementation(mockUseQuery);

        const { container } = render(
            <EnhancedStaffProfileDrawer {...mockProps} isOpen={false} />
        );

        expect(container.firstChild).toBeNull();
    });

    it('should call onClose when close button is clicked', async () => {
        const mockUseQuery = vi.fn().mockReturnValue({
            data: { data: mockStaffProfile },
            isLoading: false,
            error: null,
            refetch: vi.fn()
        });

        const mockUseMutation = vi.fn().mockReturnValue({
            mutate: vi.fn(),
            isPending: false
        });

        (api.gym.enhancedStaff.getStaffProfile.useQuery as any).mockImplementation(mockUseQuery);
        (api.gym.enhancedStaff.updateStaffProfile.useMutation as any).mockImplementation(mockUseMutation);

        render(<EnhancedStaffProfileDrawer {...mockProps} />);

        await waitFor(() => {
            const closeButton = screen.getByRole('button', { name: /close/i });
            fireEvent.click(closeButton);
        });

        expect(mockProps.onClose).toHaveBeenCalled();
    });
});