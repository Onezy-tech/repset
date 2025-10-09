# Feature Configuration Guide

This guide walks you through configuring the initial features and setting up plan tiers in the superadmin feature management system.

## Step 1: Database Migration

**Note: The database is currently not accessible, so this step should be run when the database server is available.**

```bash
# When database is available, run:
cd G:\repset_onezy\repset

# Apply the migration that creates the feature tables
npx prisma db push

# Or use migrate deploy if you prefer
npx prisma migrate deploy
```

## Step 2: Access the Superadmin Feature Management Interface

1. Navigate to the superadmin dashboard: `/superadmin`
2. Go to the **Feature Management** section
3. You should see the feature management interface with three tabs:
   - **Feature Definitions**: Manage available features
   - **Plan Assignments**: Assign features to plans
   - **Overview**: Usage statistics (coming soon)

## Step 3: Review Pre-Seeded Features

The migration includes pre-seeded feature definitions organized by category:

### Core Features (Tier 1+)
- **CORE_GYM_MANAGEMENT**: Basic gym management (max 1 gym)
- **CORE_MEMBER_MANAGEMENT**: Member management (max 100 members)
- **CORE_PLAN_MANAGEMENT**: Plan management (max 3 plans)
- **CORE_PAYMENT_TRACKING**: Payment tracking

### Analytics Features
- **ANALYTICS_BASIC**: Basic analytics (Tier 1+)
- **ANALYTICS_ADVANCED**: Advanced analytics with trends (Tier 2+)
- **ANALYTICS_AI**: AI-powered analytics (Tier 3+)

### Staff Management Features
- **STAFF_BASIC**: Basic staff management (Tier 2+, max 5 staff)
- **STAFF_ADVANCED**: Advanced staff management (Tier 3+, max 50 staff)

### Communication Features
- **COMMUNICATION_EMAIL**: Email notifications (Tier 1+)
- **COMMUNICATION_SMS**: SMS notifications (Tier 2+, max 1000/month)
- **COMMUNICATION_WHATSAPP**: WhatsApp integration (Tier 3+)

### Advanced Features
- **MULTI_GYM_MANAGEMENT**: Manage multiple gyms (Tier 2+, max 5 gyms)
- **API_ACCESS**: REST API access (Tier 3+)
- **CUSTOM_BRANDING**: White-label branding (Tier 3+)
- **BACKUP_EXPORT**: Data backup & export (Tier 2+)

### Support Features
- **SUPPORT_EMAIL**: Email support (Tier 1+)
- **SUPPORT_PRIORITY**: 24/7 priority support (Tier 3+)
- **SUPPORT_DEDICATED**: Dedicated account manager (Tier 3+)

## Step 4: Configure Platform Plans

### Create Platform Plans

You need to create platform plans with appropriate tiers. Here's a suggested structure:

1. **Basic Plan** (Tier 1)
   - Price: $29/month
   - Core features only
   - Limited resources

2. **Pro Plan** (Tier 2)
   - Price: $79/month
   - Core + Staff + Multi-gym features
   - Higher resource limits

3. **Enterprise Plan** (Tier 3)
   - Price: $199/month
   - All features available
   - Unlimited or very high limits

### Initialize Features for Plans

1. In the superadmin interface, go to **Plan Assignments**
2. For each plan, use the "Initialize Plan Features" function
3. This will automatically assign appropriate features based on the plan tier

## Step 5: Customize Feature Limitations

### Setting Resource Limits

Features can have metadata that defines limitations:

```json
{
  "maxMembers": 100,
  "maxGyms": 1,
  "maxPlans": 3,
  "maxSmsPerMonth": 1000
}
```

### Permission Levels

Each feature assignment can have different permission levels:
- **FULL**: Complete access to all functionality
- **LIMITED**: Restricted access with some limitations
- **READ**: Read-only access
- **NONE**: No access (effectively disabled)

## Step 6: Test the Configuration

### Using the Permission System in Components

The system provides React hooks for checking permissions:

```typescript
// Check single feature
const { hasAccess } = useFeatureAccess('ANALYTICS_ADVANCED');

// Check multiple features
const { hasFeatureAccess } = useMultipleFeatureAccess([
  'CORE_MEMBER_MANAGEMENT',
  'STAFF_BASIC'
]);

// Check resource limits
const { canCreate, remaining } = useResourceLimit(
  'CORE_MEMBER_MANAGEMENT', 
  'members', 
  currentMemberCount
);

// Use common permission patterns
const { 
  canManageMembers, 
  hasAdvancedAnalytics 
} = useCommonPermissions();
```

### Feature Gates in UI

```tsx
// Conditional rendering based on feature access
<FeatureGate featureCode="ANALYTICS_ADVANCED">
  <AdvancedAnalyticsComponent />
</FeatureGate>

// With fallback content
<FeatureGate 
  featureCode="STAFF_BASIC"
  fallback={<div>Upgrade to manage staff</div>}
>
  <StaffManagementComponent />
</FeatureGate>
```

## Step 7: Monitor and Adjust

### Track Feature Usage

1. Monitor which features are being used most
2. Identify features that might need tier adjustments
3. Gather feedback from gym admins about feature access

### Update Feature Definitions

1. Use the superadmin interface to modify existing features
2. Adjust tier requirements based on usage patterns
3. Update limitations and metadata as needed

## Common Configuration Scenarios

### Scenario 1: New Feature Rollout

1. Create the feature definition with appropriate tier requirement
2. Test with internal accounts first
3. Assign to a subset of plans for beta testing
4. Roll out to all applicable plans

### Scenario 2: Tier Adjustment

1. Update the feature's required plan tier
2. The system will automatically prevent lower-tier plans from accessing it
3. Communicate changes to affected customers

### Scenario 3: Custom Plan Features

1. Create custom feature definitions for specific customers
2. Assign only to their specific platform plan
3. Set appropriate limitations in metadata

## Troubleshooting

### Features Not Showing Up

1. Check that the feature is assigned to the plan
2. Verify the plan tier meets the feature requirements
3. Ensure the subscription is active

### Permission Hooks Not Working

1. Verify the feature codes match exactly (case-sensitive)
2. Check that the permission router is properly configured
3. Ensure the user has an active subscription

### Database Issues

1. Run `npx prisma generate` after schema changes
2. Check database connectivity
3. Verify migration was applied successfully

## Best Practices

1. **Start Conservative**: Begin with features assigned to higher tiers and adjust down based on feedback
2. **Clear Naming**: Use descriptive feature codes and names
3. **Gradual Rollout**: Test new features with a small subset first
4. **Resource Monitoring**: Keep track of resource usage to set appropriate limits
5. **Documentation**: Keep feature descriptions up to date for support teams