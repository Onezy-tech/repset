import { PermissionLevel, PlatformPlanStatus, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting database seeding with comprehensive platform features...');

    // Comprehensive feature definitions covering all platform capabilities
    const consolidatedFeatures = [
        // Core Management Features
        {
            code: 'MEMBER_MANAGEMENT',
            name: 'Member Management',
            description: 'Complete member management system with profiles, measurements, and analytics',
            category: 'core',
            isCore: true,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: {
                    1: {
                        maxMembers: 100,
                        features: ['basic_profiles', 'contact_management', 'member_search', 'membership_tracking'],
                        restrictions: ['custom_fields', 'document_upload', 'photo_support', 'bulk_import', 'measurements', 'member_analytics']
                    },
                    2: {
                        maxMembers: 1000,
                        features: ['basic_profiles', 'contact_management', 'member_search', 'membership_tracking', 'custom_fields', 'document_upload', 'photo_support', 'bulk_import', 'measurements'],
                        restrictions: ['member_transfer', 'advanced_analytics', 'member_analytics']
                    },
                    3: {
                        maxMembers: 5000,
                        features: ['basic_profiles', 'contact_management', 'member_search', 'membership_tracking', 'custom_fields', 'document_upload', 'photo_support', 'bulk_import', 'measurements', 'member_transfer', 'advanced_analytics', 'member_analytics'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'basic_profiles': {
                        requiredTier: 1,
                        description: 'Basic member profile management',
                        isDefault: true
                    },
                    'custom_fields': {
                        requiredTier: 2,
                        description: 'Custom profile fields',
                        dependsOn: ['basic_profiles']
                    },
                    'measurements': {
                        requiredTier: 2,
                        description: 'Body measurements and progress tracking',
                        dependsOn: ['basic_profiles']
                    },
                    'member_analytics': {
                        requiredTier: 3,
                        description: 'Advanced member analytics and insights',
                        dependsOn: ['measurements']
                    },
                    'member_transfer': {
                        requiredTier: 3,
                        description: 'Transfer members between locations',
                        dependsOn: ['basic_profiles']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'core',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'STAFF_MANAGEMENT',
            name: 'Staff Management',
            description: 'Comprehensive staff management with roles, attendance, and payroll',
            category: 'staff',
            isCore: false,
            requiredPlanTier: 2,
            metadata: {
                tierLimitations: {
                    2: {
                        maxStaff: 25,
                        features: ['staff_profiles', 'role_management', 'basic_scheduling', 'staff_attendance', 'leave_management'],
                        restrictions: ['payroll_management', 'advanced_scheduling', 'performance_analytics', 'staff_analytics']
                    },
                    3: {
                        maxStaff: 100,
                        features: ['staff_profiles', 'role_management', 'basic_scheduling', 'staff_attendance', 'leave_management', 'payroll_management', 'advanced_scheduling', 'performance_analytics', 'staff_analytics'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'staff_profiles': {
                        requiredTier: 2,
                        description: 'Create and manage staff profiles',
                        isDefault: true
                    },
                    'staff_attendance': {
                        requiredTier: 2,
                        description: 'Track staff attendance and working hours',
                        dependsOn: ['staff_profiles']
                    },
                    'payroll_management': {
                        requiredTier: 3,
                        description: 'Staff payroll and compensation management',
                        dependsOn: ['staff_profiles', 'staff_attendance']
                    },
                    'staff_analytics': {
                        requiredTier: 3,
                        description: 'Staff performance analytics and insights',
                        dependsOn: ['staff_attendance']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'LIMITED',
                    category: 'staff',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'ATTENDANCE_TRACKING',
            name: 'Attendance Tracking',
            description: 'Member and staff attendance tracking with analytics',
            category: 'core',
            isCore: true,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: {
                    1: {
                        features: ['manual_checkin', 'basic_reports', 'attendance_history'],
                        restrictions: ['qr_code_support', 'mobile_checkin', 'attendance_analytics', 'automated_tracking', 'staff_attendance']
                    },
                    2: {
                        features: ['manual_checkin', 'basic_reports', 'attendance_history', 'qr_code_support', 'mobile_checkin', 'attendance_analytics', 'staff_attendance'],
                        restrictions: ['automated_tracking', 'multi_location_tracking', 'pattern_analysis']
                    },
                    3: {
                        features: ['manual_checkin', 'basic_reports', 'attendance_history', 'qr_code_support', 'mobile_checkin', 'attendance_analytics', 'staff_attendance', 'automated_tracking', 'multi_location_tracking', 'pattern_analysis'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'manual_checkin': {
                        requiredTier: 1,
                        description: 'Manual check-in/check-out',
                        isDefault: true
                    },
                    'qr_code_support': {
                        requiredTier: 2,
                        description: 'QR code check-in',
                        dependsOn: ['manual_checkin']
                    },
                    'staff_attendance': {
                        requiredTier: 2,
                        description: 'Staff attendance tracking',
                        dependsOn: ['manual_checkin']
                    },
                    'automated_tracking': {
                        requiredTier: 3,
                        description: 'Automated attendance tracking',
                        dependsOn: ['qr_code_support']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'core',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'PAYMENT_PROCESSING',
            name: 'Payment Processing',
            description: 'Complete payment processing with invoicing and financial tracking',
            category: 'core',
            isCore: true,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: {
                    1: {
                        features: ['manual_payment_entry', 'basic_receipts', 'payment_history', 'payment_tracking'],
                        restrictions: ['recurring_payments', 'online_gateway', 'payment_reminders', 'automated_processing', 'invoicing', 'financial_analytics']
                    },
                    2: {
                        features: ['manual_payment_entry', 'basic_receipts', 'payment_history', 'payment_tracking', 'recurring_payments', 'online_gateway', 'payment_reminders', 'invoicing'],
                        restrictions: ['automated_processing', 'multi_location_payments', 'financial_analytics', 'payment_analytics']
                    },
                    3: {
                        features: ['manual_payment_entry', 'basic_receipts', 'payment_history', 'payment_tracking', 'recurring_payments', 'online_gateway', 'payment_reminders', 'invoicing', 'automated_processing', 'multi_location_payments', 'financial_analytics', 'payment_analytics'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'manual_payment_entry': {
                        requiredTier: 1,
                        description: 'Manual payment recording',
                        isDefault: true
                    },
                    'recurring_payments': {
                        requiredTier: 2,
                        description: 'Automated recurring payments',
                        dependsOn: ['manual_payment_entry']
                    },
                    'invoicing': {
                        requiredTier: 2,
                        description: 'Invoice generation and management',
                        dependsOn: ['manual_payment_entry']
                    },
                    'automated_processing': {
                        requiredTier: 3,
                        description: 'Automated payment processing',
                        dependsOn: ['recurring_payments']
                    },
                    'financial_analytics': {
                        requiredTier: 3,
                        description: 'Advanced financial analytics and reporting',
                        dependsOn: ['invoicing']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'core',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'CLASS_MANAGEMENT',
            name: 'Class Management',
            description: 'Gym class scheduling, enrollment, and management system',
            category: 'operations',
            isCore: false,
            requiredPlanTier: 2,
            metadata: {
                tierLimitations: {
                    2: {
                        maxClasses: 50,
                        features: ['class_scheduling', 'enrollment_management', 'instructor_assignment', 'class_categories'],
                        restrictions: ['waitlist_management', 'recurring_classes', 'class_analytics', 'automated_reminders']
                    },
                    3: {
                        maxClasses: -1,
                        features: ['class_scheduling', 'enrollment_management', 'instructor_assignment', 'class_categories', 'waitlist_management', 'recurring_classes', 'class_analytics', 'automated_reminders'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'class_scheduling': {
                        requiredTier: 2,
                        description: 'Schedule and manage gym classes',
                        isDefault: true
                    },
                    'enrollment_management': {
                        requiredTier: 2,
                        description: 'Manage class enrollments and capacity',
                        dependsOn: ['class_scheduling']
                    },
                    'waitlist_management': {
                        requiredTier: 3,
                        description: 'Manage class waitlists',
                        dependsOn: ['enrollment_management']
                    },
                    'class_analytics': {
                        requiredTier: 3,
                        description: 'Class attendance and performance analytics',
                        dependsOn: ['enrollment_management']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'operations',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'WORKOUT_MANAGEMENT',
            name: 'Workout Management',
            description: 'Workout routines, exercise library, and fitness tracking',
            category: 'fitness',
            isCore: false,
            requiredPlanTier: 2,
            metadata: {
                tierLimitations: {
                    2: {
                        features: ['exercise_library', 'basic_routines', 'workout_tracking'],
                        restrictions: ['custom_routines', 'workout_analytics', 'progress_tracking', 'ai_recommendations']
                    },
                    3: {
                        features: ['exercise_library', 'basic_routines', 'workout_tracking', 'custom_routines', 'workout_analytics', 'progress_tracking', 'ai_recommendations'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'exercise_library': {
                        requiredTier: 2,
                        description: 'Access to exercise database',
                        isDefault: true
                    },
                    'workout_tracking': {
                        requiredTier: 2,
                        description: 'Track member workouts',
                        dependsOn: ['exercise_library']
                    },
                    'custom_routines': {
                        requiredTier: 3,
                        description: 'Create custom workout routines',
                        dependsOn: ['exercise_library']
                    },
                    'ai_recommendations': {
                        requiredTier: 3,
                        description: 'AI-powered workout recommendations',
                        dependsOn: ['workout_tracking']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'fitness',
                    requiresIntegration: true
                }
            }
        },
        {
            code: 'ANALYTICS',
            name: 'Analytics & Reporting',
            description: 'Business intelligence, reporting, and data analytics',
            category: 'analytics',
            isCore: false,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: {
                    1: {
                        features: ['basic_reports', 'member_stats', 'revenue_overview'],
                        restrictions: ['advanced_analytics', 'custom_dashboards', 'data_export', 'predictive_insights', 'financial_reports']
                    },
                    2: {
                        features: ['basic_reports', 'member_stats', 'revenue_overview', 'advanced_analytics', 'custom_dashboards', 'financial_reports'],
                        restrictions: ['data_export', 'predictive_insights', 'api_access', 'real_time_analytics']
                    },
                    3: {
                        features: ['basic_reports', 'member_stats', 'revenue_overview', 'advanced_analytics', 'custom_dashboards', 'financial_reports', 'data_export', 'predictive_insights', 'api_access', 'real_time_analytics'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'basic_reports': {
                        requiredTier: 1,
                        description: 'Basic reporting and statistics',
                        isDefault: true
                    },
                    'advanced_analytics': {
                        requiredTier: 2,
                        description: 'Advanced analytics and insights',
                        dependsOn: ['basic_reports']
                    },
                    'financial_reports': {
                        requiredTier: 2,
                        description: 'Financial reporting and analysis',
                        dependsOn: ['basic_reports']
                    },
                    'predictive_insights': {
                        requiredTier: 3,
                        description: 'AI-powered predictive insights',
                        dependsOn: ['advanced_analytics']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'READ',
                    category: 'analytics',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'COMMUNICATION',
            name: 'Communication & Notifications',
            description: 'Email, SMS, WhatsApp, and push notification system',
            category: 'communication',
            isCore: false,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: {
                    1: {
                        features: ['email_notifications', 'basic_templates'],
                        restrictions: ['sms_notifications', 'whatsapp_integration', 'automated_campaigns', 'multi_channel', 'custom_templates']
                    },
                    2: {
                        features: ['email_notifications', 'basic_templates', 'sms_notifications', 'automated_campaigns', 'custom_templates'],
                        restrictions: ['whatsapp_integration', 'multi_channel', 'advanced_automation']
                    },
                    3: {
                        features: ['email_notifications', 'basic_templates', 'sms_notifications', 'automated_campaigns', 'custom_templates', 'whatsapp_integration', 'multi_channel', 'advanced_automation'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'email_notifications': {
                        requiredTier: 1,
                        description: 'Email notification system',
                        isDefault: true
                    },
                    'sms_notifications': {
                        requiredTier: 2,
                        description: 'SMS notification system',
                        dependsOn: ['email_notifications']
                    },
                    'whatsapp_integration': {
                        requiredTier: 3,
                        description: 'WhatsApp messaging integration',
                        dependsOn: ['sms_notifications']
                    },
                    'advanced_automation': {
                        requiredTier: 3,
                        description: 'Advanced automated communication workflows',
                        dependsOn: ['automated_campaigns']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'communication',
                    requiresIntegration: true
                }
            }
        },
        {
            code: 'MULTI_LOCATION',
            name: 'Multi-Location Management',
            description: 'Manage multiple gym locations from a single dashboard',
            category: 'advanced',
            isCore: false,
            requiredPlanTier: 2,
            metadata: {
                tierLimitations: {
                    2: {
                        maxLocations: 3,
                        features: ['location_management', 'centralized_dashboard', 'location_switching'],
                        restrictions: ['cross_location_analytics', 'member_transfers', 'unified_reporting']
                    },
                    3: {
                        maxLocations: 5,
                        features: ['location_management', 'centralized_dashboard', 'location_switching', 'cross_location_analytics', 'member_transfers', 'unified_reporting'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'location_management': {
                        requiredTier: 2,
                        description: 'Manage multiple gym locations',
                        isDefault: true
                    },
                    'member_transfers': {
                        requiredTier: 3,
                        description: 'Transfer members between locations',
                        dependsOn: ['location_management']
                    },
                    'unified_reporting': {
                        requiredTier: 3,
                        description: 'Unified reporting across all locations',
                        dependsOn: ['location_management']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'advanced',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'MOBILE_APP',
            name: 'Mobile App Access',
            description: 'Mobile application for members and staff',
            category: 'mobile',
            isCore: false,
            requiredPlanTier: 2,
            metadata: {
                tierLimitations: {
                    2: {
                        features: ['member_app', 'basic_features', 'push_notifications'],
                        restrictions: ['staff_app', 'custom_branding', 'advanced_features', 'offline_mode']
                    },
                    3: {
                        features: ['member_app', 'basic_features', 'push_notifications', 'staff_app', 'custom_branding', 'advanced_features', 'offline_mode'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'member_app': {
                        requiredTier: 2,
                        description: 'Mobile app for gym members',
                        isDefault: true
                    },
                    'staff_app': {
                        requiredTier: 3,
                        description: 'Mobile app for gym staff',
                        dependsOn: ['member_app']
                    },
                    'custom_branding': {
                        requiredTier: 3,
                        description: 'Custom branded mobile app',
                        dependsOn: ['member_app']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'READ',
                    category: 'mobile',
                    requiresIntegration: true
                }
            }
        },
        {
            code: 'API_ACCESS',
            name: 'API Access & Integrations',
            description: 'REST API access and third-party integrations',
            category: 'advanced',
            isCore: false,
            requiredPlanTier: 3,
            metadata: {
                tierLimitations: {
                    3: {
                        apiCallsPerMonth: 10000,
                        features: ['rest_api', 'webhooks', 'third_party_integrations', 'custom_integrations'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'rest_api': {
                        requiredTier: 3,
                        description: 'REST API access',
                        isDefault: true
                    },
                    'webhooks': {
                        requiredTier: 3,
                        description: 'Webhook notifications',
                        dependsOn: ['rest_api']
                    },
                    'custom_integrations': {
                        requiredTier: 3,
                        description: 'Custom integration development',
                        dependsOn: ['rest_api']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'LIMITED',
                    category: 'advanced',
                    requiresIntegration: true
                }
            }
        },
        {
            code: 'CUSTOM_BRANDING',
            name: 'Custom Branding',
            description: 'White-label branding and customization options',
            category: 'branding',
            isCore: false,
            requiredPlanTier: 3,
            metadata: {
                tierLimitations: {
                    3: {
                        features: ['logo_customization', 'color_themes', 'custom_domain', 'white_label'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'logo_customization': {
                        requiredTier: 3,
                        description: 'Custom logo and branding',
                        isDefault: true
                    },
                    'color_themes': {
                        requiredTier: 3,
                        description: 'Custom color themes',
                        dependsOn: ['logo_customization']
                    },
                    'white_label': {
                        requiredTier: 3,
                        description: 'Complete white-label solution',
                        dependsOn: ['logo_customization', 'color_themes']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'branding',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'SUPPORT_SYSTEM',
            name: 'Support & Help Desk',
            description: 'Customer support ticketing and help desk system',
            category: 'support',
            isCore: false,
            requiredPlanTier: 1,
            metadata: {
                tierLimitations: {
                    1: {
                        features: ['basic_support', 'email_support'],
                        restrictions: ['priority_support', 'phone_support', 'dedicated_manager', 'live_chat']
                    },
                    2: {
                        features: ['basic_support', 'email_support', 'priority_support', 'live_chat'],
                        restrictions: ['phone_support', 'dedicated_manager', 'custom_training']
                    },
                    3: {
                        features: ['basic_support', 'email_support', 'priority_support', 'live_chat', 'phone_support', 'dedicated_manager', 'custom_training'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'basic_support': {
                        requiredTier: 1,
                        description: 'Basic email support',
                        isDefault: true
                    },
                    'priority_support': {
                        requiredTier: 2,
                        description: 'Priority support with faster response times',
                        dependsOn: ['basic_support']
                    },
                    'dedicated_manager': {
                        requiredTier: 3,
                        description: 'Dedicated customer success manager',
                        dependsOn: ['priority_support']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'READ',
                    category: 'support',
                    requiresIntegration: false
                }
            }
        },
        {
            code: 'MIGRATION_TOOLS',
            name: 'Data Migration Tools',
            description: 'Tools for migrating data from other gym management systems',
            category: 'migration',
            isCore: false,
            requiredPlanTier: 2,
            metadata: {
                tierLimitations: {
                    2: {
                        features: ['basic_import', 'csv_import', 'data_validation'],
                        restrictions: ['automated_migration', 'custom_mapping', 'migration_support']
                    },
                    3: {
                        features: ['basic_import', 'csv_import', 'data_validation', 'automated_migration', 'custom_mapping', 'migration_support'],
                        restrictions: []
                    }
                },
                capabilities: {
                    'basic_import': {
                        requiredTier: 2,
                        description: 'Basic data import functionality',
                        isDefault: true
                    },
                    'automated_migration': {
                        requiredTier: 3,
                        description: 'Automated migration from other systems',
                        dependsOn: ['basic_import']
                    },
                    'migration_support': {
                        requiredTier: 3,
                        description: 'Professional migration assistance',
                        dependsOn: ['automated_migration']
                    }
                },
                config: {
                    supportsMultiTenant: true,
                    defaultPermissionLevel: 'FULL',
                    category: 'migration',
                    requiresIntegration: false
                }
            }
        }
    ];

    console.log('📋 Creating consolidated feature definitions...');
    for (const feature of consolidatedFeatures) {
        await prisma.featureDefinition.upsert({
            where: { code: feature.code },
            update: {
                name: feature.name,
                description: feature.description,
                category: feature.category,
                isCore: feature.isCore,
                requiredPlanTier: feature.requiredPlanTier,
                metadata: feature.metadata
            },
            create: feature,
        });
    }

    // Create the pricing plans
    const pricingPlans = [
        {
            id: 'launch',
            name: 'Launch',
            description: 'Perfect for small gyms getting started',
            price: 799,
            duration: 30, // 30 days for monthly
            trialDuration: 90, // 90 days trial
            gymLimit: 1,
            tier: 1,
            status: PlatformPlanStatus.ACTIVE,
        },
        {
            id: 'scale',
            name: 'Scale',
            description: 'Ideal for growing gyms with multiple locations',
            price: 1699,
            duration: 30, // 30 days for monthly
            trialDuration: 180, // 180 days trial
            gymLimit: 3,
            tier: 2,
            status: PlatformPlanStatus.ACTIVE,
        },
        {
            id: 'dominate',
            name: 'Dominate',
            description: 'For established gym chains ready to dominate their market',
            price: 3499,
            duration: 30, // 30 days for monthly
            trialDuration: 180, // 180 days trial
            gymLimit: 5,
            tier: 3,
            status: PlatformPlanStatus.ACTIVE,
        },
    ];

    console.log('💰 Creating pricing plans...');
    for (const plan of pricingPlans) {
        await prisma.platformPlan.upsert({
            where: { id: plan.id },
            update: plan,
            create: plan,
        });
    }

    // Helper function to generate tier-based limitations
    const generateTierLimitations = (featureMetadata: any, planTier: number) => {
        if (!featureMetadata.tierLimitations) return {};

        const tierLimitation = featureMetadata.tierLimitations[planTier];
        if (!tierLimitation) {
            // Use the highest available tier that's <= planTier
            const availableTiers = Object.keys(featureMetadata.tierLimitations)
                .map(Number)
                .filter(tier => tier <= planTier)
                .sort((a, b) => b - a);

            if (availableTiers.length > 0) {
                const fallbackTier = availableTiers[0];
                return {
                    tier: planTier,
                    appliedTierConfig: fallbackTier,
                    ...(fallbackTier !== undefined ? featureMetadata.tierLimitations[fallbackTier.toString()] || {} : {})
                };
            }
            return {};
        }

        return {
            tier: planTier,
            appliedTierConfig: planTier,
            ...tierLimitation
        };
    };

    // Define comprehensive plan-feature mappings with tier-based limitations
    const consolidatedPlanFeatureMappings = [
        // Launch Plan (Tier 1) - Core features with basic capabilities
        { planId: 'launch', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'launch', featureCode: 'ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.READ },
        { planId: 'launch', featureCode: 'COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.LIMITED },
        { planId: 'launch', featureCode: 'SUPPORT_SYSTEM', isEnabled: true, permissionLevel: PermissionLevel.READ },

        // Scale Plan (Tier 2) - All tier 1 features plus advanced capabilities
        { planId: 'scale', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'STAFF_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'CLASS_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'WORKOUT_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'MULTI_LOCATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'MOBILE_APP', isEnabled: true, permissionLevel: PermissionLevel.READ },
        { planId: 'scale', featureCode: 'SUPPORT_SYSTEM', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'scale', featureCode: 'MIGRATION_TOOLS', isEnabled: true, permissionLevel: PermissionLevel.FULL },

        // Dominate Plan (Tier 3) - All features with full capabilities
        { planId: 'dominate', featureCode: 'MEMBER_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'ATTENDANCE_TRACKING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'PAYMENT_PROCESSING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'STAFF_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'CLASS_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'WORKOUT_MANAGEMENT', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'ANALYTICS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'COMMUNICATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'MULTI_LOCATION', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'MOBILE_APP', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'API_ACCESS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'CUSTOM_BRANDING', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'SUPPORT_SYSTEM', isEnabled: true, permissionLevel: PermissionLevel.FULL },
        { planId: 'dominate', featureCode: 'MIGRATION_TOOLS', isEnabled: true, permissionLevel: PermissionLevel.FULL },
    ];

    console.log('🔗 Creating consolidated plan-feature mappings...');
    for (const mapping of consolidatedPlanFeatureMappings) {
        const plan = await prisma.platformPlan.findUnique({ where: { id: mapping.planId } });
        const feature = await prisma.featureDefinition.findUnique({ where: { code: mapping.featureCode } });

        if (plan && feature) {
            // Generate tier-based limitations from feature metadata
            const tierLimitations = feature.metadata ? generateTierLimitations(feature.metadata, plan.tier) : {};

            await prisma.platformPlanFeature.upsert({
                where: {
                    planId_featureId: {
                        planId: plan.id,
                        featureId: feature.id,
                    },
                },
                update: {
                    isEnabled: mapping.isEnabled,
                    permissionLevel: mapping.permissionLevel,
                    limitations: tierLimitations,
                },
                create: {
                    planId: plan.id,
                    featureId: feature.id,
                    isEnabled: mapping.isEnabled,
                    permissionLevel: mapping.permissionLevel,
                    limitations: tierLimitations,
                },
            });
        }
    }

    // Create performance indexes for consolidated features
    console.log('🔍 Creating performance indexes...');
    try {
        await prisma.$executeRaw`
            CREATE INDEX IF NOT EXISTS "idx_feature_definition_metadata_tier" 
            ON "FeatureDefinition" USING GIN ((metadata->'tierLimitations'));
        `;

        await prisma.$executeRaw`
            CREATE INDEX IF NOT EXISTS "idx_feature_definition_metadata_capabilities" 
            ON "FeatureDefinition" USING GIN ((metadata->'capabilities'));
        `;

        await prisma.$executeRaw`
            CREATE INDEX IF NOT EXISTS "idx_feature_definition_category_tier" 
            ON "FeatureDefinition" (category, "requiredPlanTier");
        `;

        console.log('✅ Performance indexes created successfully');
    } catch (error) {
        console.warn('⚠️ Some indexes may already exist:', error);
    }

    console.log('✅ Database seeding with comprehensive platform features completed successfully!');
    console.log('📊 Created:');
    console.log(`   - ${consolidatedFeatures.length} comprehensive feature definitions`);
    console.log(`   - ${pricingPlans.length} pricing plans (Launch, Scale, Dominate)`);
    console.log(`   - ${consolidatedPlanFeatureMappings.length} plan-feature mappings with tier-based limitations`);
    console.log('');
    console.log('🎯 Platform Features Coverage:');
    console.log('   ✅ Core Management: Member, Staff, Attendance, Payment Processing');
    console.log('   ✅ Operations: Class Management, Workout Management');
    console.log('   ✅ Analytics: Business Intelligence, Financial Reports, Member Analytics');
    console.log('   ✅ Communication: Email, SMS, WhatsApp, Push Notifications');
    console.log('   ✅ Advanced: Multi-Location, Mobile App, API Access');
    console.log('   ✅ Branding: Custom Branding, White-Label Solutions');
    console.log('   ✅ Support: Help Desk, Migration Tools, Customer Success');
    console.log('');
    console.log('🔧 All features use consolidated architecture with:');
    console.log('   - Tier-based capability restrictions');
    console.log('   - Resource limitations per plan');
    console.log('   - Dependency management');
    console.log('   - Multi-tenant support');
}

main()
    .catch((e) => {
        console.error('❌ Error during seeding:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });