#!/bin/bash

# Android Setup Script for RepSet
# This script adds Android platform support to your Capacitor project

echo "🚀 Starting Android platform setup..."

# Step 1: Install @capacitor/android
echo "📦 Installing @capacitor/android..."
npm install @capacitor/android

# Step 2: Add Android platform
echo "📱 Adding Android platform to Capacitor..."
npx cap add android

# Step 3: Sync initial setup
echo "🔄 Syncing Capacitor configuration..."
npx cap sync android

echo "✅ Android setup complete!"
echo ""
echo "Next steps:"
echo "1. Build the web app: npm run build"
echo "2. Open in Android Studio: npx cap open android"
echo "3. Or run on emulator: npx cap run android"
echo ""
echo "For more details, see: ANDROID_BUILD_GUIDE.md"
