# Subscription Renewal & Payment - Quick Guide

## 🎯 Overview

This guide explains how to use the subscription renewal and payment collection features in the gym management system.

## 📋 Prerequisites

- Member must have an EXPIRED subscription to renew
- Admin must have access to the gym's member management

## 🔄 How to Renew a Subscription

### Step 1: Open Subscription Management
1. Navigate to Members page
2. Find the member with expired subscription
3. Click on the member card or row
4. Click "Manage Subscription" button

### Step 2: Initiate Renewal
1. In the Subscription Management Modal, you'll see the expired subscription
2. Click the "Renew" button in the sidebar
   - **Note**: This button only appears for EXPIRED subscriptions
   - It's hidden for ACTIVE or INACTIVE subscriptions

### Step 3: Select Plan
1. Review the previous plan details (shown at top)
2. Select a plan from the dropdown:
   - You can choose the same plan
   - Or select a different plan
3. Review the renewal preview:
   - Shows plan name and duration
   - Shows full amount to pay
   - Shows status will be INACTIVE → ACTIVE after payment

### Step 4: Confirm Renewal
1. Optionally add a reason for the renewal
2. Click "Renew Subscription" button
3. System creates new subscription with INACTIVE status
4. Automatically switches to payment collection mode

## 💰 How to Collect Payment

### Automatic Flow (After Renewal)
After clicking "Renew Subscription", the system automatically:
1. Creates the new subscription
2. Switches to payment mode
3. Pre-fills the payment amount with the plan price
4. Shows subscription details

### Manual Flow (For Existing INACTIVE Subscriptions)
1. Open Subscription Management Modal
2. Select the INACTIVE subscription
3. Click "Collect Payment" button in sidebar
   - **Note**: Only visible for INACTIVE subscriptions with outstanding amounts

### Payment Form Fields

#### Required Fields
- **Payment Amount**: Pre-filled with outstanding amount (can be adjusted)
- **Payment Method**: Select from dropdown
  - Cash
  - UPI
  - Card
  - Bank Transfer
  - Cheque
  - Online
  - Other

#### Optional Fields
- **Discount**: Click "Add Discount" to apply
  - Type: Percentage or Fixed Amount
  - Value: Enter discount value
  - Reason: Explain why discount is given
- **Notes**: Add any additional information
- **Receipt Number**: Auto-generated if left empty

### Recording the Payment
1. Fill in all required fields
2. Adjust payment amount if needed (for partial payment)
3. Click "Record Payment" button
4. System records the payment
5. If outstanding reaches ₹0, subscription becomes ACTIVE
6. UI updates immediately

## 📊 Understanding Subscription Status

### ACTIVE
- Subscription is currently active
- Member has full access
- Can extend or change status
- **Cannot renew** (must wait for expiration)

### INACTIVE
- Subscription created but not fully paid
- Member has limited or no access
- Can collect payment
- **Cannot renew** (must complete payment first)

### EXPIRED
- Subscription period has ended
- Member has no access
- **Can renew** with same or different plan
- Can also extend (to reactivate)

### CANCELLED
- Subscription permanently cancelled
- No actions available
- Cannot be reactivated

## 💡 Important Business Rules

### Renewal Rules
1. ✅ Only EXPIRED subscriptions can be renewed
2. ❌ ACTIVE subscriptions cannot be renewed
3. ❌ INACTIVE subscriptions cannot be renewed
4. ✅ Full payment required for renewal
5. ✅ Previous payments NOT deducted from new subscription
6. ✅ Can choose same or different plan

### Payment Rules
1. ✅ Can record partial payments
2. ✅ Can record full payments
3. ✅ Subscription becomes ACTIVE when outstanding = ₹0
4. ✅ Can apply discounts
5. ✅ All payments are audited

### Financial Calculations
- **Plan Price**: Original price of the plan
- **Total Paid**: Sum of all CAPTURED payments
- **Outstanding**: Plan Price - Total Paid (minimum ₹0)
- **Total Discounts**: Sum of all discounts applied

## 🔍 Common Scenarios

### Scenario 1: Renew with Same Plan
```
1. Member's subscription expired
2. Admin clicks "Renew"
3. Selects same plan from dropdown
4. Clicks "Renew Subscription"
5. System creates new subscription (INACTIVE)
6. Admin records full payment
7. Subscription becomes ACTIVE
```

