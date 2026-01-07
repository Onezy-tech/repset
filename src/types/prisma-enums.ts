/**
 * Prisma enum types for client-side usage
 * This file exports enum values without importing the full Prisma client
 * to prevent bundling server-side dependencies in client components
 */

export enum GymStatus {
    PENDING = 'PENDING',
    ON_TRIAL = 'ON_TRIAL',
    ACTIVE = 'ACTIVE',
    SUSPENDED = 'SUSPENDED',
    EXPIRED = 'EXPIRED',
    CLOSED = 'CLOSED'
}

export enum GymRole {
    ADMIN = 'ADMIN',
    STAFF = 'STAFF',
    MEMBER = 'MEMBER'
}

export enum SubscriptionStatus {
    PENDING = 'PENDING',
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    SUSPENDED = 'SUSPENDED',
    CANCELLED = 'CANCELLED',
    EXPIRED = 'EXPIRED'
}

export enum TrialStatus {
    ACTIVE = 'ACTIVE',
    EXPIRED = 'EXPIRED',
    USED = 'USED',
    NOT_STARTED = 'NOT_STARTED'
}

export enum PaymentStatus {
    PENDING = 'PENDING',
    AUTHORIZED = 'AUTHORIZED',
    CAPTURED = 'CAPTURED',
    FAILED = 'FAILED',
    REFUNDED = 'REFUNDED'
}

export enum PaymentMethodType {
    CARD = 'CARD',
    UPI = 'UPI',
    NETBANKING = 'NETBANKING',
    WALLET = 'WALLET'
}

export enum InvoiceStatus {
    GENERATED = 'GENERATED',
    SENT = 'SENT',
    PAID = 'PAID',
    OVERDUE = 'OVERDUE',
    CANCELLED = 'CANCELLED',
    REFUNDED = 'REFUNDED'
}

export enum SimpleSupportStatus {
    OPEN = 'OPEN',
    PENDING = 'PENDING',
    RESOLVED = 'RESOLVED',
    CLOSED = 'CLOSED'
}

export enum SimpleSupportPriority {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH',
    URGENT = 'URGENT'
}

export enum SimpleSupportMessageType {
    USER = 'USER',
    USER_MESSAGE = 'USER_MESSAGE',
    ADMIN_MESSAGE = 'ADMIN_MESSAGE',
    SYSTEM = 'SYSTEM',
    SYSTEM_MESSAGE = 'SYSTEM_MESSAGE'
}

// Add other commonly used enums as needed