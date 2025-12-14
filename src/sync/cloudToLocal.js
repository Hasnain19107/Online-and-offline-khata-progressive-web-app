import { collection, getDocs, query, where } from 'firebase/firestore';
import { db as firestore } from '../firebase/config.js';
import { getCurrentUserId } from '../db/schema.js';
import localDb from '../db/schema.js';

// Resolve conflicts using last-write-wins strategy
const resolveConflict = (localItem, cloudItem) => {
    const localTime = localItem.lastUpdated;
    const cloudTime = cloudItem.lastUpdated?.toMillis ? cloudItem.lastUpdated.toMillis() : cloudItem.lastUpdated;

    // Most recent change wins
    return cloudTime > localTime ? cloudItem : localItem;
};

// Download customers from cloud
export const syncCustomersFromCloud = async () => {
    const userId = getCurrentUserId();
    if (!userId) throw new Error('User not authenticated');

    try {
        const customersRef = collection(firestore, `users/${userId}/customers`);
        const snapshot = await getDocs(customersRef);

        const updates = [];

        for (const docSnap of snapshot.docs) {
            const cloudData = docSnap.data();
            const cloudId = parseInt(docSnap.id);

            // Check if exists locally
            const localCustomer = await localDb.customers.get(cloudId);

            if (localCustomer) {
                // Resolve conflict
                const winner = resolveConflict(localCustomer, cloudData);

                if (winner === cloudData) {
                    // Cloud version is newer, update local
                    await localDb.customers.update(cloudId, {
                        name: cloudData.name,
                        phone: cloudData.phone,
                        address: cloudData.address,
                        balance: cloudData.balance,
                        lastUpdated: cloudData.lastUpdated?.toMillis ? cloudData.lastUpdated.toMillis() : cloudData.lastUpdated,
                        deleted: cloudData.deleted,
                        syncStatus: 'synced'
                    });
                    updates.push({ id: cloudId, action: 'updated' });
                }
            } else {
                // New customer from cloud, add to local
                await localDb.customers.add({
                    id: cloudId,
                    userId: userId,  // Add userId for local filtering
                    name: cloudData.name,
                    phone: cloudData.phone,
                    address: cloudData.address,
                    balance: cloudData.balance,
                    createdAt: cloudData.createdAt,
                    lastUpdated: cloudData.lastUpdated?.toMillis ? cloudData.lastUpdated.toMillis() : cloudData.lastUpdated,
                    deleted: cloudData.deleted,
                    syncStatus: 'synced'
                });
                updates.push({ id: cloudId, action: 'added' });
            }
        }

        return { success: true, updates };
    } catch (error) {
        console.error('Failed to sync customers from cloud:', error);
        return { success: false, error: error.message };
    }
};

// Download entries from cloud
export const syncEntriesFromCloud = async () => {
    const userId = getCurrentUserId();
    if (!userId) throw new Error('User not authenticated');

    try {
        const entriesRef = collection(firestore, `users/${userId}/entries`);
        const snapshot = await getDocs(entriesRef);

        const updates = [];

        for (const docSnap of snapshot.docs) {
            const cloudData = docSnap.data();
            const cloudId = parseInt(docSnap.id);

            // Check if exists locally
            const localEntry = await localDb.entries.get(cloudId);

            if (localEntry) {
                // Resolve conflict
                const winner = resolveConflict(localEntry, cloudData);

                if (winner === cloudData) {
                    // Cloud version is newer, update local
                    await localDb.entries.update(cloudId, {
                        customerId: cloudData.customerId,
                        type: cloudData.type,
                        amount: cloudData.amount,
                        description: cloudData.description,
                        lastUpdated: cloudData.lastUpdated?.toMillis ? cloudData.lastUpdated.toMillis() : cloudData.lastUpdated,
                        deleted: cloudData.deleted,
                        syncStatus: 'synced'
                    });
                    updates.push({ id: cloudId, action: 'updated' });
                }
            } else {
                // New entry from cloud, add to local
                await localDb.entries.add({
                    id: cloudId,
                    userId: userId,  // Add userId for local filtering
                    customerId: cloudData.customerId,
                    type: cloudData.type,
                    amount: cloudData.amount,
                    description: cloudData.description,
                    createdAt: cloudData.createdAt,
                    lastUpdated: cloudData.lastUpdated?.toMillis ? cloudData.lastUpdated.toMillis() : cloudData.lastUpdated,
                    deleted: cloudData.deleted,
                    syncStatus: 'synced'
                });
                updates.push({ id: cloudId, action: 'added' });
            }
        }

        return { success: true, updates };
    } catch (error) {
        console.error('Failed to sync entries from cloud:', error);
        return { success: false, error: error.message };
    }
};

// Download all cloud updates
export const downloadCloudUpdates = async () => {
    const customerResult = await syncCustomersFromCloud();
    const entryResult = await syncEntriesFromCloud();

    return {
        customers: customerResult,
        entries: entryResult,
        success: customerResult.success && entryResult.success
    };
};
