/**
 * WhatsApp Header Button Component Tests
 * 
 * Tests for status display and user interactions
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 10.5, 10.6
 */

import { api } from '@/trpc';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import WhatsAppHeaderButton from '../WhatsAppHeaderButton';

// Mock the tRPC API
jest.mock('@/trpc/react', () => ({
    api: {
        admin: {
            whatsapp: {
                getConnectionStatus: {
                    useQuery: jest.fn(),
                },
                getCredentials: {
                    useQuery: jest.fn(),
                },
            },
        },
    },
}));

// Mock Lucide React icons
jest.mock('lucide-react', () => ({
    MessageCircle: ({ className }: { className?: string }) => (
        <div data-testid="message-circle-icon" className={className} />
    ),
}));

// Mock UI components
jest.mock('@/components/ui/button', () => ({
    Button: ({ children, onClick, disabled, className, ...props }: any) => (
        <button
            onClick={onClick}
            disabled={disabled}
            className={className}
            data-testid="whatsapp-button"
            {...props}
        >
            {children}
        </button>
    ),
}));

jest.mock('@/components/ui/tooltip', () => ({
    Tooltip: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    TooltipTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    TooltipContent: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="tooltip-content">{children}</div>
    ),
}));

describe('WhatsAppHeaderButton', () => {
    const mockProps = {
        gymId: 'test-gym-id',
        onSetupClick: jest.fn(),
    };

    const mockConnectionQuery = jest.mocked(api.admin.whatsapp.getConnectionStatus.useQuery);
    const mockCredentialsQuery = jest.mocked(api.admin.whatsapp.getCredentials.useQuery);

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('Loading State', () => {
        it('should show loading state when queries are loading', () => {
            mockConnectionQuery.mockReturnValue({
                data: undefined,
                isLoading: true,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: undefined,
                isLoading: true,
            } as any);

            render(<WhatsAppHeaderButton {...mockProps} />);

            const button = screen.getByTestId('whatsapp-button');
            expect(button).toBeDisabled();

            const tooltip = screen.getByTestId('tooltip-content');
            expect(tooltip).toHaveTextContent('Loading WhatsApp status...');
        });
    });

    describe('Not Configured State', () => {
        it('should show not configured state when no credentials exist', () => {
            mockConnectionQuery.mockReturnValue({
                data: undefined,
                isLoading: false,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: false },
                },
                isLoading: false,
            } as any);

            render(<WhatsAppHeaderButton {...mockProps} />);

            const tooltip = screen.getByTestId('tooltip-content');
            expect(tooltip).toHaveTextContent('WhatsApp not configured');

            const icon = screen.getByTestId('message-circle-icon');
            expect(icon).toHaveClass('text-gray-400');
        });
    });

    describe('Connected State', () => {
        it('should show connected state when WhatsApp is ready', async () => {
            const mockRefetch = jest.fn();

            mockConnectionQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { ready: true, name: 'Test User' },
                },
                isLoading: false,
                refetch: mockRefetch,
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            } as any);

            render(<WhatsAppHeaderButton {...mockProps} />);

            await waitFor(() => {
                const tooltip = screen.getByTestId('tooltip-content');
                expect(tooltip).toHaveTextContent('WhatsApp Connected (Test User)');
            });

            const icon = screen.getByTestId('message-circle-icon');
            expect(icon).toHaveClass('text-green-400');
        });

        it('should show connected state without name when name is not available', async () => {
            mockConnectionQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { ready: true },
                },
                isLoading: false,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            } as any);

            render(<WhatsAppHeaderButton {...mockProps} />);

            await waitFor(() => {
                const tooltip = screen.getByTestId('tooltip-content');
                expect(tooltip).toHaveTextContent('WhatsApp Connected');
            });
        });
    });

    describe('Disconnected State', () => {
        it('should show disconnected state when credentials exist but not connected', async () => {
            mockConnectionQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false },
                },
                isLoading: false,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            } as any);

            render(<WhatsAppHeaderButton {...mockProps} />);

            await waitFor(() => {
                const tooltip = screen.getByTestId('tooltip-content');
                expect(tooltip).toHaveTextContent('WhatsApp Disconnected - Click to connect');
            });

            const icon = screen.getByTestId('message-circle-icon');
            expect(icon).toHaveClass('text-red-400');
        });
    });

    describe('User Interactions', () => {
        it('should call onSetupClick when button is clicked', async () => {
            const mockRefetch = jest.fn();

            mockConnectionQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false },
                },
                isLoading: false,
                refetch: mockRefetch,
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            } as any);

            render(<WhatsAppHeaderButton {...mockProps} />);

            const button = screen.getByTestId('whatsapp-button');
            fireEvent.click(button);

            expect(mockRefetch).toHaveBeenCalled();
            expect(mockProps.onSetupClick).toHaveBeenCalled();
        });

        it('should not call onSetupClick when button is disabled', () => {
            mockConnectionQuery.mockReturnValue({
                data: undefined,
                isLoading: true,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: undefined,
                isLoading: true,
            } as any);

            render(<WhatsAppHeaderButton {...mockProps} />);

            const button = screen.getByTestId('whatsapp-button');
            fireEvent.click(button);

            expect(mockProps.onSetupClick).not.toHaveBeenCalled();
        });
    });

    describe('Status Polling', () => {
        it('should poll connection status every 5 seconds', () => {
            mockConnectionQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { ready: true },
                },
                isLoading: false,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            } as any);

            render(<WhatsAppHeaderButton {...mockProps} />);

            // Verify that the query was called with polling configuration
            expect(mockConnectionQuery).toHaveBeenCalledWith(
                { gymId: mockProps.gymId },
                expect.objectContaining({
                    refetchInterval: 5000,
                    refetchIntervalInBackground: false,
                    retry: false,
                })
            );
        });
    });

    describe('Visual Indicators', () => {
        it('should show green indicator when connected', async () => {
            mockConnectionQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { ready: true },
                },
                isLoading: false,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            } as any);

            const { container } = render(<WhatsAppHeaderButton {...mockProps} />);

            await waitFor(() => {
                const indicator = container.querySelector('.bg-green-500');
                expect(indicator).toBeInTheDocument();
            });
        });

        it('should show red indicator when disconnected', async () => {
            mockConnectionQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false },
                },
                isLoading: false,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            } as any);

            const { container } = render(<WhatsAppHeaderButton {...mockProps} />);

            await waitFor(() => {
                const indicator = container.querySelector('.bg-red-500');
                expect(indicator).toBeInTheDocument();
            });
        });

        it('should show gray indicator when not configured', async () => {
            mockConnectionQuery.mockReturnValue({
                data: undefined,
                isLoading: false,
                refetch: jest.fn(),
            } as any);

            mockCredentialsQuery.mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: false },
                },
                isLoading: false,
            } as any);

            const { container } = render(<WhatsAppHeaderButton {...mockProps} />);

            await waitFor(() => {
                const indicator = container.querySelector('.bg-gray-500');
                expect(indicator).toBeInTheDocument();
            });
        });
    });
});