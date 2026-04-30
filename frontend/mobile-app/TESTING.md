# Testing Instructions

## Prerequisites
1. Make sure your DAI Consumer Server is running:
   ```bash
   cd ../driver-ai-consumer-server
   npm run dev
   ```

2. Make sure you've seeded the database:
   ```bash
   cd ../driver-ai-consumer-server
   npm run seed
   ```

## Option 1: Expo Go on Physical Device (EASIEST)

1. **Install Expo Go** on your phone:
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)
   - Android: [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. **Update API URL** in `src/config/api.js`:
   - Replace `10.34.112.159` with your computer's IP address if different
   - Find your IP: `ifconfig | grep "inet " | grep -v 127.0.0.1`

3. **Start the app**:
   ```bash
   npm start
   ```

4. **Scan QR code**:
   - iOS: Open Camera app and scan the QR code
   - Android: Open Expo Go app and scan the QR code

5. **Make sure phone and computer are on the same WiFi network**

## Option 2: iOS Simulator (Mac only)

1. **Update API URL** in `src/config/api.js`:
   - Change to `http://localhost:3001`

2. **Start iOS Simulator**:
   ```bash
   npm run ios
   ```

   This will automatically open the iOS Simulator.

## Option 3: Android Emulator (Requires Android Studio)

If you want to set up Android:

1. Install Android Studio
2. Set up Android SDK
3. Create an Android Virtual Device (AVD)
4. Then run: `npm run android`

## Troubleshooting

### Can't connect to API
- Make sure the server is running on port 3001
- Check firewall settings
- For physical device: Make sure IP address in `api.js` matches your computer's IP
- For simulator: Use `localhost:3001`

### Metro bundler issues
- Clear cache: `npx expo start -c`
- Restart: Stop the server (Ctrl+C) and run `npm start` again

