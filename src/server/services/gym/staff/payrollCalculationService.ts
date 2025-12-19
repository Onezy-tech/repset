import { Prisma } from "@/lib/prisma/generated/client";
import { db } from "@/server/db";
import type {
    AttendanceRecord,
    EmploymentDetails,
    EnhancedStaffProfile,
    ManualAdjustment,
    PayrollDeduction,
    PayrollRecord,
    PayrollSummary
} from "@/types/enhanced-staff";
import {
    AttendanceStatus,
    DeductionType,
    LeaveType,
    PayrollStatus,
    SalaryType
} from "@/types/enhanced-staff";
import { PayrollError, PayrollErrorCode } from "@/types/staff-errors";

export class PayrollCalculationService {
    /**
     * Calculate monthly payroll for a specific staff member
     */
    async calculateMonthlyPayroll(
        staffId: string,
        payPeriodStart: Date,
        payPeriodEnd: Date
    ): Promise<PayrollRecord> {
        try {
            // Get staff profile with employment details
            const staff = await this.getStaffProfile(staffId);
            if (!staff) {
                throw new PayrollError(
                    "Staff profile not found",
                    PayrollErrorCode.CALCULATION_FAILED,
                    { staffId }
                );
            }

            // Get attendance records for the pay period
            const attendanceRecords = await this.getAttendanceRecords(
                staffId,
                payPeriodStart,
                payPeriodEnd
            );

            if (attendanceRecords.length === 0) {
                throw new PayrollError(
                    "No attendance data found for pay period",
                    PayrollErrorCode.MISSING_ATTENDANCE_DATA,
                    { staffId, payPeriodStart, payPeriodEnd }
                );
            }

            // Calculate base pay components
            const payComponents = await this.calculatePayComponents(
                staff,
                attendanceRecords,
                payPeriodStart,
                payPeriodEnd
            );

            // Apply deductions
            const deductions = await this.calculateDeductions(
                staff,
                payComponents,
                attendanceRecords
            );

            // Calculate final amounts
            const grossPay = payComponents.basePay + payComponents.overtimePay + payComponents.leavePayments + payComponents.bonuses;
            const totalDeductions = deductions.reduce((sum, d) => sum + d.amount, 0);
            const netPay = grossPay - totalDeductions;

            // Create payroll record
            const payrollRecord: Omit<PayrollRecord, 'id' | 'createdAt' | 'updatedAt'> = {
                staffId,
                gymId: staff.gymId,
                payPeriodStart,
                payPeriodEnd,
                payDate: new Date(payPeriodEnd.getTime() + 24 * 60 * 60 * 1000), // Next day after period end
                basePay: new Prisma.Decimal(payComponents.basePay),
                overtimePay: new Prisma.Decimal(payComponents.overtimePay),
                leavePayments: new Prisma.Decimal(payComponents.leavePayments),
                bonuses: new Prisma.Decimal(payComponents.bonuses),
                grossPay: new Prisma.Decimal(grossPay),
                deductions,
                totalDeductions: new Prisma.Decimal(totalDeductions),
                netPay: new Prisma.Decimal(netPay),
                status: PayrollStatus.CALCULATED,
                calculatedBy: 'SYSTEM',
                manualAdjustments: []
            };

            return payrollRecord as PayrollRecord;
        } catch (error) {
            if (error instanceof PayrollError) {
                throw error;
            }
            throw new PayrollError(
                "Failed to calculate payroll",
                PayrollErrorCode.CALCULATION_FAILED,
                { staffId, error: error instanceof Error ? error.message : String(error) }
            );
        }
    }

