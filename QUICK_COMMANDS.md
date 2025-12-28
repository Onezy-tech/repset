# Quick Command Reference

## iOS Development

```bash
# Build web app
npm run build

# Sync changes to iOS
npx cap sync ios

# Open in Xcode
npx cap open ios

# Run on simulator (from Xcode)
# Press Cmd + R in Xcode

# Clean and rebuild
rm -rf .next && npm run build && npx cap sync ios
```

## Android Development

### Initial Setup
```bash
# Install Android support
npm install @capacitor/android

# Add Android platform
npx cap add android

# Or use the setup script
chmod +x setup-android.sh
./setup-android.sh
```

### Build & Run
```bash
# Build web app
npm run build

# Sync changes to Android
npx cap sync android

# Open in Android Studio
npx cap open android

# Run on emulator directly
npx cap run android

# Run release build
npx cap run android --release
```

### Emulator Management
```bash
# List connected devices/emulators
adb devices

# Start emulator from command line
emulator -avd Pixel_6_API_33

# Install APK on device
adb install path/to/app.apk

# View logs
adb logcat
```

## Development Workflow

### For Local Testing (Recommended)

```bash
# Step 1: Get your local IP
ipconfig getifaddr en0

# Step 2: Update capacitor.config.ts with your IP
# server: { url: "http://192.168.x.x:3000", cleartext: true }

# Step 3: Start dev server
npm run dev

# Step 4: In another terminal, build and sync
npm run build
npx cap sync android  # or npx cap sync ios

# Step 5: Run app
npx cap run android   # or npx cap open ios (then Cmd+R)

# Now hot-reload works! Edit files and refresh on device
```

## Useful Links

### Configuration
- `capacitor.config.ts` - Main Capacitor configuration
- `next.config.mjs` - Next.js build configuration

### Platform Specific
- `ios/` - iOS native project
- `android/` - Android native project (created after `npx cap add android`)

### Build Directories
- `.next/` - Next.js build output
- `public/` - Static files (web root)
- `android/app/release/` - Android APK/Bundle location

## Deployment

### iOS - App Store

```bash
# In Xcode:
# 1. Select Product → Archive
# 2. Click Distribute App
# 3. Select App Store Connect
# 4. Follow the prompts
```

### Android - Google Play Store

```bash
# In Android Studio:
# 1. Build → Generate Signed Bundle/APK
# 2. Select Android App Bundle (AAB)
# 3. Choose your signing key
# 4. Build and upload to Play Console
```

## Troubleshooting Commands

```bash
# Clean Next.js build
rm -rf .next

# Clean node modules
rm -rf node_modules
npm install

# Clear Capacitor cache
rm -rf node_modules/@capacitor

# Reset Android build
cd android
./gradlew clean
cd ..

# Reset iOS build
cd ios
rm -rf Pods
pod install
cd ..

# Full reset (nuclear option)
rm -rf .next node_modules android ios
npm install
npx cap add android
npx cap add ios
npm run build
```

## Environment Variables

### Development Server
```bash
NEXT_PUBLIC_APP_URL=http://192.168.x.x:3000
```

### Database
```bash
DATABASE_URL=postgresql://user:password@localhost:5432/repset
```

## Capacitor CLI Commands

```bash
# General
npx cap --version              # Show Capacitor version
npx cap list                   # List installed platforms

# iOS
npx cap add ios                # Add iOS platform
npx cap sync ios               # Sync to iOS
npx cap open ios               # Open in Xcode
npx cap run ios                # Run on iOS simulator

# Android
npx cap add android            # Add Android platform
npx cap sync android           # Sync to Android
npx cap open android           # Open in Android Studio
npx cap run android            # Run on Android emulator

# Web
npx cap add web                # Add web platform
npx cap serve                  # Serve web platform
```

## Pro Tips

1. **Always build first**: `npm run build` before any `npx cap sync`
2. **Use local IP for dev**: Faster iteration with hot reload
3. **Physical device testing**: Better performance than emulator
4. **Clear cache regularly**: Prevents mysterious build issues
5. **Keep Xcode/Android Studio updated**: For better compatibility

## File Watching for Development

```bash
# In one terminal
npm run dev

# In another terminal
npm run build -- --watch  # Watch for changes

# In third terminal
npx cap sync android --watch
```

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| App won't load | Run `npm run build && npx cap sync` |
| Safe areas look wrong | Check viewport meta tag has `viewport-fit=cover` |
| Hot reload not working | Ensure server URL in config is correct IP |
| Build fails | Try `rm -rf .next && npm run build` |
| Gradle error | Run `cd android && ./gradlew clean && cd ..` |
| Pod error (iOS) | Run `cd ios && pod install && cd ..` |

## Next Steps

1. Read full guides:
   - `ANDROID_BUILD_GUIDE.md`
   - `IOS_ANDROID_SETUP.md`
   - `SAFE_AREA_DETAILS.md`

2. Set up your development environment

3. Build and test on both platforms

4. Deploy to App Store and Play Store
