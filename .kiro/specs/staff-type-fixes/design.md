# Design Document

## Overview

This design addresses the TypeScript compilation errors in the staff management system by standardizing type definitions, fixing import paths, and aligning the StaffMember interface with the actual API response structure. The solution focuses on creating a single source of truth for staff-related types and ensuring consistent usage across all components.

## Architecture

### Type Definition Strategy

The current issue stems from having multiple, inconsistent type definitions and import paths. The solution involves:

1. **Centralized Type Definition**: Use the existing `types.ts` file in the comprehensive gym management module as the single source of truth
2. **Consistent Import Paths**: Update all components to import from the same location
3. **API Response Alignment**: Modify the StaffMember interface to match the actual API response structure

### Component Structure

```
src/components/admin/management/
├── gym/comprehensive/
│   ├── types.ts (Single source of truth for StaffMember)
│   └── index.ts (Re-export types)
└── staff/
    ├── StaffTable.tsx (Import from comprehensive)
    ├── StaffFilters.tsx (Import from comprehensive)
    ├── StaffProfileDrawer.tsx (Import from comprehensive)
    └── StaffStats.tsx (Import from comprehensive)
```

## Components and Interfaces

### Updated StaffMember Interface

Based on the API response structure analysis, the StaffMember interface needs to be updated to match the actual data structure:

```typescript
export interface StaffMember {
  id: string;
  gymId: string;
  role: GymRole;
  roleDefinition?: string; // Optional since it can be undefined
  status: "active" | "inactive" | "pending" | "suspended";
  
  // User relationship (nested object from API)
  user: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
  
  // Additional staff properties
  department?: string;
  startDate?: string;
  salary?: number;
  avatar?: string;
  certifications?: string[];
  workingHours?: string;
  lastActive?: Date;
  joinedAt?: Date;
  payRate?: number;
  commission?: number;
  locations?: string[];
  twoFactorEnabled?: boolean;
  permissions?: string[];
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}
```

### Import Path Standardization

All staff components will import the StaffMember type from:
```typescript
import { StaffMember } from '../gym/comprehensive/types';
```

## Data Models

### API Response Mapping

The current API response structure includes:
- `user` object with nested properties
- `roleDefinition` as an optional field
- Standard timestamps and IDs

The StaffMember interface will be updated to match this structure exactly, eliminating the need for type casting.

## Error Handling

### Type Safety Improvements

1. **Optional Property Access**: Add proper null/undefined checks for optional properties
2. **Type Guards**: Implement type guards where necessary for runtime type checking
3. **Default Values**: Provide sensible defaults for optional properties

### Compilation Error Resolution

1. **Duplicate Imports**: Remove duplicate import statements
2. **Missing Types**: Add missing type definitions (Staff vs StaffMember)
3. **Type Mismatches**: Align interface properties with actual usage

## Testing Strategy

### Type Checking

1. **Compilation Tests**: Ensure `npx tsc --noEmit` passes without errors
2. **Import Resolution**: Verify all imports resolve correctly
3. **Type Inference**: Confirm TypeScript can properly infer types throughout the component tree

### Component Testing

1. **Props Validation**: Ensure all component props match the updated interfaces
2. **Data Flow**: Verify data flows correctly from API to components
3. **Optional Property Handling**: Test components handle optional/undefined properties gracefully