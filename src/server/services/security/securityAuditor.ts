import type { PrismaClient, SecurityAuditResult, SecurityAuditSeverity } from "@/lib/prisma/generated/client";
import type {
    SecurityAuditor as ISecurityAuditor,
    SecurityAuditEvent,
    SecurityEventFilters
} from "../../types/permission";

/**
 * Type for Prisma transaction client
 */
type PrismaTransaction = Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;

/**
 * Union type for both full PrismaClient and transaction client
 */
type PrismaClientOrTransaction = PrismaClient | PrismaTransaction;

// Lazy import to avoid circular dependencies
let defaultPrismaClient: PrismaClientOrTransaction | null = null;
const getDefaultPrisma = (): PrismaClientOrTransaction => {
    if (!defaultPrismaClient) {
        try {
            const { prisma } = require("../../../db/index");
            defaultPrismaClient = prisma;
        } catch (error) {
            // Silently fail during initialization - this is expected in some contexts
            // The error will be logged when actually trying to use the client
            return null as any;
        }
    }
    if (!defaultPrismaClient) {
        // Return a no-op proxy instead of throwing to prevent crashes
        return null as any;
    }
    return defaultPrismaClient;
};

/**
 * SecurityAuditor implementation for logging and querying security events
 * Handles audit logging for all security-related operations in the system
 */
export class SecurityAuditor implements ISecurityAuditor {
    private prismaClient?: PrismaClientOrTransaction;

    constructor(prismaClient?: PrismaClientOrTransaction) {
        this.prismaClient = prismaClient;
    }

    /**
     * Get the appropriate Prisma client (injected or default)
     */
    private getPrisma(): PrismaClientOrTransaction {
        return this.prismaClient || getDefaultPrisma();
    }

    /**
     * Resolve user ID to database ID, handling both database IDs and Clerk IDs
     * @param userId User ID to resolve (could be database ID or Clerk ID)
     * @returns Valid database user ID if exists, null otherwise
     */
    static async resolveUserId(userId: string): Promise<string | null> {
        try {
            // Skip validation for anonymous users
            if (userId === 'anonymous' || !userId) {
                return null;
            }

            const { prisma } = require("../../../db/index");

            // First try to find by database ID (cuid format)
            let user = await prisma.user.findUnique({
                where: { id: userId },
                select: { id: true }
            });

            if (user) {
                return user.id;
            }

            // If not found, try to find by Clerk ID (in case userId is actually a clerkId)
            if (userId.startsWith('user_')) {
                user = await prisma.user.findUnique({
                    where: { clerkId: userId },
                    select: { id: true }
                });

                if (user) {
                    return user.id;
                }
            }

            return null;
        } catch (error) {
            process.env.NODE_ENV === "development" && console.error('Error resolving user ID:', error, { userId });
            return null;
        }
    }

    /**
     * Validate that a user exists in the database
     * @param userId User ID to validate (could be database ID or Clerk ID)
     * @returns Valid database user ID if exists, null otherwise
     */
    private async validateUserId(userId: string): Promise<string | null> {
        try {
            // Skip validation for anonymous users
            if (userId === 'anonymous' || !userId) {
                return null;
            }

            const prisma = this.getPrisma();

            // Check if Prisma client is available
            if (!prisma) {
                return null;
            }

            // First try to find by database ID (cuid format)
            let user = await prisma.user.findUnique({
                where: { id: userId },
                select: { id: true }
            });

            if (user) {
                return user.id;
            }

            // If not found, try to find by Clerk ID (in case userId is actually a clerkId)
            if (userId.startsWith('user_')) {
                user = await prisma.user.findUnique({
                    where: { clerkId: userId },
                    select: { id: true }
                });

                if (user) {
                    return user.id;
                } else {
                    console.warn('User ID starts with user_ but not found in database:', userId);
                }
            }

            return null;
        } catch (error) {
            process.env.NODE_ENV === "development" && console.error('Error validating user ID:', error, { userId });
            return null;
        }
    }

