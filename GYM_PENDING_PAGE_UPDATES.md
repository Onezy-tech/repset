# Gym Pending Page Updates

## Overview
Updated the gym pending page to work with the actual project architecture, implementing platform subscriptions for gym admins and integrating with the existing tRPC API structure.

## Key Changes Made

### 1. Platform Subscription Services
- **Created**: `src/server/services/platform/`
  - `planService.ts` - Handles platform plan operations
  - `subscriptionService.ts` - Manages platform subscriptions and payments
  - `index.ts` - Service exports

### 2. tRPC API Routes
- **Created**: `src/server/api/routers/platform/`
  - `plan.ts` - Platform plan queries
  - `subscription.ts` - Subscription management and payment processing
  - `index.ts` - Router exports

- **Updated**: `src/server/api/routers/gym/`
  - `status.ts` - New gym status and verification tracking
  - `index.ts` - Added status router

- **Updated**: `src/server/api/root.ts` - Added platform router

### 3. Database Seeding
- **Created**: `prisma/seed-platform-plans.ts` - Seeds default platform plans
- **Created**: `scripts/create-test-gym.ts` - Creates test data for development

### 4. Updated Gym Pending Page
- **File**: `src/app/(main)/gym/pending/page.tsx`
- Replaced mock API calls with actual tRPC queries
- Integrated with platform subscription system
- Added proper error handling and loading states
- Implemented dummy payment processing (ready for Razorpay integration)

## Architecture Changes

### Platform Subscription Model
- Gym admins (users with `platformRoles: 'ADMIN'`) are the subscribers to platform plans
- Platform subscriptions are linked to `AdminProfile` entities
- Payment processing creates records in the `Payment` table with `planScope: 'PLATFORM'`

### Gym Status Flow
1. **Gym Creation** - Status: `PENDING_APPROVAL`
2. **Payment Processing** - Admin subscribes to platform plan
3. **Under Review** - Gym status remains `PENDING_APPROVAL` but has active subscription
4. **Approval** - Superadmin changes status to `ACTIVE`

### Verification Steps
1. **Payment Received** - Platform subscription is active
2. **Under Review** - Gym has subscription but awaits approval
3. **Approved** - Gym status is `ACTIVE`

## Default Platform Plans

### Starter Plan - ₹2,999/month
- Basic Reporting
- Email Support  
- Mobile App Access

### Professional Plan - ₹4,999/month (Most Popular)
- Multiple Gyms
- Advanced Analytics
- Priority Support
- Custom Branding
- API Access
- Mobile App Access

### Enterprise Plan - ₹9,999/month
- Multiple Gyms
- Unlimited Members
- Advanced Analytics
- Priority Support
- Custom Branding
- API Access
- Mobile App Access
- Custom Integrations
- Dedicated Manager

## Testing

### Test Data Created
- Test gym: "Test Fitness Center"
- Test admin: admin@testgym.com
- Test URL: `http://localhost:3000/gym/pending?gymId=cmevlbouz0004uum46nw2hnwb`

### Setup Commands
```bash
# Start database
docker-compose up db -d

# Seed platform plans
docker compose exec web npx tsx prisma/seed-platform-plans.ts

# Create test gym (run locally)
$env:DATABASE_URL="postgresql://myuser:mypassword@localhost:5432/repset"; npx tsx scripts/create-test-gym.ts

# Start application
docker-compose up web -d
```

## Payment Integration

Currently implements dummy payment processing. To integrate with Razorpay:

1. Install Razorpay SDK: `npm install razorpay`
2. Add Razorpay credentials to `.env`
3. Update `processPayment` mutation in `subscription.ts`
4. Replace dummy order/payment IDs with actual Razorpay responses

## Next Steps

1. **Razorpay Integration** - Replace dummy payment with actual Razorpay processing
2. **Email Notifications** - Send confirmation emails after successful payments
3. **Webhook Handling** - Handle Razorpay webhooks for payment status updates
4. **Admin Dashboard** - Create superadmin interface for gym approval
5. **Subscription Management** - Add subscription renewal and cancellation features

## Files Modified/Created

### New Files
- `src/server/services/platform/index.ts`
- `src/server/services/platform/planService.ts`
- `src/server/services/platform/subscriptionService.ts`
- `src/server/api/routers/platform/index.ts`
- `src/server/api/routers/platform/plan.ts`
- `src/server/api/routers/platform/subscription.ts`
- `src/server/api/routers/gym/status.ts`
- `prisma/seed-platform-plans.ts`
- `scripts/create-test-gym.ts`

### Modified Files
- `src/app/(main)/gym/pending/page.tsx` - Complete rewrite with tRPC integration
- `src/server/api/routers/gym/index.ts` - Added status router
- `src/server/api/root.ts` - Added platform router

The implementation follows the existing project patterns and integrates seamlessly with the current architecture while providing a solid foundation for platform subscription management.