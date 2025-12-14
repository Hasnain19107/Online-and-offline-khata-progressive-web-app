import { collection, doc, setDoc, getDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { db as firestore } from '../firebase/config.js';
import { getCurrentUserId } from '../db/schema.js';
import { markAsSynced, markSyncError } from '../db/operations.js';

// Upload customers to cloud
export const syncCustomersToCloud = async (customers) => {
    const userId = getCurrentUserId();
    if (!userId) throw new Error('User not authenticated');

    const results = [];

    for (const customer of customers) {
        try {
            const customerRef = doc(firestore, `users/${userId}/customers`, customer.id.toString());

            await setDoc(customerRef, {
                name: customer.name,
                phone: customer.phone,
                address: customer.address,
                balance: customer.balance,
                createdAt: customer.createdAt,
                lastUpdated: serverTimestamp(),
                deleted: customer.deleted
            }, { merge: true });

            await markAsSynced('customer', customer.id);
            results.push({ id: customer.id, success: true });
        } catch (error) {
            console.error(`Failed to sync customer ${customer.id}:`, error);
            await markSyncError('customer', customer.id);
            results.push({ id: customer.id, success: false, error: error.message });
        }
    }

    return results;
};

// Upload entries to cloud
export const syncEntriesToCloud = async (entries) => {
    const userId = getCurrentUserId();
    if (!userId) throw new Error('User not authenticated');

    const results = [];

    for (const entry of entries) {
        try {
            const entryRef = doc(firestore, `users/${userId}/entries`, entry.id.toString());

            await setDoc(entryRef, {
                customerId: entry.customerId,
                type: entry.type,
                amount: entry.amount,
                description: entry.description,
                createdAt: entry.createdAt,
                lastUpdated: serverTimestamp(),
                deleted: entry.deleted
            }, { merge: true });

            await markAsSynced('entry', entry.id);
            results.push({ id: entry.id, success: true });
        } catch (error) {
            console.error(`Failed to sync entry ${entry.id}:`, error);
            await markSyncError('entry', entry.id);
            results.push({ id: entry.id, success: false, error: error.message });
        }
    }

    return results;
};

// Upload all pending changes
export const uploadPendingChanges = async () => {
    const { getPendingSyncItems } = await import('../db/operations.js');
    const { customers, entries } = await getPendingSyncItems();

    const customerResults = await syncCustomersToCloud(customers);
    const entryResults = await syncEntriesToCloud(entries);

    return {
        customers: customerResults,
        entries: entryResults,
        totalSynced: customerResults.filter(r => r.success).length + entryResults.filter(r => r.success).length,
        totalFailed: customerResults.filter(r => !r.success).length + entryResults.filter(r => !r.success).length
    };
};
