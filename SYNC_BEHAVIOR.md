# Auto-Sync Behavior Documentation

## ✅ Sync Strategy Implemented

Your Khata Management app now has a comprehensive bi-directional sync system that keeps data synchronized between local IndexedDB and Firebase Firestore.

---

## 🔄 When Sync Happens

### 1. **On User Login (Initial Sync)**
When a user signs in, the app immediately syncs:

```
User logs in
    ↓
Download from Firebase FIRST ← Get latest data from other devices
    ↓
Upload local changes ← Push any offline changes
    ↓
Load dashboard with synced data
```

**Code:** [src/main.js](file:///C:/Users/malya/Downloads/images/src/main.js#L25-L29)

### 2. **Every 5 Minutes (Auto-Sync)**
While the app is open and online, automatic sync runs every 5 minutes:

```
Every 5 minutes (if online and logged in)
    ↓
Download from Firebase
    ↓
Upload local changes
```

**Code:** [src/sync/syncEngine.js](file:///C:/Users/malya/Downloads/images/src/sync/syncEngine.js#L24-L28)

### 3. **On Network Reconnection**
When internet connection is restored:

```
Offline → Online
    ↓
Automatic sync triggered
    ↓
Download from Firebase
    ↓
Upload all pending local changes
```

**Code:** [src/sync/syncEngine.js](file:///C:/Users/malya/Downloads/images/src/sync/syncEngine.js#L17-L21)

### 4. **Manual Sync**
User can click "Sync Now" button anytime:

```
User clicks "Sync Now"
    ↓
Immediate sync
```

---

## 📊 Sync Flow (Detailed)

### Step-by-Step Process:

```mermaid
graph TD
    A[Sync Triggered] --> B{Online?}
    B -->|No| C[Show Offline Message]
    B -->|Yes| D[Step 1: Download from Firebase]
    D --> E[Merge cloud data to local IndexedDB]
    E --> F[Resolve conflicts - last-write-wins]
    F --> G[Step 2: Upload local pending changes]
    G --> H[Push to Firebase]
    H --> I[Mark as synced]
    I --> J[Notify UI: Sync Complete]
```

### Sync Order (IMPORTANT):

**1. Download First** ← Get latest data from Firebase
- Ensures you see data from other devices
- Prevents overwriting newer data

**2. Upload Second** ← Push local changes
- Sends your offline changes to Firebase
- Makes them available to other devices

---

## 🔀 Conflict Resolution

When the same record is modified on multiple devices:

**Strategy:** Last-Write-Wins (based on `lastUpdated` timestamp)

```javascript
if (cloudData.lastUpdated > localData.lastUpdated) {
  // Cloud data is newer → Use cloud version
  updateLocal(cloudData);
} else {
  // Local data is newer → Keep local, will upload
  markForUpload(localData);
}
```

**Code:** [src/sync/cloudToLocal.js](file:///C:/Users/malya/Downloads/images/src/sync/cloudToLocal.js)

---

## 📱 Multi-Device Scenarios

### Scenario 1: Work on Two Devices
```
Device A (Phone):
  - Add customer "John" at 2:00 PM
  - Auto-sync uploads to Firebase

Device B (Laptop):
  - Auto-sync (5 min) downloads "John" at 2:05 PM
  - ✅ See "John" on laptop
```

### Scenario 2: Offline Edits
```
Device A (Offline):
  - Add customer "Alice"
  - Add entry for "Bob"
  - Data saved to local IndexedDB

Device A (Back Online):
  - Sync triggered automatically
  - Downloads latest from Firebase
  - Uploads "Alice" and "Bob" entry
  - ✅ All devices now have complete data
```

### Scenario 3: Simultaneous Edits
```
Device A:
  - Edit customer "John" balance to $100 at 2:00:00 PM
  
Device B:
  - Edit customer "John" balance to $150 at 2:00:05 PM
  
Next Sync:
  - Device B's change wins (newer timestamp)
  - ✅ Both devices show $150
```

---

## 🎯 Sync Status Indicators

The app shows real-time sync status:

| Status | Icon | Meaning |
|--------|------|---------|
| **Online** | 🟢 Green dot | Connected, ready to sync |
| **Offline** | 🔴 Red dot | No internet, using local data |
| **Syncing** | 🟡 Yellow dot (pulsing) | Sync in progress |
| **Synced** | 🟢 Green dot | All data synchronized |
| **Error** | 🔴 Red dot | Sync failed, will retry |

---

## 🛠️ Technical Details

### Files Involved:

1. **[syncEngine.js](file:///C:/Users/malya/Downloads/images/src/sync/syncEngine.js)**
   - Orchestrates sync process
   - Manages timers and network listeners
   - Handles sync status notifications

2. **[localToCloud.js](file:///C:/Users/malya/Downloads/images/src/sync/localToCloud.js)**
   - Uploads pending changes to Firebase
   - Marks items as synced after upload

3. **[cloudToLocal.js](file:///C:/Users/malya/Downloads/images/src/sync/cloudToLocal.js)**
   - Downloads updates from Firebase
   - Merges into local IndexedDB
   - Resolves conflicts

4. **[networkDetector.js](file:///C:/Users/malya/Downloads/images/src/utils/networkDetector.js)**
   - Monitors online/offline status
   - Triggers sync on reconnection

### Sync Metadata:

Each record tracks:
```javascript
{
  id: 1,
  userId: "user-abc-123",
  name: "John Doe",
  balance: 100,
  lastUpdated: 1702468800000,  // Timestamp for conflict resolution
  syncStatus: "synced",          // pending | synced | error
  deleted: false                 // Soft delete flag
}
```

---

## ⚙️ Configuration

### Change Sync Interval:

Edit [syncEngine.js](file:///C:/Users/malya/Downloads/images/src/sync/syncEngine.js#L24):

```javascript
// Current: 5 minutes
this.syncInterval = setInterval(() => {
  // ...
}, 5 * 60 * 1000);

// Change to 10 minutes:
}, 10 * 60 * 1000);

// Change to 1 minute:
}, 1 * 60 * 1000);
```

### Disable Auto-Sync:

```javascript
// In browser console or code:
syncEngine.setAutoSync(false);  // Disable
syncEngine.setAutoSync(true);   // Enable
```

---

## 🧪 Testing Sync

### Test Initial Sync on Login:
1. Add data on Device A
2. Logout
3. Login on Device B
4. ✅ Should see data from Device A immediately

### Test Auto-Sync (5 minutes):
1. Add data on Device A
2. Wait 5 minutes
3. Check Device B
4. ✅ Should see new data

### Test Offline Sync:
1. Disconnect internet
2. Add data
3. Reconnect internet
4. ✅ Data should sync automatically

### Test Manual Sync:
1. Add data on Device A
2. Click "Sync Now" on Device B
3. ✅ Should see new data immediately

---

## 📋 Summary

✅ **On Login:** Immediate sync from Firebase
✅ **Every 5 Minutes:** Automatic bi-directional sync
✅ **On Reconnection:** Automatic sync when back online
✅ **Manual Sync:** "Sync Now" button anytime
✅ **Download First:** Always get latest data before uploading
✅ **Upload After:** Push local changes to Firebase
✅ **Conflict Resolution:** Last-write-wins based on timestamp
✅ **User Isolation:** Each user only syncs their own data

🎉 Your data is always synchronized across all your devices!
