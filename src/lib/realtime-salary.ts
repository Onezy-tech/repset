/**
 * Real-time Salary Synchronization Service
 * Handles real-time updates for salary data between staff panel and admin dashboard
 */

/**
 * TODO: Implement WebSocket broadcasting
 * Placeholder for real-time broadcasting system
 */
function broadcastToTicket(ticketId: string, eventType: string, data: any) {
    // TODO: Implement actual WebSocket broadcasting
    console.log(`Broadcasting to ${ticketId}:`, { eventType, data });
}


// Types for real-time salary events
export interface SalaryUpdateEvent {
    type: 'SALARY_UPDATE';
    data: {
        staffId: string;
        gymId: string;
        updateType: 'EMPLOYMENT_DETAILS' | 'PAYROLL_CALCULATED' | 'PAYROLL_APPROVED' | 'MANUAL_ADJUSTMENT';
        timestamp: Date;
        changes: {
            baseSalary?: number;
            salaryType?: string;
            yearToDateEarnings?: number;
            bonuses?: number;
            deductions?: number;
        };
        staffName?: string;
    };
}

export interface PayrollStatusUpdateEvent {
    type: 'PAYROLL_STATUS_UPDATE';
    data: {
        staffId: string;
        gymId: string;
        payrollId: string;
        status: 'PENDING' | 'CALCULATED' | 'APPROVED' | 'PAID' | 'DISPUTED';
        timestamp: Date;
        payPeriod: {
            start: Date;
            end: Date;
        };
        staffName?: string;
    };
}

export interface BenefitsUpdateEvent {
    type: 'BENEFITS_UPDATE';
    data: {
        staffId: string;
        gymId: string;
        updateType: 'BENEFIT_TAGS' | 'EMPLOYMENT_BENEFITS' | 'DEDUCTION_POLICIES';
        timestamp: Date;
        changes: {
            benefitTags?: string[];
            employmentBenefits?: any;
            deductionPolicies?: any[];
        };
        staffName?: string;
    };
}

export interface SalarySyncEvent {
    type: 'SALARY_SYNC_REQUEST';
    data: {
        gymId: string;
        staffId?: string;
        lastSyncTimestamp?: Date;
    };
}

export type SalaryRealtimeEvent = SalaryUpdateEvent | PayrollStatusUpdateEvent | BenefitsUpdateEvent | SalarySyncEvent;/**
 
* Broadcast salary update to all connected clients for a gym
 */
export function broadcastSalaryUpdate(gymId: string, event: SalaryRealtimeEvent) {
    // Use gymId as the ticket/room identifier for salary updates
    const ticketId = `salary:${gymId}`;
    broadcastToTicket(ticketId, event.type, event.data);
}

/**
 * Broadcast salary update to specific staff member
 */
export function broadcastToStaff(staffId: string, gymId: string, event: SalaryRealtimeEvent) {
    const ticketId = `staff-salary:${staffId}:${gymId}`;
    broadcastToTicket(ticketId, event.type, event.data);
}

/**
 * Broadcast to admin dashboard for a specific gym
 */
export function broadcastToAdminDashboard(gymId: string, event: SalaryRealtimeEvent) {
    const ticketId = `admin-salary:${gymId}`;
    broadcastToTicket(ticketId, event.type, event.data);
}

/**
 * Cache invalidation keys for salary data
 */
export const SALARY_CACHE_KEYS = {
    OVERVIEW: (staffId: string, gymId: string) => `salary:overview:${staffId}:${gymId}`,
    PAYROLL_HISTORY: (staffId: string, gymId: string, period: string) => `salary:payroll:${staffId}:${gymId}:${period}`,
    BENEFITS: (staffId: string, gymId: string) => `salary:benefits:${staffId}:${gymId}`,
    STATS: (staffId: string, gymId: string, period: string) => `salary:stats:${staffId}:${gymId}:${period}`,
    ADMIN_PAYROLL: (gymId: string) => `salary:admin:payroll:${gymId}`,
} as const;

/**
 * Cache invalidation service for salary data
 */
export class SalaryCacheInvalidator {
    private static instance: SalaryCacheInvalidator;
    private cache = new Map<string, { data: any; timestamp: Date; ttl: number }>();

