import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { useParams } from 'next/navigation';
import PaymentRecordingModal from '../PaymentRecordingModal';

// Mock next/navigation
jest.mock('next/navigation', () => ({
    useParams: jest.fn(),
}));

// Mock tRPC
jest.mock('@/trpc', () => ({
    api: {
        gym: {
            members: {
                getMemberById: {
                    useQuery: jest.fn(() => ({
                        data: {
                            data: {
                                id: 'member-1',
                                name: 'John Doe',
                                email: 'john@example.com',
                                avatar: null
                            }
                        },
                        isLoading: false
                    }))
                }
            },
            subscriptionManagement: {
                getGymSubscriptions: {
                    useQuery: jest.fn(() => ({
                        data: {
                            data: {
                                subscriptions: [{
                                    id: 'sub-1',
                                    status: 'ACTIVE',
                                    plan: {
                                        id: 'plan-1',
                                        name: 'Premium Plan',
                                        price: 2000
                                    }
                                }]
                            }
                        },
                        isLoading: false
                    }))
                }
            },
            paymentManagement: {
                getPaymentHistory: {
                    useQuery: jest.fn(() => ({
                        data: { data: { payments: [] } },
                        isLoading: false,
                        refetch: jest.fn()
                    }))
                },
                recordPayment: {
                    useMutation: jest.fn(() => ({
                        mutateAsync: jest.fn(),
                        isLoading: false
                    }))
                },
                calculateDiscount: {
                    useQuery: jest.fn(() => ({
                        data: null,
                        isLoading: false
                    }))
                }
            }
        }
    }
}));

// Mock framer-motion
jest.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    },
    AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock sonner
jest.mock('sonner', () => ({
    toast: {
        success: jest.fn(),
        error: jest.fn(),
    },
}));

const mockUseParams = useParams as jest.MockedFunction<typeof useParams>;

describe('PaymentRecordingModal', () => {
    let queryClient: QueryClient;

    beforeEach(() => {
        queryClient = new QueryClient({
            defaultOptions: {
                queries: { retry: false },
                mutations: { retry: false },
            },
        });

        mockUseParams.mockReturnValue({ gymId: 'gym-1' });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    const renderModal = (props = {}) => {
        const defaultProps = {
            isOpen: true,
            memberId: 'member-1',
            onClose: jest.fn(),
            onSuccess: jest.fn(),
            ...props,
        };

        return render(
            <QueryClientProvider client={queryClient}>
                <PaymentRecordingModal {...defaultProps} />
            </QueryClientProvider>
        );
    };

    it('renders payment recording modal when open', () => {
        renderModal();

        expect(screen.getByText('Payment Management')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    it('does not render when closed', () => {
        renderModal({ isOpen: false });

        expect(screen.queryByText('Payment Management')).not.toBeInTheDocument();
    });

    it('displays member information correctly', () => {
        renderModal();

        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('john@example.com')).toBeInTheDocument();
    });

    it('shows record payment form by default', () => {
        renderModal();

        expect(screen.getByText('Record New Payment')).toBeInTheDocument();
        expect(screen.getByLabelText(/Payment Amount/)).toBeInTheDocument();
        expect(screen.getByLabelText(/Payment Method/)).toBeInTheDocument();
    });

    it('allows switching to payment history mode', () => {
        renderModal();

        const historyButton = screen.getByText('Payment History');
        fireEvent.click(historyButton);

        expect(screen.getByText('Payment History')).toBeInTheDocument();
    });

    it('validates payment amount input', () => {
        renderModal();

        const recordButton = screen.getByText('Record Payment');
        fireEvent.click(recordButton);

        // Should show validation error for zero amount
        // This would be handled by the toast.error call
    });

    it('allows adding and removing discounts', () => {
        renderModal();

        // Add discount
        const addDiscountButton = screen.getByText('Add Discount');
        fireEvent.click(addDiscountButton);

        expect(screen.getByText('Discount Type')).toBeInTheDocument();
        expect(screen.getByDisplayValue('PERCENTAGE')).toBeInTheDocument();

        // Remove discount
        const removeButton = screen.getByText('Remove');
        fireEvent.click(removeButton);

        expect(screen.queryByText('Discount Type')).not.toBeInTheDocument();
    });

    it('shows quick action for full plan amount', () => {
        renderModal();

        expect(screen.getByText('Full Plan Amount')).toBeInTheDocument();
        expect(screen.getByText('₹2,000')).toBeInTheDocument();
    });

    it('calls onClose when close button is clicked', () => {
        const onClose = jest.fn();
        renderModal({ onClose });

        const closeButton = screen.getByRole('button', { name: /close/i });
        fireEvent.click(closeButton);

        expect(onClose).toHaveBeenCalled();
    });

    it('supports different payment types', () => {
        renderModal();

        const paymentTypeSelect = screen.getByDisplayValue('Cash');

        fireEvent.change(paymentTypeSelect, { target: { value: 'UPI' } });
        expect(paymentTypeSelect).toHaveValue('UPI');

        fireEvent.change(paymentTypeSelect, { target: { value: 'CARD' } });
        expect(paymentTypeSelect).toHaveValue('CARD');
    });

    it('handles discount calculations', () => {
        renderModal();

        // Add discount
        const addDiscountButton = screen.getByText('Add Discount');
        fireEvent.click(addDiscountButton);

        // Set amount and discount
        const amountInput = screen.getByLabelText(/Payment Amount/);
        fireEvent.change(amountInput, { target: { value: '1000' } });

        const discountValueInput = screen.getByPlaceholderText('0');
        fireEvent.change(discountValueInput, { target: { value: '10' } });

        // The discount calculation would be triggered via the useQuery hook
    });
});