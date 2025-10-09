/**
 * Demonstration script for Razorpay API parameter validation
 * This shows how the validator prevents invalid API calls
 */

import { RazorpayApiValidator } from './razorpay-api-validator';

// Demo 1: listCustomers with invalid count parameter
console.log('Demo 1: listCustomers with invalid count parameter');
const listCustomersResult = RazorpayApiValidator.validateListCustomersParams({ count: 1000, skip: 0 });
// Demo 1.5: listCustomers with negative skip parameter
const listCustomersSkipResult = RazorpayApiValidator.validateListCustomersParams({ count: 50, skip: -10 });
// Demo 2: createCustomer with invalid email
const createCustomerResult = RazorpayApiValidator.validateCreateCustomerParams({
    name: 'John Doe',
    email: 'invalid-email',
    contact: '9876543210'
});
// Demo 3: listPayments with valid parameters
const listPaymentsResult = RazorpayApiValidator.validateListPaymentsParams({ count: 50, skip: 10 });
// Demo 4: Generic validation with limits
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
// Demo 5: createOrder with invalid parameters
const createOrderResult = RazorpayApiValidator.validateCreateOrderParams({
    amount: -500,
    currency: '',
    receipt: 'order_123'
});
// Demo 6: createSubscription with invalid parameters
const createSubscriptionResult = RazorpayApiValidator.validateCreateSubscriptionParams({
    plan_id: '',
    customer_notify: 'true' as any,
    quantity: -1,
    total_count: 0
});
// Demo 7: createPlan with invalid parameters
const createPlanResult = RazorpayApiValidator.validateCreatePlanParams({
    period: 'invalid',
    interval: -1,
    item: {
        name: '',
        amount: -100,
        currency: ''
    }
});
