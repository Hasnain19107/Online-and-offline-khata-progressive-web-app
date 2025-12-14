import { observeAuthState } from './auth/authManager.js';
import {
    getCustomer,
    getRunningBalance,
    createEntry,
    calculateCustomerBalance
} from './db/operations.js';
import { syncEngine } from './sync/syncEngine.js';
import { networkDetector } from './utils/networkDetector.js';
import { generatePDF } from './export/pdfGenerator.js';
import { generateExcel } from './export/excelGenerator.js';
import { generateCSV } from './export/csvGenerator.js';

let currentCustomer = null;
let currentCustomerId = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    initializePage();
});

async function initializePage() {
    // Check authentication
    observeAuthState(async (user) => {
        if (!user) {
            window.location.href = '/login.html';
            return;
        }

        // Get customer ID from URL
        const params = new URLSearchParams(window.location.search);
        currentCustomerId = parseInt(params.get('id'));

        if (!currentCustomerId) {
            window.location.href = '/';
            return;
        }

        await loadCustomerData();
    });
}

// ==================== LOAD DATA ====================
async function loadCustomerData() {
    currentCustomer = await getCustomer(currentCustomerId);

    if (!currentCustomer) {
        showToast('Customer not found', 'error');
        setTimeout(() => window.location.href = '/', 2000);
        return;
    }

    renderCustomerHeader();
    await loadEntries();
}

function renderCustomerHeader() {
    const header = document.getElementById('customerHeader');
    header.innerHTML = `
    <div class="customer-name">${currentCustomer.name}</div>
    <div class="customer-details">
      ${currentCustomer.phone ? `<span>📞 ${currentCustomer.phone}</span>` : ''}
      ${currentCustomer.address ? `<span>📍 ${currentCustomer.address}</span>` : ''}
    </div>
  `;
}

async function loadEntries() {
    const entries = await getRunningBalance(currentCustomerId);

    // Update balance
    const balance = await calculateCustomerBalance(currentCustomerId);
    const balanceEl = document.getElementById('currentBalance');
    balanceEl.textContent = `PKR ${Math.abs(balance).toFixed(2)}`;
    balanceEl.style.color = balance >= 0 ? 'var(--color-credit)' : 'var(--color-debit)';

    // Render entries
    renderEntries(entries);
}

function renderEntries(entries) {
    const container = document.getElementById('entryList');

    if (entries.length === 0) {
        container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📝</div>
        <div class="empty-state-title">No entries yet</div>
        <div class="empty-state-description">Click + or − to add credit or debit entries</div>
      </div>
    `;
        return;
    }

    container.innerHTML = entries.map(entry => {
        const date = new Date(entry.createdAt);
        const formattedDate = date.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        return `
      <div class="entry-item">
        <div class="entry-info">
          <div class="entry-type ${entry.type}">${entry.type.toUpperCase()}</div>
          <div class="entry-description">${entry.description || 'No description'}</div>
          <div class="entry-date">${formattedDate}</div>
        </div>
        <div class="entry-amounts">
          <div class="entry-amount ${entry.type}">
            ${entry.type === 'credit' ? '+' : '−'}PKR ${entry.amount.toFixed(2)}
          </div>
          <div class="running-balance">
            Balance: PKR ${Math.abs(entry.runningBalance).toFixed(2)}
            ${entry.runningBalance >= 0 ? '↑' : '↓'}
          </div>
        </div>
      </div>
    `;
    }).join('');
}

// ==================== ADD ENTRY ====================
window.openAddEntryModal = (type) => {
    document.getElementById('entryType').value = type;
    document.getElementById('modalTitle').textContent = `Add ${type === 'credit' ? 'Credit' : 'Debit'} Entry`;
    document.getElementById('submitEntryBtn').textContent = `Add ${type === 'credit' ? 'Credit' : 'Debit'}`;
    document.getElementById('submitEntryBtn').className = `btn ${type === 'credit' ? 'btn-success' : 'btn-danger'}`;
    document.getElementById('addEntryModal').classList.remove('hidden');
};

window.closeAddEntryModal = () => {
    document.getElementById('addEntryModal').classList.add('hidden');
    document.getElementById('addEntryForm').reset();
};

window.closeModalOnOverlay = (event) => {
    if (event.target.classList.contains('modal-overlay')) {
        event.target.classList.add('hidden');
    }
};

window.handleAddEntry = async (event) => {
    event.preventDefault();

    const formData = new FormData(event.target);
    const entryData = {
        customerId: currentCustomerId,
        type: formData.get('type'),
        amount: parseFloat(formData.get('amount')),
        description: formData.get('description')
    };

    try {
        await createEntry(entryData);
        closeAddEntryModal();
        await loadEntries();
        showToast('Entry added successfully', 'success');

        // Trigger sync if online
        if (networkDetector.isOnline) {
            syncEngine.syncNow();
        }
    } catch (error) {
        showToast('Failed to add entry: ' + error.message, 'error');
    }
};

// ==================== EXPORT ====================
window.handleExport = () => {
    document.getElementById('exportModal').classList.remove('hidden');
};

window.closeExportModal = () => {
    document.getElementById('exportModal').classList.add('hidden');
};

window.exportPDF = async () => {
    try {
        const entries = await getRunningBalance(currentCustomerId);
        await generatePDF(currentCustomer, entries);
        showToast('PDF generated successfully', 'success');
        closeExportModal();
    } catch (error) {
        showToast('Failed to generate PDF: ' + error.message, 'error');
    }
};

window.exportExcel = async () => {
    try {
        const entries = await getRunningBalance(currentCustomerId);
        await generateExcel(currentCustomer, entries);
        showToast('Excel file generated successfully', 'success');
        closeExportModal();
    } catch (error) {
        showToast('Failed to generate Excel: ' + error.message, 'error');
    }
};

window.exportCSV = async () => {
    try {
        const entries = await getRunningBalance(currentCustomerId);
        await generateCSV(currentCustomer, entries);
        showToast('CSV file generated successfully', 'success');
        closeExportModal();
    } catch (error) {
        showToast('Failed to generate CSV: ' + error.message, 'error');
    }
};

// ==================== PRINT ====================
window.handlePrint = () => {
    window.print();
};

// ==================== NAVIGATION ====================
window.goBack = () => {
    window.location.href = '/';
};

// ==================== TOAST ====================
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

window.showToast = showToast;
