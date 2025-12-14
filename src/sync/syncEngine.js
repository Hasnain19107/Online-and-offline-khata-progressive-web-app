import { uploadPendingChanges } from './localToCloud.js';
import { downloadCloudUpdates } from './cloudToLocal.js';
import { networkDetector } from '../utils/networkDetector.js';
import { getCurrentUserId } from '../db/schema.js';

class SyncEngine {
    constructor() {
        this.isSyncing = false;
        this.syncListeners = [];
        this.autoSyncEnabled = true;
        this.syncInterval = null;
        this.init();
    }

    init() {
        // Listen to network changes
        networkDetector.addListener((status) => {
            if (status === 'online' && this.autoSyncEnabled) {
                this.performSync();
            }
        });

        // Auto-sync every 5 minutes when online
        this.syncInterval = setInterval(() => {
            if (networkDetector.isOnline && this.autoSyncEnabled && getCurrentUserId()) {
                this.performSync();
            }
        }, 5 * 60 * 1000);
    }

    async performSync() {
        if (this.isSyncing) {
            console.log('Sync already in progress');
            return { success: false, message: 'Sync already in progress' };
        }

        if (!networkDetector.isOnline) {
            return { success: false, message: 'No internet connection' };
        }

        if (!getCurrentUserId()) {
            return { success: false, message: 'User not authenticated' };
        }

        this.isSyncing = true;
        this.notifyListeners({ status: 'syncing', progress: 0 });

        try {
            // Step 1: Download cloud updates to local FIRST
            this.notifyListeners({ status: 'syncing', progress: 25, message: 'Downloading from Firebase...' });
            const downloadResult = await downloadCloudUpdates();

            // Step 2: Upload local changes to cloud
            this.notifyListeners({ status: 'syncing', progress: 50, message: 'Uploading local changes...' });
            const uploadResult = await uploadPendingChanges();

            // Step 3: Complete
            this.notifyListeners({ status: 'syncing', progress: 100, message: 'Sync complete' });

            const result = {
                success: true,
                downloaded: (downloadResult.customers.updates?.length || 0) + (downloadResult.entries.updates?.length || 0),
                uploaded: uploadResult.totalSynced,
                uploadFailed: uploadResult.totalFailed,
                timestamp: Date.now()
            };

            this.isSyncing = false;
            this.notifyListeners({ status: 'synced', result });

            return result;
        } catch (error) {
            console.error('Sync failed:', error);
            this.isSyncing = false;
            this.notifyListeners({ status: 'error', error: error.message });
            return { success: false, error: error.message };
        }
    }

    // Manual sync trigger
    async syncNow() {
        return await this.performSync();
    }

    // Enable/disable auto-sync
    setAutoSync(enabled) {
        this.autoSyncEnabled = enabled;
    }

    // Add sync status listener
    addListener(callback) {
        this.syncListeners.push(callback);
    }

    // Remove sync status listener
    removeListener(callback) {
        this.syncListeners = this.syncListeners.filter(l => l !== callback);
    }

    // Notify all listeners
    notifyListeners(data) {
        this.syncListeners.forEach(callback => callback(data));
    }

    // Get sync status
    getSyncStatus() {
        return {
            isSyncing: this.isSyncing,
            isOnline: networkDetector.isOnline,
            autoSyncEnabled: this.autoSyncEnabled
        };
    }

    // Cleanup
    destroy() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
        }
    }
}

// Create singleton instance
export const syncEngine = new SyncEngine();
export default syncEngine;
