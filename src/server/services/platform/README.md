# Payment Method Management System

This document describes the payment method management backend implementation for the Repset platform.

## Overview

The payment method management system allows users to save, manage, and use payment methods for subscriptions and payments. It integrates with Razorpay for secure payment processing and token management.

## Components

### 1. PaymentMethod Model (Prisma Schema)

The `PaymentMethod` model stores saved payment methods for users:

```prisma
model PaymentMethod {
  id                String   @id @default(cuid())
  userId            String
  user              User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  razorpayCustomerId String?
  razorpayTokenId   String?
  
  // Method Details
  methodType        PaymentMethodType
  lastFourDigits    String?
  cardNetwork       String?
  bankName          String?
  upiId             String?
  
  // Status
  isDefault         Boolean  @default(false)
  isActive          Boolean  @default(true)
  
  // Metadata
  nickname          String?
  expiryMonth       Int?
  expiryYear        Int?
  
  // Timestamps
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  lastUsedAt        DateTime?
}
```

### 2. PaymentMethodService

The service class handles all payment method operations:

#### Key Methods:

- `createPaymentMethod(input)` - Create a new payment method
- `getPaymentMethods(userId)` - Get all payment methods for a user
- `getPaymentMethod(id, userId)` - Get a specific payment method
- `updatePaymentMethod(id, userId, updates)` - Update payment method details
- `deletePaymentMethod(id, userId)` - Soft delete a payment method
- `setDefaultPaymentMethod(id, userId)` - Set a payment method as default
- `getDefaultPaymentMethod(userId)` - Get the default payment method
- `validateOwnership(id, userId)` - Validate payment method ownership

#### Features:

- **Razorpay Integration**: Automatically creates Razorpay customers and manages tokens
- **Default Management**: Ensures only one default payment method per user
- **Soft Deletion**: Payment methods are deactivated, not permanently deleted
- **Validation**: Comprehensive input validation and ownership checks
- **Error Handling**: Proper error handling with meaningful messages

### 3. Payment Method Router (tRPC)

The tRPC router provides type-safe API endpoints:

#### Available Endpoints:

- `platform.paymentMethod.create` - Create payment method
- `platform.paymentMethod.getAll` - Get all payment methods
- `platform.paymentMethod.getById` - Get payment method by ID
- `platform.paymentMethod.update` - Update payment method
- `platform.paymentMethod.delete` - Delete payment method
- `platform.paymentMethod.setDefault` - Set default payment method
- `platform.paymentMethod.getDefault` - Get default payment method
- `platform.paymentMethod.createRazorpayCustomer` - Create Razorpay customer
- `platform.paymentMethod.validateOwnership` - Validate ownership
- `platform.paymentMethod.getStats` - Get payment method statistics

## Usage Examples

### Frontend Usage (with tRPC)

```typescript
import { api } from "~/utils/api";

// Get all payment methods
const { data: paymentMethods } = api.platform.paymentMethod.getAll.useQuery();

// Create a new payment method
const createPaymentMethod = api.platform.paymentMethod.create.useMutation();

await createPaymentMethod.mutateAsync({
  methodType: 'CARD',
  lastFourDigits: '1234',
  cardNetwork: 'Visa',
  nickname: 'My Primary Card',
  isDefault: true
});

// Set a payment method as default
const setDefault = api.platform.paymentMethod.setDefault.useMutation();
await setDefault.mutateAsync({ id: 'pm_123' });

// Delete a payment method
const deletePaymentMethod = api.platform.paymentMethod.delete.useMutation();
await deletePaymentMethod.mutateAsync({ id: 'pm_123' });
```

### Backend Usage (Direct Service)

```typescript
import { PaymentMethodService } from './paymentMethodService';
import { RazorpayService } from '../../../lib/services/razorpay';

const paymentMethodService = new PaymentMethodService(
  prisma,
  new RazorpayService()
);

// Create payment method
const paymentMethod = await paymentMethodService.createPaymentMethod({
  userId: 'user_123',
  methodType: PaymentMethodType.CARD,
  lastFourDigits: '1234',
  cardNetwork: 'Visa',
  nickname: 'My Card',
  isDefault: true
});

// Get user's payment methods
const paymentMethods = await paymentMethodService.getPaymentMethods('user_123');

// Update payment method
const updated = await paymentMethodService.updatePaymentMethod(
  'pm_123',
  'user_123',
  { nickname: 'Updated Card Name' }
);
```

## Payment Method Types

The system supports four types of payment methods:

1. **CARD** - Credit/Debit cards
   - Requires: `lastFourDigits`, `cardNetwork`
   - Optional: `expiryMonth`, `expiryYear`

2. **UPI** - Unified Payments Interface
   - Requires: `upiId`

3. **NETBANKING** - Net Banking
   - Requires: `bankName`

4. **WALLET** - Digital wallets
   - Optional: Additional metadata

## Security Features

- **Ownership Validation**: All operations validate that users can only access their own payment methods
- **Soft Deletion**: Payment methods are deactivated rather than permanently deleted
- **Razorpay Integration**: Secure token management through Razorpay
- **Input Validation**: Comprehensive validation of all inputs
- **Error Handling**: Proper error handling with meaningful messages

## Database Migration

To apply the payment method model to your database:

```bash
npx prisma migrate dev --name add-payment-method-model
```

## Testing

The service includes comprehensive unit tests:

```bash
npm test -- src/server/services/platform/__tests__/paymentMethodService.test.ts
```

Test coverage includes:
- Payment method creation with Razorpay integration
- CRUD operations
- Default payment method management
- Error handling scenarios
- Ownership validation

## Integration with Existing Payment Flow

The payment method management system integrates with the existing payment processing:

1. **Payment Creation**: Use saved payment methods for creating payments
2. **Subscription Management**: Link payment methods to subscriptions
3. **Razorpay Integration**: Seamless integration with existing Razorpay service
4. **User Experience**: Improved checkout experience with saved payment methods

## Requirements Fulfilled

This implementation fulfills the following requirements from the spec:

- **2.1**: Users can view saved payment methods
- **2.2**: Users can add new payment methods with Razorpay integration
- **2.3**: Users can select saved payment methods for payments
- **2.4**: Users can delete payment methods with proper cleanup

The system provides a robust foundation for payment method management with proper error handling, security, and integration with the existing Razorpay infrastructure.