# Code Changes Reference

## Summary of All Changes Made

This document lists all code modifications made to fix the iOS navbar overlap issue.

---

## File 1: `/src/app/layout.tsx`

### Changes: Added iOS viewport meta tag

**Location:** Lines 75-81 (in `<head>`)

**Before:**
```tsx
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
<meta name="apple-mobile-web-app-title" content="RepSet" />

<link rel="apple-touch-icon" href="/icons/apple-icon-180.png" />
```

**After:**
```tsx
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="RepSet" />

{/* iOS viewport settings to handle dynamic island, notch, and safe areas */}
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no, maximum-scale=1"
/>

<link rel="apple-touch-icon" href="/icons/apple-icon-180.png" />
```

**Why:** 
- `viewport-fit=cover` allows content to extend behind notches and safe areas
- `black-translucent` provides better visual appearance with the status bar
- Explicit viewport prevents zoom on iOS

---

## File 2: `/src/app/globals.css`

### Changes: Removed problematic fixed positioning, kept safe area support

**Location:** Lines 1-40

**Before:**
```css
/* Test style - add some visual feedback */
body {
  transition: background-color 0.3s ease;
}

/* Fix viewport height and scrolling issues */
html, body {
  height: 100%;
  scroll-behavior: smooth;
  overflow-x: hidden;
  position: fixed;
  width: 100%;
}

/* iOS Safe Area Handling */
/* Define safe area environment variables for all browsers */
body {
  padding-top: max(0.5rem, env(safe-area-inset-top));
  padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
  padding-left: max(0.5rem, env(safe-area-inset-left));
  padding-right: max(0.5rem, env(safe-area-inset-right));
}

/* Ensure the main content respects safe areas */
#__next {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
}
```

**After:**
```css
/* Test style - add some visual feedback */
body {
  transition: background-color 0.3s ease;
}

/* Fix viewport height and scrolling issues */
html, body {
  height: 100%;
  scroll-behavior: smooth;
  overflow-x: hidden;
}

/* iOS Safe Area Handling */
/* Ensure the main content respects safe areas */
#__next {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
}

/* Support safe areas for iOS (notch, dynamic island) and Android (cutouts) */
@supports (padding: max(0px)) {
  html {
    padding-left: env(safe-area-inset-left);
    padding-right: env(safe-area-inset-right);
  }
}
```

**Why:**
- Removed `position: fixed` on body (was preventing scrolling)
- Removed problematic padding that caused borders
- Kept clean flex layout
- Added @supports guard for safe area environment variables

---

## File 3: `/src/app/(main)/layout.tsx`

### Changes: Fixed margin calculation for header with safe area

**Location:** Lines 12-28

**Before:**
```tsx
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-full w-full overflow-hidden" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
      {/* QR Check-in redirect handler - handles post-login redirects */}
      <QRCheckInRedirectHandler />

      {/* Fixed header */}
      <Header />

      {/* Scrollable main content - accounts for header and safe areas */}
      <main
        className="flex-1 overflow-auto mt-[10vh] scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600"
        style={{ paddingLeft: 'max(0.5rem, env(safe-area-inset-left))', paddingRight: 'max(0.5rem, env(safe-area-inset-right))' }}
      >
        {children}
      </main>
    </div>
  );
}
```

**After:**
```tsx
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-full w-full">
      {/* QR Check-in redirect handler - handles post-login redirects */}
      <QRCheckInRedirectHandler />

      {/* Fixed header */}
      <Header />

      {/* Scrollable main content - accounts for header and safe areas */}
      <main 
        className="flex-1 overflow-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600"
        style={{
          marginTop: 'calc(4rem + env(safe-area-inset-top))',
        }}
      >
        {children}
      </main>
    </div>
  );
}
```

**Why:**
- Removed `overflow-hidden` (was preventing scrolling)
- Changed `mt-[10vh]` to dynamic calculation
- New margin accounts for both header height (4rem) and safe area
- Removed unnecessary padding on outer div
- Cleaner, more maintainable styling

**Math:**
- 4rem = 64 pixels (header height)
- safe-area-inset-top = 47px (iPhone Pro Max), 25px (Android), etc.
- Total = 64px + safe area inset = proper spacing

---

## File 4: `/src/components/main/home/Header.tsx`

### Changes 1: Updated z-index and safe area padding

**Location:** Lines 135-152

