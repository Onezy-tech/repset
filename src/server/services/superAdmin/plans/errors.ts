import { TRPCError } from "@trpc/server";

// Error codes for platform plan operations
export enum PlatformPlanErrorCode {
    VALIDATION_ERROR = "VALIDATION_ERROR",
    DUPLICATE_NAME = "DUPLICATE_NAME",
    DATABASE_ERROR = "DATABASE_ERROR",
    RAZORPAY_ERROR = "RAZORPAY_ERROR",
    UNAUTHORIZED = "UNAUTHORIZED",
    FORBIDDEN = "FORBIDDEN",
    NOT_FOUND = "NOT_FOUND",
    INTERNAL_ERROR = "INTERNAL_ERROR"
}

// Validation error details interface
export interface ValidationErrorDetails {
    field: string;
    message: string;
    code: string;
}

// Custom error class for platform plan operations
export class PlatformPlanError extends Error {
    constructor(
        public code: PlatformPlanErrorCode,
        message: string,
        public details?: ValidationErrorDetails[]
    ) {
        super(message);
        this.name = 'PlatformPlanError';
    }

    // Convert to TRPC error
    toTRPCError(): TRPCError {
        const errorCodeMap: Record<PlatformPlanErrorCode, TRPCError['code']> = {
            [PlatformPlanErrorCode.VALIDATION_ERROR]: "BAD_REQUEST",
            [PlatformPlanErrorCode.DUPLICATE_NAME]: "CONFLICT",
            [PlatformPlanErrorCode.DATABASE_ERROR]: "INTERNAL_SERVER_ERROR",
            [PlatformPlanErrorCode.RAZORPAY_ERROR]: "INTERNAL_SERVER_ERROR",
            [PlatformPlanErrorCode.UNAUTHORIZED]: "UNAUTHORIZED",
            [PlatformPlanErrorCode.FORBIDDEN]: "FORBIDDEN",
            [PlatformPlanErrorCode.NOT_FOUND]: "NOT_FOUND",
            [PlatformPlanErrorCode.INTERNAL_ERROR]: "INTERNAL_SERVER_ERROR"
        };

        return new TRPCError({
            code: errorCodeMap[this.code],
            message: this.message,
            cause: this.details ? { validationErrors: this.details } : undefined
        });
    }
}

// Helper functions for creating specific errors
export const createValidationError = (field: string, message: string): PlatformPlanError => {
    return new PlatformPlanError(
        PlatformPlanErrorCode.VALIDATION_ERROR,
        `Validation failed for ${field}: ${message}`,
        [{ field, message, code: 'INVALID_VALUE' }]
    );
};

export const createDuplicateNameError = (): PlatformPlanError => {
    return new PlatformPlanError(
        PlatformPlanErrorCode.DUPLICATE_NAME,
        "A platform plan with this name already exists"
    );
};

export const createDatabaseError = (operation: string, originalError?: any): PlatformPlanError => {
    const message = `Database operation failed: ${operation}`;
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(message, originalError);

    return new PlatformPlanError(
        PlatformPlanErrorCode.DATABASE_ERROR,
        message
    );
};

export const createAuthorizationError = (message: string): PlatformPlanError => {
    return new PlatformPlanError(
        PlatformPlanErrorCode.UNAUTHORIZED,
        message
    );
};

export const createPermissionError = (message: string): PlatformPlanError => {
    return new PlatformPlanError(
        PlatformPlanErrorCode.FORBIDDEN,
        message
    );
};

// Prisma error code mappings
export const handlePrismaError = (error: any): PlatformPlanError => {
    if (!error.code) {
        return createDatabaseError("Unknown database error", error);
    }

    switch (error.code) {
        case 'P2002':
            return createDuplicateNameError();
        case 'P2025':
            return new PlatformPlanError(
                PlatformPlanErrorCode.NOT_FOUND,
                "Referenced resource not found"
            );
        case 'P2003':
            return new PlatformPlanError(
                PlatformPlanErrorCode.VALIDATION_ERROR,
                "Foreign key constraint violation"
            );
        case 'P2011':
            return new PlatformPlanError(
                PlatformPlanErrorCode.VALIDATION_ERROR,
                "Null constraint violation - required field is missing"
            );
        case 'P2012':
            return new PlatformPlanError(
                PlatformPlanErrorCode.VALIDATION_ERROR,
                "Missing required field"
            );
        case 'P2014':
            return new PlatformPlanError(
                PlatformPlanErrorCode.VALIDATION_ERROR,
                "Invalid relation data"
            );
        default:
            return createDatabaseError(`Prisma error ${error.code}`, error);
    }
};
