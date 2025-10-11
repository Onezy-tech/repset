// Feature definitions for each pricing plan
export const PLAN_FEATURES = {
    // Starter Plan (Tier 1) - Basic features only
    starter: {
        tier: 1,
        features: [
            // Core Features
            {
                code: "MEMBER_MANAGEMENT_BASIC",
                name: "Basic Member Management",
                category: "core",
                description: "Add, edit, and manage member profiles with basic information",
                isCore: true,
                requiredPlanTier: 1,
                metadata: {
                    maxMembers: 100,
                    basicProfileOnly: true
                }
            },
            {
                code: "ATTENDANCE_TRACKING_BASIC",
                name: "Basic Attendance Tracking",
                category: "core",
                description: "Simple check-in/check-out functionality",
                isCore: true,
                requiredPlanTier: 1,
                metadata: {
                    manualEntryOnly: true,
                    basicReports: true
                }
            },
            {
                code: "PAYMENT_COLLECTION_BASIC",
                name: "Basic Payment Collection",
                category: "core",
                description: "Manual payment recording and basic receipt generation",
                isCore: true,
                requiredPlanTier: 1,
                metadata: {
                    manualEntryOnly: true,
                    basicReceipts: true
                }
            },
            {
                code: "EMAIL_NOTIFICATIONS",
                name: "Email Notifications",
                category: "communication",
                description: "Send basic email notifications to members",
                isCore: false,
                requiredPlanTier: 1,
                metadata: {
                    emailOnly: true,
                    basicTemplates: true
                }
            }
        ]
    },

    // Professional Plan (Tier 2) - Comprehensive business features
    professional: {
        tier: 2,
        features: [
            // All Starter features plus:
            {
                code: "MEMBER_MANAGEMENT_ADVANCED",
                name: "Advanced Member Management",
                category: "core",
                description: "Complete member profiles with photos, documents, and custom fields",
                isCore: true,
                requiredPlanTier: 2,
                metadata: {
                    maxMembers: 1000,
                    customFields: true,
                    documentUpload: true,
                    photoSupport: true
                }
            },
            {
                code: "ATTENDANCE_TRACKING_SMART",
                name: "Smart Attendance Tracking",
                category: "core",
                description: "Automated attendance with QR codes, mobile check-in, and analytics",
                isCore: true,
                requiredPlanTier: 2,
                metadata: {
                    qrCodeSupport: true,
                    mobileCheckin: true,
                    attendanceAnalytics: true
                }
            },
            {
                code: "PAYMENT_PROCESSING_AUTOMATED",
                name: "Automated Payment Processing",
                category: "core",
                description: "Automated recurring payments, online payment gateway integration",
                isCore: true,
                requiredPlanTier: 2,
                metadata: {
                    recurringPayments: true,
                    onlineGateway: true,
                    paymentReminders: true
                }
            },
            {
                code: "MULTI_CHANNEL_NOTIFICATIONS",
                name: "Multi-Channel Notifications",
                category: "communication",
                description: "Email and WhatsApp notifications with automation",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    emailSupport: true,
                    whatsAppSupport: true,
                    smsSupport: false,
                    automationRules: true
                }
            },
            {
                code: "STAFF_MANAGEMENT",
                name: "Staff Management System",
                category: "staff",
                description: "Complete staff profiles, role management, and permissions",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    staffProfiles: true,
                    roleManagement: true,
                    permissionSystem: true
                }
            },
            {
                code: "STAFF_ATTENDANCE",
                name: "Staff Attendance Tracking",
                category: "staff",
                description: "Track staff attendance, working hours, and schedules",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    timeTracking: true,
                    scheduleManagement: true,
                    overtimeCalculation: true
                }
            },
            {
                code: "PAYROLL_MANAGEMENT",
                name: "Payroll Management",
                category: "staff",
                description: "Automated payroll calculation and payment tracking",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    salaryCalculation: true,
                    paymentTracking: true,
                    payslipGeneration: true
                }
            },
            {
                code: "REVENUE_ANALYTICS",
                name: "Revenue Analytics Dashboard",
                category: "analytics",
                description: "Comprehensive revenue tracking and financial insights",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    revenueTracking: true,
                    financialReports: true,
                    trendAnalysis: true
                }
            },
            {
                code: "MEMBER_ENGAGEMENT_INSIGHTS",
                name: "Member Engagement Insights",
                category: "analytics",
                description: "Track member activity, engagement patterns, and retention",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    engagementMetrics: true,
                    retentionAnalysis: true,
                    activityTracking: true
                }
            },
            {
                code: "ATTENDANCE_PATTERN_ANALYSIS",
                name: "Attendance Pattern Analysis",
                category: "analytics",
                description: "Analyze gym usage patterns and peak hours",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    patternAnalysis: true,
                    peakHourTracking: true,
                    capacityPlanning: true
                }
            },
            {
                code: "CUSTOM_REPORT_GENERATION",
                name: "Custom Report Generation",
                category: "analytics",
                description: "Create custom reports with flexible filters and export options",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    customReports: true,
                    flexibleFilters: true,
                    exportOptions: ["PDF", "Excel", "CSV"]
                }
            },
            {
                code: "AUTOMATED_COMMUNICATIONS",
                name: "Automated Member Communications",
                category: "communication",
                description: "Set up automated workflows for member communications",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    workflowAutomation: true,
                    triggerBasedMessages: true,
                    templateLibrary: true
                }
            },
            {
                code: "BULK_MESSAGING",
                name: "Bulk Messaging System",
                category: "communication",
                description: "Send bulk messages to member groups with targeting options",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    bulkMessaging: true,
                    memberGrouping: true,
                    messageTargeting: true
                }
            },
            {
                code: "PAYMENT_REMINDERS",
                name: "Automated Payment Reminders",
                category: "communication",
                description: "Automatic payment due reminders and overdue notifications",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    paymentReminders: true,
                    overdueNotifications: true,
                    customReminderSchedule: true
                }
            }
        ]
    },

    // Business Plan (Tier 3) - Advanced business features
    business: {
        tier: 3,
        features: [
            // All Professional features plus:
            {
                code: "MULTI_LOCATIONS",
                name: "Multi Gym Locations",
                category: "core",
                description: "Manage up to 5 gym locations under one account",
                isCore: true,
                requiredPlanTier: 3,
                metadata: {
                    maxLocations: 5,
                    multiLocationReporting: true,
                    centralizedManagement: true
                }
            },
            {
                code: "ENHANCED_MEMBER_CAPACITY",
                name: "Enhanced Member Capacity",
                category: "core",
                description: "Higher member limits across all locations",
                isCore: true,
                requiredPlanTier: 3,
                metadata: {
                    maxMembers: 5000,
                    bulkMemberImport: true,
                    memberTransfer: true
                }
            },
            {
                code: "STANDARD_MOBILE_APP",
                name: "Standard Mobile App Access",
                category: "advanced",
                description: "Access to standard mobile app for members",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    standardApp: true,
                    pushNotifications: true,
                    memberPortal: true
                }
            },
            {
                code: "AI_MEMBER_INSIGHTS",
                name: "AI-Powered Member Insights",
                category: "analytics",
                description: "Machine learning insights for member behavior and predictions",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    behaviorPrediction: true,
                    churnPrevention: true,
                    personalizedRecommendations: true
                }
            },
            {
                code: "PREDICTIVE_ANALYTICS",
                name: "Predictive Analytics",
                category: "analytics",
                description: "Forecast revenue, member growth, and business trends",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    revenueForecast: true,
                    memberGrowthPrediction: true,
                    trendAnalysis: true
                }
            },
            {
                code: "ADVANCED_AUTOMATION",
                name: "Advanced Automation Workflows",
                category: "advanced",
                description: "Complex automation rules and business process automation",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    complexWorkflows: true,
                    conditionalLogic: true,
                    businessProcessAutomation: true
                }
            },
            {
                code: "ENHANCED_ANALYTICS_DASHBOARD",
                name: "Enhanced Analytics Dashboard",
                category: "analytics",
                description: "Advanced reporting and analytics features",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    advancedReporting: true,
                    customDashboards: true,
                    dataExport: true
                }
            },
            {
                code: "PRIORITY_EMAIL_SUPPORT",
                name: "Priority Email Support",
                category: "support",
                description: "Priority email support with faster response times",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    priorityEmailSupport: true,
                    guaranteedResponseTime: "4 hours",
                    businessHoursSupport: true
                }
            },
            {
                code: "BUSINESS_HOURS_PHONE_SUPPORT",
                name: "Business Hours Phone Support",
                category: "support",
                description: "Phone support during business hours",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    phoneSupport: true,
                    businessHours: "9 AM - 6 PM",
                    supportHotline: true
                }
            },
            {
                code: "IMPLEMENTATION_GUIDANCE",
                name: "Implementation Guidance",
                category: "support",
                description: "Guidance and support for implementing advanced features",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    implementationSupport: true,
                    bestPracticesGuide: true,
                    setupAssistance: true
                }
            }
        ]
    }
};

// Helper function to get all features for a specific tier
export function getFeaturesForTier(tier: number) {
    const allFeatures = [
        ...PLAN_FEATURES.starter.features,
        ...PLAN_FEATURES.professional.features,
        ...PLAN_FEATURES.business.features
    ];

    return allFeatures.filter(feature => feature.requiredPlanTier <= tier);
}

// Helper function to get plan by tier
export function getPlanByTier(tier: number) {
    switch (tier) {
        case 1:
            return PLAN_FEATURES.starter;
        case 2:
            return PLAN_FEATURES.professional;
        case 3:
            return PLAN_FEATURES.business;
        default:
            return PLAN_FEATURES.starter;
    }
}

// Helper function to check if a feature is available for a tier
export function isFeatureAvailableForTier(featureCode: string, tier: number): boolean {
    const allFeatures = [
        ...PLAN_FEATURES.starter.features,
        ...PLAN_FEATURES.professional.features,
        ...PLAN_FEATURES.business.features
    ];

    const feature = allFeatures.find(f => f.code === featureCode);
    return feature ? feature.requiredPlanTier <= tier : false;
}