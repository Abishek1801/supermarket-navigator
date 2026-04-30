# Mobile App

React Native app for the Globe Strat project.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Make sure your API server is running on `http://localhost:3001`

3. For iOS simulator, update the API URL in `src/config/api.js` to use your Mac's IP address instead of `localhost` (e.g., `http://192.168.1.100:3001`)

## Running the App

### Using Expo Go (Easiest for testing)

1. Install Expo Go app on your phone (iOS or Android)
2. Start the development server:
```bash
npm start
```
3. Scan the QR code with Expo Go app

### Using iOS Simulator (Mac only)

```bash
npm run ios
```

### Using Android Emulator

```bash
npm run android
```

## Testing

1. Make sure the DAI Consumer Server is running on port 3001
2. Run the seed script to populate data: `cd driver-ai-consumer-server && npm run seed`
3. Start the mobile app
4. Test the features:
   - Home screen shows "Hello User 1" and notifications
   - Search products and add to cart
   - View recipes and add all ingredients to cart
   - View cart with ETA

## Notes

- The app uses `localhost:3001` for API calls. For physical devices, you'll need to use your computer's IP address.
- No styling has been added yet - basic React Native components only.

