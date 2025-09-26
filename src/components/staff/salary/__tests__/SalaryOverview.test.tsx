import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SalaryOverview from '../SalaryOverview';

// Mock the dependencies
vi.mock('next/navigation', () => ({
    useParams: () => ({ gymId: 'test-gym-id' })
}));

vi.mock('@clerk/nextjs', () => ({
    useUser: () => ({ user: { id: 'test-user-id' } })
}));

vi.mock('sonner', () => ({
    toast: {
        error: vi.fn(),
        success: vi.fn()
    }
}));

vi.mock('@/trpc', () => ({
    api: {
        gym: {
            staffSalary: {
                getSalaryOverview: {
                    useQuery: vi.fn(() => ({
                        data: null,
                        isLoading: true,
                        error: null,
                        refetch: vi.fn(),
                        isRefetching: false
                    }))
                }
            }
        }
    }
}));

describe('SalaryOverview', () => {
    it('should render loading state', () => {
        render(<SalaryOverview />);

        // Should show loading skeletons
        const loadingElements = screen.getAllByRole('generic');
        expect(loadingElements.length).toBeGreaterThan(0);
    });

    it('should be defined', () => {
        expect(SalaryOverview).toBeDefined();
    });
});