### Scenario 2: Renew with Different Plan
```
1. Member's subscription expired
2. Admin clicks "Renew"
3. Selects different plan from dropdown
4. Reviews new plan price in preview
5. Clicks "Renew Subscription"
6. System creates new subscription (INACTIVE)
7. Admin records full payment
8. Subscription becomes ACTIVE
```

### Scenario 3: Partial Payment
```
1. Member's subscription is INACTIVE
2. Admin clicks "Collect Payment"
3. Adjusts payment amount to partial amount
4. Records payment
5. Subscription remains INACTIVE
6. Outstanding amount reduced
7. Admin can collect remaining later
```

### Scenario 4: Payment with Discount
```
1. Member's subscription is INACTIVE
2. Admin clicks "Collect Payment"
3. Clicks "Add Discount"
4. Selects discount type (Percentage or Fixed)
5. Enters discount value and reason
6. Records payment
7. Discount applied to payment
8. If outstanding = ₹0, subscription becomes ACTIVE
```

## ⚠️ Troubleshooting

### "Renew" button not visible
- **Check**: Is subscription status EXPIRED?
- **Solution**: Only EXPIRED subscriptions can be renewed
- **Alternative**: If ACTIVE, wait for expiration. If INACTIVE, complete payment first.

### Cannot record payment
- **Check**: Is subscription status INACTIVE?
- **Solution**: Only INACTIVE subscriptions can receive payments
- **Alternative**: If EXPIRED, renew first. If ACTIVE, no payment needed.

### Subscription not becoming ACTIVE after payment
- **Check**: Is outstanding amount = ₹0?
- **Solution**: Record additional payments to cover full amount
- **Verify**: Check payment summary to see remaining outstanding

### Changes not appearing
- **Check**: Wait 1-2 seconds for real-time update
- **Solution**: System automatically refetches data
- **Alternative**: Close and reopen modal if issue persists

## 📝 Audit Trail

All actions are automatically logged:
- Who performed the action
- When it was performed
- What changed (old value → new value)
- Reason provided

View audit history by clicking "History" in the sidebar.

## 🎨 UI Indicators

### Status Colors
- 🟢 **Green**: ACTIVE (subscription is active)
- 🟡 **Yellow**: INACTIVE (awaiting payment)
- 🔴 **Red**: EXPIRED (subscription ended)
- ⚫ **Gray**: CANCELLED (permanently cancelled)

### Button States
- **Enabled**: Action is available
- **Disabled**: Action not available (grayed out)
- **Hidden**: Action not applicable for current status

## 📞 Support

If you encounter any issues:
1. Check this guide for common scenarios
2. Verify subscription status
3. Check audit history for recent changes
4. Contact system administrator

## 🚀 Best Practices

1. **Always provide reasons**: Helps with audit trail and accountability
2. **Verify amounts**: Double-check payment amounts before recording
3. **Use discounts wisely**: Always provide reason for discounts
4. **Check outstanding**: Verify outstanding amount before collecting payment
5. **Review preview**: Always review renewal preview before confirming
6. **Partial payments**: Use for members who can't pay full amount upfront
7. **Receipt numbers**: Use for tracking physical receipts

## ✅ Quick Checklist

### Before Renewal
- [ ] Verify subscription is EXPIRED
- [ ] Confirm member wants to renew
- [ ] Decide on same or different plan
- [ ] Check plan price

### During Renewal
- [ ] Select correct plan
- [ ] Review renewal preview
- [ ] Add reason (optional)
- [ ] Click "Renew Subscription"

### After Renewal
- [ ] Verify payment amount is correct
- [ ] Select payment method
- [ ] Apply discount if applicable
- [ ] Add notes if needed
- [ ] Click "Record Payment"
- [ ] Verify subscription is ACTIVE

## 🎯 Success Indicators

You'll know the process was successful when:
- ✅ Toast notification shows "Subscription renewed!"
- ✅ Toast notification shows "Payment recorded successfully!"
- ✅ Subscription status changes to ACTIVE
- ✅ Outstanding amount shows ₹0
- ✅ Member card updates immediately
- ✅ No error messages appear

---

**Last Updated**: January 2026
**Version**: 1.0
