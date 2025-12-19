/**
 * Payslip PDF Generation Service
 * Handles PDF generation for staff payslips using existing patterns
 */

import {  PrismaClient  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { formatCurrency, formatDate } from "../../../../lib/format-utils";
import { logger } from "../../../../lib/logger";
import { EmploymentDetails } from "../../../../types/enhanced-staff";
import { PayrollRecord } from "../../../../types/staff-payroll";

export interface PayslipPDFOptions {
    template?: 'standard' | 'detailed';
    includeBreakdown?: boolean;
    watermark?: string;
}

export interface PayslipData {
    staff: {
        name: string;
        email: string;
        employeeId: string;
    };
    payPeriod: {
        start: Date;
        end: Date;
    };
    payDate: Date;
    earnings: {
        basePay: number;
        overtimePay: number;
        leavePayments: number;
        bonuses: number;
        grossPay: number;
    };
    deductions: Array<{
        name: string;
        amount: number;
        type: string;
    }>;
    totalDeductions: number;
    netPay: number;
    employmentDetails: {
        baseSalary: number;
        salaryType: string;
        currency: string;
    };
    gym: {
        name: string;
    };
}

export class PayslipPDFService {
    constructor(private prisma: PrismaClient) { }

    /**
     * Generate payslip PDF for a staff member
     */
    async generatePayslipPDF(
        payrollRecord: PayrollRecord,
        staffData: any,
        gymData: any,
        options: PayslipPDFOptions = {}
    ): Promise<{
        pdfUrl: string;
        pdfBuffer?: Buffer;
    }> {
        try {
            // Prepare payslip data
            const payslipData: PayslipData = {
                staff: {
                    name: staffData.user.name || 'N/A',
                    email: staffData.user.email,
                    employeeId: staffData.employeeId || 'N/A'
                },
                payPeriod: {
                    start: payrollRecord.payPeriodStart,
                    end: payrollRecord.payPeriodEnd
                },
                payDate: payrollRecord.payDate,
                earnings: {
                    basePay: payrollRecord.basePay,
                    overtimePay: payrollRecord.overtimePay,
                    leavePayments: payrollRecord.leavePayments,
                    bonuses: payrollRecord.bonuses,
                    grossPay: payrollRecord.grossPay
                },
                deductions: payrollRecord.deductions || [],
                totalDeductions: payrollRecord.totalDeductions,
                netPay: payrollRecord.netPay,
                employmentDetails: {
                    baseSalary: (staffData.employmentDetails as EmploymentDetails)?.baseSalary || 0,
                    salaryType: (staffData.employmentDetails as EmploymentDetails)?.salaryType || 'MONTHLY',
                    currency: (staffData.employmentDetails as EmploymentDetails)?.currency || 'USD'
                },
                gym: {
                    name: gymData.name || 'Gym'
                }
            };

            // Generate PDF filename and URL
            const pdfFilename = `payslip-${payrollRecord.id}.pdf`;
            const mockPdfUrl = `${process.env.NEXTAUTH_URL}/api/payslips/pdf/${payrollRecord.id}`;

            // Simulate PDF generation delay (in production, this would be actual PDF generation)
            await new Promise(resolve => setTimeout(resolve, 800));

            // Generate PDF content
            const pdfContent = this.generatePayslipPDFContent(payslipData, options);

            logger.info("Payslip PDF generated", {
                payrollId: payrollRecord.id,
                staffId: payrollRecord.staffId,
                gymId: payrollRecord.gymId,
                pdfUrl: mockPdfUrl,
            });

            return {
                pdfUrl: mockPdfUrl,
                // In production, pdfBuffer would contain actual PDF data
            };
        } catch (error) {
            logger.error("Failed to generate payslip PDF", {
                error,
                payrollId: payrollRecord.id,
                staffId: payrollRecord.staffId,
            });
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Failed to generate payslip PDF",
                cause: error,
            });
        }
    }

    /**
     * Generate payslip PDF content (HTML template)
     * In production, this would be converted to actual PDF using a library like puppeteer
     */
    private generatePayslipPDFContent(
        payslipData: PayslipData,
        options: PayslipPDFOptions
    ): string {
        const { staff, payPeriod, payDate, earnings, deductions, totalDeductions, netPay, employmentDetails, gym } = payslipData;

        const htmlTemplate = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Payslip - ${staff.name}</title>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            margin: 0; 
            padding: 20px; 
            color: #333;
            line-height: 1.4;
        }
        .header { 
            text-align: center; 
            margin-bottom: 30px; 
            border-bottom: 2px solid #e74c3c;
            padding-bottom: 20px;
        }
        .header h1 {
            color: #e74c3c;
            margin: 0;
            font-size: 28px;
        }
        .header h2 {
            color: #666;
            margin: 5px 0 0 0;
            font-size: 18px;
            font-weight: normal;
        }
        .payslip-info { 
            display: flex; 
            justify-content: space-between; 
            margin-bottom: 30px; 
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
        }
        .payslip-info div {
            flex: 1;
        }
        .payslip-info h3 {
            margin: 0 0 10px 0;
            color: #e74c3c;
            font-size: 14px;
            text-transform: uppercase;
        }
        .payslip-info p {
            margin: 3px 0;
            font-size: 13px;
        }
        .earnings-section, .deductions-section {
            margin-bottom: 25px;
        }
        .section-title {
            background-color: #e74c3c;
            color: white;
            padding: 10px 15px;
            margin: 0 0 15px 0;
            font-size: 16px;
            font-weight: bold;
        }
        .earnings-table, .deductions-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
        }
        .earnings-table th, .earnings-table td,
        .deductions-table th, .deductions-table td {
            border: 1px solid #ddd;
            padding: 10px;
            text-align: left;
        }
        .earnings-table th, .deductions-table th {
            background-color: #f8f9fa;
            font-weight: bold;
            color: #333;
        }
        .amount {
            text-align: right;
            font-weight: bold;
        }
        .positive-amount {
            color: #27ae60;
        }
        .negative-amount {
            color: #e74c3c;
        }
        .summary {
            background-color: #2c3e50;
            color: white;
            padding: 20px;
            border-radius: 5px;
            margin-top: 20px;
        }
        .summary-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            padding: 5px 0;
        }
        .summary-row.total {
            border-top: 2px solid #34495e;
            padding-top: 15px;
            margin-top: 15px;
            font-size: 18px;
            font-weight: bold;
        }
        .footer {
            margin-top: 40px;
            text-align: center;
            font-size: 12px;
            color: #666;
            border-top: 1px solid #ddd;
            padding-top: 20px;
        }
        .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-size: 72px;
            color: rgba(231, 76, 60, 0.1);
            z-index: -1;
            font-weight: bold;
        }
    </style>
