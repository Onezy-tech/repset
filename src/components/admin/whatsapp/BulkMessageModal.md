# BulkMessageModal Component

A React component for sending WhatsApp messages to multiple gym members simultaneously.

## Features

- **Member Selection Display**: Shows selected members with phone number status
- **Message Composition**: Text area with validation and character count
- **Progress Tracking**: Real-time progress during bulk sending operations
- **Detailed Results**: Individual success/failure status for each member
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **WhatsApp Connection Validation**: Checks connection status before allowing sends

## Props

```typescript
interface BulkMessageModalProps {
    isOpen: boolean;                    // Controls modal visibility
    onClose: () => void;               // Callback when modal is closed
    gymId: string;                     // Gym identifier for API calls
    selectedMembers: Array<{           // Array of selected members
        id: string;                    // Member ID
        name: string;                  // Member display name
        phone?: string;                // Optional phone number
    }>;
}
```

## Usage

```tsx
import { BulkMessageModal } from '@/components/admin/whatsapp';

function MembersPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMembers, setSelectedMembers] = useState([]);

    return (
        <>
            <button onClick={() => setIsModalOpen(true)}>
                Send Bulk Message
            </button>
            
            <BulkMessageModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                gymId="your-gym-id"
                selectedMembers={selectedMembers}
            />
        </>
    );
}
```

## Requirements Fulfilled

### Bulk Message Sending (Requirements 5.1-5.8)
- ✅ 5.1: Bulk message option on members page
- ✅ 5.2: Multiple member selection support
- ✅ 5.3: Bulk message composition modal
- ✅ 5.4: Phone number format conversion (handled by API)
- ✅ 5.5: Bulk API integration with admin credentials
- ✅ 5.6: Success notification with message count
- ✅ 5.7: Partial success handling with failure details
- ✅ 5.8: WhatsApp connection validation before sending

### Phone Number Handling (Requirements 6.1-6.9)
- ✅ 6.1-6.9: Phone number format handling (delegated to API layer)

### Error Handling (Requirements 8.1-8.7)
- ✅ 8.1: User-friendly error messages
- ✅ 8.2: Authentication failure handling
- ✅ 8.3: Connection status validation
- ✅ 8.4: Network error retry options
- ✅ 8.5: Rate limit handling
- ✅ 8.6: Partial failure detailed feedback
- ✅ 8.7: Invalid phone number handling

### UI Integration (Requirements 10.5-10.6)
- ✅ 10.5: Consistent UI component usage
- ✅ 10.6: Error handling and notification integration

## Component Structure

### Main Sections

1. **Connection Status Warning**: Displays if WhatsApp is not connected
2. **Members Summary**: Shows selected member count and phone number status
3. **Message Form**: Text area with validation and character count
4. **Progress Tracking**: Shows sending progress during bulk operations
5. **Results Display**: Detailed success/failure results for each member

### State Management

- `formData`: Message content and validation
- `errors`: Form validation errors
- `isSubmitting`: Sending state management
- `sendingProgress`: Progress tracking during bulk send
- `results`: Individual member send results
- `showResults`: Controls results view display

### API Integration

Uses tRPC procedures:
- `api.admin.whatsapp.isReady.useQuery`: Check WhatsApp connection status
- `api.admin.whatsapp.sendBulkMessage.useMutation`: Send bulk messages

## Validation Rules

### Message Validation
- **Required**: Message cannot be empty
- **Length**: Maximum 1000 characters
- **Trimming**: Whitespace is trimmed before sending

### Member Validation
- **Selection**: At least one member must be selected
- **Phone Numbers**: Members without phone numbers are skipped with warning
- **Connection**: WhatsApp must be connected before sending

## Error Handling

### Connection Errors
- WhatsApp not connected: Shows setup instructions
- Authentication failures: Prompts credential regeneration
- Network errors: Provides retry options

### Validation Errors
- Empty message: Inline form validation
- No phone numbers: Disables send button with explanation
- Rate limits: User-friendly delay messages

### Bulk Send Errors
- Partial failures: Shows detailed results for each member
- Complete failures: Error message with retry option
- Individual member errors: Listed in results with specific reasons

## Accessibility

- **Keyboard Navigation**: Full keyboard support
- **Screen Readers**: Proper ARIA labels and descriptions
- **Focus Management**: Logical tab order and focus trapping
- **Error Announcements**: Validation errors are announced

## Performance Considerations

- **Lazy Loading**: Modal content only renders when open
- **Debounced Validation**: Form validation is optimized
- **Progress Updates**: Real-time progress without blocking UI
- **Memory Management**: Proper cleanup on unmount

## Testing

Comprehensive test suite covers:
- Component rendering and props
- Form validation and submission
- API integration and error handling
- Progress tracking and results display
- Accessibility and keyboard navigation

Run tests:
```bash
npm test src/components/admin/whatsapp/__tests__/BulkMessageModal.test.tsx
```

## Dependencies

- React hooks (useState, useEffect)
- tRPC for API calls
- UI components (Dialog, Button, Textarea, Progress, ScrollArea)
- Lucide React icons
- Sonner for toast notifications

## Browser Support

- Modern browsers with ES2020+ support
- Mobile responsive design
- Touch-friendly interface