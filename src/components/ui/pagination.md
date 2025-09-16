# Pagination Component

A comprehensive, accessible pagination component that implements standard pagination controls with full keyboard navigation and screen reader support.

## Features

### Core Functionality
- ✅ Standard pagination UI with previous, next, and page number controls
- ✅ Keyboard navigation support (Arrow keys, Home, End)
- ✅ Screen reader compatibility with proper ARIA attributes
- ✅ Responsive design that works on all screen sizes
- ✅ Customizable appearance and behavior

### Accessibility Features (Requirements 7.1, 7.5)
- ✅ **ARIA Navigation**: Proper `role="navigation"` and `aria-label` attributes
- ✅ **Screen Reader Support**: Live announcements for page changes
- ✅ **Keyboard Navigation**: Full keyboard support with arrow keys, Home, and End
- ✅ **Focus Management**: Proper focus indicators and tab order
- ✅ **Current Page Indication**: `aria-current="page"` for active page
- ✅ **Descriptive Labels**: Clear aria-labels for all interactive elements

### User Experience
- ✅ **Smart Page Display**: Shows ellipsis for large page counts
- ✅ **Item Count Display**: Shows current range and total items
- ✅ **Loading States**: Supports disabled state during loading
- ✅ **Responsive Layout**: Adapts to different screen sizes
- ✅ **Visual Feedback**: Hover and focus states for all controls

## Usage

```tsx
import { Pagination } from '@/components/ui/pagination';

function ExerciseList() {
  const [currentPage, setCurrentPage] = useState(1);
  
  return (
    <Pagination
      currentPage={currentPage}
      totalPages={10}
      totalItems={80}
      itemsPerPage={8}
      onPageChange={setCurrentPage}
      onPreviousPage={() => setCurrentPage(prev => Math.max(1, prev - 1))}
      onNextPage={() => setCurrentPage(prev => Math.min(10, prev + 1))}
      disabled={false}
      showPageNumbers={true}
      showItemCount={true}
      maxVisiblePages={7}
      aria-label="Exercise pagination navigation"
    />
  );
}
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `currentPage` | `number` | ✅ | - | Current active page number |
| `totalPages` | `number` | ✅ | - | Total number of pages |
| `totalItems` | `number` | ✅ | - | Total number of items across all pages |
| `itemsPerPage` | `number` | ✅ | - | Number of items per page (8 for exercises) |
| `onPageChange` | `(page: number) => void` | ✅ | - | Callback when a specific page is selected |
| `onPreviousPage` | `() => void` | ❌ | - | Optional callback for previous button |
| `onNextPage` | `() => void` | ❌ | - | Optional callback for next button |
| `disabled` | `boolean` | ❌ | `false` | Disables all pagination controls |
| `showPageNumbers` | `boolean` | ❌ | `true` | Show individual page number buttons |
| `showItemCount` | `boolean` | ❌ | `true` | Show item count information |
| `maxVisiblePages` | `number` | ❌ | `7` | Maximum page numbers to show before ellipsis |
| `className` | `string` | ❌ | - | Additional CSS classes |
| `aria-label` | `string` | ❌ | `"Pagination Navigation"` | Accessibility label for navigation |

## Keyboard Navigation

| Key | Action |
|-----|--------|
| `←` (Left Arrow) | Go to previous page |
| `→` (Right Arrow) | Go to next page |
| `Home` | Go to first page |
| `End` | Go to last page |
| `Tab` | Navigate between pagination controls |
| `Enter`/`Space` | Activate focused button |

## Accessibility Compliance

### WCAG 2.1 AA Compliance
- ✅ **2.1.1 Keyboard**: All functionality available via keyboard
- ✅ **2.4.3 Focus Order**: Logical focus order maintained
- ✅ **2.4.6 Headings and Labels**: Descriptive labels provided
- ✅ **2.4.7 Focus Visible**: Clear focus indicators
- ✅ **3.2.2 On Input**: No unexpected context changes
- ✅ **4.1.2 Name, Role, Value**: Proper ARIA attributes

### Screen Reader Support
- Current page status announced as "Page X of Y"
- Item range announced as "showing X to Y of Z items"
- Navigation instructions provided for keyboard users
- Live region updates for page changes

## Implementation Details

### Page Number Logic
The component intelligently displays page numbers with ellipsis:
- Shows all pages if total ≤ 7 pages
- Shows first page, ellipsis, current range, ellipsis, last page for larger sets
- Always keeps the current page visible in the range

### State Management
- Integrates with URL-based state management via `useWorkoutFilters`
- Preserves filter state during pagination navigation
- Supports both controlled and uncontrolled usage patterns

### Performance Considerations
- Minimal re-renders through proper memoization
- Efficient event handling with useCallback
- Lightweight DOM structure for fast rendering

## Testing

The component includes comprehensive test coverage:
- Unit tests for all interactive behaviors
- Accessibility testing with screen readers
- Keyboard navigation testing
- Edge case handling (first/last page, disabled state)
- Integration testing with workout filter system

## Browser Support

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## Related Components

- `useWorkoutFilters` - Provides pagination state management
- `Button` - Base button component used for controls
- `WorkoutFilters` - Filter component that resets pagination
- `ExerciseGrid` - Component that displays paginated results