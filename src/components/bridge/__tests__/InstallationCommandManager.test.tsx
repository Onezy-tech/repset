import { render, screen, waitFor } from '@testing-library/react';
import { InstallationCommandManager } from '../InstallationCommandManager';
import { api } from '@/trpc/react';

// Mock the tRPC API
jest.mock('@/trpc/react', () => ({
  api: {
    bridgeManagement: {
      getInstallationCommandStatus: {
        useQuery: jest.fn()
      },
      revokeInstallationCommand: {
        useMutation: jest.fn()
      }
    }
  }
}));

// Mock the child components
jest.mock('../InstallationCommandDetails', () => ({
  InstallationCommandDetails: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="command-details">
      <button onClick={onClose}>Close</button>
    </div>
  )
}));

jest.mock('../InstallationTroubleshooter', () => ({
  InstallationTroubleshooter: () => <div data-testid="troubleshooter">Troubleshooter</div>
}));

jest.mock('../InstallationAnalyticsDashboard', () => ({
  InstallationAnalyticsDashboard: () => <div data-testid="analytics">Analytics</div>
}));

describe('InstallationCommandManager', () => {
  const mockGymId = 'test-gym-id';

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
  });

  it('renders loading state correctly', () => {
    (api.bridgeManagement.getInstallationCommandStatus.useQuery as jest.Mock).mockReturnValue({
      data: null,
      isLoading: true,
      refetch: jest.fn()
    });

    render(<InstallationCommandManager gymId={mockGymId} />);

    expect(screen.getByText('Loading commands...')).toBeInTheDocument();
  });

  it('renders empty state when no commands exist', async () => {
    (api.bridgeManagement.getInstallationCommandStatus.useQuery as jest.Mock).mockReturnValue({
      data: { commands: [] },
      isLoading: false,
      refetch: jest.fn()
    });

    render(<InstallationCommandManager gymId={mockGymId} />);

    await waitFor(() => {
      expect(screen.getByText('No Installation Commands')).toBeInTheDocument();
    });
  });

  it('renders commands correctly', async () => {
    const mockCommands = [
      {
        id: 'cmd-1',
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        usedAt: null,
        ipAddress: null,
        userAgent: null,
        logs: []
      }
    ];

    (api.bridgeManagement.getInstallationCommandStatus.useQuery as jest.Mock).mockReturnValue({
      data: { commands: mockCommands },
      isLoading: false,
      refetch: jest.fn()
    });

    render(<InstallationCommandManager gymId={mockGymId} />);

    await waitFor(() => {
      expect(screen.getByText('Command cmd-1')).toBeInTheDocument();
      expect(screen.getByText('Active')).toBeInTheDocument();
    });
  });

  it('displays correct summary statistics', async () => {
    const mockCommands = [
      {
        id: 'cmd-1',
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        usedAt: null,
        ipAddress: null,
        userAgent: null,
        logs: []
      },
      {
        id: 'cmd-2',
        status: 'USED',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        usedAt: new Date().toISOString(),
        ipAddress: '192.168.1.1',
        userAgent: 'PowerShell',
        logs: []
      }
    ];

    (api.bridgeManagement.getInstallationCommandStatus.useQuery as jest.Mock).mockReturnValue({
      data: { commands: mockCommands },
      isLoading: false,
      refetch: jest.fn()
    });

    render(<InstallationCommandManager gymId={mockGymId} />);

    await waitFor(() => {
      // Check summary cards
      expect(screen.getByText('1')).toBeInTheDocument(); // Active commands
      expect(screen.getByText('1')).toBeInTheDocument(); // Used commands
    });
  });

  it('switches between tabs correctly', async () => {
    (api.bridgeManagement.getInstallationCommandStatus.useQuery as jest.Mock).mockReturnValue({
      data: { commands: [] },
      isLoading: false,
      refetch: jest.fn()
    });

    render(<InstallationCommandManager gymId={mockGymId} />);

    // Click on Analytics tab
    const analyticsTab = screen.getByText('Analytics');
    analyticsTab.click();

    await waitFor(() => {
      expect(screen.getByTestId('analytics')).toBeInTheDocument();
    });

    // Click on Troubleshoot tab
    const troubleshootTab = screen.getByText('Troubleshoot');
    troubleshootTab.click();

    await waitFor(() => {
      expect(screen.getByTestId('troubleshooter')).toBeInTheDocument();
    });
  });
});