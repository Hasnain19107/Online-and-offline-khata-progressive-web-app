# Khata Management - Setup Instructions

## Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Firebase account

## Firebase Setup

1. **Create a Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Click "Add Project"
   - Follow the setup wizard

2. **Enable Authentication**
   - In Firebase Console, go to Authentication
   - Click "Get Started"
   - Enable "Email/Password" sign-in method
   - Enable "Google" sign-in method (optional)

3. **Enable Firestore Database**
   - In Firebase Console, go to Firestore Database
   - Click "Create Database"
   - Start in "Production mode"
   - Choose a location

4. **Set Firestore Security Rules**
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

5. **Get Firebase Configuration**
   - In Firebase Console, go to Project Settings
   - Scroll down to "Your apps"
   - Click the web icon (</>)
   - Copy the configuration object

6. **Update Firebase Config**
   - Open `src/firebase/config.js`
   - Replace the placeholder values with your Firebase configuration:
     ```javascript
     const firebaseConfig = {
       apiKey: "YOUR_API_KEY",
       authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
       projectId: "YOUR_PROJECT_ID",
       storageBucket: "YOUR_PROJECT_ID.appspot.com",
       messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
       appId: "YOUR_APP_ID"
     };
     ```

## Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Run Development Server**
   ```bash
   npm run dev
   ```

3. **Build for Production**
   ```bash
   npm run build
   ```

4. **Preview Production Build**
   ```bash
   npm run preview
   ```

## Features

### ✅ Offline-First
- All data stored locally in IndexedDB
- Works completely offline
- Automatic sync when online

### ✅ Multi-Device Sync
- Login from multiple devices
- Automatic data synchronization
- Conflict resolution (last-write-wins)

### ✅ Export & Print
- PDF generation with professional formatting
- Excel export with calculations
- CSV export for data portability
- Print-friendly layouts

### ✅ PWA Support
- Installable on desktop and mobile
- Offline caching
- App-like experience

## Usage

1. **Sign Up / Login**
   - Create an account with email/password
   - Or sign in with Google

2. **Add Customers**
   - Click the + button on the home page
   - Enter customer details

3. **Manage Khata**
   - Click on a customer to view their khata
   - Add credit (money given) or debit (money received) entries
   - View running balance

4. **Export Data**
   - Click "Export" button on customer khata page
   - Choose PDF, Excel, or CSV format

5. **Sync Data**
   - Data syncs automatically when online
   - Manual sync available via "Sync Now" button

## Troubleshooting

### App not syncing
- Check internet connection
- Verify Firebase configuration
- Check browser console for errors

### Data not persisting
- Ensure IndexedDB is enabled in browser
- Check browser storage permissions

### PWA not installing
- Ensure HTTPS connection (or localhost)
- Check manifest.json configuration
- Verify service worker registration

## Browser Support
- Chrome/Edge (recommended)
- Firefox
- Safari (iOS 11.3+)

## License
MIT
