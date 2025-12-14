import { observeAuthState, logout } from './auth/authManager.js';
import {
    getAllCustomers,
    createCustomer,
    searchCustomers,
    getStatistics
} from './db/operations.js';
import { syncEngine } from './sync/syncEngine.js';
import { networkDetector } from './utils/networkDetector.js';
// import './styles/mobile.css'; // Temporarily disabled



// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

async function initializeApp() {
    // Check authentication
    observeAuthState(async (user) => {
        if (!user) {
            // Redirect to login
            window.location.href = '/login.html';
            return;
        }

        // User is authenticated
        // Step 1: Load app IMMEDIATELY from local data (offline-first!)
        await loadDashboard();
        setupSyncListeners();
        setupNetworkListeners();

        // Step 2: Sync in BACKGROUND (don't block UI)
        if (networkDetector.isOnline) {
            console.log('Starting background sync...');
            syncEngine.syncNow().then(() => {
                console.log('Background sync complete, refreshing dashboard...');
                loadDashboard(); // Refresh with synced data
            }).catch(err => {
                console.log('Background sync failed (will retry):', err.message);
            });
        }
    });
}

// ==================== DASHBOARD ====================
async function loadDashboard() {
    await loadStatistics();
    await loadCustomers();
}

async function loadStatistics() {
    const stats = await getStatistics();

    document.getElementById('totalCustomers').textContent = stats.totalCustomers;
    document.getElementById('totalReceivable').textContent = `PKR ${stats.totalReceivable.toFixed(2)}`;
    document.getElementById('totalPayable').textContent = `PKR ${stats.totalPayable.toFixed(2)}`;
    document.getElementById('netBalance').textContent = `PKR ${stats.netBalance.toFixed(2)}`;
}

async function loadCustomers() {
    const customers = await getAllCustomers();
    renderCustomers(customers);
}

function renderCustomers(customers) {
    const container = document.getElementById('customerList');

    if (customers.length === 0) {
        container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📝</div>
        <div class="empty-state-title">No customers yet</div>
        <div class="empty-state-description">Click the + button to add your first customer</div>
      </div>
    `;
        return;
    }

    container.innerHTML = customers.map(customer => `
    <div class="customer-item" onclick="window.location.replace('customer.html?id=${customer.id}&t=' + Date.now())" style="cursor: pointer;">
      <div class="customer-info">
        <h3>${customer.name}</h3>
        <div class="customer-phone">${customer.phone || 'No phone'}</div>
      </div>
      <div class="customer-balance ${customer.balance >= 0 ? 'positive' : 'negative'}">
        PKR ${Math.abs(customer.balance).toFixed(2)}
        ${customer.balance >= 0 ? '↑' : '↓'}
      </div>
    </div>
  `).join('');
}

// Navigate to customer detail page
window.openCustomerKhata = (customerId) => {
    window.location.href = `/customer.html?id=${customerId}`;
};

// ==================== SEARCH ====================
window.handleSearch = async (query) => {
    if (!query.trim()) {
        await loadCustomers();
        return;
    }

    const results = await searchCustomers(query);
    renderCustomers(results);
};

// ==================== ADD CUSTOMER ====================
window.openAddCustomerModal = () => {
    document.getElementById('addCustomerModal').classList.remove('hidden');
};

window.closeAddCustomerModal = () => {
    document.getElementById('addCustomerModal').classList.add('hidden');
    document.getElementById('addCustomerForm').reset();
};

window.handleAddCustomer = async (event) => {
    event.preventDefault();

    const formData = new FormData(event.target);
    const customerData = {
        name: formData.get('name'),
        phone: formData.get('phone'),
        address: formData.get('address')
    };

    try {
        await createCustomer(customerData);
        closeAddCustomerModal();
        await loadDashboard();
        showToast('Customer added successfully', 'success');

        // Trigger sync if online
        if (networkDetector.isOnline) {
            syncEngine.syncNow();
        }
    } catch (error) {
        showToast('Failed to add customer: ' + error.message, 'error');
    }
};

// ==================== NAVIGATION ====================
window.openCustomerKhata = (customerId) => {
    window.location.href = `/customer.html?id=${customerId}`;
};

// ==================== SYNC & NETWORK ====================
function setupSyncListeners() {
    syncEngine.addListener((data) => {
        updateSyncIndicator(data);
    });
}

function setupNetworkListeners() {
    networkDetector.addListener((status) => {
        updateNetworkStatus(status);
    });

    // Initial status
    updateNetworkStatus(networkDetector.getStatus());
}

function updateSyncIndicator(data) {
    const dot = document.getElementById('syncDot');
    const text = document.getElementById('syncText');
    const button = document.getElementById('syncButton');

    if (data.status === 'syncing') {
        dot.className = 'sync-dot syncing';
        text.textContent = data.message || 'Syncing...';
        button.disabled = true;
    } else if (data.status === 'synced') {
        dot.className = 'sync-dot';
        text.textContent = 'Synced';
        button.disabled = false;

        // Reload dashboard to show updated data
        loadDashboard();
    } else if (data.status === 'error') {
        dot.className = 'sync-dot offline';
        text.textContent = 'Sync Error';
        button.disabled = false;
    }
}

function updateNetworkStatus(status) {
    const dot = document.getElementById('syncDot');
    const text = document.getElementById('syncText');

    if (status === 'online') {
        dot.className = 'sync-dot';
        text.textContent = 'Online';
    } else {
        dot.className = 'sync-dot offline';
        text.textContent = 'Offline';
    }
}

window.handleManualSync = async () => {
    if (!networkDetector.isOnline) {
        showToast('No internet connection', 'error');
        return;
    }

    const result = await syncEngine.syncNow();

    if (result.success) {
        showToast(`Synced ${result.uploaded} items`, 'success');
    } else {
        showToast('Sync failed: ' + result.error, 'error');
    }
};

// ==================== AUTH ====================
window.handleLogout = async () => {
    const result = await logout();
    if (result.success) {
        window.location.href = '/login.html';
    }
};

// ==================== TOAST NOTIFICATIONS ====================
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Make showToast globally available
window.showToast = showToast;