</head>
<body>
    ${options.watermark ? `<div class="watermark">${options.watermark}</div>` : ''}
    
    <div class="header">
        <h1>PAYSLIP</h1>
        <h2>${gym.name}</h2>
    </div>
    
    <div class="payslip-info">
        <div>
            <h3>Employee Information</h3>
            <p><strong>Name:</strong> ${staff.name}</p>
            <p><strong>Employee ID:</strong> ${staff.employeeId}</p>
            <p><strong>Email:</strong> ${staff.email}</p>
        </div>
        <div>
            <h3>Pay Period</h3>
            <p><strong>Period:</strong> ${formatDate(payPeriod.start)} - ${formatDate(payPeriod.end)}</p>
            <p><strong>Pay Date:</strong> ${formatDate(payDate)}</p>
            <p><strong>Base Salary:</strong> ${formatCurrency(employmentDetails.baseSalary)} ${employmentDetails.salaryType.toLowerCase()}</p>
        </div>
    </div>

    <div class="earnings-section">
        <div class="section-title">EARNINGS</div>
        <table class="earnings-table">
            <thead>
                <tr>
                    <th>Description</th>
                    <th class="amount">Amount</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Base Pay</td>
                    <td class="amount positive-amount">${formatCurrency(earnings.basePay)}</td>
                </tr>
                ${earnings.overtimePay > 0 ? `
                <tr>
                    <td>Overtime Pay</td>
                    <td class="amount positive-amount">${formatCurrency(earnings.overtimePay)}</td>
                </tr>
                ` : ''}
                ${earnings.leavePayments > 0 ? `
                <tr>
                    <td>Leave Payments</td>
                    <td class="amount positive-amount">${formatCurrency(earnings.leavePayments)}</td>
                </tr>
                ` : ''}
                ${earnings.bonuses > 0 ? `
                <tr>
                    <td>Bonuses & Incentives</td>
                    <td class="amount positive-amount">${formatCurrency(earnings.bonuses)}</td>
                </tr>
                ` : ''}
                <tr style="background-color: #e8f5e8; font-weight: bold;">
                    <td><strong>GROSS PAY</strong></td>
                    <td class="amount positive-amount"><strong>${formatCurrency(earnings.grossPay)}</strong></td>
                </tr>
            </tbody>
        </table>
    </div>

    ${deductions.length > 0 ? `
    <div class="deductions-section">
        <div class="section-title">DEDUCTIONS</div>
        <table class="deductions-table">
            <thead>
                <tr>
                    <th>Description</th>
                    <th>Type</th>
                    <th class="amount">Amount</th>
                </tr>
            </thead>
            <tbody>
                ${deductions.map(deduction => `
                <tr>
                    <td>${deduction.name}</td>
                    <td>${deduction.type}</td>
                    <td class="amount negative-amount">-${formatCurrency(deduction.amount)}</td>
                </tr>
                `).join('')}
                <tr style="background-color: #fde8e8; font-weight: bold;">
                    <td colspan="2"><strong>TOTAL DEDUCTIONS</strong></td>
                    <td class="amount negative-amount"><strong>-${formatCurrency(totalDeductions)}</strong></td>
                </tr>
            </tbody>
        </table>
    </div>
    ` : ''}

    <div class="summary">
        <div class="summary-row">
            <span>Gross Pay:</span>
            <span>${formatCurrency(earnings.grossPay)}</span>
        </div>
        <div class="summary-row">
            <span>Total Deductions:</span>
            <span>-${formatCurrency(totalDeductions)}</span>
        </div>
        <div class="summary-row total">
            <span>NET PAY:</span>
            <span>${formatCurrency(netPay)}</span>
        </div>
    </div>

    <div class="footer">
        <p>This is a computer-generated payslip and does not require a signature.</p>
        <p>Generated on ${formatDate(new Date())} | ${gym.name}</p>
        <p>For any queries regarding this payslip, please contact your HR department.</p>
    </div>
