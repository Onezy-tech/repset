# Centralized Pricing Data Structure

This module provides a centralized, normalized data structure for all pricing-related information in the application. It ensures consistency between different pricing components and provides utilities for data validation and manipulation.

## Overview

The pricing module consists of:

- **Types**: TypeScript interfaces for type safety
- **Data**: Centralized plan data, comparison features, and FAQ items
- **Validation**: Functions to validate data integrity and consistency
- **Utils**: Helper functions for price calculations and data manipulation

## Usage

### Basic Usage

```typescript
import { PRICING_DATA, calculatePrice, formatPrice } from '@/lib/pricing';

// Get all plans
const plans = PRICING_DATA.plans;

// Get a specific plan
const scalePlan = plans.find(plan => plan.id === 'scale');

// Calculate price for different billing cycles
const monthlyPrice = calculatePrice(scalePlan, 'monthly');
const yearlyPrice = calculatePrice(scalePlan, 'yearly');

// Format prices for display
const formattedPrice = formatPrice(monthlyPrice); // "₹1,699"
```

### Validation

```typescript
import { validatePricingData } from '@/lib/pricing';

// Validate the entire pricing data structure
const validation = validatePricingData(
  PRICING_DATA.plans,
  PRICING_DATA.comparisonFeatures,
  PRICING_DATA.faqItems
);

if (!validation.isValid) {
  console.error('Validation errors:', validation.errors);
}
```

### Utility Functions

```typescript
import { 
  getPopularPlan, 
  calculateYearlySavings, 
  filterPlans,
  formatGymLimit 
} from '@/lib/pricing';

// Get the popular plan
const popularPlan = getPopularPlan(PRICING_DATA.plans);

// Calculate yearly savings
const savings = calculateYearlySavings(popularPlan);

// Filter plans by criteria
const affordablePlans = filterPlans(PRICING_DATA.plans, {
  maxPrice: 2000,
  excludeCustom: true
});

// Format gym limits
const limit = formatGymLimit(999); // "Unlimited"
```

## Data Structure

### PricingPlan Interface

```typescript
interface PricingPlan {
  id: string;                    // Unique identifier
  name: string;                  // Plan name
  tagline: string;              // Marketing tagline
  description: string;          // Brief description
  monthlyPrice: number | null;  // Monthly price (null for custom)
  yearlyPrice: number | null;   // Yearly price (null for custom)
  tier: number;                 // Plan tier (1-4)
  gymLimit: number;             // Max gym locations (999 = unlimited)
  trialDays: number;            // Free trial days
  popular: boolean;             // Is this the popular plan?
  recommended: boolean;         // Is this recommended?
  isCustom: boolean;            // Is this a custom pricing plan?
  features: PlanFeatureCategory[]; // Feature categories
  limitations: string[];        // Plan limitations
  icon: string;                 // Icon name for lucide-react
  gradient: string;             // CSS gradient classes
  borderColor: string;          // CSS border color classes
  buttonStyle: string;          // CSS button style classes
  comparisonFeatures: Record<string, boolean | string | number>; // Comparison data
}
```

### Available Plans

1. **Launch** (Tier 1) - ₹799/month
   - 1 gym location
   - 7-day trial
   - Basic features

2. **Scale** (Tier 2) - ₹1,699/month
   - 3 gym locations
   - 14-day trial
   - Advanced features
   - **Most Popular**

3. **Dominate** (Tier 3) - ₹3,499/month
   - 5 gym locations
   - 30-day trial
   - Premium features

4. **Enterprise** (Tier 4) - Custom pricing
   - Unlimited locations
   - Custom demo
   - Fully customized solution

## Feature Consistency

The module ensures feature consistency between:
- Plan feature lists (displayed in plan cards)
- Comparison table features
- Feature availability across different plans

## Validation Features

- Plan data structure validation
- Price consistency checks
- Feature mapping validation
- FAQ content validation
- Cross-component consistency checks

## Integration with Components

This centralized data structure is designed to be used by:

1. **PricingPlans** component - Main plan cards
2. **PlanComparator** component - Feature comparison table
3. **PricingFAQ** component - Frequently asked questions
4. **PricingHeader** component - Hero section

All components should import data from this module to ensure consistency.

## Extending the Data

To add new plans or modify existing ones:

1. Update the `PRICING_PLANS` array in `data.ts`
2. Update the `COMPARISON_FEATURES` array if needed
3. Run validation to ensure data consistency
4. Update any component-specific logic if required

## Best Practices

1. Always validate data after making changes
2. Use utility functions for calculations
3. Keep feature names consistent across plans and comparison
4. Update both monthly and yearly prices when changing pricing
5. Ensure exactly one plan is marked as popular
6. Test component integration after data changes