    /**
     * Calculate pay components (base, overtime, leave payments, bonuses)
     */
    private async calculatePayComponents(
        staff: EnhancedStaffProfile,
        attendanceRecords: AttendanceRecord[],
        payPeriodStart: Date,
        payPeriodEnd: Date
    ) {
        const employmentDetails = staff.employmentDetails;

        // Calculate total hours worked
        const totalRegularHours = attendanceRecords
            .filter(record => record.attendanceStatus === AttendanceStatus.PRESENT)
            .reduce((sum, record) => sum + record.regularHours, 0);

        const totalOvertimeHours = attendanceRecords
            .filter(record => record.attendanceStatus === AttendanceStatus.PRESENT)
            .reduce((sum, record) => sum + record.overtimeHours, 0);

        // Calculate base pay based on salary type
        let basePay = 0;
        let overtimePay = 0;

        switch (employmentDetails.salaryType) {
            case SalaryType.HOURLY:
                basePay = totalRegularHours * employmentDetails.baseSalary;
                overtimePay = totalOvertimeHours * employmentDetails.baseSalary * (employmentDetails.overtimeRate || 1.5);
                break;

            case SalaryType.MONTHLY:
                // For monthly salary, calculate based on working days
                const workingDaysInPeriod = this.calculateWorkingDaysInPeriod(payPeriodStart, payPeriodEnd, employmentDetails);
                const attendedDays = attendanceRecords.filter(r =>
                    r.attendanceStatus === AttendanceStatus.PRESENT ||
                    r.attendanceStatus === AttendanceStatus.ON_LEAVE
                ).length;

                basePay = (employmentDetails.baseSalary / workingDaysInPeriod) * attendedDays;

                // Overtime for monthly salary
                if (employmentDetails.overtimeRate && totalOvertimeHours > 0) {
                    const hourlyRate = employmentDetails.baseSalary / (workingDaysInPeriod * employmentDetails.workingHours.regularHoursPerDay);
                    overtimePay = totalOvertimeHours * hourlyRate * employmentDetails.overtimeRate;
                }
                break;

            case SalaryType.ANNUAL:
                // Convert annual to monthly and calculate
                const monthlyFromAnnual = employmentDetails.baseSalary / 12;
                const workingDaysInMonth = this.calculateWorkingDaysInPeriod(payPeriodStart, payPeriodEnd, employmentDetails);
                const attendedDaysAnnual = attendanceRecords.filter(r =>
                    r.attendanceStatus === AttendanceStatus.PRESENT ||
                    r.attendanceStatus === AttendanceStatus.ON_LEAVE
                ).length;

                basePay = (monthlyFromAnnual / workingDaysInMonth) * attendedDaysAnnual;

                // Overtime for annual salary
                if (employmentDetails.overtimeRate && totalOvertimeHours > 0) {
                    const hourlyRateAnnual = monthlyFromAnnual / (workingDaysInMonth * employmentDetails.workingHours.regularHoursPerDay);
                    overtimePay = totalOvertimeHours * hourlyRateAnnual * employmentDetails.overtimeRate;
                }
                break;
        }

        // Calculate leave payments (paid leaves)
        const leavePayments = this.calculateLeavePayments(
            attendanceRecords,
            employmentDetails,
            payPeriodStart,
            payPeriodEnd
        );

        // Calculate bonuses (if any performance-based bonuses are configured)
        const bonuses = 0; // Can be extended for performance bonuses

        return {
            basePay,
            overtimePay,
            leavePayments,
            bonuses
        };
    }

    /**
     * Calculate deductions based on policies
     */
    private async calculateDeductions(
        staff: EnhancedStaffProfile,
        payComponents: any,
        attendanceRecords: AttendanceRecord[]
    ): Promise<PayrollDeduction[]> {
        const deductions: PayrollDeduction[] = [];
        const employmentDetails = staff.employmentDetails;
        const grossPay = payComponents.basePay + payComponents.overtimePay + payComponents.leavePayments + payComponents.bonuses;

        for (const policy of employmentDetails.deductionPolicies) {
            if (!policy.isActive) continue;

            let deductionAmount = 0;
            let shouldApply = true;

            switch (policy.type) {
                case DeductionType.FIXED_AMOUNT:
                    deductionAmount = policy.amount;
                    break;

                case DeductionType.PERCENTAGE:
                    deductionAmount = (grossPay * policy.amount) / 100;
                    break;

                case DeductionType.LATE_PENALTY:
                    const lateDays = attendanceRecords.filter(r => r.attendanceStatus === AttendanceStatus.LATE).length;
                    deductionAmount = lateDays * policy.amount;
                    shouldApply = lateDays > 0;
                    break;

                case DeductionType.ABSENCE_PENALTY:
                    const absentDays = attendanceRecords.filter(r => r.attendanceStatus === AttendanceStatus.ABSENT).length;
                    deductionAmount = absentDays * policy.amount;
                    shouldApply = absentDays > 0;
                    break;

                case DeductionType.EQUIPMENT_DAMAGE:
                    // This would typically be applied manually, skip for automatic calculation
                    shouldApply = false;
                    break;
            }

            if (shouldApply && deductionAmount > 0) {
                deductions.push({
                    policyId: policy.id,
                    name: policy.name,
                    type: policy.type,
                    amount: deductionAmount,
                    description: policy.description
                });
            }
        }

        return deductions;
    }

