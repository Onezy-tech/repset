/**
 * Application constants
 */

// App Configuration
export const APP_CONFIG = {
  name: 'Repset',
  description: 'A modern, full-stack gym management platform',
  version: '1.0.0',
  url: process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in',
  supportEmail: 'support@repset.com',
  securityEmail: 'security@repset.com',
} as const;

// API Configuration
export const API_CONFIG = {
  baseUrl: '/api',
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
} as const;

// Database Configuration
export const DB_CONFIG = {
  maxConnections: 10,
  connectionTimeout: 30000,
  queryTimeout: 10000,
} as const;

// Authentication
export const AUTH_CONFIG = {
  sessionDuration: 24 * 60 * 60 * 1000, // 24 hours
  refreshThreshold: 5 * 60 * 1000, // 5 minutes
  maxLoginAttempts: 5,
  lockoutDuration: 15 * 60 * 1000, // 15 minutes
} as const;

// File Upload
export const UPLOAD_CONFIG = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  allowedDocumentTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  maxFiles: 10,
} as const;

// Pagination
export const PAGINATION_CONFIG = {
  defaultPageSize: 20,
  maxPageSize: 100,
  pageSizeOptions: [10, 20, 50, 100],
} as const;

// Cache Configuration
export const CACHE_CONFIG = {
  defaultTTL: 5 * 60 * 1000, // 5 minutes
  longTTL: 60 * 60 * 1000, // 1 hour
  shortTTL: 30 * 1000, // 30 seconds
} as const;

// Rate Limiting
export const RATE_LIMIT_CONFIG = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100,
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
} as const;

// Validation Rules
export const VALIDATION_RULES = {
  password: {
    minLength: 8,
    maxLength: 128,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
  },
  name: {
    minLength: 2,
    maxLength: 50,
  },
  email: {
    maxLength: 254,
  },
  phone: {
    minLength: 10,
    maxLength: 15,
  },
  address: {
    maxLength: 500,
  },
  description: {
    maxLength: 2000,
  },
} as const;

// Business Rules
export const BUSINESS_RULES = {
  gym: {
    maxGymsPerAdmin: 10,
    maxStaffPerGym: 50,
    maxMembersPerGym: 1000,
    maxClassesPerDay: 20,
  },
  membership: {
    minDuration: 1, // days
    maxDuration: 365, // days
    gracePeriod: 7, // days
  },
  payment: {
    currency: 'INR',
    minAmount: 1,
    maxAmount: 100000,
    refundWindow: 7, // days
  },
  class: {
    maxCapacity: 100,
    minDuration: 30, // minutes
    maxDuration: 180, // minutes
    bookingWindow: 24 * 60 * 60 * 1000, // 24 hours
    cancellationWindow: 2 * 60 * 60 * 1000, // 2 hours
  },
} as const;

// UI Constants
export const UI_CONFIG = {
  breakpoints: {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
  },
  animations: {
    fast: 150,
    normal: 300,
    slow: 500,
  },
  debounceDelay: 300,
  toastDuration: 5000,
} as const;

// Status Constants
export const STATUS = {
  gym: {
    PENDING: 'PENDING',
    ACTIVE: 'ACTIVE',
    SUSPENDED: 'SUSPENDED',
    CLOSED: 'CLOSED',
  },
  subscription: {
    ACTIVE: 'ACTIVE',
    INACTIVE: 'INACTIVE',
    CANCELLED: 'CANCELLED',
    EXPIRED: 'EXPIRED',
  },
  payment: {
    PENDING: 'PENDING',
    AUTHORIZED: 'AUTHORIZED',
    CAPTURED: 'CAPTURED',
    FAILED: 'FAILED',
    REFUNDED: 'REFUNDED',
  },
  invite: {
    PENDING: 'PENDING',
    ACCEPTED: 'ACCEPTED',
    DECLINED: 'DECLINED',
    EXPIRED: 'EXPIRED',
  },
  support: {
    OPEN: 'OPEN',
    PENDING: 'PENDING',
    RESOLVED: 'RESOLVED',
    CLOSED: 'CLOSED',
  },
} as const;