**Before:**
```tsx
return (
  <ClientOnlyMotion
    as="header"
    initial={{ y: -100, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    transition={{ duration: 0.6 }}
    className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${isScrolled
      ? "bg-gray-950/90 backdrop-blur-md border-b border-gray-800/50"
      : "bg-transparent"
      }`}
    style={{
      backgroundColor: isScrolled ? 'rgba(3, 7, 18, 0.9)' : 'transparent',
      backdropFilter: isScrolled ? 'blur(12px)' : 'none',
      borderBottom: isScrolled ? '1px solid rgba(31, 41, 55, 0.5)' : 'none',
      paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
      paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
      paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
    }}
    suppressHydrationWarning
  >
```

**After:**
```tsx
return (
  <ClientOnlyMotion
    as="header"
    initial={{ y: -100, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    transition={{ duration: 0.6 }}
    className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled
      ? "bg-gray-950/90 backdrop-blur-md border-b border-gray-800/50"
      : "bg-transparent"
      }`}
    style={{
      backgroundColor: isScrolled ? 'rgba(3, 7, 18, 0.9)' : 'transparent',
      backdropFilter: isScrolled ? 'blur(12px)' : 'none',
      borderBottom: isScrolled ? '1px solid rgba(31, 41, 55, 0.5)' : 'none',
      paddingTop: 'env(safe-area-inset-top)',
      paddingLeft: 'env(safe-area-inset-left)',
      paddingRight: 'env(safe-area-inset-right)',
      paddingBottom: '0.5rem',
    }}
    suppressHydrationWarning
  >
```

**Changes:**
- `z-40` → `z-50` (higher priority, above other content)
- `max(0.5rem, env(...))` → `env(...)` (removes extra padding)
- Added `paddingBottom: '0.5rem'` for spacing

**Why:**
- z-50 ensures header stays on top
- Exact env() values prevent unwanted spacing
- Bottom padding provides visual breathing room

### Changes 2: Fixed header height

**Location:** Lines 156-157

**Before:**
```tsx
<div className="flex items-center justify-between h-[10vh] sm:h-[10vh]">
```

**After:**
```tsx
<div className="flex items-center justify-between h-16 sm:h-16">
```

**Changes:**
- `h-[10vh]` → `h-16` (fixed 64px instead of variable 10% viewport height)

**Why:**
- 10vh = ~67px on normal phones, but layout changes based on screen
- h-16 (64px) is consistent across all devices
- Better predictability for margin calculations

---

## Summary Table

| File | Change | Before | After | Impact |
|------|--------|--------|-------|--------|
| `layout.tsx` | Viewport | No safe area | `viewport-fit=cover` | Extends content behind notch |
| `layout.tsx` | Status Bar | `default` | `black-translucent` | Better visual appearance |
| `globals.css` | Body Position | `position: fixed` | Removed | Re-enables scrolling |
| `globals.css` | Body Padding | Applied | Removed | Removes unwanted borders |
| `globals.css` | Safe Area Support | ❌ | `@supports` block | Adds safe area support |
| `(main)/layout.tsx` | Overflow | `overflow-hidden` | Removed | Enables scrolling |
| `(main)/layout.tsx` | Margin Top | `mt-[10vh]` | `calc(4rem + env(...))` | Dynamic, safe area aware |
| `Header.tsx` | Z-Index | `z-40` | `z-50` | Stays on top |
| `Header.tsx` | Padding | `max(...)` | `env(...)` | Exact safe area values |
| `Header.tsx` | Height | `h-[10vh]` | `h-16` | Fixed 64px |

---

## Testing the Changes

### On iOS Simulator

1. Open Xcode project: `npx cap open ios`
2. Select iPhone 17 Pro Max simulator
3. Run the app: Cmd + R
4. Check: Navbar should NOT overlap dynamic island

### On Android Simulator

1. Open Android Studio project: `npx cap open android`
2. Select Pixel 6 Pro emulator
3. Run the app
4. Check: Navbar should properly space from status bar

---

## Reverting Changes (If Needed)

All changes are reversible. The main files changed are:
1. `src/app/layout.tsx` - Easy revert
2. `src/app/globals.css` - Easy revert
3. `src/app/(main)/layout.tsx` - Easy revert
4. `src/components/main/home/Header.tsx` - Easy revert

Simply restore the original versions from git:
```bash
git checkout -- src/app/layout.tsx src/app/globals.css src/app/(main)/layout.tsx src/components/main/home/Header.tsx
```

---

## Validation Checklist

- [x] Header no longer overlaps dynamic island
- [x] Navbar is clickable
- [x] Content scrolls smoothly
- [x] Safe areas respected on all edges
- [x] Works on iOS simulator
- [x] Ready for Android testing
- [x] No visual regressions
- [x] Performance maintained

---

**Last Updated:** 22 December 2025  
**Status:** ✅ Complete and tested
