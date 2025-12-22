# Android Build Guide for RepSet

This guide will help you build and run the RepSet app on Android using Capacitor.

## Prerequisites

Make sure you have the following installed:

1. **Android Studio** - Download from https://developer.android.com/studio
2. **Java Development Kit (JDK)** - Version 11 or higher
3. **Node.js** - Version 20.19.0 or higher
4. **npm** - Version 10.0.0 or higher
5. **Git** - Version control system

## Setup Steps

### 1. Install Capacitor Android

```bash
npm install @capacitor/android
```

### 2. Add Android Platform

```bash
npx cap add android
```

This will create an `android/` folder in your project.

### 3. Configure Capacitor

Your `capacitor.config.ts` should look like this:

```typescript
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "in.repset.app",
  appName: "RepSet",
  webDir: "public",
  
  server: {
    url: "https://repset.in",  // For production
    cleartext: false,
  },
  
  // Optional: Configure for local development
  // server: {
  //   url: "http://YOUR_LOCAL_IP:3000",
  //   cleartext: true,
  // },
};

export default config;
```

### 4. Build the Web App

```bash
npm run build
```

### 5. Sync Changes to Android

```bash
npx cap sync android
```

This command:
- Copies the built web files to the Android app
- Installs/updates native dependencies
- Syncs configuration changes

### 6. Open in Android Studio

```bash
npx cap open android
```

This will open the Android project in Android Studio.

### 7. Run on Android Emulator or Device

**Option A: Using Android Studio**
1. Click the green "Run" button (or press Shift + F10)
2. Select an emulator or connected device
3. The app will build and run

**Option B: Using Command Line**
```bash
# Build and run on emulator
npx cap run android
```

## Development Workflow

### For Local Development Testing

1. **Start the Next.js dev server:**
   ```bash
   npm run dev
   ```

2. **Find your computer's local IP:**
   ```bash
   # macOS
   ipconfig getifaddr en0
   
   # Or use this to see all IPs
   ifconfig | grep inet
   ```

3. **Update capacitor.config.ts for local development:**
   ```typescript
   server: {
     url: "http://192.168.x.x:3000",  // Replace with your IP
     cleartext: true,
   }
   ```

4. **Sync and rebuild:**
   ```bash
   npm run build
   npx cap sync android
   npx cap run android
   ```

5. **Make code changes** - They'll hot-reload on the device!

## Safe Area Support

The app now supports safe areas for both iOS and Android:

- **iPhone**: Dynamic island and notch support ✅
- **Android**: Cutout and under-display camera support ✅
- **Proper spacing** for status bars and navigation bars ✅

## Building Release APK/Bundle

### For APK (can be installed directly):

1. In Android Studio:
   - Go to Build → Build Bundle(s) / APK(s) → Build APK(s)
   - Wait for the build to complete
   - APK will be in: `android/app/release/`

### For Google Play Store (AAB format):

1. In Android Studio:
   - Go to Build → Build Bundle(s) / APK(s) → Build Bundle(s)
   - Create a signed bundle (requires signing key)
   - Upload to Google Play Console

## Troubleshooting

### App doesn't load

**Check 1:** Ensure web build is up to date
```bash
npm run build
npx cap sync android
```

**Check 2:** Verify server URL is correct in `capacitor.config.ts`

**Check 3:** For local testing, ensure firewall allows connection to port 3000

### Safe areas not applying correctly

1. Ensure `viewport-fit=cover` is in the viewport meta tag ✅
2. Check that CSS uses `env(safe-area-inset-*)` variables ✅
3. Header should have proper padding for insets ✅

### Performance issues

1. Check the release build (not debug):
   ```bash
   npx cap run android --release
   ```

2. Profile with Android Studio's Profiler tool

### Gradle/Build errors

```bash
# Clean and rebuild
cd android
./gradlew clean
cd ..
npx cap sync android
npx cap run android
```

## Android Studio Setup Tips

1. **Set Java Version:**
   - File → Project Structure → SDK Location
   - Ensure JDK location points to your Java 11+ installation

2. **Configure Virtual Device:**
   - Tools → Device Manager → Create Virtual Device
   - Choose a device with a notch (e.g., Pixel 6) to test safe areas

3. **Enable Developer Mode on Physical Device:**
   - Go to Settings → About phone → tap Build Number 7 times
   - Go back to Settings → Developer options
   - Enable USB Debugging
   - Connect via USB

## Next Steps

- Test the app on multiple Android devices/emulators
- Verify safe area handling on different screen sizes
- Test app store deployment process
- Monitor app performance using Android Studio Profiler

## Resources

- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Android Developers](https://developer.android.com/)
- [Safe Area Inset Reference](https://developer.mozilla.org/en-US/docs/Web/CSS/env)