    static getInstance(): SalaryCacheInvalidator {
        if (!SalaryCacheInvalidator.instance) {
            SalaryCacheInvalidator.instance = new SalaryCacheInvalidator();
        }
        return SalaryCacheInvalidator.instance;
    }

    /**
     * Invalidate cache for specific staff member
     */
    invalidateStaffCache(staffId: string, gymId: string) {
        const patterns = [
            SALARY_CACHE_KEYS.OVERVIEW(staffId, gymId),
            SALARY_CACHE_KEYS.PAYROLL_HISTORY(staffId, gymId, '*'),
            SALARY_CACHE_KEYS.BENEFITS(staffId, gymId),
            SALARY_CACHE_KEYS.STATS(staffId, gymId, '*'),
        ];

        patterns.forEach(pattern => {
            if (pattern.includes('*')) {
                // Wildcard invalidation
                const prefix = pattern.replace('*', '');
                for (const key of this.cache.keys()) {
                    if (key.startsWith(prefix)) {
                        this.cache.delete(key);
                    }
                }
            } else {
                this.cache.delete(pattern);
            }
        });
    }

    /**
     * Invalidate admin dashboard cache
     */
    invalidateAdminCache(gymId: string) {
        this.cache.delete(SALARY_CACHE_KEYS.ADMIN_PAYROLL(gymId));
    }

    /**
     * Invalidate all salary cache for a gym
     */
    invalidateGymCache(gymId: string) {
        for (const key of this.cache.keys()) {
            if (key.includes(gymId)) {
                this.cache.delete(key);
            }
        }
    }

    /**
     * Set cache with TTL
     */
    set(key: string, data: any, ttlMinutes: number = 5) {
        this.cache.set(key, {
            data,
            timestamp: new Date(),
            ttl: ttlMinutes * 60 * 1000 // Convert to milliseconds
        });
    }

    /**
     * Get from cache if not expired
     */
    get(key: string): any | null {
        const cached = this.cache.get(key);
        if (!cached) return null;

        const now = new Date().getTime();
        const cacheTime = cached.timestamp.getTime();

        if (now - cacheTime > cached.ttl) {
            this.cache.delete(key);
            return null;
        }

        return cached.data;
    }

    /**
     * Clear expired cache entries
     */
    cleanup() {
        const now = new Date().getTime();
        for (const [key, cached] of this.cache.entries()) {
            if (now - cached.timestamp.getTime() > cached.ttl) {
                this.cache.delete(key);
            }
        }
    }
}/**
 
* Real-time salary synchronization manager
 */
export class SalaryRealtimeManager {
    private static instance: SalaryRealtimeManager;
    private cacheInvalidator = SalaryCacheInvalidator.getInstance();

    static getInstance(): SalaryRealtimeManager {
        if (!SalaryRealtimeManager.instance) {
            SalaryRealtimeManager.instance = new SalaryRealtimeManager();
        }
        return SalaryRealtimeManager.instance;
    }

    /**
     * Handle employment details update
     */
    async handleEmploymentDetailsUpdate(staffId: string, gymId: string, data: {
        baseSalary?: number;
        salaryType?: string;
        staffName?: string;
    }) {
        // Invalidate cache
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);
        this.cacheInvalidator.invalidateAdminCache(gymId);

        // Broadcast to all relevant clients
        const event: SalaryUpdateEvent = {
            type: 'SALARY_UPDATE',
            data: {
                staffId,
                gymId,
                updateType: 'EMPLOYMENT_DETAILS',
                timestamp: new Date(),
                changes: {
                    baseSalary: data.baseSalary,
                    salaryType: data.salaryType,
                },
                staffName: data.staffName,
            }
        };

        // Broadcast to staff member
        broadcastToStaff(staffId, gymId, event);

        // Broadcast to admin dashboard
        broadcastToAdminDashboard(gymId, event);