// Role Constants
export const ROLES = {
  platform: {
    SUPERADMIN: 'SUPERADMIN',
    ADMIN: 'ADMIN',
    USER: 'USER',
  },
  gym: {
    ADMIN: 'ADMIN',
    STAFF: 'STAFF',
    MEMBER: 'MEMBER',
  },
} as const;

// Permission Constants
export const PERMISSIONS = {
  gym: {
    CREATE: 'gym:create',
    READ: 'gym:read',
    UPDATE: 'gym:update',
    DELETE: 'gym:delete',
    MANAGE_STAFF: 'gym:manage_staff',
    MANAGE_MEMBERS: 'gym:manage_members',
    MANAGE_CLASSES: 'gym:manage_classes',
    VIEW_ANALYTICS: 'gym:view_analytics',
  },
  member: {
    CREATE: 'member:create',
    READ: 'member:read',
    UPDATE: 'member:update',
    DELETE: 'member:delete',
    INVITE: 'member:invite',
  },
  payment: {
    CREATE: 'payment:create',
    READ: 'payment:read',
    REFUND: 'payment:refund',
    VIEW_ALL: 'payment:view_all',
  },
  support: {
    CREATE: 'support:create',
    READ: 'support:read',
    UPDATE: 'support:update',
    ASSIGN: 'support:assign',
    RESOLVE: 'support:resolve',
  },
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  generic: 'An unexpected error occurred. Please try again.',
  network: 'Network error. Please check your connection.',
  unauthorized: 'You are not authorized to perform this action.',
  forbidden: 'Access denied. Insufficient permissions.',
  notFound: 'The requested resource was not found.',
  validation: 'Please check your input and try again.',
  rateLimit: 'Too many requests. Please try again later.',
  maintenance: 'The system is under maintenance. Please try again later.',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  created: 'Successfully created!',
  updated: 'Successfully updated!',
  deleted: 'Successfully deleted!',
  saved: 'Changes saved successfully!',
  sent: 'Successfully sent!',
  uploaded: 'File uploaded successfully!',
  invited: 'Invitation sent successfully!',
  joined: 'Successfully joined!',
} as const;

// Date Formats
export const DATE_FORMATS = {
  display: 'MMM dd, yyyy',
  displayWithTime: 'MMM dd, yyyy HH:mm',
  input: 'yyyy-MM-dd',
  inputWithTime: 'yyyy-MM-dd HH:mm',
  api: 'yyyy-MM-dd\'T\'HH:mm:ss.SSSxxx',
  short: 'MM/dd/yyyy',
  long: 'MMMM dd, yyyy',
} as const;

// Regex Patterns
export const REGEX_PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[+]?[91]?[6-9]\d{9}$/,
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  url: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
  alphanumeric: /^[a-zA-Z0-9]+$/,
  numeric: /^\d+$/,
} as const;

// Local Storage Keys
export const STORAGE_KEYS = {
  theme: 'repset-theme',
  language: 'repset-language',
  preferences: 'repset-preferences',
  recentSearches: 'repset-recent-searches',
  draftData: 'repset-draft-data',
} as const;

// Feature Flags
export const FEATURE_FLAGS = {
  enableAnalytics: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true',
  enablePayments: process.env.NEXT_PUBLIC_ENABLE_PAYMENTS === 'true',
  enableNotifications: process.env.NEXT_PUBLIC_ENABLE_NOTIFICATIONS === 'true',
  enableBetaFeatures: process.env.NODE_ENV === 'development',
  enableDragDropFeatureManagement: process.env.NEXT_PUBLIC_ENABLE_DRAG_DROP_FEATURES === 'true' || process.env.NODE_ENV === 'development',
} as const;

// External Service URLs
export const EXTERNAL_URLS = {
  documentation: 'https://docs.repset.com',
  support: 'https://support.repset.com',
  status: 'https://status.repset.com',
  blog: 'https://blog.repset.com',
  github: 'https://github.com/MAnishSingh13275/repset',
  twitter: 'https://twitter.com/repset',
  linkedin: 'https://linkedin.com/company/repset',
} as const;