import Dexie from 'dexie';

// Initialize Dexie database
export const db = new Dexie('KhataDB');

// Define database schema
db.version(2).stores({
    customers: '++id, userId, [userId+deleted], name, phone, balance, lastUpdated, deleted, syncStatus',
    entries: '++id, userId, [userId+customerId], customerId, type, amount, description, createdAt, lastUpdated, deleted, syncStatus',
    syncMetadata: 'key, value, lastSyncTime'
});

// Helper to get current user ID (from auth)
export const getCurrentUserId = () => {
    return localStorage.getItem('currentUserId') || null;
};

// Helper to set current user ID
export const setCurrentUserId = (userId) => {
    localStorage.setItem('currentUserId', userId);
};

// Customer model
export class Customer {
    constructor(data = {}) {
        // Don't set id - let IndexedDB auto-increment handle it
        if (data.id !== undefined) this.id = data.id;
        this.userId = data.userId || getCurrentUserId(); // Add userId
        this.name = data.name || '';
        this.phone = data.phone || '';
        this.address = data.address || '';
        this.balance = data.balance || 0;
        this.createdAt = data.createdAt || Date.now();
        this.lastUpdated = data.lastUpdated || Date.now();
        this.deleted = data.deleted || false;
        this.syncStatus = data.syncStatus || 'pending'; // pending, synced, error
    }
}

// Entry model
export class Entry {
    constructor(data = {}) {
        // Don't set id - let IndexedDB auto-increment handle it
        if (data.id !== undefined) this.id = data.id;
        this.userId = data.userId || getCurrentUserId(); // Add userId
        this.customerId = data.customerId;
        this.type = data.type; // 'credit' or 'debit'
        this.amount = data.amount || 0;
        this.description = data.description || '';
        this.createdAt = data.createdAt || Date.now();
        this.lastUpdated = data.lastUpdated || Date.now();
        this.deleted = data.deleted || false;
        this.syncStatus = data.syncStatus || 'pending';
    }
}

export default db;