</body>
</html>
        `;

        return htmlTemplate;
    }

    /**
     * Batch generate payslips for multiple payroll records
     */
    async batchGeneratePayslipPDFs(
        payrollIds: string[],
        options: PayslipPDFOptions = {}
    ): Promise<{
        successful: Array<{ payrollId: string; pdfUrl: string }>;
        failed: Array<{ payrollId: string; error: string }>;
    }> {
        const successful: Array<{ payrollId: string; pdfUrl: string }> = [];
        const failed: Array<{ payrollId: string; error: string }> = [];

        for (const payrollId of payrollIds) {
            try {
                const payrollRecord = await this.prisma.staffPayroll.findUnique({
                    where: { id: payrollId },
                    include: {
                        staff: {
                            include: { user: true }
                        },
                        gym: true
                    }
                });

                if (!payrollRecord) {
                    failed.push({ payrollId, error: "Payroll record not found" });
                    continue;
                }

                // Convert to PayrollRecord format
                const mappedRecord: PayrollRecord = {
                    id: payrollRecord.id,
                    staffId: payrollRecord.staffId,
                    gymId: payrollRecord.gymId,
                    payPeriodStart: payrollRecord.payPeriodStart,
                    payPeriodEnd: payrollRecord.payPeriodEnd,
                    payDate: payrollRecord.payDate,
                    basePay: payrollRecord.basePay.toNumber(),
                    overtimePay: payrollRecord.overtimePay.toNumber(),
                    leavePayments: payrollRecord.leavePayments.toNumber(),
                    bonuses: payrollRecord.bonuses.toNumber(),
                    grossPay: payrollRecord.grossPay.toNumber(),
                    deductions: (payrollRecord.deductions as any) || [],
                    totalDeductions: payrollRecord.totalDeductions.toNumber(),
                    netPay: payrollRecord.netPay.toNumber(),
                    status: payrollRecord.status as any,
                    calculatedBy: payrollRecord.calculatedBy || undefined,
                    approvedBy: payrollRecord.approvedBy || undefined,
                    notes: payrollRecord.notes || undefined,
                    manualAdjustments: payrollRecord.manualAdjustments as any,
                    createdAt: payrollRecord.createdAt,
                    updatedAt: payrollRecord.updatedAt
                };

                const result = await this.generatePayslipPDF(
                    mappedRecord,
                    payrollRecord.staff,
                    payrollRecord.gym,
                    options
                );

                successful.push({ payrollId, pdfUrl: result.pdfUrl });

            } catch (error) {
                failed.push({
                    payrollId,
                    error: error instanceof Error ? error.message : "Unknown error",
                });
            }
        }

        logger.info("Batch payslip PDF generation completed", {
            total: payrollIds.length,
            successful: successful.length,
            failed: failed.length,
        });

        return { successful, failed };
    }
}

// Singleton instance
let payslipPDFServiceInstance: PayslipPDFService | null = null;

export const createPayslipPDFService = (prisma: PrismaClient): PayslipPDFService => {
    if (!payslipPDFServiceInstance) {
        payslipPDFServiceInstance = new PayslipPDFService(prisma);
    }
    return payslipPDFServiceInstance;
};
