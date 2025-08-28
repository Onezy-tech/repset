// Support system constants
export const SUPPORT_CONSTANTS = {
  // Pagination limits
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  EXPORT_LIMIT: 1000,

  // Message limits
  MAX_MESSAGE_LENGTH: 5000,
  MAX_SUBJECT_LENGTH: 200,
  MAX_CATEGORY_LENGTH: 100,

  // File upload limits
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_FILE_TYPES: [
    "image/jpeg",
    "image/png",
    "image/gif",
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],

  // Dashboard contexts
  DASHBOARD_CONTEXTS: {
    MEMBER: "member",
    STAFF: "staff",
    ADMIN: "admin",
    SUPERADMIN: "superadmin",
  } as const,

  // Auto-refresh intervals (in milliseconds)
  REFRESH_INTERVALS: {
    TICKET_LIST: 30000, // 30 seconds
    CHAT_MESSAGES: 5000, // 5 seconds
    STATS: 60000, // 1 minute
  },
} as const;

export type DashboardContext =
  (typeof SUPPORT_CONSTANTS.DASHBOARD_CONTEXTS)[keyof typeof SUPPORT_CONSTANTS.DASHBOARD_CONTEXTS];
