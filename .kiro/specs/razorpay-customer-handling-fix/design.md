# Design Document

## Overview

This design addresses the critical Razorpay customer handling issues by implementing robust customer lookup, proper API parameter validation, and comprehensive error handling. The solution focuses on fixing the immediate API parameter issues while building a resilient customer management system.

## Architecture

### Current Issues Analysis

1. **Invalid API Parameters**: The `listCustomers` method is somehow being called with `count: 1000`, which exceeds Razorpay's limit of 100
2. **Poor Error Recovery**: When customer creation fails due to existing customers, the error handling doesn't gracefully recover
3. **Circuit Breaker Activation**: Multiple failures cause the circuit breaker to open, blocking all subsequent operations
4. **Inconsistent Customer State**: Local database and Razorpay customer records can become out of sync

### Solution Architecture

```mermaid
graph TD
    A[Customer Creation Request] --> B{Customer Exists Locally?}
    B -->|Yes| C[Return Existing Customer]
    B -->|No| D[Create Razorpay Customer]
    D --> E{Creation Success?}
    E -->|Yes| F[Store Customer Locally]
    E -->|No| G{Already Exists Error?}
    G -->|Yes| H[Enhanced Customer Search]
    G -->|No| I[Handle Other Errors]
    H --> J{Customer Found?}
    J -->|Yes| K[Link Existing Customer]
    J -->|No| L[Provide Clear Error Message]
    F --> M[Return Customer Data]
    K --> M
    C --> M
```

## Components and Interfaces

### 1. Enhanced Customer Service

**Purpose**: Centralized customer management with robust error handling

**Key Methods**:
- `createOrFindCustomer(userData)`: Main entry point for customer operations
- `findCustomerByEmail(email)`: Enhanced search with proper pagination
- `validateApiParameters(params)`: Ensures all API calls use valid parameters
- `reconcileCustomerData(razorpayCustomer, localData)`: Syncs customer data

### 2. API Parameter Validator

**Purpose**: Prevents invalid API calls to Razorpay

**Validation Rules**:
- `count` parameter: Must be ≤ 100
- `skip` parameter: Must be ≥ 0
- Required fields validation for customer creation

### 3. Customer Search Engine

**Purpose**: Efficient customer lookup with fallback strategies

**Search Strategy**:
1. **Primary Search**: Paginated search through recent customers (most likely to find matches)
2. **Extended Search**: Broader search with configurable limits
3. **Fallback Strategy**: Clear error messaging when search limits are exceeded

### 4. Error Recovery System

**Purpose**: Graceful handling of customer-related errors

**Recovery Strategies**:
- **Duplicate Customer**: Automatic search and linking
- **API Limit Exceeded**: Retry with adjusted parameters
- **Circuit Breaker Open**: Provide alternative flows

## Data Models

### Enhanced Customer Data Structure

```typescript
interface CustomerOperationResult {
  customerId: string;
  isNew: boolean;
  source: 'local' | 'razorpay' | 'created';
  metadata: {
    searchAttempts?: number;
    fallbackUsed?: boolean;
    reconciled?: boolean;
  };
}

interface CustomerSearchOptions {
  maxPages: number;
  batchSize: number;
  prioritizeRecent: boolean;
  fallbackOnLimit: boolean;
}

interface ApiParameterValidation {
  isValid: boolean;
  errors: string[];
  correctedParams: Record<string, any>;
}
```

### Customer State Management

```typescript
interface CustomerState {
  razorpayId: string | null;
  localId: string | null;
  email: string;
  syncStatus: 'synced' | 'pending' | 'conflict';
  lastSyncAt: Date | null;
}
```

## Error Handling

### Error Classification

1. **Validation Errors**: Invalid API parameters, missing required fields
2. **Conflict Errors**: Customer already exists, duplicate records
3. **Limit Errors**: API rate limits, search pagination limits
4. **System Errors**: Network issues, service unavailable

### Error Recovery Flows

```mermaid
graph TD
    A[Error Detected] --> B{Error Type}
    B -->|Validation| C[Correct Parameters & Retry]
    B -->|Conflict| D[Search & Link Existing]
    B -->|Limit| E[Adjust Parameters & Retry]
    B -->|System| F[Circuit Breaker Logic]
    
    C --> G{Retry Success?}
    D --> H{Customer Found?}
    E --> I{Adjusted Call Success?}
    F --> J{Service Available?}
    
    G -->|Yes| K[Success]
    G -->|No| L[Escalate Error]
    H -->|Yes| M[Link Customer]
    H -->|No| N[Provide Clear Message]
    I -->|Yes| K
    I -->|No| L
    J -->|Yes| O[Reset Circuit Breaker]
    J -->|No| P[Maintain Circuit Open]
```

### Specific Error Handling

1. **"Customer already exists" Error**:
   - Trigger enhanced customer search
   - If found: Link existing customer and return success
   - If not found: Provide actionable error message

2. **"Count may not be greater than 100" Error**:
   - Validate all API parameters before making calls
   - Implement parameter correction logic
   - Add comprehensive logging for debugging

3. **Circuit Breaker Open**:
   - Provide alternative customer lookup methods
   - Implement graceful degradation
   - Clear recovery instructions

## Testing Strategy

### Unit Tests

1. **API Parameter Validation**:
   - Test count limits (≤ 100)
   - Test skip parameter validation
   - Test parameter correction logic

2. **Customer Search Logic**:
   - Test pagination handling
   - Test email matching accuracy
   - Test search limit scenarios

3. **Error Recovery**:
   - Test each error type recovery
   - Test fallback mechanisms
   - Test circuit breaker integration

### Integration Tests

1. **End-to-End Customer Creation**:
   - New customer creation flow
   - Existing customer detection flow
   - Error recovery flows

2. **Razorpay API Integration**:
   - Valid API parameter usage
   - Error response handling
   - Rate limit compliance

### Error Scenario Tests

1. **Customer Already Exists**:
   - Verify automatic search and linking
   - Test search pagination limits
   - Verify error messaging

2. **API Parameter Errors**:
   - Test parameter validation
   - Test parameter correction
   - Verify no invalid calls are made

## Implementation Approach

### Phase 1: Immediate Fixes
1. Fix API parameter validation in `listCustomers`
2. Add parameter validation layer
3. Implement basic error recovery for "customer exists" scenario

### Phase 2: Enhanced Search
1. Implement robust customer search with proper pagination
2. Add search optimization strategies
3. Implement customer data reconciliation

### Phase 3: Comprehensive Error Handling
1. Implement all error recovery strategies
2. Add comprehensive logging and monitoring
3. Implement circuit breaker recovery mechanisms

### Phase 4: Testing and Validation
1. Comprehensive test coverage
2. Load testing with API limits
3. Error scenario validation