/**
 * Centralized type exports for the application
 * This file provides barrel exports for all type definitions
 */

// Database types - Core role definitions and utilities
export * from './database';

// Security types - Security context and audit events
export * from './security';

// Permission types - Permission service interfaces
export * from './permissions';

// Service types - Service layer interfaces
export * from './service';

// Subscription types - Subscription and payment related types
export * from './subscription';

// Workout types - Workout and exercise related types
export * from './workout';

// Support types - Support ticket and messaging types
// Export simple support types with aliases for conflicting names
export type {
    CreateTicketInput as SimpleCreateTicketInput,
    SendMessageInput as SimpleSendMessageInput, SimpleSupportMessageType, SimpleSupportPriority, SimpleSupportStatus, SupportMessage, SupportTicket, TicketDetailResponse, TicketListResponse, UpdateTicketStatusInput
} from './simple-support';

// Export advanced support types with aliases for conflicting names
export type {
    CreateTicketInput as AdvancedCreateTicketInput,
    SendMessageInput as AdvancedSendMessageInput, Message, MessageType, ParticipantRole, SearchResult, GymRole as SupportGymRole, TicketDetails, TicketFilters, TicketNote,
    TicketParticipant, TicketPriority, TicketStats, TicketStatus, TicketSummary, UpdateTicketInput
} from './support';

// OpenAI types - AI integration types
export * from './openai';

// Gym API types - Gym management API types
export * from './gym-api';

// Enhanced Staff Management types - Comprehensive staff management system
export * from './staff';

// Re-export commonly used types for convenience
export type {
    GYM_ROLE_HIERARCHY, GymRole,
    PLATFORM_ROLE_HIERARCHY, PlatformRole, checkGymRoleHierarchy, checkPlatformRoleHierarchy, isGymRole, isPlatformRole, toGymRole, toPlatformRole, toPrismaGymRole, toPrismaRole
} from './database';

export type {
    DatabaseSecurityContext,
    EnhancedSecurityAuditEvent, Permission, PermissionContext, SecurityAuditEvent,
    SecurityContext,
    SecurityErrorCode, ValidationResult
} from './security';

export type {
    EnhancedUserRole,
    PermissionDefinition, PermissionService, RolePermissionMapping, SecurityAuditor,
    SecurityEventFilters
} from './permissions';

