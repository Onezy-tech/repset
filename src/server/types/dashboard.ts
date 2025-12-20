import { ServiceContext } from "./serviceContext";

/**
 * Dashboard-specific service context interface
 */
export interface DashboardServiceContext extends ServiceContext {
    gymId: string;
}

/**
 * KPI data structure for admin dashboard
 */
export interface AdminKPIs {
    totalMembers: {
        value: number;
        change: number;
        changeType: 'positive' | 'negative';
    };
    monthlyRevenue: {
        value: number;
        change: number;
        changeType: 'positive' | 'negative';
    };
    activeSubscriptions: {
        value: number;
        change: number;
        changeType: 'positive' | 'negative';
    };
    todayAttendance: {
        value: number;
        change: number;
        changeType: 'positive' | 'negative';
    };
}

/**
 * Chart data response structure
 */
export interface ChartDataResponse {
    chartType: 'revenue' | 'members' | 'attendance';
    data: Array<{
        period: string;
        [key: string]: string | number;
    }>;
    metadata: {
        totalPeriods: number;
        dataAvailable: boolean;
        lastUpdated: Date;
    };
}

/**
 * Activity feed item structure
 */
export interface ActivityItem {
    id: string;
    type: 'member_join' | 'payment' | 'class_booking' | 'staff_action' | 'maintenance' | 'milestone' | 'bridge_unlock' | 'bridge_enrollment' | 'bridge_scan';
    title: string;
    description: string;
    timestamp: Date;
    metadata?: Record<string, any>;
}

/**
 * Chart data input parameters
 */
export interface ChartDataInput {
    gymId: string;
    chartType: 'revenue' | 'members' | 'attendance';
    timeRange: '7d' | '30d' | '90d' | '1y';
}

/**
 * Activity feed input parameters
 */
export interface ActivityFeedInput {
    gymId: string;
    limit: number;
}
