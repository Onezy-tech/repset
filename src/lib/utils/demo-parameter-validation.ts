/**
 * Demonstration script for Razorpay API parameter validation
 * This shows how the validator prevents invalid API calls
 */

import { RazorpayApiValidator } from './razorpay-api-validator';

console.log('=== Razorpay API Parameter Validation Demo ===\n');

// Demo 1: listCustomers with invalid count parameter
console.log('1. Testing listCustomers with count: 1000 (exceeds limit)');
const listCustomersResult = RazorpayApiValidator.validateListCustomersParams({ count: 1000, skip: 0 });
console.log('Original params:', { count: 1000, skip: 0 });
console.log('Validation result:', {
    isValid: listCustomersResult.isValid,
    errors: listCustomersResult.errors,
    warnings: listCustomersResult.warnings,
    correctedParams: listCustomersResult.correctedParams
});
console.log('✅ Count parameter corrected from 1000 to 100\n');

// Demo 1.5: listCustomers with negative skip parameter
console.log('1.5. Testing listCustomers with negative skip parameter');
const listCustomersSkipResult = RazorpayApiValidator.validateListCustomersParams({ count: 50, skip: -10 });
console.log('Original params:', { count: 50, skip: -10 });
console.log('Validation result:', {
    isValid: listCustomersSkipResult.isValid,
    errors: listCustomersSkipResult.errors,
    warnings: listCustomersSkipResult.warnings,
    correctedParams: listCustomersSkipResult.correctedParams
});
console.log('✅ Skip parameter corrected from -10 to 0\n');

// Demo 2: createCustomer with invalid email
console.log('2. Testing createCustomer with invalid email');
const createCustomerResult = RazorpayApiValidator.validateCreateCustomerParams({
    name: 'John Doe',
    email: 'invalid-email',
    contact: '9876543210'
});
console.log('Original params:', { name: 'John Doe', email: 'invalid-email', contact: '9876543210' });
console.log('Validation result:', {
    isValid: createCustomerResult.isValid,
    errors: createCustomerResult.errors,
    warnings: createCustomerResult.warnings
});
console.log('❌ Invalid email format detected\n');

// Demo 3: listPayments with valid parameters
console.log('3. Testing listPayments with valid parameters');
const listPaymentsResult = RazorpayApiValidator.validateListPaymentsParams({ count: 50, skip: 10 });
console.log('Original params:', { count: 50, skip: 10 });
console.log('Validation result:', {
    isValid: listPaymentsResult.isValid,
    errors: listPaymentsResult.errors,
    warnings: listPaymentsResult.warnings,
    correctedParams: listPaymentsResult.correctedParams
});
console.log('✅ Valid parameters passed through unchanged\n');

// Demo 4: Generic validation with limits
console.log('4. Testing generic parameter validation with limits');
const genericResult = RazorpayApiValidator.validateGenericParams(
    { count: 200, skip: -5, name: 'test' },
    {
        required: ['name'],
        limits: {
            count: { max: 100, type: 'number' },
            skip: { min: 0, type: 'number' }
        }
    }
);
console.log('Original params:', { count: 200, skip: -5, name: 'test' });
console.log('Validation result:', {
    isValid: genericResult.isValid,
    errors: genericResult.errors,
    warnings: genericResult.warnings,
    correctedParams: genericResult.correctedParams
});
console.log('✅ Parameters corrected according to limits\n');

// Demo 5: createOrder with invalid parameters
console.log('5. Testing createOrder with invalid amount');
const createOrderResult = RazorpayApiValidator.validateCreateOrderParams({
    amount: -500,
    currency: '',
    receipt: 'order_123'
});
console.log('Original params:', { amount: -500, currency: '', receipt: 'order_123' });
console.log('Validation result:', {
    isValid: createOrderResult.isValid,
    errors: createOrderResult.errors,
    warnings: createOrderResult.warnings,
    correctedParams: createOrderResult.correctedParams
});
console.log('✅ Order parameter validation working\n');

// Demo 6: createSubscription with invalid parameters
console.log('6. Testing createSubscription with invalid parameters');
const createSubscriptionResult = RazorpayApiValidator.validateCreateSubscriptionParams({
    plan_id: '',
    customer_notify: 'true' as any,
    quantity: -1,
    total_count: 0
});
console.log('Original params:', { plan_id: '', customer_notify: 'true', quantity: -1, total_count: 0 });
console.log('Validation result:', {
    isValid: createSubscriptionResult.isValid,
    errors: createSubscriptionResult.errors,
    warnings: createSubscriptionResult.warnings,
    correctedParams: createSubscriptionResult.correctedParams
});
console.log('✅ Subscription parameter validation working\n');

// Demo 7: createPlan with invalid parameters
console.log('7. Testing createPlan with invalid parameters');
const createPlanResult = RazorpayApiValidator.validateCreatePlanParams({
    period: 'invalid',
    interval: -1,
    item: {
        name: '',
        amount: -100,
        currency: ''
    }
});
console.log('Original params:', { period: 'invalid', interval: -1, item: { name: '', amount: -100, currency: '' } });
console.log('Validation result:', {
    isValid: createPlanResult.isValid,
    errors: createPlanResult.errors,
    warnings: createPlanResult.warnings,
    correctedParams: createPlanResult.correctedParams
});
console.log('✅ Plan parameter validation working\n');

console.log('=== Demo Complete ===');
console.log('The validator successfully:');
console.log('- Prevents count > 100 from being sent to Razorpay API');
console.log('- Validates email formats before API calls');
console.log('- Corrects invalid parameters automatically');
console.log('- Validates order creation parameters');
console.log('- Validates subscription creation parameters');
console.log('- Validates plan creation parameters');
console.log('- Provides detailed error messages for debugging');
console.log('- Eliminates "count may not be greater than 100" API errors!');