        // Broadcast to gym-wide salary updates
        broadcastSalaryUpdate(gymId, event);
    }

    /**
     * Handle payroll calculation event
     */
    async handlePayrollCalculated(staffId: string, gymId: string, data: {
        payrollId: string;
        yearToDateEarnings: number;
        bonuses: number;
        deductions: number;
        payPeriod: { start: Date; end: Date };
        staffName?: string;
    }) {
        // Invalidate cache
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);
        this.cacheInvalidator.invalidateAdminCache(gymId);

        const salaryEvent: SalaryUpdateEvent = {
            type: 'SALARY_UPDATE',
            data: {
                staffId,
                gymId,
                updateType: 'PAYROLL_CALCULATED',
                timestamp: new Date(),
                changes: {
                    yearToDateEarnings: data.yearToDateEarnings,
                    bonuses: data.bonuses,
                    deductions: data.deductions,
                },
                staffName: data.staffName,
            }
        };

        const statusEvent: PayrollStatusUpdateEvent = {
            type: 'PAYROLL_STATUS_UPDATE',
            data: {
                staffId,
                gymId,
                payrollId: data.payrollId,
                status: 'CALCULATED',
                timestamp: new Date(),
                payPeriod: data.payPeriod,
                staffName: data.staffName,
            }
        };

        broadcastToStaff(staffId, gymId, salaryEvent);
        broadcastToStaff(staffId, gymId, statusEvent);
        broadcastToAdminDashboard(gymId, salaryEvent);
        broadcastToAdminDashboard(gymId, statusEvent);
        broadcastSalaryUpdate(gymId, salaryEvent);
    }

    /**
     * Handle payroll approval event
     */
    async handlePayrollApproved(staffId: string, gymId: string, data: {
        payrollId: string;
        payPeriod: { start: Date; end: Date };
        staffName?: string;
    }) {
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);
        this.cacheInvalidator.invalidateAdminCache(gymId);

        const event: PayrollStatusUpdateEvent = {
            type: 'PAYROLL_STATUS_UPDATE',
            data: {
                staffId,
                gymId,
                payrollId: data.payrollId,
                status: 'APPROVED',
                timestamp: new Date(),
                payPeriod: data.payPeriod,
                staffName: data.staffName,
            }
        };

        broadcastToStaff(staffId, gymId, event);
        broadcastToAdminDashboard(gymId, event);
        broadcastSalaryUpdate(gymId, event);
    }

    /**
     * Handle manual salary adjustment
     */
    async handleManualAdjustment(staffId: string, gymId: string, data: {
        adjustmentType: 'BONUS' | 'DEDUCTION' | 'SALARY_CHANGE';
        amount: number;
        reason?: string;
        staffName?: string;
    }) {
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);
        this.cacheInvalidator.invalidateAdminCache(gymId);

        const event: SalaryUpdateEvent = {
            type: 'SALARY_UPDATE',
            data: {
                staffId,
                gymId,
                updateType: 'MANUAL_ADJUSTMENT',
                timestamp: new Date(),
                changes: {
                    [data.adjustmentType === 'BONUS' ? 'bonuses' :
                        data.adjustmentType === 'DEDUCTION' ? 'deductions' : 'baseSalary']: data.amount,
                },
                staffName: data.staffName,
            }
        };

        broadcastToStaff(staffId, gymId, event);
        broadcastToAdminDashboard(gymId, event);
        broadcastSalaryUpdate(gymId, event);
    }

    /**
     * Handle benefits update event
     */
    async handleBenefitsUpdate(staffId: string, gymId: string, data: {
        updateType: 'BENEFIT_TAGS' | 'EMPLOYMENT_BENEFITS' | 'DEDUCTION_POLICIES';
        changes: any;
        staffName?: string;
    }) {
        this.cacheInvalidator.invalidateStaffCache(staffId, gymId);

        const event: BenefitsUpdateEvent = {
            type: 'BENEFITS_UPDATE',
            data: {
                staffId,
                gymId,
                updateType: data.updateType,
                timestamp: new Date(),
                changes: data.changes,
                staffName: data.staffName,
            }
        };

        broadcastToStaff(staffId, gymId, event);
        broadcastToAdminDashboard(gymId, event);
    }

    /**
     * Request sync for all clients
     */
    async requestSync(gymId: string, staffId?: string, lastSyncTimestamp?: Date) {
        const event: SalarySyncEvent = {
            type: 'SALARY_SYNC_REQUEST',
            data: {
                gymId,
                staffId,
                lastSyncTimestamp
            }
        };

        if (staffId) {
            broadcastToStaff(staffId, gymId, event);
        } else {
            broadcastSalaryUpdate(gymId, event);
            broadcastToAdminDashboard(gymId, event);
        }
    }
}

// Cleanup expired cache entries every 5 minutes
setInterval(() => {
    SalaryCacheInvalidator.getInstance().cleanup();
}, 5 * 60 * 1000);