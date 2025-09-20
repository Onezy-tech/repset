/**
 * WhatsApp Setup Modal Component Tests
 * 
 * Tests for setup flow and error handling
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.5, 10.6
 */

import { api } from '@/trpc';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import WhatsAppSetupModal from '../WhatsAppSetupModal';

// Mock dependencies
jest.mock('next/navigation', () => ({
    useRouter: jest.fn(),
}));

jest.mock('sonner', () => ({
    toast: {
        success: jest.fn(),
        error: jest.fn(),
    },
}));

jest.mock('@/trpc/react', () => ({
    api: {
        admin: {
            whatsapp: {
                setupCredentials: {
                    useMutation: jest.fn(),
                },
                disconnect: {
                    useMutation: jest.fn(),
                },
                getCredentials: {
                    useQuery: jest.fn(),
                },
                getConnectionStatus: {
                    useQuery: jest.fn(),
                },
            },
        },
    },
}));

// Mock Next.js Image component
jest.mock('next/image', () => ({
    default: ({ src, alt, ...props }: any) => (
        <img src={src} alt={alt} data-testid="qr-code-image" {...props} />
    ),
}));

// Mock Lucide React icons
jest.mock('lucide-react', () => ({
    CheckCircle: () => <div data-testid="check-circle-icon" />,
    Loader2: ({ className }: { className?: string }) => (
        <div data-testid="loader-icon" className={className} />
    ),
    MessageCircle: () => <div data-testid="message-circle-icon" />,
    QrCode: () => <div data-testid="qr-code-icon" />,
    Smartphone: () => <div data-testid="smartphone-icon" />,
    Wifi: () => <div data-testid="wifi-icon" />,
    WifiOff: () => <div data-testid="wifi-off-icon" />,
}));

// Mock UI components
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

