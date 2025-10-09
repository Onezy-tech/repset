# Testing Feature Permissions Guide

This guide provides comprehensive testing procedures to verify that feature gating works correctly across different plan tiers and subscription states.

## Prerequisites

Before testing, ensure the following steps are completed:

1. ✅ Database migration has been applied
2. ✅ tRPC routers are properly configured
3. ✅ Permission hooks are integrated into components
4. ✅ Initial features have been configured in superadmin interface

## Testing Environment Setup

### 1. Access the Feature Permission Tester

A testing component has been created at:
```
src/components/testing/FeaturePermissionTester.tsx
```

To use it, you can either:
- Create a test route: `/test/permissions` 
- Import it into an existing admin page temporarily
- Use it in a development-only section

### 2. Set Up Test Users with Different Plans

Create test gym admin accounts with different subscription plans:

**Test User 1 - Basic Plan (Tier 1)**
- Email: `test-basic@example.com`
- Platform Plan: Basic ($29/month)
- Expected Features: Core features only

**Test User 2 - Pro Plan (Tier 2)**
- Email: `test-pro@example.com` 
- Platform Plan: Pro ($79/month)
- Expected Features: Core + Staff + Multi-gym features

**Test User 3 - Enterprise Plan (Tier 3)**
- Email: `test-enterprise@example.com`
- Platform Plan: Enterprise ($199/month)
- Expected Features: All features available

**Test User 4 - Expired Subscription**
- Email: `test-expired@example.com`
- Platform Plan: Any plan but with expired subscription
- Expected Features: No features should be accessible

## Testing Procedures

### Test 1: Basic Feature Access

**Objective**: Verify that core features work correctly across all plan tiers.

**Steps**:
1. Log in as each test user
2. Navigate to gym management dashboard
3. Verify core features are accessible:
   - ✅ CORE_GYM_MANAGEMENT: Can edit gym basic info
   - ✅ CORE_MEMBER_MANAGEMENT: Can view/add members
   - ✅ CORE_PLAN_MANAGEMENT: Can create membership plans
   - ✅ CORE_PAYMENT_TRACKING: Can record payments

**Expected Results**:
- All test users (Tiers 1, 2, 3) should have access to core features
- Expired subscription user should have no access

### Test 2: Tier-Based Feature Access

**Objective**: Verify that higher-tier features are properly gated.

**Test Cases**:

#### Test 2a: Analytics Features
| Feature | Tier 1 | Tier 2 | Tier 3 |
|---------|---------|---------|---------|
| ANALYTICS_BASIC | ✅ | ✅ | ✅ |
| ANALYTICS_ADVANCED | ❌ | ✅ | ✅ |
| ANALYTICS_AI | ❌ | ❌ | ✅ |

#### Test 2b: Staff Management
| Feature | Tier 1 | Tier 2 | Tier 3 |
|---------|---------|---------|---------|
| STAFF_BASIC | ❌ | ✅ | ✅ |
| STAFF_ADVANCED | ❌ | ❌ | ✅ |

#### Test 2c: Communication Features
| Feature | Tier 1 | Tier 2 | Tier 3 |
|---------|---------|---------|---------|
| COMMUNICATION_EMAIL | ✅ | ✅ | ✅ |
| COMMUNICATION_SMS | ❌ | ✅ | ✅ |
| COMMUNICATION_WHATSAPP | ❌ | ❌ | ✅ |

### Test 3: Resource Limits

**Objective**: Verify that resource limits work correctly.

**Steps**:
1. Use the Member Limit Indicator component
2. Test different current member counts against limits
3. Verify that `canCreate` returns correct values

**Expected Behavior**:
```typescript
// Example for Basic Plan (100 member limit)
useResourceLimit('CORE_MEMBER_MANAGEMENT', 'members', 95)
// Should return: { canCreate: true, limit: 100, remaining: 5 }

useResourceLimit('CORE_MEMBER_MANAGEMENT', 'members', 100)
// Should return: { canCreate: false, limit: 100, remaining: 0, isAtLimit: true }
```

### Test 4: Permission Levels

**Objective**: Verify that permission levels work correctly.

**Test Cases**:
1. **FULL Permission**: User can create, read, update, delete
2. **LIMITED Permission**: User has restricted access
3. **READ Permission**: User can only view, no modifications
4. **NONE Permission**: User has no access (feature gate blocks)

**Testing Method**:
1. In superadmin interface, modify a feature's permission level for a specific plan
2. Test the user's access to that feature
3. Verify that the appropriate restrictions are applied

### Test 5: Feature Gates in UI

**Objective**: Verify that FeatureGate components work correctly.

**Test Scenarios**:

#### Scenario 5a: Basic Feature Gate
```tsx
<FeatureGate featureCode="ANALYTICS_ADVANCED">
  <AdvancedAnalyticsComponent />
</FeatureGate>
```
- Tier 1 users: Component should not render
- Tier 2/3 users: Component should render

#### Scenario 5b: Feature Gate with Fallback
```tsx
<FeatureGate 
  featureCode="MULTI_GYM_MANAGEMENT"
  fallback={<div>Upgrade to manage multiple gyms</div>}
>
  <MultiGymComponent />
</FeatureGate>
```
- Tier 1 users: Should see fallback content
- Tier 2/3 users: Should see MultiGymComponent

#### Scenario 5c: Permission Level Gate
```tsx
<FeatureGate 
  featureCode="CORE_MEMBER_MANAGEMENT" 
  minimumLevel="FULL"
>
  <MemberEditForm />
</FeatureGate>
```
- Users with FULL permission: Should see form
- Users with LIMITED/READ permission: Should not see form

### Test 6: Hook Functionality

**Objective**: Verify all permission hooks work correctly.

