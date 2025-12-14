export async function generateCSV(customer, entries) {
    // CSV Header
    const businessName = localStorage.getItem('businessName') || 'My Business';

    let csv = `Customer Khata Report\n`;
    csv += `\n`;
    csv += `Business:,${businessName}\n`;
    csv += `Customer Name:,${customer.name}\n`;
    csv += `Phone:,${customer.phone || '-'}\n`;
    csv += `Address:,${customer.address || '-'}\n`;
    csv += `Generated On:,${new Date().toLocaleDateString('en-IN')}\n`;
    csv += `\n`;
    csv += `Date,Description,Credit,Debit,Running Balance\n`;

    // Entries
    entries.forEach(entry => {
        const date = new Date(entry.createdAt).toLocaleDateString('en-IN');
        const description = (entry.description || '-').replace(/,/g, ';'); // Replace commas to avoid CSV issues
        const credit = entry.type === 'credit' ? entry.amount.toFixed(2) : '';
        const debit = entry.type === 'debit' ? entry.amount.toFixed(2) : '';
        const balance = entry.runningBalance.toFixed(2);

        csv += `${date},${description},${credit},${debit},${balance}\n`;
    });

    // Summary
    let totalCredit = 0;
    let totalDebit = 0;
    entries.forEach(entry => {
        if (entry.type === 'credit') totalCredit += entry.amount;
        else totalDebit += entry.amount;
    });
    const finalBalance = totalCredit - totalDebit;

    csv += `\n`;
    csv += `,Total Credit:,${totalCredit.toFixed(2)}\n`;
    csv += `,Total Debit:,${totalDebit.toFixed(2)}\n`;
    csv += `,Final Balance:,${finalBalance.toFixed(2)}\n`;

    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `${customer.name.replace(/\s+/g, '_')}_Khata_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
