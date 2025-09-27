import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PayrollHistory from '../PayrollHistory';

// Mock the dependencies
vi.mock('next/navigation', () => ({
    useParams: () => ({ gymId: 'test-gym-id' })
}));

vi.mock('@clerk/nextjs', () => ({
    useUser: () => ({ user: { id: 'test-user-id' } })
}));

vi.mock('@/trpc', () => ({
    api: {
        gym: {
            staffSalary: {
                getPayrollHistory: {
                    useQuery: vi.fn(() => ({
                        data: null,
                        isLoading: true,
                        error: null,
                        refetch: vi.fn(),
                        isRefetching: false
                    }))
                },
                downloadPayslip: {
                    useMutation: vi.fn(() => ({
                        mutate: vi.fn(),
                        isPending: false,
                        isError: false,
                        error: null
                    }))
                }
            }
        }
    }
}));

vi.mock('sonner', () => ({
    toast: {
        error: vi.fn(),
        success: vi.fn(),
        loading: vi.fn(),
        dismiss: vi.fn()
    }
}));

describe('PayrollHistory', () => {
    it('renders loading state correctly', () => {
        render(<PayrollHistory />);

        expect(screen.getByText('Payroll History')).toBeInTheDocument();
        expect(screen.getByText('Payroll History').closest('div')).toHaveClass('animate-pulse');
    });

    it('renders component without crashing', () => {
        expect(() => render(<PayrollHistory />)).not.toThrow();
    });
});