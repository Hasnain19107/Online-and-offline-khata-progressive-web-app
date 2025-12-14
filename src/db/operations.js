import { db, getCurrentUserId } from './schema.js';

// ==================== CUSTOMER OPERATIONS ====================

export const createCustomer = async (customerData) => {
    const userId = getCurrentUserId();
    if (!userId) throw new Error('User not authenticated');

    return await db.customers.add({
        ...customerData,
        userId,
        balance: 0,
        createdAt: Date.now(),
        lastUpdated: Date.now(),
        deleted: false,
        syncStatus: 'pending'
    });
};

export const getCustomer = async (id) => {
    const customer = await db.customers.get(id);
    const userId = getCurrentUserId();

    // Validate that customer belongs to current user
    if (customer && customer.userId === userId) {
        return customer;
    }
    return null;
};

export const getAllCustomers = async () => {
    const userId = getCurrentUserId();
    if (!userId) return [];

    // Use simple query and filter in JavaScript instead of compound index
    const allCustomers = await db.customers
        .where('userId')
        .equals(userId)
        .toArray();

    return allCustomers.filter(c => !c.deleted);
};

export const searchCustomers = async (query) => {
    const userId = getCurrentUserId();
    if (!userId) return [];

    const lowerQuery = query.toLowerCase();
    const allCustomers = await db.customers
        .where('userId')
        .equals(userId)
        .toArray();

    return allCustomers.filter(customer =>
        !customer.deleted &&
        (customer.name.toLowerCase().includes(lowerQuery) ||
            (customer.phone && customer.phone.includes(query)))
    );
};

export const updateCustomer = async (id, updates) => {
    const userId = getCurrentUserId();
    const customer = await getCustomer(id);

    if (!customer) throw new Error('Customer not found');
    if (customer.userId !== userId) throw new Error('Unauthorized');

    return await db.customers.update(id, {
        ...updates,
        lastUpdated: Date.now(),
        syncStatus: 'pending'
    });
};

export const deleteCustomer = async (id) => {
    const userId = getCurrentUserId();
    const customer = await getCustomer(id);

    if (!customer) throw new Error('Customer not found');
    if (customer.userId !== userId) throw new Error('Unauthorized');

    return await db.customers.update(id, {
        deleted: true,
        lastUpdated: Date.now(),
        syncStatus: 'pending'
    });
};

// ==================== ENTRY OPERATIONS ====================

export const createEntry = async (entryData) => {
    const userId = getCurrentUserId();
    if (!userId) throw new Error('User not authenticated');

    const entry = await db.entries.add({
        ...entryData,
        userId,
        createdAt: Date.now(),
        lastUpdated: Date.now(),
        deleted: false,
        syncStatus: 'pending'
    });

    // Update customer balance
    await updateCustomerBalance(entryData.customerId);

    return entry;
};

export const getCustomerEntries = async (customerId) => {
    const userId = getCurrentUserId();
    if (!userId) return [];

    const allEntries = await db.entries
        .where('customerId')
        .equals(customerId)
        .toArray();

    return allEntries
        .filter(entry => entry.userId === userId && !entry.deleted)
        .sort((a, b) => a.createdAt - b.createdAt);
};

export const getRunningBalance = async (customerId) => {
    const entries = await getCustomerEntries(customerId);
    let runningBalance = 0;

    return entries.map(entry => {
        if (entry.type === 'credit') {
            runningBalance += entry.amount;
        } else {
            runningBalance -= entry.amount;
        }
        return {
            ...entry,
            runningBalance
        };
    });
};

export const calculateCustomerBalance = async (customerId) => {
    const entries = await getCustomerEntries(customerId);

    return entries.reduce((balance, entry) => {
        if (entry.type === 'credit') {
            return balance + entry.amount;
        } else {
            return balance - entry.amount;
        }
    }, 0);
};

export const updateCustomerBalance = async (customerId) => {
    const balance = await calculateCustomerBalance(customerId);

    await db.customers.update(customerId, {
        balance,
        lastUpdated: Date.now(),
        syncStatus: 'pending'
    });
};

export const deleteEntry = async (id) => {
    const userId = getCurrentUserId();
    const entry = await db.entries.get(id);

    if (!entry) throw new Error('Entry not found');
    if (entry.userId !== userId) throw new Error('Unauthorized');

    await db.entries.update(id, {
        deleted: true,
        lastUpdated: Date.now(),
        syncStatus: 'pending'
    });

    // Update customer balance
    await updateCustomerBalance(entry.customerId);
};

// ==================== STATISTICS ====================

export const getStatistics = async () => {
    const userId = getCurrentUserId();
    if (!userId) {
        return {
            totalCustomers: 0,
            totalReceivable: 0,
            totalPayable: 0,
            netBalance: 0
        };
    }

    const customers = await getAllCustomers();

    const stats = customers.reduce((acc, customer) => {
        acc.totalCustomers++;
        if (customer.balance > 0) {
            acc.totalReceivable += customer.balance;
        } else if (customer.balance < 0) {
            acc.totalPayable += Math.abs(customer.balance);
        }
        acc.netBalance += customer.balance;
        return acc;
    }, {
        totalCustomers: 0,
        totalReceivable: 0,
        totalPayable: 0,
        netBalance: 0
    });

    return stats;
};

// ==================== SYNC OPERATIONS ====================

export const getPendingSyncItems = async () => {
    const userId = getCurrentUserId();
    if (!userId) return { customers: [], entries: [] };

    // Use simple queries and filter in JavaScript
    const allCustomers = await db.customers
        .where('userId')
        .equals(userId)
        .toArray();

    const customers = allCustomers.filter(c => !c.deleted && c.syncStatus === 'pending');

    const allEntries = await db.entries
        .where('userId')
        .equals(userId)
        .toArray();

    const entries = allEntries.filter(e => !e.deleted && e.syncStatus === 'pending');

    return { customers, entries };
};

export const markAsSynced = async (type, id) => {
    if (type === 'customer') {
        await db.customers.update(id, { syncStatus: 'synced' });
    } else if (type === 'entry') {
        await db.entries.update(id, { syncStatus: 'synced' });
    }
};

export const getLastSyncTime = async () => {
    return localStorage.getItem('lastSyncTime') || 0;
};

export const setLastSyncTime = async (timestamp) => {
    localStorage.setItem('lastSyncTime', timestamp.toString());
};

export const markSyncError = async (type, id) => {
    if (type === 'customer') {
        await db.customers.update(id, { syncStatus: 'error' });
    } else if (type === 'entry') {
        await db.entries.update(id, { syncStatus: 'error' });
    }
};