describe('WhatsAppSetupModal', () => {
    const mockProps = {
        isOpen: true,
        onClose: jest.fn(),
        gymId: 'test-gym-id',
    };

    const mockRouter = {
        push: jest.fn(),
    };

    const mockSetupMutation = {
        mutateAsync: jest.fn(),
    };

    const mockDisconnectMutation = {
        mutateAsync: jest.fn(),
    };

    beforeEach(() => {
        jest.clearAllMocks();

        (useRouter as jest.Mock).mockReturnValue(mockRouter);

        (api.admin.whatsapp.setupCredentials.useMutation as jest.Mock).mockReturnValue(mockSetupMutation);
        (api.admin.whatsapp.disconnect.useMutation as jest.Mock).mockReturnValue(mockDisconnectMutation);
    });

    describe('Modal Visibility', () => {
        it('should render when isOpen is true', () => {
            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: { success: true, data: { hasCredentials: false } },
                refetch: jest.fn(),
            });

            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: undefined,
                refetch: jest.fn(),
            });

            render(<WhatsAppSetupModal {...mockProps} />);

            expect(screen.getByTestId('modal')).toBeInTheDocument();
            expect(screen.getByTestId('modal-title')).toHaveTextContent('WhatsApp Integration');
        });

        it('should not render when isOpen is false', () => {
            render(<WhatsAppSetupModal {...mockProps} isOpen={false} />);

            expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
        });
    });

    describe('Credentials Step', () => {
        beforeEach(() => {
            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: { success: true, data: { hasCredentials: false } },
                refetch: jest.fn(),
            });

            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: undefined,
                refetch: jest.fn(),
            });
        });

        it('should show credentials step when no credentials exist', () => {
            render(<WhatsAppSetupModal {...mockProps} />);

            expect(screen.getByText('Set up WhatsApp Integration')).toBeInTheDocument();
            expect(screen.getByText('Generate WhatsApp Credentials')).toBeInTheDocument();
            expect(screen.getByTestId('message-circle-icon')).toBeInTheDocument();
        });

        it('should handle credential generation success', async () => {
            mockSetupMutation.mutateAsync.mockResolvedValue({
                success: true,
                data: { clientId: 'test-client-id', hasCredentials: true },
            });

            const mockRefetchCredentials = jest.fn();
            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: { success: true, data: { hasCredentials: false } },
                refetch: mockRefetchCredentials,
            });

            render(<WhatsAppSetupModal {...mockProps} />);

            const generateButton = screen.getByText('Generate WhatsApp Credentials');
            fireEvent.click(generateButton);

            await waitFor(() => {
                expect(mockSetupMutation.mutateAsync).toHaveBeenCalledWith({ gymId: 'test-gym-id' });
                expect(toast.success).toHaveBeenCalledWith('WhatsApp credentials generated successfully!');
                expect(mockRefetchCredentials).toHaveBeenCalled();
            });
        });

        it('should handle credential generation failure', async () => {
            const errorMessage = 'Failed to generate credentials';
            mockSetupMutation.mutateAsync.mockRejectedValue(new Error(errorMessage));

            render(<WhatsAppSetupModal {...mockProps} />);

            const generateButton = screen.getByText('Generate WhatsApp Credentials');
            fireEvent.click(generateButton);

            await waitFor(() => {
                expect(toast.error).toHaveBeenCalledWith(errorMessage);
                expect(screen.getByText(errorMessage)).toBeInTheDocument();
            });
        });

        it('should show loading state during credential generation', async () => {
            mockSetupMutation.mutateAsync.mockImplementation(() => new Promise(() => { })); // Never resolves

            render(<WhatsAppSetupModal {...mockProps} />);

            const generateButton = screen.getByText('Generate WhatsApp Credentials');
            fireEvent.click(generateButton);

            await waitFor(() => {
                expect(screen.getByText('Generating Credentials...')).toBeInTheDocument();
                expect(screen.getByTestId('loader-icon')).toBeInTheDocument();
            });
        });
    });

    describe('Connection Step', () => {
        beforeEach(() => {
            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: { success: true, data: { hasCredentials: true } },
                refetch: jest.fn(),
            });
        });

        it('should show QR code when available', async () => {
            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false, qr: 'base64-qr-code-data' }
                },
                refetch: jest.fn(),
            });

            render(<WhatsAppSetupModal {...mockProps} />);

            await waitFor(() => {
                expect(screen.getByText('Connect Your WhatsApp')).toBeInTheDocument();
                expect(screen.getByTestId('qr-code-image')).toBeInTheDocument();
                expect(screen.getByText('Waiting for WhatsApp connection...')).toBeInTheDocument();
            });
        });

        it('should show loading when QR code is not available', async () => {
            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false }
                },
                refetch: jest.fn(),
            });

            render(<WhatsAppSetupModal {...mockProps} />);

            await waitFor(() => {
                expect(screen.getByText('Loading QR code...')).toBeInTheDocument();
                expect(screen.getByTestId('loader-icon')).toBeInTheDocument();
            });
        });

        it('should poll connection status every 3 seconds', () => {
            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false, qr: 'base64-qr-code-data' }
                },
                refetch: jest.fn(),
            });

            render(<WhatsAppSetupModal {...mockProps} />);

            expect(api.admin.whatsapp.getConnectionStatus.useQuery).toHaveBeenCalledWith(
                { gymId: 'test-gym-id' },
                expect.objectContaining({
                    enabled: true,
                    refetchInterval: 3000,
                })
            );
        });
    });

    describe('Connected Step', () => {
        beforeEach(() => {
            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: { success: true, data: { hasCredentials: true } },
                refetch: jest.fn(),
            });

            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: true, name: 'Test User' }
                },
                refetch: jest.fn(),
            });
        });

        it('should show connected state with user name', async () => {
            render(<WhatsAppSetupModal {...mockProps} />);

            await waitFor(() => {
                expect(screen.getByText('WhatsApp Connected Successfully!')).toBeInTheDocument();
                expect(screen.getByText('Connected as: Test User')).toBeInTheDocument();
                expect(screen.getByTestId('check-circle-icon')).toBeInTheDocument();
                expect(screen.getByText('Connected')).toBeInTheDocument();
            });
        });

        it('should handle completion and navigate to members page', async () => {
            render(<WhatsAppSetupModal {...mockProps} />);

            await waitFor(() => {
                const completeButton = screen.getByText('Go to Members');
                fireEvent.click(completeButton);

                expect(toast.success).toHaveBeenCalledWith(
                    'WhatsApp setup completed! You can now send messages to members.'
                );
                expect(mockProps.onClose).toHaveBeenCalled();
                expect(mockRouter.push).toHaveBeenCalledWith('/test-gym-id/admin/management/members');
            });
        });

        it('should handle disconnect', async () => {
            mockDisconnectMutation.mutateAsync.mockResolvedValue({});

            render(<WhatsAppSetupModal {...mockProps} />);

            await waitFor(() => {
                const disconnectButton = screen.getByTestId('wifi-off-icon').closest('button');
                fireEvent.click(disconnectButton!);
            });

            await waitFor(() => {
                expect(mockDisconnectMutation.mutateAsync).toHaveBeenCalledWith({ gymId: 'test-gym-id' });
                expect(toast.success).toHaveBeenCalledWith('WhatsApp disconnected successfully');
            });
        });

        it('should handle disconnect failure', async () => {
            const errorMessage = 'Failed to disconnect';
            mockDisconnectMutation.mutateAsync.mockRejectedValue(new Error(errorMessage));

            render(<WhatsAppSetupModal {...mockProps} />);

            await waitFor(() => {
                const disconnectButton = screen.getByTestId('wifi-off-icon').closest('button');
                fireEvent.click(disconnectButton!);
            });

            await waitFor(() => {
                expect(toast.error).toHaveBeenCalledWith(errorMessage);
            });
        });
    });

    describe('Step Transitions', () => {
        it('should transition from credentials to connection step after successful setup', async () => {
            mockSetupMutation.mutateAsync.mockResolvedValue({
                success: true,
                data: { clientId: 'test-client-id', hasCredentials: true },
            });

            const mockRefetchCredentials = jest.fn();
            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: { success: true, data: { hasCredentials: false } },
                refetch: mockRefetchCredentials,
            });

            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: undefined,
                refetch: jest.fn(),
            });

            render(<WhatsAppSetupModal {...mockProps} />);

            const generateButton = screen.getByText('Generate WhatsApp Credentials');
            fireEvent.click(generateButton);

            await waitFor(() => {
                expect(screen.getByText('Connect Your WhatsApp')).toBeInTheDocument();
            });
        });

        it('should transition from connection to connected step when WhatsApp connects', async () => {
            (api.admin.whatsapp.getCredentials.useQuery as jest.Mock).mockReturnValue({
                data: { success: true, data: { hasCredentials: true } },
                refetch: jest.fn(),
            });

            // Start with connection step
            const { rerender } = render(<WhatsAppSetupModal {...mockProps} />);

            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: false, qr: 'base64-qr-code-data' }
                },
                refetch: jest.fn(),
            });

            rerender(<WhatsAppSetupModal {...mockProps} />);

            await waitFor(() => {
                expect(screen.getByText('Connect Your WhatsApp')).toBeInTheDocument();
            });

            // Simulate connection success
            (api.admin.whatsapp.getConnectionStatus.useQuery as jest.Mock).mockReturnValue({
                data: {
                    success: true,
                    data: { ready: true, name: 'Test User' }
                },
                refetch: jest.fn(),
            });

            rerender(<WhatsAppSetupModal {...mockProps} />);

            await waitFor(() => {
                expect(screen.getByText('WhatsApp Connected Successfully!')).toBeInTheDocument();
            });
        });
    });
});