**Hooks to Test**:

#### useFeatureAccess
```typescript
const { hasAccess, permissionLevel, limitations } = useFeatureAccess('STAFF_BASIC');
```

#### useMultipleFeatureAccess
```typescript
const { hasFeatureAccess } = useMultipleFeatureAccess([
  'CORE_MEMBER_MANAGEMENT',
  'STAFF_BASIC',
  'ANALYTICS_ADVANCED'
]);
```

#### useMyPermissions
```typescript
const { subscription, hasActiveSubscription, planTier } = useMyPermissions();
```

#### useResourceLimit
```typescript
const { canCreate, limit, remaining } = useResourceLimit(
  'CORE_MEMBER_MANAGEMENT', 
  'members', 
  currentCount
);
```

#### useCommonPermissions
```typescript
const { 
  canManageMembers, 
  canCreatePlans, 
  hasAdvancedAnalytics 
} = useCommonPermissions();
```

### Test 7: Edge Cases

**Objective**: Test edge cases and error conditions.

**Test Cases**:

#### Test 7a: Non-existent Features
- Request permission for features that don't exist
- Expected: Should return `hasAccess: false`

#### Test 7b: Invalid Feature Codes
- Use malformed or empty feature codes
- Expected: Hook should handle gracefully

#### Test 7c: Network/Database Errors
- Simulate network errors during permission checks
- Expected: Hooks should show loading states and handle errors

#### Test 7d: Subscription State Changes
- Test what happens when subscription expires during session
- Test plan upgrades/downgrades
- Expected: Permissions should update accordingly

### Test 8: Performance Testing

**Objective**: Verify that permission checking doesn't impact performance.

**Metrics to Monitor**:
- Permission hook response times
- Number of API calls made
- Caching effectiveness
- UI responsiveness when multiple feature gates are present

**Test Method**:
1. Create a page with many FeatureGate components
2. Monitor network requests and response times
3. Verify that permission data is cached appropriately

## Automated Testing

### Unit Tests

Create unit tests for permission hooks:

```typescript
// Example test structure
describe('useFeatureAccess', () => {
  it('should return correct access for valid feature', () => {
    // Test implementation
  });

  it('should handle invalid features gracefully', () => {
    // Test implementation  
  });

  it('should cache results appropriately', () => {
    // Test implementation
  });
});
```

### Integration Tests

Test the complete flow from database to UI:

```typescript
describe('Feature Permission Integration', () => {
  it('should correctly gate features based on plan tier', () => {
    // Create test user with specific plan
    // Navigate to feature-gated page
    // Verify correct behavior
  });
});
```

## Test Checklist

Use this checklist to ensure comprehensive testing:

### Database & Backend
- [ ] Migration applied successfully
- [ ] Feature definitions seeded correctly
- [ ] Platform plans created with correct tiers
- [ ] Features assigned to plans appropriately
- [ ] tRPC routers responding correctly

### Frontend Hooks
- [ ] useFeatureAccess works for all features
- [ ] useMultipleFeatureAccess handles arrays correctly
- [ ] useMyPermissions returns correct subscription info
- [ ] useResourceLimit calculates limits correctly
- [ ] useCommonPermissions provides expected shortcuts
- [ ] All hooks handle loading states
- [ ] All hooks handle error states

### UI Components
- [ ] FeatureGate shows/hides content correctly
- [ ] FeatureGate fallbacks work as expected
- [ ] Permission level gates work correctly
- [ ] Resource limit indicators show correct status
- [ ] Navigation menus hide unavailable features
- [ ] Action buttons are disabled/enabled correctly

### Different Plan Tiers
- [ ] Basic plan users see only tier 1 features
- [ ] Pro plan users see tier 1 & 2 features
- [ ] Enterprise users see all features
- [ ] Expired subscription users see no features

### Edge Cases
- [ ] Non-existent features handled gracefully
- [ ] Invalid inputs don't cause errors
- [ ] Network errors handled appropriately
- [ ] Subscription changes reflected immediately

## Reporting Issues

When reporting issues, include:

1. **User Details**: Plan tier, subscription status
2. **Feature Code**: Exact feature code being tested
3. **Expected Behavior**: What should happen
4. **Actual Behavior**: What actually happened
5. **Steps to Reproduce**: Detailed reproduction steps
6. **Browser/Environment**: Browser version, device type
7. **Console Errors**: Any JavaScript errors in console
8. **Network Requests**: Relevant API calls and responses

## Troubleshooting Common Issues

### Features Not Showing
1. Check feature is assigned to user's plan in superadmin
2. Verify plan tier meets feature requirements
3. Confirm subscription is active
4. Check feature code spelling (case-sensitive)

### Permission Hooks Not Working
1. Verify tRPC router is properly configured
2. Check network tab for API call errors
3. Ensure user has valid session
4. Check for JavaScript console errors

### Resource Limits Not Working
1. Verify metadata is correctly set on feature definition
2. Check that current count is being passed correctly
3. Confirm limit calculation logic in service

### Performance Issues
1. Check if permission data is being cached
2. Verify multiple identical API calls aren't being made
3. Consider implementing request deduplication
4. Monitor bundle size of permission-related code

## Success Criteria

The feature permission system passes testing when:

1. ✅ All core features work for all active subscriptions
2. ✅ Higher-tier features are correctly gated by plan tier
3. ✅ Resource limits prevent exceeding plan boundaries  
4. ✅ Permission levels provide appropriate access control
5. ✅ Feature gates show/hide UI elements correctly
6. ✅ Expired subscriptions block all feature access
7. ✅ Performance is acceptable with multiple permission checks
8. ✅ Error cases are handled gracefully
9. ✅ Superadmin can modify features and see immediate effects
10. ✅ All hooks and components work as documented