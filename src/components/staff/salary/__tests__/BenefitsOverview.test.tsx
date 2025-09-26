import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import BenefitsOverview from '../BenefitsOverview';

// Mock the dependencies
vi.mock('next/navigation', () => ({
    useParams: () => ({ gymId: 'test-gym-id' })
}));

vi.mock('@clerk/nextjs', () => ({
    useUser: () => ({ user: { id: 'test-user-id' } })
}));

vi.mock('sonner', () => ({
    toast: {
        error: vi.fn()
    }
}));

// Mock tRPC
const mockBenefitsQuery = vi.fn();
vi.mock('@/trpc', () => ({
    api: {
        gym: {
            staffSalary: {
                getBenefits: {
                    useQuery: mockBenefitsQuery
                }
            }
        }
    }
}));

describe('BenefitsOverview', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders loading state', () => {
        mockBenefitsQuery.mockReturnValue({
            data: undefined,
            isLoading: true,
            error: null,
            isRefetching: false
        });

        render(<BenefitsOverview />);

        expect(screen.getByText('Benefits Overview')).toBeInTheDocument();
        expect(screen.getAllByRole('generic', { name: /animate-pulse/ })).toBeTruthy();
    });

    it('renders error state', () => {
        const mockError = { message: 'Failed to fetch benefits' };
        mockBenefitsQuery.mockReturnValue({
            data: undefined,
            isLoading: false,
            error: mockError,
            isRefetching: false
        });

        render(<BenefitsOverview />);

        expect(screen.getByText('Failed to Load Benefits')).toBeInTheDocument();
        expect(screen.getByText('Failed to fetch benefits')).toBeInTheDocument();
        expect(screen.getByText('Try Again')).toBeInTheDocument();
    });

    it('renders empty state when no benefits data', () => {
        mockBenefitsQuery.mockReturnValue({
            data: { data: null },
            isLoading: false,
            error: null,
            isRefetching: false
        });

        render(<BenefitsOverview />);

        expect(screen.getByText('No Benefits Configured')).toBeInTheDocument();
        expect(screen.getByText('No employment benefits have been configured for your profile yet.')).toBeInTheDocument();
    });

    it('renders benefits data correctly', async () => {
        const mockBenefitsData = {
            employmentBenefits: {
                annualLeave: 25,
                sickLeave: 10,
                personalLeave: 5,
                paidHolidays: ['Christmas Day', 'New Year\'s Day']
            },
            benefitTags: ['Health Insurance', 'Gym Membership'],
            deductionPolicies: [
                {
                    id: '1',
                    name: 'Tax Deduction',
                    type: 'PERCENTAGE',
                    amount: 20,
                    description: 'Income tax',
                    calculationBasis: 'Gross Pay'
                },
                {
                    id: '2',
                    name: 'Parking Fee',
                    type: 'FIXED',
                    amount: 50,
                    description: 'Monthly parking'
                }
            ]
        };

        mockBenefitsQuery.mockReturnValue({
            data: { data: mockBenefitsData },
            isLoading: false,
            error: null,
            isRefetching: false
        });

        render(<BenefitsOverview />);

        await waitFor(() => {
            expect(screen.getByText('Benefits Overview')).toBeInTheDocument();
        });

        // Check Time Off section
        expect(screen.getByText('Time Off')).toBeInTheDocument();
        expect(screen.getByText('Annual Leave')).toBeInTheDocument();
        expect(screen.getByText('25 days')).toBeInTheDocument();
        expect(screen.getByText('Sick Leave')).toBeInTheDocument();
        expect(screen.getByText('10 days')).toBeInTheDocument();
        expect(screen.getByText('Personal Leave')).toBeInTheDocument();
        expect(screen.getByText('5 days')).toBeInTheDocument();

        // Check Paid Holidays section
        expect(screen.getByText('Paid Holidays')).toBeInTheDocument();
        expect(screen.getByText('Christmas Day')).toBeInTheDocument();
        expect(screen.getByText('New Year\'s Day')).toBeInTheDocument();

        // Check Additional Benefits section
        expect(screen.getByText('Additional Benefits')).toBeInTheDocument();
        expect(screen.getByText('Health Insurance')).toBeInTheDocument();
        expect(screen.getByText('Gym Membership')).toBeInTheDocument();

        // Check Deductions section
        expect(screen.getByText('Deductions')).toBeInTheDocument();
        expect(screen.getByText('Tax Deduction')).toBeInTheDocument();
        expect(screen.getByText('20%')).toBeInTheDocument();
        expect(screen.getByText('Parking Fee')).toBeInTheDocument();
        expect(screen.getByText('$50')).toBeInTheDocument();

        // Check summary cards
        expect(screen.getByText('Leave Entitlements')).toBeInTheDocument();
        expect(screen.getByText('25')).toBeInTheDocument(); // Annual leave days
        expect(screen.getByText('Active Benefits')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument(); // Benefit packages count
        expect(screen.getByText('Deduction Policies')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument(); // Deduction policies count
    });

    it('handles benefits data without optional fields', async () => {
        const mockBenefitsData = {
            employmentBenefits: {
                annualLeave: 20,
                sickLeave: 8,
                personalLeave: undefined,
                paidHolidays: []
            },
            benefitTags: [],
            deductionPolicies: []
        };

        mockBenefitsQuery.mockReturnValue({
            data: { data: mockBenefitsData },
            isLoading: false,
            error: null,
            isRefetching: false
        });

        render(<BenefitsOverview />);

        await waitFor(() => {
            expect(screen.getByText('Benefits Overview')).toBeInTheDocument();
        });

        // Should only show Time Off section
        expect(screen.getByText('Time Off')).toBeInTheDocument();
        expect(screen.getByText('Annual Leave')).toBeInTheDocument();
        expect(screen.getByText('20 days')).toBeInTheDocument();
        expect(screen.getByText('Sick Leave')).toBeInTheDocument();
        expect(screen.getByText('8 days')).toBeInTheDocument();

        // Should not show Personal Leave since it's undefined
        expect(screen.queryByText('Personal Leave')).not.toBeInTheDocument();

        // Should not show other sections since they're empty
        expect(screen.queryByText('Paid Holidays')).not.toBeInTheDocument();
        expect(screen.queryByText('Additional Benefits')).not.toBeInTheDocument();
        expect(screen.queryByText('Deductions')).not.toBeInTheDocument();

        // Check summary cards show correct values
        expect(screen.getByText('20')).toBeInTheDocument(); // Annual leave days
        expect(screen.getByText('0')).toBeInTheDocument(); // No benefit packages
    });
});