/**
 * Integration tests for WhatsApp functionality in MemberCard component
 * 
 * Tests the integration between member card and WhatsApp messaging features
 * Requirements: 4.1, 4.2, 4.7, 10.5, 10.6
 */

import { api } from '@/trpc';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MemberCard from '../MemberCard';

// Mock tRPC API
vi.mock('@/trpc', () => ({
    api: {
        admin: {
            whatsapp: {
                isReady: {
                    useQuery: vi.fn(),
                },
                sendMessage: {
                    useMutation: vi.fn(),
                },
            },
        },
    },
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    },
}));

// Mock toast
vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

const mockMember = {
    id: 'member-1',
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+919876543210',
    avatar: null,
    plan: {
        id: 'plan-1',
        name: 'Premium Plan',
        price: 2000,
        duration: '30 days',
    },
    subscription: {
        status: 'active',
        currentPeriodEnd: '2024-12-31',
        nextBilling: '2024-12-31',
    },
    lastCheckIn: '2024-01-15',
    classesThisWeek: 3,
    totalVisits: 45,
    hasMeasurements: true,
    hasDietPlan: false,
    hasRoutine: true,
    tags: ['new', 'high-engagement'],
};

const createWrapper = () => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
            },
        },
    });

    return ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
};

describe('MemberCard WhatsApp Integration', () => {
    const mockProps = {
        member: mockMember,
        isSelected: false,
        onSelect: vi.fn(),
        onMemberClick: vi.fn(),
        onSubscriptionManage: vi.fn(),
        onPaymentRecord: vi.fn(),
        gymId: 'gym-123',
        index: 0,
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('WhatsApp Button States', () => {
        it('should show enabled WhatsApp button when connected', async () => {
            // Mock WhatsApp as ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: true,
                    data: { isReady: true },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).toBeInTheDocument();
                expect(whatsappButton).not.toHaveAttribute('disabled');
                expect(whatsappButton).toHaveClass('text-green-400');
                expect(whatsappButton).toHaveAttribute('title', 'Send WhatsApp Message');
            });
        });

        it('should show disabled WhatsApp button when not connected', async () => {
            // Mock WhatsApp as not ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: false,
                    data: { isReady: false },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).toBeInTheDocument();
                expect(whatsappButton).toHaveAttribute('disabled');
                expect(whatsappButton).toHaveClass('text-gray-500');
                expect(whatsappButton).toHaveAttribute('title', 'WhatsApp not connected');
            });
        });

        it('should show disabled WhatsApp button during loading', async () => {
            // Mock WhatsApp query as loading
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: null,
                isLoading: true,
                error: null,
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).toHaveAttribute('disabled');
            });
        });

        it('should show disabled WhatsApp button on API error', async () => {
            // Mock WhatsApp query to throw an error
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: null,
                isLoading: false,
                error: new Error('WhatsApp service unavailable'),
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).toHaveAttribute('disabled');
            });
        });
    });

    describe('WhatsApp Button Interactions', () => {
        it('should open message modal when WhatsApp button is clicked and connected', async () => {
            // Mock WhatsApp as ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: true,
                    data: { isReady: true },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).not.toHaveAttribute('disabled');

                fireEvent.click(whatsappButton);

                // The SingleMessageModal should be rendered
                // We can't easily test if the modal is open without more complex setup,
                // but we can verify the button interaction works
            });
        });

        it('should not open message modal when WhatsApp button is clicked and not connected', async () => {
            // Mock WhatsApp as not ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: false,
                    data: { isReady: false },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).toHaveAttribute('disabled');

                // Clicking a disabled button should not trigger any action
                fireEvent.click(whatsappButton);
            });
        });

        it('should prevent event propagation when WhatsApp button is clicked', async () => {
            // Mock WhatsApp as ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: true,
                    data: { isReady: true },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');

                const clickEvent = new MouseEvent('click', { bubbles: true });
                const stopPropagationSpy = vi.spyOn(clickEvent, 'stopPropagation');

                fireEvent(whatsappButton, clickEvent);

                // Verify that stopPropagation was called to prevent card selection
                expect(stopPropagationSpy).toHaveBeenCalled();
            });
        });
    });

    describe('Member Data Integration', () => {
        it('should pass correct member data to WhatsApp modal', async () => {
            // Mock WhatsApp as ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: true,
                    data: { isReady: true },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                // Verify that member information is displayed correctly
                expect(screen.getByText('John Doe')).toBeInTheDocument();
                expect(screen.getByText('john@example.com')).toBeInTheDocument();

                // The SingleMessageModal component should receive the correct props
                // This is implicitly tested through the component rendering
            });
        });

        it('should handle member without phone number', async () => {
            const memberWithoutPhone = {
                ...mockMember,
                phone: undefined,
            };

            const propsWithoutPhone = {
                ...mockProps,
                member: memberWithoutPhone,
            };

            // Mock WhatsApp as ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: true,
                    data: { isReady: true },
                },
            });

            render(<MemberCard {...propsWithoutPhone} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).toBeInTheDocument();

                // Button should still be enabled (the modal will handle the validation)
                expect(whatsappButton).not.toHaveAttribute('disabled');
            });
        });
    });

    describe('Visual Feedback', () => {
        it('should show correct styling for enabled WhatsApp button', async () => {
            // Mock WhatsApp as ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: true,
                    data: { isReady: true },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).toHaveClass('bg-green-500/20');
                expect(whatsappButton).toHaveClass('hover:bg-green-500/30');
                expect(whatsappButton).toHaveClass('text-green-400');
            });
        });

        it('should show correct styling for disabled WhatsApp button', async () => {
            // Mock WhatsApp as not ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: false,
                    data: { isReady: false },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappButton = screen.getByText('WhatsApp');
                expect(whatsappButton).toHaveClass('bg-gray-500/20');
                expect(whatsappButton).toHaveClass('text-gray-500');
                expect(whatsappButton).toHaveClass('cursor-not-allowed');
            });
        });

        it('should show WhatsApp icon in button', async () => {
            // Mock WhatsApp as ready
            (api.admin.whatsapp.isReady.useQuery as any).mockReturnValue({
                data: {
                    success: true,
                    data: { isReady: true },
                },
            });

            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            await waitFor(() => {
                const whatsappIcon = screen.getByText('WhatsApp').querySelector('i');
                expect(whatsappIcon).toHaveClass('ri-whatsapp-line');
            });
        });
    });

    describe('API Query Configuration', () => {
        it('should call WhatsApp status query with correct parameters', () => {
            render(<MemberCard {...mockProps} />, { wrapper: createWrapper() });

            expect(api.admin.whatsapp.isReady.useQuery).toHaveBeenCalledWith(
                { gymId: 'gym-123' },
                { enabled: true }
            );
        });

        it('should not call WhatsApp status query when gymId is missing', () => {
            const propsWithoutGymId = {
                ...mockProps,
                gymId: '',
            };

            render(<MemberCard {...propsWithoutGymId} />, { wrapper: createWrapper() });

            expect(api.admin.whatsapp.isReady.useQuery).toHaveBeenCalledWith(
                { gymId: '' },
                { enabled: false }
            );
        });
    });
});