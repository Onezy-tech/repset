import { PermissionLevel, PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seeding...')

  // Create feature definitions first
  console.log('📋 Creating feature definitions...')
  const features = [
    // Core Platform Features (Always Available)
    {
      code: 'BASIC_GYM_MANAGEMENT',
      name: 'Basic Gym Management',
      description: 'Essential gym profile setup, basic settings, and gym information management',
      category: 'core',
      isCore: true,
      requiredPlanTier: 1,
      metadata: {
        limitations: {
          1: { maxGyms: 1 },
          2: { maxGyms: 5 },
          3: { maxGyms: 999 }
        }
      }
    },
    {
      code: 'BASIC_MEMBER_MANAGEMENT',
      name: 'Basic Member Management',
      description: 'Essential member registration, profile management, and basic member operations',
      category: 'core',
      isCore: true,
      requiredPlanTier: 1,
      metadata: {
        limitations: {
          1: { maxMembers: 100 },
          2: { maxMembers: 1000 },
          3: { maxMembers: -1 } // Unlimited
        }
      }
    },
    {
      code: 'BASIC_STAFF_MANAGEMENT',
      name: 'Basic Staff Management',
      description: 'Essential staff registration, basic role assignment, and staff profile management',
      category: 'core',
      isCore: true,
      requiredPlanTier: 1,
      metadata: {
        limitations: {
          1: { maxStaff: 5 },
          2: { maxStaff: 25 },
          3: { maxStaff: -1 } // Unlimited
        }
      }
    },
    {
      code: 'BASIC_PAYMENT_TRACKING',
      name: 'Basic Payment Tracking',
      description: 'Manual payment recording, basic payment history, and simple payment management',
      category: 'core',
      isCore: true,
      requiredPlanTier: 1,
      metadata: {
        limitations: {
          1: { paymentMethods: ['CASH', 'MANUAL'] },
          2: { paymentMethods: ['CASH', 'MANUAL', 'BANK_TRANSFER'] },
          3: { paymentMethods: ['CASH', 'MANUAL', 'BANK_TRANSFER', 'CARD', 'UPI'] }
        }
      }
    },

    // Advanced Staff Management Features
    {
      code: 'ADVANCED_STAFF_MANAGEMENT',
      name: 'Advanced Staff Management',
      description: 'Comprehensive staff management with custom roles, permissions, and advanced staff operations',
      category: 'staff',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            maxCustomRoles: 10,
            advancedPermissions: true,
            bulkOperations: true
          },
          3: {
            maxCustomRoles: -1, // Unlimited
            advancedPermissions: true,
            bulkOperations: true,
            staffAnalytics: true
          }
        },
        dependencies: ['BASIC_STAFF_MANAGEMENT']
      }
    },
    {
      code: 'STAFF_ATTENDANCE_TRACKING',
      name: 'Staff Attendance Tracking',
      description: 'Track staff attendance, working hours, check-in/check-out times, and attendance analytics',
      category: 'staff',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            attendanceReports: 'basic',
            overtimeTracking: true,
            leaveIntegration: false
          },
          3: {
            attendanceReports: 'advanced',
            overtimeTracking: true,
            leaveIntegration: true,
            biometricIntegration: true
          }
        },
        dependencies: ['BASIC_STAFF_MANAGEMENT']
      }
    },
    {
      code: 'STAFF_PAYROLL_MANAGEMENT',
      name: 'Staff Payroll Management',
      description: 'Automated payroll calculation, salary management, and payroll reporting',
      category: 'staff',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            payrollFrequency: ['monthly'],
            basicDeductions: true,
            payrollReports: 'basic'
          },
          3: {
            payrollFrequency: ['weekly', 'bi-weekly', 'monthly'],
            advancedDeductions: true,
            payrollReports: 'advanced',
            taxCalculations: true,
            payrollExport: true
          }
        },
        dependencies: ['STAFF_ATTENDANCE_TRACKING']
      }
    },
    {
      code: 'STAFF_LEAVE_MANAGEMENT',
      name: 'Staff Leave Management',
      description: 'Leave request system, leave approval workflow, and leave balance tracking',
      category: 'staff',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            leaveTypes: ['annual', 'sick', 'casual'],
            approvalWorkflow: 'basic',
            leaveBalance: true
          },
          3: {
            leaveTypes: ['annual', 'sick', 'casual', 'maternity', 'paternity', 'custom'],
            approvalWorkflow: 'advanced',
            leaveBalance: true,
            leaveCalendar: true,
            leaveAnalytics: true
          }
        },
        dependencies: ['BASIC_STAFF_MANAGEMENT']
      }
    },

    // Member Management and Analytics Features
    {
      code: 'ADVANCED_MEMBER_MANAGEMENT',
      name: 'Advanced Member Management',
      description: 'Advanced member features including bulk operations, member segmentation, and advanced member profiles',
      category: 'members',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            bulkOperations: true,
            memberSegmentation: 'basic',
            customFields: 10,
            memberImport: true
          },
          3: {
            bulkOperations: true,
            memberSegmentation: 'advanced',
            customFields: -1, // Unlimited
            memberImport: true,
            memberExport: true,
            advancedSearch: true
          }
        },
        dependencies: ['BASIC_MEMBER_MANAGEMENT']
      }
    },
    {
      code: 'MEMBER_ANALYTICS',
      name: 'Member Analytics',
      description: 'Comprehensive member insights, attendance patterns, and member behavior analytics',
      category: 'analytics',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            reportTypes: ['attendance', 'membership', 'basic_revenue'],
            dataRetention: '12_months',
            exportFormats: ['PDF']
          },
          3: {
            reportTypes: ['attendance', 'membership', 'revenue', 'retention', 'custom'],
            dataRetention: 'unlimited',
            exportFormats: ['PDF', 'Excel', 'CSV'],
            realTimeAnalytics: true,
            predictiveAnalytics: true
          }
        },
        dependencies: ['BASIC_MEMBER_MANAGEMENT']
      }
    },
    {
      code: 'MEMBER_MEASUREMENT_TRACKING',
      name: 'Member Measurement Tracking',
      description: 'Body measurement tracking, progress monitoring, and fitness goal management',
      category: 'members',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            measurementTypes: ['weight', 'height', 'body_fat', 'muscle_mass'],
            progressCharts: 'basic',
            goalTracking: true
          },
          3: {
            measurementTypes: ['weight', 'height', 'body_fat', 'muscle_mass', 'custom'],
            progressCharts: 'advanced',
            goalTracking: true,
            photoProgress: true,
            measurementReminders: true,
            nutritionTracking: true
          }
        },
        dependencies: ['BASIC_MEMBER_MANAGEMENT']
      }
    },
    {
      code: 'AUTOMATED_MEMBER_BILLING',
      name: 'Automated Member Billing',
      description: 'Automated subscription billing, payment reminders, and billing management',
      category: 'payments',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            billingFrequency: ['monthly'],
            paymentReminders: 'basic',
            recurringPayments: true
          },
          3: {
            billingFrequency: ['weekly', 'monthly', 'quarterly', 'annual'],
            paymentReminders: 'advanced',
            recurringPayments: true,
            proRatedBilling: true,
            dunningManagement: true
          }
        },
        dependencies: ['BASIC_PAYMENT_TRACKING', 'BASIC_MEMBER_MANAGEMENT']
      }
    },

    // Analytics Features
    {
      code: 'BASIC_ANALYTICS',
      name: 'Basic Analytics',
      description: 'Essential reports and basic insights about gym performance',
      category: 'analytics',
      isCore: false,
      requiredPlanTier: 1,
      metadata: {
        limitations: {
          1: {
            reportTypes: ['member_count', 'revenue_summary'],
            dataRange: '3_months',
            scheduledReports: false
          },
          2: {
            reportTypes: ['member_count', 'revenue_summary', 'attendance_summary'],
            dataRange: '12_months',
            scheduledReports: true
          },
          3: {
            reportTypes: ['member_count', 'revenue_summary', 'attendance_summary', 'staff_performance'],
            dataRange: 'unlimited',
            scheduledReports: true,
            customReports: true
          }
        }
      }
    },
    {
      code: 'ADVANCED_ANALYTICS',
      name: 'Advanced Analytics',
      description: 'Comprehensive analytics dashboard with advanced insights and custom reporting',
      category: 'analytics',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            dashboardWidgets: 10,
            customMetrics: 5,
            dataVisualization: 'standard',
            benchmarking: false
          },
          3: {
            dashboardWidgets: -1, // Unlimited
            customMetrics: -1, // Unlimited
            dataVisualization: 'advanced',
            benchmarking: true,
            aiInsights: true,
            forecastingModels: true
          }
        },
        dependencies: ['BASIC_ANALYTICS']
      }
    },
    {
      code: 'FINANCIAL_REPORTS',
      name: 'Financial Reports',
      description: 'Detailed financial reporting, profit/loss statements, and financial analytics',
      category: 'analytics',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            reportTypes: ['revenue', 'expenses', 'profit_loss'],
            taxReporting: false,
            multiCurrency: false
          },
          3: {
            reportTypes: ['revenue', 'expenses', 'profit_loss', 'cash_flow', 'budget_variance'],
            taxReporting: true,
            multiCurrency: true,
            auditTrail: true
          }
        },
        dependencies: ['BASIC_PAYMENT_TRACKING']
      }
    },
    {
      code: 'ATTENDANCE_ANALYTICS',
      name: 'Attendance Analytics',
      description: 'Member and staff attendance patterns, peak hours analysis, and capacity planning',
      category: 'analytics',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            attendanceReports: ['daily', 'weekly', 'monthly'],
            peakHoursAnalysis: true,
            capacityTracking: false
          },
          3: {
            attendanceReports: ['daily', 'weekly', 'monthly', 'custom'],
            peakHoursAnalysis: true,
            capacityTracking: true,
            heatmaps: true,
            predictiveCapacity: true
          }
        },
        dependencies: ['BASIC_MEMBER_MANAGEMENT']
      }
    },

    // Communication Features
    {
      code: 'EMAIL_NOTIFICATIONS',
      name: 'Email Notifications',
      description: 'Email notification system for member communications and automated messages',
      category: 'communication',
      isCore: false,
      requiredPlanTier: 1,
      metadata: {
        limitations: {
          1: {
            emailsPerMonth: 1000,
            templates: 'basic',
            scheduling: false
          },
          2: {
            emailsPerMonth: 10000,
            templates: 'advanced',
            scheduling: true,
            automation: 'basic'
          },
          3: {
            emailsPerMonth: -1, // Unlimited
            templates: 'premium',
            scheduling: true,
            automation: 'advanced',
            analytics: true
          }
        }
      }
    },
    {
      code: 'SMS_NOTIFICATIONS',
      name: 'SMS Notifications',
      description: 'SMS messaging system for urgent notifications and member communications',
      category: 'communication',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            smsPerMonth: 500,
            templates: 'basic',
            scheduling: false
          },
          3: {
            smsPerMonth: 2000,
            templates: 'advanced',
            scheduling: true,
            bulkSms: true,
            deliveryReports: true
          }
        }
      }
    },
    {
      code: 'WHATSAPP_INTEGRATION',
      name: 'WhatsApp Integration',
      description: 'WhatsApp Business integration for member communications and support',
      category: 'communication',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            messagesPerMonth: 1000,
            templates: 'basic',
            automation: false
          },
          3: {
            messagesPerMonth: 5000,
            templates: 'advanced',
            automation: true,
            chatbot: true,
            mediaSupport: true
          }
        }
      }
    },
    {
      code: 'BULK_MESSAGING',
      name: 'Bulk Messaging',
      description: 'Bulk communication tools for announcements and marketing campaigns',
      category: 'communication',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            campaignsPerMonth: 10,
            segmentation: 'basic',
            analytics: false
          },
          3: {
            campaignsPerMonth: -1, // Unlimited
            segmentation: 'advanced',
            analytics: true,
            abTesting: true,
            automation: true
          }
        },
        dependencies: ['EMAIL_NOTIFICATIONS']
      }
    },

    // Integration Features
    {
      code: 'API_ACCESS',
      name: 'API Access',
      description: 'REST API access for third-party integrations and custom applications',
      category: 'integration',
      isCore: false,
      requiredPlanTier: 3,
      metadata: {
        limitations: {
          3: {
            apiCallsPerMonth: 100000,
            webhooks: true,
            rateLimiting: 'standard',
            documentation: 'full',
            sdkSupport: true
          }
        }
      }
    },
    {
      code: 'WEBHOOK_SUPPORT',
      name: 'Webhook Support',
      description: 'Webhook system for real-time event notifications to external systems',
      category: 'integration',
      isCore: false,
      requiredPlanTier: 3,
      metadata: {
        limitations: {
          3: {
            maxWebhooks: 50,
            eventTypes: 'all',
            retryLogic: true,
            authentication: 'advanced'
          }
        }
      }
    },
    {
      code: 'THIRD_PARTY_INTEGRATIONS',
      name: 'Third Party Integrations',
      description: 'Pre-built integrations with popular fitness and business applications',
      category: 'integration',
      isCore: false,
      requiredPlanTier: 3,
      metadata: {
        limitations: {
          3: {
            availableIntegrations: ['zapier', 'google_calendar', 'mailchimp', 'quickbooks'],
            customIntegrations: true,
            dataSync: 'real_time'
          }
        }
      }
    },
    {
      code: 'CUSTOM_BRANDING',
      name: 'Custom Branding',
      description: 'White-label customization with custom logos, colors, and branding elements',
      category: 'customization',
      isCore: false,
      requiredPlanTier: 3,
      metadata: {
        limitations: {
          3: {
            customLogo: true,
            customColors: true,
            customDomain: true,
            whiteLabel: true,
            customEmailTemplates: true
          }
        }
      }
    },

    // Multi-Gym Management
    {
      code: 'MULTI_GYM_MANAGEMENT',
      name: 'Multi-Gym Management',
      description: 'Manage multiple gym locations from a single dashboard with centralized control',
      category: 'core',
      isCore: false,
      requiredPlanTier: 2,
      metadata: {
        limitations: {
          2: {
            maxGyms: 5,
            centralizedReporting: 'basic',
            crossGymMembership: false
          },
          3: {
            maxGyms: -1, // Unlimited
            centralizedReporting: 'advanced',
            crossGymMembership: true,
            franchiseManagement: true
          }
        },
        dependencies: ['BASIC_GYM_MANAGEMENT']
      }
    }
  ]

  const createdFeatures: any[] = []
  for (const feature of features) {
    const existingFeature = await prisma.featureDefinition.findUnique({
      where: { code: feature.code }
    })

    if (!existingFeature) {
      const created = await prisma.featureDefinition.create({ data: feature })
      createdFeatures.push(created)
      console.log(`✅ Created feature: ${feature.name}`)
    } else {
      createdFeatures.push(existingFeature)
      console.log(`ℹ️  Feature already exists: ${feature.name}`)
    }
  }

  // Create platform plans
  console.log('💳 Creating platform plans...')
  const plans = [
    {
      name: 'Starter',
      description: 'Perfect for small gyms just getting started',
      price: 29.99,
      duration: 30, // 30 days
      trialDuration: 14, // 14 day trial
      gymLimit: 1,
      tier: 1,
      features: [
        'BASIC_GYM_MANAGEMENT',
        'BASIC_MEMBER_MANAGEMENT',
        'BASIC_STAFF_MANAGEMENT',
        'BASIC_PAYMENT_TRACKING',
        'BASIC_ANALYTICS',
        'EMAIL_NOTIFICATIONS'
      ],
    },
    {
      name: 'Professional',
      description: 'Ideal for growing gyms with multiple locations',
      price: 79.99,
      duration: 30,
      trialDuration: 14,
      gymLimit: 5,
      tier: 2,
      features: [
        'BASIC_GYM_MANAGEMENT',
        'BASIC_MEMBER_MANAGEMENT',
        'BASIC_STAFF_MANAGEMENT',
        'BASIC_PAYMENT_TRACKING',
        'MULTI_GYM_MANAGEMENT',
        'ADVANCED_STAFF_MANAGEMENT',
        'STAFF_ATTENDANCE_TRACKING',
        'STAFF_PAYROLL_MANAGEMENT',
        'STAFF_LEAVE_MANAGEMENT',
        'ADVANCED_MEMBER_MANAGEMENT',
        'MEMBER_ANALYTICS',
        'MEMBER_MEASUREMENT_TRACKING',
        'AUTOMATED_MEMBER_BILLING',
        'BASIC_ANALYTICS',
        'ADVANCED_ANALYTICS',
        'FINANCIAL_REPORTS',
        'ATTENDANCE_ANALYTICS',
        'EMAIL_NOTIFICATIONS',
        'SMS_NOTIFICATIONS',
        'WHATSAPP_INTEGRATION',
        'BULK_MESSAGING'
      ],
    },
    {
      name: 'Enterprise',
      description: 'Complete solution for large gym chains',
      price: 199.99,
      duration: 30,
      trialDuration: 7, // Shorter trial for premium plan
      gymLimit: 999,
      tier: 3,
      features: [
        'BASIC_GYM_MANAGEMENT',
        'BASIC_MEMBER_MANAGEMENT',
        'BASIC_STAFF_MANAGEMENT',
        'BASIC_PAYMENT_TRACKING',
        'MULTI_GYM_MANAGEMENT',
        'ADVANCED_STAFF_MANAGEMENT',
        'STAFF_ATTENDANCE_TRACKING',
        'STAFF_PAYROLL_MANAGEMENT',
        'STAFF_LEAVE_MANAGEMENT',
        'ADVANCED_MEMBER_MANAGEMENT',
        'MEMBER_ANALYTICS',
        'MEMBER_MEASUREMENT_TRACKING',
        'AUTOMATED_MEMBER_BILLING',
        'BASIC_ANALYTICS',
        'ADVANCED_ANALYTICS',
        'FINANCIAL_REPORTS',
        'ATTENDANCE_ANALYTICS',
        'EMAIL_NOTIFICATIONS',
        'SMS_NOTIFICATIONS',
        'WHATSAPP_INTEGRATION',
        'BULK_MESSAGING',
        'API_ACCESS',
        'WEBHOOK_SUPPORT',
        'THIRD_PARTY_INTEGRATIONS',
        'CUSTOM_BRANDING'
      ],
    },
  ]

  const createdPlans = []
  for (const planData of plans) {
    const existingPlan = await prisma.platformPlan.findFirst({
      where: { name: planData.name }
    })

    if (!existingPlan) {
      const plan = await prisma.platformPlan.create({
        data: planData
      })
      createdPlans.push(plan)
      console.log(`✅ Created plan: ${planData.name} - $${planData.price}/month`)
    } else {
      createdPlans.push(existingPlan)
      console.log(`ℹ️  Plan already exists: ${planData.name}`)
    }
  }

  // Create platform plan features (new structured approach)
  console.log('🔗 Linking features to plans...')
  for (const plan of createdPlans) {
    const planFeatures = plan.features.map((featureCode: string) => {
      const feature = createdFeatures.find(f => f.code === featureCode)
      return feature
    }).filter(Boolean)

    for (const feature of planFeatures) {
      if (!feature) continue

      const existingLink = await prisma.platformPlanFeature.findUnique({
        where: {
          planId_featureId: {
            planId: plan.id,
            featureId: feature.id
          }
        }
      })

      if (!existingLink) {
        const permissionLevel = feature.isCore ? PermissionLevel.FULL :
          plan.tier >= feature.requiredPlanTier ? PermissionLevel.FULL : PermissionLevel.READ

        await prisma.platformPlanFeature.create({
          data: {
            planId: plan.id,
            featureId: feature.id,
            permissionLevel,
            isEnabled: true,
          }
        })
        console.log(`🔗 Linked ${feature.name} to ${plan.name} plan`)
      }
    }
  }

  console.log('✅ Database seeding completed successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })