/**
 * WhatsApp Header Integration Tests
 * 
 * Tests the integration between WhatsApp header button and setup modal
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 10.5, 10.6, 10.7
 */

import { api } from '@/trpc';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import WhatsAppHeaderButton from '../WhatsAppHeaderButton';
import WhatsAppSetupModal from '../WhatsAppSetupModal';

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
                setupCredentials: {
                    useMutation: jest.fn(),
                },
                disconnect: {
                    useMutation: jest.fn(),
                },
            },
        },
    },
}));

// Mock Next.js router
jest.mock('next/navigation', () => ({
    useRouter: () => ({
        push: jest.fn(),
    }),
}));

// Mock sonner toast
jest.mock('sonner', () => ({
    toast: {
        success: jest.fn(),
        error: jest.fn(),
    },
}));

// Mock Next.js Image
jest.mock('next/image', () => ({
    default: ({ src, alt, ...props }: any) => (
        <img src={src} alt={alt} data-testid="qr-code-image" {...props} />
    ),
}));

// Mock Lucide React icons
jest.mock('lucide-react', () => ({
    MessageCircle: ({ className }: { className?: string }) => (
        <div data-testid="message-circle-icon" className={className} />
    ),
    CheckCircle: () => <div data-testid="check-circle-icon" />,
    Loader2: ({ className }: { className?: string }) => (
        <div data-testid="loader-icon" className={className} />
    ),
    QrCode: () => <div data-testid="qr-code-icon" />,
    Smartphone: () => <div data-testid="smartphone-icon" />,
    Wifi: () => <div data-testid="wifi-icon" />,
    WifiOff: () => <div data-testid="wifi-off-icon" />,
}));

// Mock UI components
jest.mock('@/components/ui/button', () => ({
    Button: ({ children, onClick, disabled, className, ...props }: any) => (
        <button
            onClick={onClick}
            disabled={disabled}
            className={className}
            data-testid={props['data-testid'] || 'button'}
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

jest.mock('@/components/ui/dialog', () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div data-testid="modal">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="modal-content">{children}</div>
    ),
    DialogHeader: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="modal-header">{children}</div>
    ),
    DialogTitle: ({ children }: { children: React.ReactNode }) => (
        <h2 data-testid="modal-title">{children}</h2>
    ),
    DialogDescription: ({ children }: { children: React.ReactNode }) => (
        <p data-testid="modal-description">{children}</p>
    ),
}));

// Integration test component that combines header button and modal
function WhatsAppIntegrationTest({ gymId }: { gymId: string }) {
    const [modalOpen, setModalOpen] = React.useState(false);

    return (
        <div>
            <WhatsAppHeaderButton
                gymId={gymId}
                onSetupClick={() => setModalOpen(true)}
            />
            <WhatsAppSetupModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                gymId={gymId}
            />
        </div>
    );
}

describe('WhatsApp Header Integration', () => {
    const gymId = 'test-gym-id';

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('Header Button to Modal Flow', () => {
        it('should open setup modal when header button is clicked', async () => {
            // Mock disconnected state
            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false },
                },
                isLoading: false,
                refetch: jest.fn(),
            });

            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            });

            (api.admin.whatsapp.setupCredentials.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            (api.admin.whatsapp.disconnect.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            render(<WhatsAppIntegrationTest gymId={gymId} />);

            // Initially modal should not be visible
            expect(screen.queryByTestId('modal')).not.toBeInTheDocument();

            // Click the header button
            const headerButton = screen.getByTestId('whatsapp-button');
            fireEvent.click(headerButton);

            // Modal should now be visible
            await waitFor(() => {
                expect(screen.getByTestId('modal')).toBeInTheDocument();
                expect(screen.getByTestId('modal-title')).toHaveTextContent('WhatsApp Integration');
            });
        });

        it('should show correct status in header based on connection state', async () => {
            // Mock connected state
            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: true, name: 'Test User' },
                },
                isLoading: false,
                refetch: jest.fn(),
            });

            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            });

            (api.admin.whatsapp.setupCredentials.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            (api.admin.whatsapp.disconnect.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            render(<WhatsAppIntegrationTest gymId={gymId} />);

            await waitFor(() => {
                const tooltip = screen.getByTestId('tooltip-content');
                expect(tooltip).toHaveTextContent('WhatsApp Connected (Test User)');
            });

            const icon = screen.getByTestId('message-circle-icon');
            expect(icon).toHaveClass('text-green-400');
        });

        it('should handle complete setup flow from header to modal completion', async () => {
            // Start with no credentials
            const credentialsState = { hasCredentials: false };
            const connectionState = { ready: false };

            const mockSetupMutation = {
                mutateAsync: jest.fn().mockResolvedValue({
                    success: true,
                    data: { clientId: 'test-client-id', hasCredentials: true },
                }),
            };

            const mockRefetchCredentials = jest.fn();
            const mockRefetchConnection = jest.fn();

            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockImplementation(() => ({
                data: {
                    success: true,
                    data: credentialsState,
                },
                isLoading: false,
                refetch: mockRefetchCredentials,
            }));

            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockImplementation(() => ({
                data: connectionState.ready ? {
                    success: true,
                    data: { ready: true, name: 'Test User' },
                } : undefined,
                isLoading: false,
                refetch: mockRefetchConnection,
            }));

            (api.admin.whatsapp.setupCredentials.useMutation as jest.Mock).mockReturnValue(mockSetupMutation);

            (api.admin.whatsapp.disconnect.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            render(<WhatsAppIntegrationTest gymId={gymId} />);

            // Initially should show not configured
            await waitFor(() => {
                const tooltip = screen.getByTestId('tooltip-content');
                expect(tooltip).toHaveTextContent('WhatsApp not configured');
            });

            // Click header button to open modal
            const headerButton = screen.getByTestId('whatsapp-button');
            fireEvent.click(headerButton);

            // Should show credentials step
            await waitFor(() => {
                expect(screen.getByText('Set up WhatsApp Integration')).toBeInTheDocument();
            });

            // Click generate credentials
            const generateButton = screen.getByText('Generate WhatsApp Credentials');
            fireEvent.click(generateButton);

            // Verify setup mutation was called
            await waitFor(() => {
                expect(mockSetupMutation.mutateAsync).toHaveBeenCalledWith({ gymId });
            });
        });
    });

    describe('Status Synchronization', () => {
        it('should keep header and modal status in sync', async () => {
            const mockRefetch = jest.fn();

            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false },
                },
                isLoading: false,
                refetch: mockRefetch,
            });

            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { hasCredentials: true },
                },
                isLoading: false,
            });

            (api.admin.whatsapp.setupCredentials.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            (api.admin.whatsapp.disconnect.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            render(<WhatsAppIntegrationTest gymId={gymId} />);

            // Click header button
            const headerButton = screen.getByTestId('whatsapp-button');
            fireEvent.click(headerButton);

            // Verify refetch was called when opening modal
            expect(mockRefetch).toHaveBeenCalled();
        });
    });

    describe('Error Handling Integration', () => {
        it('should handle API errors gracefully across components', async () => {
            // Mock API error
            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: undefined,
                isLoading: false,
                error: new Error('API Error'),
                refetch: jest.fn(),
            });

            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: undefined,
                isLoading: false,
                error: new Error('API Error'),
            });

            (api.admin.whatsapp.setupCredentials.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            (api.admin.whatsapp.disconnect.useMutation as jest.Mock).mockReturnValue({
                mutateAsync: jest.fn(),
            });

            render(<WhatsAppIntegrationTest gymId={gymId} />);

            // Should handle error gracefully and show not configured state
            await waitFor(() => {
                const tooltip = screen.getByTestId('tooltip-content');
                expect(tooltip).toHaveTextContent('WhatsApp not configured');
            });
        });
    });
});