    /**
     * Validate that a gym exists in the database
     * @param gymId Gym ID to validate
     * @returns Valid gym ID if exists, null otherwise
     */
    private async validateGymId(gymId?: string | null): Promise<string | null> {
        try {
            // Return null if no gymId provided (it's optional)
            if (!gymId) {
                return null;
            }

            const prisma = this.getPrisma();

            // Check if gym exists
            const gym = await prisma.gym.findUnique({
                where: { id: gymId },
                select: { id: true }
            });

            if (gym) {
                return gym.id;
            } else {
                console.warn('Invalid gym ID for security audit event:', gymId);
                return null;
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && console.error('Error validating gym ID:', error, { gymId });
            return null;
        }
    }

    /**
     * Log a successful access event
     * @param event Security audit event details
     */
    async logAccess(event: SecurityAuditEvent): Promise<void> {
        try {
            // Validate that the user exists before creating the audit log
            const validUserId = await this.validateUserId(event.userId);
            if (!validUserId) {
                console.warn('Invalid user ID for security audit event:', event.userId);
                return;
            }

            // Validate that the gym exists if gymId is provided
            const validGymId = await this.validateGymId(event.gymId);

            const prisma = this.getPrisma();

            await prisma.securityAuditLog.create({
                data: {
                    userId: validUserId,
                    sessionId: this.extractSessionId(event),
                    action: event.action,
                    resource: event.resource,
                    resourceId: event.resourceId,
                    gymId: validGymId, // Use validated gym ID (null if invalid/missing)
                    result: event.result as SecurityAuditResult,
                    reason: event.reason,
                    ipAddress: event.ipAddress,
                    userAgent: event.userAgent,
                    requestId: event.requestId || this.generateRequestId(),
                    severity: event.severity as SecurityAuditSeverity,
                    metadata: this.sanitizeMetadata(event),
                    timestamp: event.timestamp,
                }
            });
        } catch (error) {
            // Log to console as fallback - don't throw to avoid breaking the main flow
            process.env.NODE_ENV === "development" && console.error('Failed to log security access event:', error);
        }
    }

    /**
     * Log a security violation event (failed access attempts)
     * @param event Security audit event details
     */
    async logSecurityViolation(event: SecurityAuditEvent): Promise<void> {
        try {
            // Ensure security violations are marked as DENIED and have appropriate severity
            const violationEvent = {
                ...event,
                result: 'DENIED' as const,
                severity: this.escalateSeverity(event.severity)
            };

            // Validate that the user exists before creating the audit log
            const validUserId = await this.validateUserId(violationEvent.userId);
            if (!validUserId) {
                console.warn('Invalid user ID for security violation event:', violationEvent.userId);
                return;
            }

            // Validate that the gym exists if gymId is provided
            const validGymId = await this.validateGymId(violationEvent.gymId);

            const prisma = this.getPrisma();

            await prisma.securityAuditLog.create({
                data: {
                    userId: validUserId,
                    sessionId: this.extractSessionId(violationEvent),
                    action: violationEvent.action,
                    resource: violationEvent.resource,
                    resourceId: violationEvent.resourceId,
                    gymId: validGymId, // Use validated gym ID (null if invalid/missing)
                    result: violationEvent.result as SecurityAuditResult,
                    reason: violationEvent.reason,
                    ipAddress: violationEvent.ipAddress,
                    userAgent: violationEvent.userAgent,
                    requestId: violationEvent.requestId || this.generateRequestId(),
                    severity: violationEvent.severity as SecurityAuditSeverity,
                    metadata: this.sanitizeMetadata(violationEvent),
                    timestamp: violationEvent.timestamp,
                }
            });

            // For critical violations, also log to console for immediate attention
            if (violationEvent.severity === 'CRITICAL') {
                console.error('CRITICAL SECURITY VIOLATION:', violationEvent);
            }
        } catch (error) {
            // Log to console as fallback - don't throw to avoid breaking the main flow
            process.env.NODE_ENV === "development" && console.error('Failed to log security violation event:', error);
        }
    }

    /**
     * Query security events with filtering options
     * @param filters Filtering criteria for security events
     * @returns Array of matching security audit events
     */
    async getSecurityEvents(filters: SecurityEventFilters): Promise<SecurityAuditEvent[]> {
        try {
            const whereClause: any = {};

            // Apply filters
            if (filters.userId) {
                whereClause.userId = filters.userId;
            }
            if (filters.gymId) {
                whereClause.gymId = filters.gymId;
            }
            if (filters.resource) {
                whereClause.resource = filters.resource;
            }
            if (filters.result) {
                whereClause.result = filters.result;
            }
            if (filters.severity) {
                whereClause.severity = filters.severity;
            }
            if (filters.startDate || filters.endDate) {
                whereClause.timestamp = {};
                if (filters.startDate) {
                    whereClause.timestamp.gte = filters.startDate;
                }
                if (filters.endDate) {
                    whereClause.timestamp.lte = filters.endDate;
                }
            }

            const prisma = this.getPrisma();
            const auditLogs = await prisma.securityAuditLog.findMany({
                where: whereClause,
                orderBy: {
                    timestamp: 'desc'
                },
                take: filters.limit || 100,
                skip: filters.offset || 0,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            platformRoles: true
                        }
                    },
                    gym: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    }
                }
            });

            // Convert database records to SecurityAuditEvent format
            return auditLogs.map((log: any) => ({
                id: log.id,
                userId: log.userId,
                action: log.action,
                resource: log.resource,
                resourceId: log.resourceId || undefined,
                gymId: log.gymId || undefined,
                result: log.result,
                reason: log.reason || undefined,
                ipAddress: log.ipAddress,
                userAgent: log.userAgent,
                timestamp: log.timestamp,
                severity: log.severity
            }));
        } catch (error) {
            process.env.NODE_ENV === "development" && console.error('Failed to query security events:', error);
            throw new Error('Failed to retrieve security events');
        }
    }

    /**
     * Extract session ID from event metadata or generate one
     * @param event Security audit event
     * @returns Session ID string
     */
    private extractSessionId(event: SecurityAuditEvent): string | undefined {
        // Try to extract session ID from user agent or other metadata
        // This is a placeholder - in a real implementation, you'd extract from request context
        return undefined;
    }

    /**
     * Generate a unique request ID for correlation
     * @returns Unique request ID
     */
    private generateRequestId(): string {
        return `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    }

    /**
     * Escalate severity for security violations
     * @param currentSeverity Current severity level
     * @returns Escalated severity level
     */
    private escalateSeverity(currentSeverity: SecurityAuditEvent['severity']): SecurityAuditEvent['severity'] {
        switch (currentSeverity) {
            case 'LOW':
                return 'MEDIUM';
            case 'MEDIUM':
                return 'HIGH';
            case 'HIGH':
            case 'CRITICAL':
                return 'CRITICAL';
            default:
                return 'MEDIUM';
        }
    }

    /**
     * Sanitize metadata to prevent logging sensitive information
     * @param event Security audit event
     * @returns Sanitized metadata object
     */
    private sanitizeMetadata(event: SecurityAuditEvent): any {
        // Create metadata object with safe information
        const metadata: any = {
            eventId: event.id,
            timestamp: event.timestamp.toISOString(),
        };

        // Add safe context information
        if (event.resourceId) {
            metadata.resourceId = event.resourceId;
        }
        if (event.gymId) {
            metadata.gymId = event.gymId;
        }

        // Don't include sensitive information like tokens, passwords, etc.
        return metadata;
    }

    /**
     * Create a security audit event for successful access
     * @param userId User ID performing the action
     * @param action Action being performed
     * @param resource Resource being accessed
     * @param context Additional context information
     * @returns SecurityAuditEvent object
     */
    static createAccessEvent(
        userId: string,
        action: string,
        resource: string,
        context: {
            resourceId?: string;
            gymId?: string;
            ipAddress: string;
            userAgent: string;
            reason?: string;
        }
    ): SecurityAuditEvent {
        return {
            id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
            userId,
            action,
            resource,
            resourceId: context.resourceId,
            gymId: context.gymId,
            result: 'ALLOWED',
            reason: context.reason,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
            timestamp: new Date(),
            severity: 'LOW'
        };
    }

    /**
     * Create a security audit event for access violations
     * @param userId User ID attempting the action
     * @param action Action being attempted
     * @param resource Resource being accessed
     * @param context Additional context information
     * @returns SecurityAuditEvent object
     */
    static createViolationEvent(
        userId: string,
        action: string,
        resource: string,
        context: {
            resourceId?: string;
            gymId?: string;
            ipAddress: string;
            userAgent: string;
            reason: string;
            severity?: SecurityAuditEvent['severity'];
        }
    ): SecurityAuditEvent {
        return {
            id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
            userId,
            action,
            resource,
            resourceId: context.resourceId,
            gymId: context.gymId,
            result: 'DENIED',
            reason: context.reason,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent,
            timestamp: new Date(),
            severity: context.severity || 'MEDIUM'
        };
    }
}

// Export singleton instance
export const securityAuditor = new SecurityAuditor();