    /**
     * Calculate leave payments for paid leaves
     */
    private calculateLeavePayments(
        attendanceRecords: AttendanceRecord[],
        employmentDetails: EmploymentDetails,
        payPeriodStart: Date,
        payPeriodEnd: Date
    ): number {
        const paidLeaveRecords = attendanceRecords.filter(record =>
            record.attendanceStatus === AttendanceStatus.ON_LEAVE &&
            record.leaveType &&
            this.isPaidLeaveType(record.leaveType)
        );

        if (paidLeaveRecords.length === 0) return 0;

        // Calculate daily rate based on salary type
        let dailyRate = 0;
        const workingDaysInPeriod = this.calculateWorkingDaysInPeriod(payPeriodStart, payPeriodEnd, employmentDetails);

        switch (employmentDetails.salaryType) {
            case SalaryType.HOURLY:
                dailyRate = employmentDetails.baseSalary * employmentDetails.workingHours.regularHoursPerDay;
                break;
            case SalaryType.MONTHLY:
                dailyRate = employmentDetails.baseSalary / workingDaysInPeriod;
                break;
            case SalaryType.ANNUAL:
                const monthlyFromAnnual = employmentDetails.baseSalary / 12;
                dailyRate = monthlyFromAnnual / workingDaysInPeriod;
                break;
        }

        return paidLeaveRecords.length * dailyRate;
    }

    /**
     * Check if leave type is paid
     */
    private isPaidLeaveType(leaveType: LeaveType): boolean {
        const paidLeaveTypes = [
            LeaveType.ANNUAL_LEAVE,
            LeaveType.SICK_LEAVE,
            LeaveType.MATERNITY_LEAVE,
            LeaveType.PATERNITY_LEAVE
        ];
        return paidLeaveTypes.includes(leaveType);
    }

    /**
     * Calculate working days in a period
     */
    private calculateWorkingDaysInPeriod(
        startDate: Date,
        endDate: Date,
        employmentDetails: EmploymentDetails
    ): number {
        const workDays = employmentDetails.workingHours.workDays;
        let workingDays = 0;
        const currentDate = new Date(startDate);

        while (currentDate <= endDate) {
            const dayName = currentDate.toLocaleDateString('en-US', { weekday: 'long' });
            if (workDays.includes(dayName)) {
                workingDays++;
            }
            currentDate.setDate(currentDate.getDate() + 1);
        }

        return workingDays;
    }

    /**
     * Get staff profile with employment details
     */
    private async getStaffProfile(staffId: string): Promise<EnhancedStaffProfile | null> {
        const staff = await db.staffProfile.findUnique({
            where: { id: staffId },
            include: {
                user: true
            }
        });

        if (!staff) return null;

        return {
            ...staff,
            employmentDetails: staff.employmentDetails as unknown as EmploymentDetails
        } as unknown as EnhancedStaffProfile;
    }

    /**
     * Get attendance records for a period
     */
    private async getAttendanceRecords(
        staffId: string,
        startDate: Date,
        endDate: Date
    ): Promise<AttendanceRecord[]> {
        const records = await db.staffAttendance.findMany({
            where: {
                staffId,
                date: {
                    gte: startDate,
                    lte: endDate
                }
            },
            orderBy: {
                date: 'asc'
            }
        });

        return records as unknown as AttendanceRecord[];
    }

