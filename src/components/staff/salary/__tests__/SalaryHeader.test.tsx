import { api } from '@/trpc';
import { PayrollRecord, PayrollStatus } from '@/types/staff-payroll';
import { useUser } from '@clerk/nextjs';
import { fireEvent, render, screen } from '@testing-library/react';
import { useParams } from 'next/navigation';
import SalaryHeader, { PeriodFilter } from '../SalaryHeader';

// Mock dependencies
jest.mock('@clerk/nextjs');
jest.mock('next/navigation');
jest.mock('@/trpc');
jest.mock('@/hooks/useSalaryNotifications');

const mockUseUser = useUser as jest.MockedFunction<typeof useUser>;
const mockUseParams = useParams as jest.MockedFunction<typeof useParams>;
const mockApi = api as jest.Mocked<typeof api>;

// Mock salary notifications hook
jest.mock('@/hooks/useSalaryNotifications', () => ({
    useSalaryNotifications: () => ({
        notify: {
            payslipGenerated: jest.fn(),
            payslipError: jest.fn(),
            payslipGenerating: jest.fn(),
            validationError: jest.fn(),
            permissionDenied: jest.fn(),
        }
    })
}));

describe('SalaryHeader', () => {
    const mockOnPeriodChange = jest.fn();

    const mockPayrollRecord: PayrollRecord = {
        id: 'payroll-1',
        staffId: 'staff-1',
        gymId: 'gym-1',
        payPeriodStart: new Date('2024-01-01'),
        payPeriodEnd: new Date('2024-01-31'),
        payDate: new Date('2024-02-01'),
        basePay: 50000,
        overtimePay: 5000,
        leavePayments: 0,
        bonuses: 2000,
        grossPay: 57000,
        deductions: [],
        totalDeductions: 7000,
        netPay: 50000,
        status: PayrollStatus.APPROVED,
        manualAdjustments: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const defaultProps = {
        selectedPeriod: 'current_month' as PeriodFilter,
        onPeriodChange: mockOnPeriodChange,
        currentPayrollRecord: mockPayrollRecord,
        isLoading: false,
    };

    beforeEach(() => {
        jest.clearAllMocks();

        mockUseUser.mockReturnValue({
            user: { id: 'user-1' },
            isLoaded: true,
            isSignedIn: true,
        } as any);

        mockUseParams.mockReturnValue({ gymId: 'gym-1' });

        // Mock the download payslip mutation
        mockApi.gym.staffSalary.downloadPayslip.useMutation.mockReturnValue({
            mutate: jest.fn(),
            isPending: false,
            isError: false,
            error: null,
        } as any);
    });

    it('renders header with title and description', () => {
        render(<SalaryHeader {...defaultProps} />);

        expect(screen.getByText('Salary & Payroll')).toBeInTheDocument();
        expect(screen.getByText(/Manage your salary, benefits, and tax documents/)).toBeInTheDocument();
    });

    it('displays current payroll period in description', () => {
        render(<SalaryHeader {...defaultProps} />);

        expect(screen.getByText(/January 2024/)).toBeInTheDocument();
    });

    it('renders period selection dropdown with correct options', () => {
        render(<SalaryHeader {...defaultProps} />);

        const select = screen.getByRole('combobox');
        expect(select).toBeInTheDocument();
        expect(select).toHaveValue('current_month');

        // Check all options are present
        expect(screen.getByRole('option', { name: 'Current Month' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'Last Month' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'This Quarter' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'This Year' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'All Time' })).toBeInTheDocument();
    });

    it('calls onPeriodChange when period selection changes', () => {
        render(<SalaryHeader {...defaultProps} />);

        const select = screen.getByRole('combobox');
        fireEvent.change(select, { target: { value: 'last_month' } });

        expect(mockOnPeriodChange).toHaveBeenCalledWith('last_month');
    });

    it('renders download payslip button for approved payroll', () => {
        render(<SalaryHeader {...defaultProps} />);

        const downloadButton = screen.getByRole('button', { name: /Download Payslip/ });
        expect(downloadButton).toBeInTheDocument();
        expect(downloadButton).not.toBeDisabled();
    });

    it('disables download button for draft payroll', () => {
        const draftPayroll = { ...mockPayrollRecord, status: PayrollStatus.DRAFT };
        render(<SalaryHeader {...defaultProps} currentPayrollRecord={draftPayroll} />);

        const downloadButton = screen.getByRole('button', { name: /Payslip Pending/ });
        expect(downloadButton).toBeDisabled();
    });

    it('disables download button when no payroll record', () => {
        render(<SalaryHeader {...defaultProps} currentPayrollRecord={null} />);

        const downloadButton = screen.getByRole('button', { name: /No Payslip Available/ });
        expect(downloadButton).toBeDisabled();
    });

    it('shows loading state when isLoading is true', () => {
        render(<SalaryHeader {...defaultProps} isLoading={true} />);

        const select = screen.getByRole('combobox');
        expect(select).toBeDisabled();
    });

    it('calls download mutation when download button is clicked', () => {
        const mockMutate = jest.fn();
        mockApi.gym.staffSalary.downloadPayslip.useMutation.mockReturnValue({
            mutate: mockMutate,
            isPending: false,
            isError: false,
            error: null,
        } as any);

        render(<SalaryHeader {...defaultProps} />);

        const downloadButton = screen.getByRole('button', { name: /Download Payslip/ });
        fireEvent.click(downloadButton);

        expect(mockMutate).toHaveBeenCalledWith({
            gymId: 'gym-1',
            payrollId: 'payroll-1'
        });
    });

    it('shows generating state during download', () => {
        mockApi.gym.staffSalary.downloadPayslip.useMutation.mockReturnValue({
            mutate: jest.fn(),
            isPending: true,
            isError: false,
            error: null,
        } as any);

        render(<SalaryHeader {...defaultProps} />);

        const downloadButton = screen.getByRole('button', { name: /Generating.../ });
        expect(downloadButton).toBeDisabled();
        expect(screen.getByRole('img', { hidden: true })).toHaveClass('animate-spin');
    });

    it('formats pay period correctly for same month', () => {
        render(<SalaryHeader {...defaultProps} />);

        expect(screen.getByText(/January 2024/)).toBeInTheDocument();
    });

    it('formats pay period correctly for cross-month period', () => {
        const crossMonthPayroll = {
            ...mockPayrollRecord,
            payPeriodStart: new Date('2024-01-15'),
            payPeriodEnd: new Date('2024-02-14'),
        };

        render(<SalaryHeader {...defaultProps} currentPayrollRecord={crossMonthPayroll} />);

        expect(screen.getByText(/Jan 15 - Feb 14, 2024/)).toBeInTheDocument();
    });

    it('provides helpful tooltips for disabled download button', () => {
        const draftPayroll = { ...mockPayrollRecord, status: PayrollStatus.DRAFT };
        render(<SalaryHeader {...defaultProps} currentPayrollRecord={draftPayroll} />);

        const downloadButton = screen.getByRole('button', { name: /Payslip Pending/ });
        expect(downloadButton).toHaveAttribute('title', 'Payslip will be available once payroll is approved');
    });
});