# Design Document

## Overview

This design outlines the integration of the new dark-themed UI components from `temp-profile-comp` with the existing ProfilePage logic and functionality. The approach preserves all current business logic, API integrations, and data handling while implementing the modern visual design.

## Architecture

### Component Integration Strategy

The design follows a **UI Layer Replacement** approach where:
- **Preserve**: All existing logic, state management, API calls, and data transformations
- **Replace**: Visual components and styling with new dark theme design
- **Maintain**: Current component structure and organization patterns

### Key Design Principles

1. **Logic Preservation**: All existing hooks, state management, and business logic remain unchanged
2. **Visual Enhancement**: Implement dark gradient theme with modern styling patterns
3. **Component Mapping**: Map existing sections to new UI components while maintaining functionality
4. **Responsive Design**: Ensure new UI works across all device sizes
5. **Accessibility**: Maintain existing accessibility standards with new visual elements

## Components and Interfaces

### Main Profile Page Structure

```
ProfilePage (existing logic + new layout)
├── Background: Dark gradient (from-gray-900 via-gray-900 to-gray-950)
├── ProfileHeader (new component with existing stats integration)
├── Main Content Grid (lg:grid-cols-3)
│   ├── Left Column (lg:col-span-2)
│   │   ├── PersonalInformationSection (updated styling)
│   │   ├── HealthFitnessSection (updated styling)
│   │   └── LifestyleScheduleSection (updated styling)
│   └── Right Column
│       ├── ProfileSidebar (updated styling)
│       ├── GoalsMotivationSection (updated styling)
│       └── NotificationSection (updated styling)
```

### Component Mapping

| Current Component | New UI Component | Integration Approach |
|------------------|------------------|---------------------|
| ProfileSidebar | ProfileHeader + Stats Cards | Merge sidebar data into header layout |
| PersonalInformationSection | PersonalInfo | Apply new styling to existing form logic |
| HealthFitnessSection | FitnessProfile | Map existing health/fitness fields to new layout |
| LifestyleScheduleSection | Integrated into FitnessProfile | Combine lifestyle data with fitness section |
| GoalsMotivationSection | Part of FitnessProfile goals | Integrate goals into fitness component |
| NotificationSection | New NotificationSettings | Apply new styling to existing notification logic |
| ProfileActionBar | Integrated into ProfileHeader | Move edit/save actions to header |

### Styling System

#### Color Palette
- **Primary Background**: `bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950`
- **Card Backgrounds**: `bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg`
- **Borders**: `border-gray-700/50`
- **Accent Color**: Red (`red-500`, `red-600`)
- **Text Colors**: 
  - Primary: `text-white`
  - Secondary: `text-gray-300`
  - Muted: `text-gray-400`

#### Component Styling Patterns
- **Cards**: Rounded corners (`rounded-xl`, `rounded-2xl`), backdrop blur, gradient backgrounds
- **Inputs**: Dark backgrounds (`bg-gray-700/50`), red focus borders (`focus:border-red-500`)
- **Buttons**: Hover scale effects (`hover:scale-105`), transition animations
- **Icons**: Remix Icons with color coding and hover effects

## Data Models

### Profile Data Integration

The existing Profile interface and data transformation utilities remain unchanged:
- `transformApiDataToFormData()` - Keep existing logic
- `transformFormDataToApiData()` - Keep existing logic
- `getProfileCompletionStatus()` - Keep existing logic
- All existing TypeScript interfaces and types preserved

### New UI State Management

Additional state for new UI features:
```typescript
interface UIState {
  showShareModal: boolean;
  activeSection: string;
  headerEditMode: boolean;
}
```

## Error Handling

### Validation Integration
- Maintain existing validation logic from `profile-completion.ts`
- Apply new visual styling to error states and validation messages
- Use new color scheme for error indicators (red variants)
- Preserve existing toast notifications with updated styling

### Error State Styling
- **Error Messages**: Red text with dark background containers
- **Validation Indicators**: Red borders and background highlights
- **Loading States**: Dark theme spinners and skeleton loaders
- **Empty States**: Consistent with dark theme palette

## Testing Strategy

### Component Testing Approach
1. **Visual Regression Testing**: Ensure new UI renders correctly across devices
2. **Functionality Testing**: Verify all existing features work with new UI
3. **Integration Testing**: Test API calls and data flow with new components
4. **Accessibility Testing**: Ensure new UI maintains accessibility standards

### Test Coverage Areas
- Profile data loading and display
- Edit mode functionality
- Form validation and submission
- Profile completion status
- Responsive layout behavior
- Keyboard navigation
- Screen reader compatibility

### Testing Tools
- **Unit Tests**: Jest + React Testing Library for component logic
- **Visual Tests**: Storybook for component variations
- **E2E Tests**: Playwright for full user workflows
- **Accessibility Tests**: axe-core for accessibility compliance

## Implementation Phases

### Phase 1: Core Layout Migration
- Update main ProfilePage layout structure
- Implement new background and container styling
- Create new ProfileHeader component with existing data integration

### Phase 2: Section Component Updates
- Update PersonalInformationSection with new styling
- Migrate HealthFitnessSection to FitnessProfile design
- Integrate LifestyleScheduleSection data into fitness component

### Phase 3: Advanced Features
- Implement ShareProfileModal functionality
- Add new interactive elements and animations
- Integrate remaining sections with new styling

### Phase 4: Polish and Optimization
- Fine-tune responsive behavior
- Optimize animations and transitions
- Conduct thorough testing and bug fixes

## Migration Strategy

### Backward Compatibility
- Maintain all existing API endpoints and data structures
- Preserve existing URL routing and navigation
- Keep all existing utility functions and helpers
- Ensure existing tests continue to pass

### Rollout Plan
- **Development**: Implement in feature branch with comprehensive testing
- **Staging**: Deploy for internal testing and feedback
- **Production**: Gradual rollout with monitoring for issues
- **Fallback**: Ability to revert to previous UI if critical issues arise