    /**
     * Generate monthly payroll for all staff in a gym
     */
    async generateMonthlyPayrollForGym(
        gymId: string,
        year: number,
        month: number
    ): Promise<PayrollSummary> {
        const payPeriodStart = new Date(year, month - 1, 1);
        const payPeriodEnd = new Date(year, month, 0); // Last day of month

        // Get all active staff for the gym
        const activeStaff = await db.staffProfile.findMany({
            where: {
                status: 'ACTIVE',
                user: {
                    userRoles: {
                        some: {
                            gymId: gymId,
                            role: 'STAFF'
                        }
                    }
                }
            }
        });

        const payrollRecords: PayrollRecord[] = [];
        let totalGrossPay = 0;
        let totalDeductions = 0;
        let totalNetPay = 0;

        for (const staff of activeStaff) {
            try {
                const payrollRecord = await this.calculateMonthlyPayroll(
                    staff.id,
                    payPeriodStart,
                    payPeriodEnd
                );

                // Save payroll record to database
                const savedRecord = await db.staffPayroll.create({
                    data: {
                        ...payrollRecord,
                        deductions: payrollRecord.deductions as any,
                        manualAdjustments: payrollRecord.manualAdjustments as any
                    }
                });

                payrollRecords.push(savedRecord as unknown as PayrollRecord);
                totalGrossPay += payrollRecord.grossPay.toNumber();
                totalDeductions += payrollRecord.totalDeductions.toNumber();
                totalNetPay += payrollRecord.netPay.toNumber();
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Failed to calculate payroll for staff ${staff.id}:`, error);
                // Continue with other staff members
            }
        }

        return {
            totalStaff: payrollRecords.length,
            totalGrossPay,
            totalDeductions,
            totalNetPay,
            payrollPeriod: {
                start: payPeriodStart,
                end: payPeriodEnd
            },
            status: PayrollStatus.CALCULATED
        };
    }

    /**
     * Apply manual adjustment to payroll
     */
    async applyManualAdjustment(
        payrollId: string,
        adjustment: Omit<ManualAdjustment, 'id' | 'adjustedAt'>
    ): Promise<PayrollRecord> {
        const payroll = await db.staffPayroll.findUnique({
            where: { id: payrollId }
        });

        if (!payroll) {
            throw new PayrollError(
                "Payroll record not found",
                PayrollErrorCode.CALCULATION_FAILED,
                { payrollId }
            );
        }

        if (payroll.status === PayrollStatus.PAID) {
            throw new PayrollError(
                "Cannot modify paid payroll",
                PayrollErrorCode.PAYROLL_ALREADY_PROCESSED,
                { payrollId }
            );
        }

        const newAdjustment: ManualAdjustment = {
            ...adjustment,
            id: crypto.randomUUID(),
            adjustedAt: new Date()
        };

        const currentAdjustments = (payroll.manualAdjustments as unknown as ManualAdjustment[]) || [];
        const updatedAdjustments = [...currentAdjustments, newAdjustment];

        // Recalculate net pay with adjustments
        const adjustmentTotal = updatedAdjustments.reduce((sum, adj) => {
            return adj.type === 'BONUS' || adj.type === 'ALLOWANCE'
                ? sum + adj.amount
                : sum - adj.amount;
        }, 0);

        const newNetPay = new Prisma.Decimal(payroll.grossPay.toNumber() - payroll.totalDeductions.toNumber() + adjustmentTotal);

        const updatedPayroll = await db.staffPayroll.update({
            where: { id: payrollId },
            data: {
                manualAdjustments: updatedAdjustments as any,
                netPay: newNetPay,
                updatedAt: new Date()
            }
        });

        return updatedPayroll as unknown as PayrollRecord;
    }

    /**
     * Get payroll summary for a gym and period
     */
    async getPayrollSummary(
        gymId: string,
        payPeriodStart: Date,
        payPeriodEnd: Date
    ): Promise<PayrollSummary> {
        const payrollRecords = await db.staffPayroll.findMany({
            where: {
                gymId,
                payPeriodStart: {
                    gte: payPeriodStart
                },
                payPeriodEnd: {
                    lte: payPeriodEnd
                }
            }
        });

        const totalGrossPay = payrollRecords.reduce((sum, record) => sum + record.grossPay.toNumber(), 0);
        const totalDeductions = payrollRecords.reduce((sum, record) => sum + record.totalDeductions.toNumber(), 0);
        const totalNetPay = payrollRecords.reduce((sum, record) => sum + record.netPay.toNumber(), 0);

        return {
            totalStaff: payrollRecords.length,
            totalGrossPay,
            totalDeductions,
            totalNetPay,
            payrollPeriod: {
                start: payPeriodStart,
                end: payPeriodEnd
            },
            status: payrollRecords.length > 0 ? (payrollRecords[0]?.status as PayrollStatus) || PayrollStatus.DRAFT : PayrollStatus.DRAFT
        };
    }
}

export const payrollCalculationService = new PayrollCalculationService();
