# Firebase Setup Guide

## 🔥 Firestore Security Rules Setup

You're getting a "Missing or insufficient permissions" error because Firestore security rules need to be configured.

### Steps to Fix:

1. **Go to Firebase Console**
   - Visit: https://console.firebase.google.com/project/clara-b9264/firestore

2. **Navigate to Firestore Database**
   - Click on "Firestore Database" in the left sidebar
   - Click on the "Rules" tab

3. **Update Security Rules**
   - Replace the existing rules with the following:

```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // Allow users to read and write only their own data
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

4. **Publish the Rules**
   - Click the "Publish" button
   - Wait for confirmation

### What These Rules Do:

- ✅ **Authenticated users only** - Only logged-in users can access data
- ✅ **User data isolation** - Each user can only access their own data under `/users/{userId}/`
- ✅ **Complete access** - Users have full read/write access to their own customers and entries
- ✅ **Security** - No user can see or modify another user's data

### Alternative: Quick Test (Development Only)

If you want to test quickly (NOT for production), you can temporarily use these permissive rules:

```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

⚠️ **Warning:** The above rules allow any authenticated user to access all data. Use only for testing!

---

## 🔐 Firebase Authentication Setup

Also ensure Authentication is enabled:

1. Go to **Authentication** in Firebase Console
2. Click **Get Started** (if not already enabled)
3. Enable **Email/Password** sign-in method
4. (Optional) Enable **Google** sign-in method

---

## ✅ After Setting Rules

Once you've updated the Firestore rules:

1. **Refresh your browser** (or clear IndexedDB if needed)
2. **Sign up** with a new account
3. **Add a customer** - sync should work now!
4. **Check Firebase Console** - You should see data under `users/{userId}/customers/`

---

## 🐛 Troubleshooting

### Still getting permission errors?

1. **Check you're logged in** - Look for user email in Firebase Auth console
2. **Verify rules are published** - Check the "Rules" tab shows your updated rules
3. **Clear browser cache** - Sometimes old rules are cached
4. **Check browser console** - Look for the actual user ID being used

### Data not appearing in Firestore?

1. **Check network tab** - Ensure requests are being sent
2. **Verify Firebase config** - Make sure credentials are correct
3. **Check sync status** - Look at the sync indicator in the app header

---

## 📊 Expected Firestore Structure

After successful sync, your Firestore should look like this:

```
users/
  └── {userId}/
      ├── customers/
      │   ├── 1/
      │   │   ├── name: "Customer Name"
      │   │   ├── phone: "1234567890"
      │   │   ├── balance: 0
      │   │   └── ...
      │   └── 2/
      │       └── ...
      └── entries/
          ├── 1/
          │   ├── customerId: 1
          │   ├── type: "credit"
          │   ├── amount: 100
          │   └── ...
          └── 2/
              └── ...
```

---

## 🎉 Once Working

After setting up the rules, your app will:

- ✅ Sync data automatically when online
- ✅ Work across multiple devices
- ✅ Maintain data even when offline
- ✅ Resolve conflicts automatically

Enjoy your Khata Management app! 📒
