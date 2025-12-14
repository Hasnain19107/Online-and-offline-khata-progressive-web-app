import * as XLSX from 'xlsx';

export async function generateExcel(customer, entries) {
    // Create workbook
    const wb = XLSX.utils.book_new();

    // Business info
    const businessName = localStorage.getItem('businessName') || 'My Business';

    // Prepare data
    const headerData = [
        ['Customer Khata Report'],
        [''],
        ['Business:', businessName],
        ['Customer Name:', customer.name],
        ['Phone:', customer.phone || '-'],
        ['Address:', customer.address || '-'],
        ['Generated On:', new Date().toLocaleDateString('en-IN')],
        [''],
        ['Date', 'Description', 'Credit', 'Debit', 'Running Balance']
    ];

    const entryData = entries.map(entry => {
        const date = new Date(entry.createdAt).toLocaleDateString('en-IN');
        return [
            date,
            entry.description || '-',
            entry.type === 'credit' ? entry.amount : '',
            entry.type === 'debit' ? entry.amount : '',
            entry.runningBalance
        ];
    });

    // Calculate totals
    let totalCredit = 0;
    let totalDebit = 0;
    entries.forEach(entry => {
        if (entry.type === 'credit') totalCredit += entry.amount;
        else totalDebit += entry.amount;
    });
    const finalBalance = totalCredit - totalDebit;

    const summaryData = [
        [''],
        ['', 'Total Credit:', totalCredit],
        ['', 'Total Debit:', totalDebit],
        ['', 'Final Balance:', finalBalance]
    ];

    // Combine all data
    const allData = [...headerData, ...entryData, ...summaryData];

    // Create worksheet
    const ws = XLSX.utils.aoa_to_sheet(allData);

    // Set column widths
    ws['!cols'] = [
        { wch: 12 },  // Date
        { wch: 40 },  // Description
        { wch: 12 },  // Credit
        { wch: 12 },  // Debit
        { wch: 15 }   // Balance
    ];

    // Merge cells for title
    ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }  // Merge title row
    ];

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Khata');

    // Generate Excel file
    XLSX.writeFile(wb, `${customer.name.replace(/\s+/g, '_')}_Khata_${new Date().toISOString().split('T')[0]}.xlsx`);
}
