# Unified Loader Migration Guide

## What was done:

1. **Created UnifiedLoader** (`src/components/ui/UnifiedLoader.tsx`)
   - Fullscreen variant (replaces original Loader)
   - Inline variant (replaces InlineLoader) 
   - Small variant (replaces simple spinners)
   - Overlay variant (replaces loading overlays)
   - All variants use the logo and consistent styling

2. **Updated existing loaders to use UnifiedLoader:**
   - `src/components/ui/Loader.tsx` - now uses UnifiedLoader fullscreen
   - `src/components/ui/InlineLoader.tsx` - now uses UnifiedLoader inline
   - `src/components/member/profile/ui/LoadingSpinner.tsx` - uses SmallLoader
   - `src/components/member/profile/ui/LoadingOverlay.tsx` - uses OverlayLoader
   - `src/components/ui/loading-states.tsx` - updated LoadingSpinner to use consistent styling

## Components still needing updates:

### High Priority (commonly used):
- Components using `Loader2` from lucide-react with `animate-spin`
- Components with custom spinner implementations
- Loading overlays and modal spinners

### Replace Pattern:
```tsx
// OLD:
<Loader2 className="mr-2 h-4 w-4 animate-spin" />

// NEW:
import { SmallLoader } from '@/components/ui/UnifiedLoader';
<SmallLoader size="xs" showText={false} duration={0} className="mr-2" />
```

### For loading overlays:
```tsx
// OLD:
<div className="fixed inset-0 bg-black/50 flex items-center justify-center">
  <Loader2 className="animate-spin" />
</div>

// NEW:
import { OverlayLoader } from '@/components/ui/UnifiedLoader';
<OverlayLoader customText="Loading..." duration={0} />
```

## Benefits:
- Consistent branding across all loading states
- All loaders now display the company logo
- Consistent styling and animations
- Better UX with branded loading experience
- Centralized loader management

## Files already updated:
- ✅ src/components/ui/Loader.tsx
- ✅ src/components/ui/InlineLoader.tsx  
- ✅ src/components/ui/UnifiedLoader.tsx
- ✅ src/components/member/profile/ui/LoadingSpinner.tsx
- ✅ src/components/member/profile/ui/LoadingOverlay.tsx
- ✅ src/components/ui/loading-states.tsx
- ✅ src/components/simple-support/TicketCreateForm.tsx

## TODO - Files to update (found via grep):
- src/app/[gymId]/admin/support/[ticketId]/page.tsx
- src/components/common/TimeoutRecovery.tsx
- src/components/admin/EdgeCaseRecoveryDashboard.tsx
- src/app/(main)/invitations/accept/[id]/page.tsx
- And ~100+ more files with Loader2 usage...

Run this to find all Loader2 usage:
```bash
grep -r "Loader2" src/ --include="*.tsx" --include="*.ts"
grep -r "animate-spin" src/ --include="*.tsx" --include="*.ts"
```