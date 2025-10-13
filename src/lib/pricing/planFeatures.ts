// Consolidated feature definitions with tier-based metadata
export const PLAN_FEATURES = {
    // Starter Plan (Tier 1) - Basic capabilities
    starter: {
        tier: 1,
        features: [
            // Core Consolidated Features
            {
                code: "MEMBER_MANAGEMENT",
                name: "Member Management",
                category: "core",
                description: "Complete member management system with tier-based capabilities",
                isCore: true,
                requiredPlanTier: 1,
                metadata: {
                    tierLimitations: {
                        1: {
                            maxMembers: 100,
                            features: ["basic_profiles", "contact_management", "member_search"],
                            restrictions: ["custom_fields", "document_upload", "photo_support", "bulk_import"]
                        },
                        2: {
                            maxMembers: 1000,
                            features: ["basic_profiles", "contact_management", "member_search", "custom_fields", "document_upload", "photo_support", "bulk_import"],
                            restrictions: []
                        },
                        3: {
                            maxMembers: 5000,
                            features: ["basic_profiles", "contact_management", "member_search", "custom_fields", "document_upload", "photo_support", "bulk_import", "member_transfer"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "basic_profiles": {
                            requiredTier: 1,
                            description: "Basic member profile management"
                        },
                        "contact_management": {
                            requiredTier: 1,
                            description: "Contact information management"
                        },
                        "member_search": {
                            requiredTier: 1,
                            description: "Search and filter members"
                        },
                        "custom_fields": {
                            requiredTier: 2,
                            description: "Custom profile fields"
                        },
                        "document_upload": {
                            requiredTier: 2,
                            description: "Upload member documents"
                        },
                        "photo_support": {
                            requiredTier: 2,
                            description: "Member profile photos"
                        },
                        "bulk_import": {
                            requiredTier: 2,
                            description: "Bulk member import"
                        },
                        "member_transfer": {
                            requiredTier: 3,
                            description: "Transfer members between locations"
                        }
                    }
                }
            },
            {
                code: "ATTENDANCE_TRACKING",
                name: "Attendance Tracking",
                category: "core",
                description: "Comprehensive attendance tracking with tier-based features",
                isCore: true,
                requiredPlanTier: 1,
                metadata: {
                    tierLimitations: {
                        1: {
                            features: ["manual_checkin", "basic_reports", "attendance_history"],
                            restrictions: ["qr_code_support", "mobile_checkin", "attendance_analytics", "automated_tracking"]
                        },
                        2: {
                            features: ["manual_checkin", "basic_reports", "attendance_history", "qr_code_support", "mobile_checkin", "attendance_analytics", "automated_tracking"],
                            restrictions: []
                        },
                        3: {
                            features: ["manual_checkin", "basic_reports", "attendance_history", "qr_code_support", "mobile_checkin", "attendance_analytics", "automated_tracking", "multi_location_tracking"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "manual_checkin": {
                            requiredTier: 1,
                            description: "Manual check-in/check-out"
                        },
                        "basic_reports": {
                            requiredTier: 1,
                            description: "Basic attendance reports"
                        },
                        "attendance_history": {
                            requiredTier: 1,
                            description: "View attendance history"
                        },
                        "qr_code_support": {
                            requiredTier: 2,
                            description: "QR code check-in"
                        },
                        "mobile_checkin": {
                            requiredTier: 2,
                            description: "Mobile app check-in"
                        },
                        "attendance_analytics": {
                            requiredTier: 2,
                            description: "Advanced attendance analytics"
                        },
                        "automated_tracking": {
                            requiredTier: 2,
                            description: "Automated attendance tracking"
                        },
                        "multi_location_tracking": {
                            requiredTier: 3,
                            description: "Track attendance across multiple locations"
                        }
                    }
                }
            },
            {
                code: "PAYMENT_PROCESSING",
                name: "Payment Processing",
                category: "core",
                description: "Complete payment processing system with manual and automated capabilities",
                isCore: true,
                requiredPlanTier: 1,
                metadata: {
                    tierLimitations: {
                        1: {
                            features: ["manual_payment_entry", "basic_receipts", "payment_history"],
                            restrictions: ["recurring_payments", "online_gateway", "payment_reminders", "automated_processing"]
                        },
                        2: {
                            features: ["manual_payment_entry", "basic_receipts", "payment_history", "recurring_payments", "online_gateway", "payment_reminders", "automated_processing"],
                            restrictions: []
                        },
                        3: {
                            features: ["manual_payment_entry", "basic_receipts", "payment_history", "recurring_payments", "online_gateway", "payment_reminders", "automated_processing", "multi_location_payments"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "manual_payment_entry": {
                            requiredTier: 1,
                            description: "Manual payment recording"
                        },
                        "basic_receipts": {
                            requiredTier: 1,
                            description: "Basic receipt generation"
                        },
                        "payment_history": {
                            requiredTier: 1,
                            description: "Payment history tracking"
                        },
                        "recurring_payments": {
                            requiredTier: 2,
                            description: "Automated recurring payments"
                        },
                        "online_gateway": {
                            requiredTier: 2,
                            description: "Online payment gateway integration"
                        },
                        "payment_reminders": {
                            requiredTier: 2,
                            description: "Automated payment reminders"
                        },
                        "automated_processing": {
                            requiredTier: 2,
                            description: "Automated payment processing"
                        },
                        "multi_location_payments": {
                            requiredTier: 3,
                            description: "Process payments across multiple locations"
                        }
                    }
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
                    tierLimitations: {
                        1: {
                            features: ["basic_email", "basic_templates"],
                            restrictions: ["advanced_templates", "automation"]
                        },
                        2: {
                            features: ["basic_email", "basic_templates", "advanced_templates", "automation"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "basic_email": {
                            requiredTier: 1,
                            description: "Basic email notifications"
                        },
                        "basic_templates": {
                            requiredTier: 1,
                            description: "Basic email templates"
                        },
                        "advanced_templates": {
                            requiredTier: 2,
                            description: "Advanced email templates"
                        },
                        "automation": {
                            requiredTier: 2,
                            description: "Email automation workflows"
                        }
                    }
                }
            }
        ]
    },

    // Professional Plan (Tier 2) - Comprehensive business features
    professional: {
        tier: 2,
        features: [
            // All consolidated features with tier 2 capabilities plus:
            {
                code: "MULTI_CHANNEL_NOTIFICATIONS",
                name: "Multi-Channel Notifications",
                category: "communication",
                description: "Email and WhatsApp notifications with automation",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    tierLimitations: {
                        2: {
                            features: ["email_support", "whatsapp_support", "automation_rules"],
                            restrictions: ["sms_support"]
                        },
                        3: {
                            features: ["email_support", "whatsapp_support", "automation_rules", "sms_support"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "email_support": {
                            requiredTier: 2,
                            description: "Email notifications"
                        },
                        "whatsapp_support": {
                            requiredTier: 2,
                            description: "WhatsApp notifications"
                        },
                        "automation_rules": {
                            requiredTier: 2,
                            description: "Automated notification rules"
                        },
                        "sms_support": {
                            requiredTier: 3,
                            description: "SMS notifications"
                        }
                    }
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
                    tierLimitations: {
                        2: {
                            maxStaff: 50,
                            features: ["staff_profiles", "role_management", "permission_system", "attendance_tracking"],
                            restrictions: ["multi_location_staff"]
                        },
                        3: {
                            maxStaff: 200,
                            features: ["staff_profiles", "role_management", "permission_system", "attendance_tracking", "multi_location_staff"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "staff_profiles": {
                            requiredTier: 2,
                            description: "Complete staff profile management"
                        },
                        "role_management": {
                            requiredTier: 2,
                            description: "Staff role and hierarchy management"
                        },
                        "permission_system": {
                            requiredTier: 2,
                            description: "Granular permission system"
                        },
                        "attendance_tracking": {
                            requiredTier: 2,
                            description: "Staff attendance and time tracking"
                        },
                        "multi_location_staff": {
                            requiredTier: 3,
                            description: "Manage staff across multiple locations"
                        }
                    }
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
                    tierLimitations: {
                        2: {
                            features: ["salary_calculation", "payment_tracking", "payslip_generation"],
                            restrictions: ["multi_location_payroll"]
                        },
                        3: {
                            features: ["salary_calculation", "payment_tracking", "payslip_generation", "multi_location_payroll"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "salary_calculation": {
                            requiredTier: 2,
                            description: "Automated salary calculations"
                        },
                        "payment_tracking": {
                            requiredTier: 2,
                            description: "Staff payment tracking"
                        },
                        "payslip_generation": {
                            requiredTier: 2,
                            description: "Automated payslip generation"
                        },
                        "multi_location_payroll": {
                            requiredTier: 3,
                            description: "Payroll across multiple locations"
                        }
                    }
                }
            },
            {
                code: "ANALYTICS",
                name: "Analytics & Reporting",
                category: "analytics",
                description: "Comprehensive analytics, reporting, and business insights",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    tierLimitations: {
                        2: {
                            features: ["revenue_tracking", "financial_reports", "member_engagement", "attendance_patterns", "basic_reports"],
                            restrictions: ["predictive_analytics", "ai_insights", "custom_dashboards"]
                        },
                        3: {
                            features: ["revenue_tracking", "financial_reports", "member_engagement", "attendance_patterns", "basic_reports", "predictive_analytics", "ai_insights", "custom_dashboards"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "revenue_tracking": {
                            requiredTier: 2,
                            description: "Revenue tracking and financial insights"
                        },
                        "financial_reports": {
                            requiredTier: 2,
                            description: "Financial reporting and trend analysis"
                        },
                        "member_engagement": {
                            requiredTier: 2,
                            description: "Member engagement and retention analysis"
                        },
                        "attendance_patterns": {
                            requiredTier: 2,
                            description: "Attendance pattern and capacity analysis"
                        },
                        "basic_reports": {
                            requiredTier: 2,
                            description: "Basic custom report generation"
                        },
                        "predictive_analytics": {
                            requiredTier: 3,
                            description: "Predictive analytics and forecasting"
                        },
                        "ai_insights": {
                            requiredTier: 3,
                            description: "AI-powered member insights"
                        },
                        "custom_dashboards": {
                            requiredTier: 3,
                            description: "Custom analytics dashboards"
                        }
                    }
                }
            },
            {
                code: "AUTOMATED_COMMUNICATIONS",
                name: "Automated Communications",
                category: "communication",
                description: "Advanced communication automation and bulk messaging",
                isCore: false,
                requiredPlanTier: 2,
                metadata: {
                    tierLimitations: {
                        2: {
                            features: ["workflow_automation", "trigger_based_messages", "template_library", "bulk_messaging", "payment_reminders"],
                            restrictions: ["advanced_segmentation", "ai_personalization"]
                        },
                        3: {
                            features: ["workflow_automation", "trigger_based_messages", "template_library", "bulk_messaging", "payment_reminders", "advanced_segmentation", "ai_personalization"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "workflow_automation": {
                            requiredTier: 2,
                            description: "Automated communication workflows"
                        },
                        "trigger_based_messages": {
                            requiredTier: 2,
                            description: "Event-triggered messaging"
                        },
                        "template_library": {
                            requiredTier: 2,
                            description: "Communication template library"
                        },
                        "bulk_messaging": {
                            requiredTier: 2,
                            description: "Bulk messaging with targeting"
                        },
                        "payment_reminders": {
                            requiredTier: 2,
                            description: "Automated payment reminders"
                        },
                        "advanced_segmentation": {
                            requiredTier: 3,
                            description: "Advanced member segmentation"
                        },
                        "ai_personalization": {
                            requiredTier: 3,
                            description: "AI-powered message personalization"
                        }
                    }
                }
            }
        ]
    },

    // Business Plan (Tier 3) - Advanced business features
    business: {
        tier: 3,
        features: [
            // All consolidated features with tier 3 capabilities plus:
            {
                code: "MULTI_LOCATIONS",
                name: "Multi-Location Management",
                category: "core",
                description: "Manage multiple gym locations under one account",
                isCore: true,
                requiredPlanTier: 3,
                metadata: {
                    tierLimitations: {
                        3: {
                            maxLocations: 5,
                            features: ["centralized_management", "location_reporting", "cross_location_analytics"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "centralized_management": {
                            requiredTier: 3,
                            description: "Centralized multi-location management"
                        },
                        "location_reporting": {
                            requiredTier: 3,
                            description: "Per-location and consolidated reporting"
                        },
                        "cross_location_analytics": {
                            requiredTier: 3,
                            description: "Cross-location analytics and comparisons"
                        }
                    }
                }
            },
            {
                code: "MOBILE_APP_ACCESS",
                name: "Mobile App Access",
                category: "advanced",
                description: "Member mobile app with push notifications and portal access",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    tierLimitations: {
                        3: {
                            features: ["standard_app", "push_notifications", "member_portal", "offline_access"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "standard_app": {
                            requiredTier: 3,
                            description: "Standard mobile app access"
                        },
                        "push_notifications": {
                            requiredTier: 3,
                            description: "Push notification support"
                        },
                        "member_portal": {
                            requiredTier: 3,
                            description: "Member self-service portal"
                        },
                        "offline_access": {
                            requiredTier: 3,
                            description: "Offline app functionality"
                        }
                    }
                }
            },
            {
                code: "ADVANCED_AUTOMATION",
                name: "Advanced Business Automation",
                category: "advanced",
                description: "Complex automation workflows and business process automation",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    tierLimitations: {
                        3: {
                            features: ["complex_workflows", "conditional_logic", "business_process_automation", "api_integrations"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "complex_workflows": {
                            requiredTier: 3,
                            description: "Complex multi-step automation workflows"
                        },
                        "conditional_logic": {
                            requiredTier: 3,
                            description: "Advanced conditional logic in automations"
                        },
                        "business_process_automation": {
                            requiredTier: 3,
                            description: "End-to-end business process automation"
                        },
                        "api_integrations": {
                            requiredTier: 3,
                            description: "Third-party API integrations"
                        }
                    }
                }
            },
            {
                code: "PREMIUM_SUPPORT",
                name: "Premium Support Package",
                category: "support",
                description: "Priority support with phone access and implementation guidance",
                isCore: false,
                requiredPlanTier: 3,
                metadata: {
                    tierLimitations: {
                        3: {
                            features: ["priority_email", "phone_support", "implementation_guidance", "dedicated_account_manager"],
                            restrictions: []
                        }
                    },
                    capabilities: {
                        "priority_email": {
                            requiredTier: 3,
                            description: "Priority email support (4-hour response)"
                        },
                        "phone_support": {
                            requiredTier: 3,
                            description: "Business hours phone support"
                        },
                        "implementation_guidance": {
                            requiredTier: 3,
                            description: "Feature implementation guidance"
                        },
                        "dedicated_account_manager": {
                            requiredTier: 3,
                            description: "Dedicated account manager"
                        }
                    }
                }
            }
        ]
    }
};

// Type definitions for consolidated features
export interface TierLimitation {
    maxMembers?: number;
    maxStaff?: number;
    maxLocations?: number;
    features: string[];
    restrictions: string[];
}

export interface CapabilityDefinition {
    requiredTier: number;
    description: string;
    dependsOn?: string[];
}

export interface ConsolidatedFeatureMetadata {
    tierLimitations: Record<number, TierLimitation>;
    capabilities: Record<string, CapabilityDefinition>;
}

export interface ConsolidatedFeature {
    code: string;
    name: string;
    category: string;
    description: string;
    isCore: boolean;
    requiredPlanTier: number;
    metadata: ConsolidatedFeatureMetadata;
}

// Helper function to get all consolidated features for a specific tier
export function getFeaturesForTier(tier: number): any[] {
    const allFeatures = [
        ...PLAN_FEATURES.starter.features,
        ...PLAN_FEATURES.professional.features,
        ...PLAN_FEATURES.business.features
    ];

    // Filter features available at this tier
    return allFeatures.filter((feature: any) => feature.requiredPlanTier <= tier);
}

// Helper function to get plan configuration by tier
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

// Helper function to check if a consolidated feature is available for a tier
export function isFeatureAvailableForTier(featureCode: string, tier: number): boolean {
    const allFeatures = [
        ...PLAN_FEATURES.starter.features,
        ...PLAN_FEATURES.professional.features,
        ...PLAN_FEATURES.business.features
    ];

    const feature = allFeatures.find((f: any) => f.code === featureCode);
    return feature ? feature.requiredPlanTier <= tier : false;
}

// Helper function to check if a specific capability is available for a tier
export function isCapabilityAvailableForTier(
    featureCode: string,
    capability: string,
    tier: number
): boolean {
    const allFeatures = [
        ...PLAN_FEATURES.starter.features,
        ...PLAN_FEATURES.professional.features,
        ...PLAN_FEATURES.business.features
    ];

    const feature = allFeatures.find((f: any) => f.code === featureCode);
    if (!feature || feature.requiredPlanTier > tier) {
        return false;
    }

    const capabilityDef = (feature.metadata?.capabilities as any)?.[capability];
    return capabilityDef ? capabilityDef.requiredTier <= tier : false;
}

// Helper function to get available capabilities for a feature at a specific tier
export function getAvailableCapabilities(featureCode: string, tier: number): string[] {
    const allFeatures = [
        ...PLAN_FEATURES.starter.features,
        ...PLAN_FEATURES.professional.features,
        ...PLAN_FEATURES.business.features
    ];

    const feature = allFeatures.find((f: any) => f.code === featureCode);
    if (!feature || feature.requiredPlanTier > tier) {
        return [];
    }

    return Object.entries(feature.metadata?.capabilities || {})
        .filter(([_, capability]: [string, any]) => capability.requiredTier <= tier)
        .map(([capabilityName]) => capabilityName);
}

// Helper function to get tier limitations for a feature
export function getTierLimitations(featureCode: string, tier: number): any {
    const allFeatures = [
        ...PLAN_FEATURES.starter.features,
        ...PLAN_FEATURES.professional.features,
        ...PLAN_FEATURES.business.features
    ];

    const feature = allFeatures.find((f: any) => f.code === featureCode);
    if (!feature || feature.requiredPlanTier > tier) {
        return null;
    }

    return (feature.metadata?.tierLimitations as any)?.[tier] || null;
}

