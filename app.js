// API Base URL
const API_URL = 'http://localhost:8081/api';

// State
let expenses = [];
let anomalies = [];
let currentChart = null;
let currentUser = null;
let currentRole = null;
let filteredExpenses = [];
let activeFilters = {
    category: '',
    minAmount: 0,
    maxAmount: Infinity,
    anomaliesOnly: false
};
let currentTheme = localStorage.getItem('theme') || 'dark';

// Mock users data
const users = {
    'user': { password: 'user123', role: 'user' },
    'admin': { password: 'admin123', role: 'admin' }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded');
    
    // Apply saved theme
    applyTheme(currentTheme);
    
    // Check if user is already logged in
    const savedUser = localStorage.getItem('currentUser');
    const savedRole = localStorage.getItem('currentRole');
    
    if (savedUser && savedRole) {
        currentUser = savedUser;
        currentRole = savedRole;
        showApp();
    } else {
        setupLoginListeners();
    }
});

// Login Setup
function setupLoginListeners() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
}

function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    if (users[username] && users[username].password === password && users[username].role === role) {
        currentUser = username;
        currentRole = role;
        
        // Save to localStorage
        localStorage.setItem('currentUser', username);
        localStorage.setItem('currentRole', role);
        
        showApp();
    } else {
        alert('Invalid credentials!');
    }
}

function showApp() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('appContainer').style.display = 'flex';
    document.getElementById('userDisplay').textContent = `${currentUser} (${currentRole})`;

    // Show/hide admin nav
    const adminNav = document.querySelector('[data-page="admin"]');
    if (currentRole === 'admin') {
        adminNav.style.display = 'flex';
    } else {
        adminNav.style.display = 'none';
    }

    setupEventListeners();
    loadData();
}

// Setup Event Listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            showPage(page);
            updateActiveNav(item);
        });
    });

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Buttons - with null checks
    const addBtn = document.getElementById('addBtn');
    if (addBtn) addBtn.addEventListener('click', showAddModal);
    
    const headerAddBtn = document.getElementById('headerAddBtn');
    if (headerAddBtn) headerAddBtn.addEventListener('click', showAddModal);
    
    const addTransBtn = document.getElementById('addTransBtn');
    if (addTransBtn) addTransBtn.addEventListener('click', showAddModal);
    
    const scanBtn = document.getElementById('scanBtn');
    if (scanBtn) scanBtn.addEventListener('click', runScan);
    
    const deleteBtn = document.getElementById('deleteBtn');
    if (deleteBtn) deleteBtn.addEventListener('click', deleteTransaction);
    
    const uploadBtn = document.getElementById('uploadBtn');
    if (uploadBtn) uploadBtn.addEventListener('click', uploadFile);
    
    const pieChartBtn = document.getElementById('pieChartBtn');
    if (pieChartBtn) pieChartBtn.addEventListener('click', () => showChart('pie'));
    
    const barChartBtn = document.getElementById('barChartBtn');
    if (barChartBtn) barChartBtn.addEventListener('click', () => showChart('bar'));
    
    const downloadPdfBtn = document.getElementById('downloadPdfBtn');
    if (downloadPdfBtn) downloadPdfBtn.addEventListener('click', downloadPDF);
    
    const clearAllBtn = document.getElementById('clearAllBtn');
    if (clearAllBtn) clearAllBtn.addEventListener('click', clearAllData);
    
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) exportBtn.addEventListener('click', exportData);

    // Filter button
    const filterBtn = document.getElementById('filterBtn');
    if (filterBtn) filterBtn.addEventListener('click', showFilterModal);
    
    const filterForm = document.getElementById('filterForm');
    if (filterForm) filterForm.addEventListener('submit', applyFilters);
    
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');
    if (resetFiltersBtn) resetFiltersBtn.addEventListener('click', resetFilters);
    
    const filterClose = document.getElementById('filterClose');
    if (filterClose) filterClose.addEventListener('click', closeFilterModal);
    
    // Theme toggle
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) themeToggle.addEventListener('click', toggleTheme);

    // Modal
    const closeBtn = document.querySelector('.close');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    
    const addForm = document.getElementById('addForm');
    if (addForm) addForm.addEventListener('submit', addExpense);
    
    const fileInput = document.getElementById('fileInput');
    if (fileInput) fileInput.addEventListener('change', handleFileUpload);
}

function logout() {
    currentUser = null;
    currentRole = null;
    expenses = [];
    anomalies = [];
    
    // Clear localStorage
    localStorage.removeItem('currentUser');
    localStorage.removeItem('currentRole');
    
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('appContainer').style.display = 'none';
    document.getElementById('loginForm').reset();
}

// Page Navigation
function showPage(pageName) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageName).classList.add('active');
    
    if (pageName === 'dashboard') {
        updateDashboard();
    } else if (pageName === 'transactions') {
        loadTransactionsTable();
    } else if (pageName === 'admin') {
        updateAdminDashboard();
    }
}

function updateActiveNav(item) {
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
    });
    item.classList.add('active');
}

// Load Data
async function loadData() {
    try {
        const response = await fetch(`${API_URL}/expenses`);
        expenses = await response.json();
        
        const anomResponse = await fetch(`${API_URL}/anomalies`);
        anomalies = await anomResponse.json();
        
        updateDashboard();
    } catch (error) {
        console.log('API not available, using demo data');
        expenses = [
            { id: 1, date: '2024-02-01', category: 'Groceries', amount: 500, anomalyScore: 0 },
            { id: 2, date: '2024-02-02', category: 'Transport', amount: 150, anomalyScore: 0 },
            { id: 3, date: '2024-02-03', category: 'Entertainment', amount: 300, anomalyScore: 0 },
        ];
        updateDashboard();
    }
}

// Update Dashboard
function updateDashboard() {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const average = expenses.length > 0 ? total / expenses.length : 0;
    const anomalyCount = anomalies.length;

    document.getElementById('totalExpenses').textContent = '₹' + total.toFixed(2);
    document.getElementById('transactionCount').textContent = expenses.length;
    document.getElementById('anomalyCount').textContent = anomalyCount;
    document.getElementById('averageExpense').textContent = '₹' + average.toFixed(2);

    // Recent Transactions
    const recentContainer = document.getElementById('recentTransactions');
    recentContainer.innerHTML = '';
    expenses.slice(0, 6).forEach(exp => {
        const isAnomaly = anomalies.some(a => a.id === exp.id);
        const card = document.createElement('div');
        card.className = 'transaction-card';
        card.innerHTML = `
            <div class="transaction-card-header">
                <span class="transaction-category">${exp.category}</span>
                <span class="transaction-amount ${isAnomaly ? 'risk' : ''}">₹${exp.amount.toFixed(2)}</span>
            </div>
            <div class="transaction-date">${exp.date}</div>
            ${isAnomaly ? `<div style="color: #ff6b6b; font-size: 11px; margin-top: 5px;">⚠️ Anomaly Detected</div>` : ''}
        `;
        recentContainer.appendChild(card);
    });

    // Charts - with small delay to ensure DOM is ready
    setTimeout(() => {
        drawPieChart();
        drawBarChart();
    }, 100);
}

// Update Admin Dashboard
async function updateAdminDashboard() {
    try {
        // Fetch real stats
        const statsResponse = await fetch(`${API_URL}/stats`);
        const stats = await statsResponse.json();
        
        const usersResponse = await fetch(`${API_URL}/users`);
        const users = await usersResponse.json();
        
        document.getElementById('adminTotalExpenses').textContent = '₹' + stats.totalExpenses.toFixed(2);
        document.getElementById('adminTotalAnomalies').textContent = stats.anomalyCount;
        document.getElementById('totalUsers').textContent = users.length;

        // User Metrics
        const usersGrid = document.getElementById('usersGrid');
        usersGrid.innerHTML = '';

        users.forEach(user => {
            const card = document.createElement('div');
            card.className = 'user-card';
            card.innerHTML = `
                <h3>👤 ${user.username}</h3>
                <div class="user-metric">
                    <span class="user-metric-label">Total Expenses:</span>
                    <span class="user-metric-value">₹${user.totalExpenses.toFixed(2)}</span>
                </div>
                <div class="user-metric">
                    <span class="user-metric-label">Transactions:</span>
                    <span class="user-metric-value">${user.transactionCount}</span>
                </div>
                <div class="user-metric">
                    <span class="user-metric-label">Average:</span>
                    <span class="user-metric-value">₹${user.averageExpense.toFixed(2)}</span>
                </div>
                <div class="user-metric">
                    <span class="user-metric-label">Anomalies:</span>
                    <span class="user-metric-value">${user.anomalyCount}</span>
                </div>
                <div class="user-metric">
                    <span class="user-metric-label">Status:</span>
                    <span class="user-metric-value">${user.status}</span>
                </div>
            `;
            usersGrid.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading admin data:', error);
        alert('Could not load admin data. Make sure the API server is running on port 8080');
    }
}

// Draw Pie Chart
function drawPieChart() {
    const ctx = document.getElementById('pieChart');
    if (!ctx) return;

    const categories = {};
    expenses.forEach(exp => {
        categories[exp.category] = (categories[exp.category] || 0) + exp.amount;
    });

    if (Object.keys(categories).length === 0) {
        return;
    }

    if (currentChart) currentChart.destroy();

    const glossyColors = [
        '#FF6B6B',  // Vibrant Red
        '#4ECDC4',  // Turquoise
        '#45B7D1',  // Sky Blue
        '#FFA07A',  // Light Salmon
        '#98D8C8',  // Mint
        '#F7DC6F',  // Golden Yellow
        '#BB8FCE',  // Purple
        '#85C1E2',  // Light Blue
        '#F8B88B',  // Peach
        '#A8E6CF'   // Light Green
    ];

    currentChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categories),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: glossyColors.slice(0, Object.keys(categories).length),
                borderColor: '#0a0e27',
                borderWidth: 3,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#ffffff',
                        font: { size: 13, weight: 'bold' },
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: '#ffffff',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: true
                }
            }
        }
    });
}

// Draw Bar Chart
function drawBarChart() {
    const ctx = document.getElementById('barChart');
    if (!ctx) return;

    const categories = {};
    expenses.forEach(exp => {
        categories[exp.category] = (categories[exp.category] || 0) + exp.amount;
    });

    if (Object.keys(categories).length === 0) {
        return;
    }

    if (currentChart) currentChart.destroy();

    const glossyColors = [
        '#FF6B6B',  // Vibrant Red
        '#4ECDC4',  // Turquoise
        '#45B7D1',  // Sky Blue
        '#FFA07A',  // Light Salmon
        '#98D8C8',  // Mint
        '#F7DC6F',  // Golden Yellow
        '#BB8FCE',  // Purple
        '#85C1E2',  // Light Blue
        '#F8B88B',  // Peach
        '#A8E6CF'   // Light Green
    ];

    currentChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(categories),
            datasets: [{
                label: 'Amount (₹)',
                data: Object.values(categories),
                backgroundColor: glossyColors.slice(0, Object.keys(categories).length),
                borderColor: '#ffffff',
                borderWidth: 2,
                borderRadius: 8,
                hoverBackgroundColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#ffffff',
                        font: { size: 12 }
                    },
                    grid: {
                        color: 'rgba(255,255,255,0.1)',
                        drawBorder: false
                    }
                },
                x: {
                    ticks: {
                        color: '#ffffff',
                        font: { size: 12 }
                    },
                    grid: {
                        display: false
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: '#ffffff',
                        font: { size: 13, weight: 'bold' }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: '#ffffff',
                    borderWidth: 1,
                    padding: 12
                }
            }
        }
    });
}

// Load Transactions Table
function loadTransactionsTable() {
    const tbody = document.getElementById('transactionsTableBody');
    tbody.innerHTML = '';
    
    // Use filtered expenses if filters are active, otherwise use all expenses
    const displayExpenses = filteredExpenses.length > 0 && (activeFilters.category || activeFilters.minAmount > 0 || activeFilters.maxAmount < Infinity || activeFilters.anomaliesOnly) 
        ? filteredExpenses 
        : expenses;
    
    if (displayExpenses.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="6" style="text-align: center; color: #a0a0a0; padding: 20px;">No transactions found</td>';
        tbody.appendChild(row);
        return;
    }
    
    displayExpenses.forEach(exp => {
        const isAnomaly = anomalies.some(a => a.id === exp.id);
        const anomalyInfo = anomalies.find(a => a.id === exp.id);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${exp.id}</td>
            <td>${exp.date}</td>
            <td>${exp.category}</td>
            <td>₹${exp.amount.toFixed(2)}</td>
            <td>${isAnomaly ? `⚠️ ANOMALY<br><small>${anomalyInfo.reason || 'Detected'}</small>` : '✓ OK'}</td>
            <td><input type="checkbox" data-id="${exp.id}"></td>
        `;
        tbody.appendChild(row);
    });
}

// Add Expense
function showAddModal() {
    document.getElementById('addModal').style.display = 'block';
}

function closeModal() {
    document.getElementById('addModal').style.display = 'none';
}

function addExpense(e) {
    e.preventDefault();
    const category = document.getElementById('category').value;
    const amount = parseFloat(document.getElementById('amount').value);

    if (!category || !amount || amount <= 0) {
        alert('Please enter valid category and amount');
        return;
    }

    const newExpense = {
        date: new Date().toISOString().split('T')[0],
        category,
        amount
    };

    console.log('Adding expense:', newExpense);

    fetch(`${API_URL}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newExpense)
    })
    .then(response => {
        console.log('Response status:', response.status);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        console.log('Success:', data);
        document.getElementById('addForm').reset();
        closeModal();
        
        // Reload data and update UI immediately
        setTimeout(() => {
            loadData();
            showPage('dashboard');
        }, 300);
        
        alert('Expense added successfully!');
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Error adding expense. Make sure the API server is running on port 8081.\n\nError: ' + error.message);
    });
}

// Delete Transaction
function deleteTransaction() {
    const checkboxes = document.querySelectorAll('input[type="checkbox"]:checked');
    if (checkboxes.length === 0) {
        alert('Please select a transaction to delete');
        return;
    }

    const idsToDelete = [];
    checkboxes.forEach(checkbox => {
        idsToDelete.push(parseInt(checkbox.dataset.id));
    });

    // Delete all selected transactions
    Promise.all(idsToDelete.map(id => 
        fetch(`${API_URL}/expenses?id=${id}`, { method: 'DELETE' })
    ))
    .then(() => {
        console.log('Deleted transactions:', idsToDelete);
        
        // Reload data and update UI immediately
        setTimeout(() => {
            loadData();
            loadTransactionsTable();
            showPage('transactions');
        }, 300);
        
        alert(`${idsToDelete.length} transaction(s) deleted!`);
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Error deleting transaction');
    });
}

// Run Scan
function runScan() {
    if (expenses.length < 1) {
        alert('Need at least 1 expense to detect anomalies');
        return;
    }

    anomalies = [];
    
    // Calculate statistics
    const amounts = expenses.map(e => e.amount).sort((a, b) => a - b);
    const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const variance = amounts.reduce((sum, e) => sum + Math.pow(e - mean, 2), 0) / amounts.length;
    const stdDev = Math.sqrt(variance);

    // Calculate IQR
    const q1Index = Math.floor(amounts.length / 4);
    const q3Index = Math.floor(3 * amounts.length / 4);
    const q1 = amounts[q1Index];
    const q3 = amounts[q3Index];
    const iqr = q3 - q1;
    const upperLimit = q3 + (1.5 * iqr);
    const lowerLimit = Math.max(0, q1 - (1.5 * iqr));

    // Calculate median
    const median = amounts.length % 2 === 0 
        ? (amounts[amounts.length / 2 - 1] + amounts[amounts.length / 2]) / 2 
        : amounts[Math.floor(amounts.length / 2)];

    console.log('=== ANOMALY DETECTION STATS ===');
    console.log('Total Expenses:', expenses.length);
    console.log('Mean: ₹' + mean.toFixed(2));
    console.log('Median: ₹' + median.toFixed(2));
    console.log('StdDev: ₹' + stdDev.toFixed(2));
    console.log('Q1: ₹' + q1.toFixed(2) + ', Q3: ₹' + q3.toFixed(2) + ', IQR: ₹' + iqr.toFixed(2));
    console.log('Upper Limit: ₹' + upperLimit.toFixed(2));
    console.log('Lower Limit: ₹' + lowerLimit.toFixed(2));

    expenses.forEach(exp => {
        const zScore = stdDev > 0 ? (exp.amount - mean) / stdDev : 0;
        const absZScore = Math.abs(zScore);
        let isAnomaly = false;
        let reason = '';
        let severity = '';

        // Method 1: Z-Score based detection (most sensitive)
        if (absZScore > 3.0) {
            reason = `CRITICAL Z-Score: ${absZScore.toFixed(2)} (>3σ deviation - Extreme outlier)`;
            isAnomaly = true;
            severity = 'CRITICAL';
        } else if (absZScore > 2.5) {
            reason = `HIGH Z-Score: ${absZScore.toFixed(2)} (2.5-3σ deviation - Very unusual)`;
            isAnomaly = true;
            severity = 'HIGH';
        } else if (absZScore > 2.0) {
            reason = `MODERATE Z-Score: ${absZScore.toFixed(2)} (2-2.5σ deviation - Significant outlier)`;
            isAnomaly = true;
            severity = 'MODERATE';
        } 
        // Method 2: IQR based detection
        else if (exp.amount > upperLimit) {
            reason = `IQR OUTLIER: ₹${exp.amount.toFixed(2)} exceeds upper limit ₹${upperLimit.toFixed(2)} (Z-Score: ${absZScore.toFixed(2)})`;
            isAnomaly = true;
            severity = 'HIGH';
        } 
        // Method 3: Percentage deviation from median (for small datasets)
        else if (expenses.length <= 5) {
            const percentDev = Math.abs((exp.amount - median) / median) * 100;
            if (percentDev > 100) {  // More than 100% deviation from median
                reason = `EXTREME DEVIATION: ${percentDev.toFixed(0)}% from median (₹${median.toFixed(2)})`;
                isAnomaly = true;
                severity = 'CRITICAL';
            }
        }

        if (isAnomaly) {
            exp.anomalyScore = absZScore;
            anomalies.push({
                ...exp,
                reason: reason,
                severity: severity
            });
            console.log(`✓ ANOMALY [${severity}]: ${exp.category} - ₹${exp.amount.toFixed(2)} - ${reason}`);
        } else {
            console.log(`✗ NORMAL: ${exp.category} - ₹${exp.amount.toFixed(2)} - Z-Score: ${absZScore.toFixed(2)}`);
        }
    });

    updateDashboard();
    alert(`Scan complete! ${anomalies.length} anomalies detected.\n\nMean: ₹${mean.toFixed(2)}\nMedian: ₹${median.toFixed(2)}\nStd Dev: ₹${stdDev.toFixed(2)}`);
}

// Upload File
function uploadFile() {
    document.getElementById('fileInput').click();
}

function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const csv = event.target.result;
        const lines = csv.split('\n');
        let count = 0;
        const uploadPromises = [];

        lines.forEach((line, index) => {
            if (index === 0 || line.trim() === '') return;
            
            const [date, category, amount] = line.split(',');
            if (date && category && amount) {
                const expense = {
                    date: date.trim(),
                    category: category.trim(),
                    amount: parseFloat(amount.trim())
                };
                
                uploadPromises.push(
                    fetch(`${API_URL}/expenses`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(expense)
                    }).catch(error => console.error('Error:', error))
                );
                
                count++;
            }
        });

        Promise.all(uploadPromises).then(() => {
            setTimeout(() => {
                loadData();
                showPage('dashboard');
            }, 500);
            alert(`Successfully imported ${count} expenses!`);
        });
    };
    reader.readAsText(file);
}

// Show Chart
function showChart(type) {
    const ctx = document.getElementById('reportChart');
    if (!ctx) return;

    if (currentChart) currentChart.destroy();

    const categories = {};
    expenses.forEach(exp => {
        categories[exp.category] = (categories[exp.category] || 0) + exp.amount;
    });

    const glossyColors = [
        '#FF6B6B',  // Vibrant Red
        '#4ECDC4',  // Turquoise
        '#45B7D1',  // Sky Blue
        '#FFA07A',  // Light Salmon
        '#98D8C8',  // Mint
        '#F7DC6F',  // Golden Yellow
        '#BB8FCE',  // Purple
        '#85C1E2',  // Light Blue
        '#F8B88B',  // Peach
        '#A8E6CF'   // Light Green
    ];

    if (type === 'pie') {
        currentChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(categories),
                datasets: [{
                    data: Object.values(categories),
                    backgroundColor: glossyColors.slice(0, Object.keys(categories).length),
                    borderColor: '#0a0e27',
                    borderWidth: 3,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff',
                            font: { size: 13, weight: 'bold' },
                            padding: 20
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#ffffff',
                        borderWidth: 1,
                        padding: 12
                    }
                }
            }
        });
    } else {
        currentChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: Object.keys(categories),
                datasets: [{
                    label: 'Amount (₹)',
                    data: Object.values(categories),
                    backgroundColor: glossyColors.slice(0, Object.keys(categories).length),
                    borderColor: '#ffffff',
                    borderWidth: 2,
                    borderRadius: 8,
                    hoverBackgroundColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: '#ffffff',
                            font: { size: 12 }
                        },
                        grid: {
                            color: 'rgba(255,255,255,0.1)',
                            drawBorder: false
                        }
                    },
                    x: {
                        ticks: {
                            color: '#ffffff',
                            font: { size: 12 }
                        },
                        grid: {
                            display: false
                        }
                    }
                },
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff',
                            font: { size: 13, weight: 'bold' }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#ffffff',
                        borderWidth: 1,
                        padding: 12
                    }
                }
            }
        });
    }
}

// Download PDF
function downloadPDF() {
    const content = generatePDFContent();
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
    element.setAttribute('download', `expense_report_${new Date().toISOString().split('T')[0]}.txt`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    alert('Report downloaded!');
}

function generatePDFContent() {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const average = expenses.length > 0 ? total / expenses.length : 0;

    let content = 'EXPENSE ANALYSIS REPORT\n';
    content += `Date: ${new Date().toISOString().split('T')[0]}\n\n`;
    content += `Total Expenses: ₹${total.toFixed(2)}\n`;
    content += `Transactions: ${expenses.length}\n`;
    content += `Average: ₹${average.toFixed(2)}\n`;
    content += `Anomalies: ${anomalies.length}\n\n`;
    content += 'TRANSACTIONS:\n';
    expenses.forEach(exp => {
        content += `${exp.date} | ${exp.category} | ₹${exp.amount.toFixed(2)}\n`;
    });

    return content;
}

// Clear All Data
function clearAllData() {
    if (confirm('Are you sure? This will delete ALL transactions and reset IDs to 1. This cannot be undone.')) {
        // Delete all expenses from API
        fetch(`${API_URL}/expenses?clearAll=true`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('All data cleared:', data);
            expenses = [];
            anomalies = [];
            
            // Reload data and update UI
            setTimeout(() => {
                loadData();
                showPage('dashboard');
            }, 300);
            
            alert('All transactions deleted and ID reset to 1!');
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Error clearing data. Make sure the API server is running.');
        });
    }
}

// Export Data
function exportData() {
    const csv = 'Date,Category,Amount\n' + 
        expenses.map(e => `${e.date},${e.category},${e.amount}`).join('\n');
    
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    element.setAttribute('download', `expenses_${new Date().toISOString().split('T')[0]}.csv`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    alert('Data exported!');
}

// Close modal when clicking outside
window.addEventListener('click', (event) => {
    const modal = document.getElementById('addModal');
    if (event.target === modal) {
        modal.style.display = 'none';
    }
    
    const filterModal = document.getElementById('filterModal');
    if (event.target === filterModal) {
        filterModal.style.display = 'none';
    }
});

// Theme Functions
function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', currentTheme);
    applyTheme(currentTheme);
}

function applyTheme(theme) {
    const html = document.documentElement;
    const themeToggle = document.getElementById('themeToggle');
    
    if (theme === 'light') {
        html.setAttribute('data-theme', 'light');
        if (themeToggle) themeToggle.textContent = '🌙 Dark Mode';
    } else {
        html.setAttribute('data-theme', 'dark');
        if (themeToggle) themeToggle.textContent = '☀️ Light Mode';
    }
}

// Filter Functions
function showFilterModal() {
    document.getElementById('filterModal').style.display = 'block';
    
    // Populate category options from existing expenses
    const categories = [...new Set(expenses.map(e => e.category.toLowerCase()))];
    const categorySelect = document.getElementById('filterCategory');
    
    // Keep existing options and add dynamic ones
    const existingOptions = Array.from(categorySelect.options).map(o => o.value);
    categories.forEach(cat => {
        if (!existingOptions.includes(cat)) {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
            categorySelect.appendChild(option);
        }
    });
}

function closeFilterModal() {
    document.getElementById('filterModal').style.display = 'none';
}

function applyFilters(e) {
    e.preventDefault();
    
    const category = document.getElementById('filterCategory').value.toLowerCase();
    const minAmount = parseFloat(document.getElementById('filterMinAmount').value) || 0;
    const maxAmount = parseFloat(document.getElementById('filterMaxAmount').value) || Infinity;
    const anomaliesOnly = document.getElementById('filterAnomalies').checked;
    
    activeFilters = { category, minAmount, maxAmount, anomaliesOnly };
    
    // Apply filters
    filteredExpenses = expenses.filter(exp => {
        let match = true;
        
        if (category && exp.category.toLowerCase() !== category) match = false;
        if (exp.amount < minAmount || exp.amount > maxAmount) match = false;
        if (anomaliesOnly && !anomalies.some(a => a.id === exp.id)) match = false;
        
        return match;
    });
    
    console.log('Filters applied:', activeFilters);
    console.log('Filtered expenses:', filteredExpenses.length);
    
    closeFilterModal();
    loadTransactionsTable();
    alert(`Filters applied! Found ${filteredExpenses.length} matching transactions.`);
}

function resetFilters() {
    document.getElementById('filterCategory').value = '';
    document.getElementById('filterMinAmount').value = '';
    document.getElementById('filterMaxAmount').value = '';
    document.getElementById('filterAnomalies').checked = false;
    
    activeFilters = {
        category: '',
        minAmount: 0,
        maxAmount: Infinity,
        anomaliesOnly: false
    };
    
    filteredExpenses = [...expenses];
    
    console.log('Filters reset');
    closeFilterModal();
    loadTransactionsTable();
    alert('Filters reset! Showing all transactions.');
}

// ==================== K-MEANS CLUSTERING ====================

let clusters = [];
let clusteringChart = null;

// Setup clustering event listeners
function setupClusteringListeners() {
    const runClusteringBtn = document.getElementById('runClusteringBtn');
    if (runClusteringBtn) {
        runClusteringBtn.addEventListener('click', runKMeansClustering);
    }
    
    const viewClustersBtn = document.getElementById('viewClustersBtn');
    if (viewClustersBtn) {
        viewClustersBtn.addEventListener('click', viewClusterDetails);
    }
}

// Initialize clustering on page load
document.addEventListener('DOMContentLoaded', () => {
    // Add clustering listeners after a short delay
    setTimeout(setupClusteringListeners, 500);
});

// K-Means Clustering Algorithm
function runKMeansClustering() {
    if (expenses.length < 2) {
        alert('Need at least 2 expenses for clustering');
        return;
    }

    const k = parseInt(document.getElementById('kValue').value);
    
    if (expenses.length < k) {
        alert(`Need at least ${k} expenses for ${k} clusters`);
        return;
    }

    // Create category mapping
    const categories = [...new Set(expenses.map(e => e.category))];
    const categoryMap = {};
    categories.forEach((cat, idx) => {
        categoryMap[cat] = idx;
    });

    // Prepare data points
    const points = expenses.map(exp => ({
        expense: exp,
        amount: exp.amount,
        categoryValue: categoryMap[exp.category]
    }));

    // Initialize centroids randomly
    let centroids = [];
    const minAmount = Math.min(...points.map(p => p.amount));
    const maxAmount = Math.max(...points.map(p => p.amount));
    const maxCategory = categories.length - 1;

    for (let i = 0; i < k; i++) {
        centroids.push({
            amount: minAmount + Math.random() * (maxAmount - minAmount),
            categoryValue: Math.floor(Math.random() * (maxCategory + 1))
        });
    }

    // Run k-means iterations
    const maxIterations = 100;
    const clustersResult = Array.from({ length: k }, (_, i) => ({
        id: i,
        centroid: centroids[i],
        expenses: [],
        category: categories[Math.floor(categories.length * i / k)] || categories[0]
    }));

    for (let iteration = 0; iteration < maxIterations; iteration++) {
        // Clear cluster assignments
        clustersResult.forEach(c => c.expenses = []);

        // Assign points to nearest centroid
        points.forEach(point => {
            let minDist = Infinity;
            let nearestIdx = 0;

            centroids.forEach((centroid, idx) => {
                const dist = calculateDistance(point, centroid, maxAmount, maxCategory);
                if (dist < minDist) {
                    minDist = dist;
                    nearestIdx = idx;
                }
            });

            clustersResult[nearestIdx].expenses.push(point);
        });

        // Update centroids
        const oldCentroids = [...centroids];
        centroids = clustersResult.map(cluster => {
            if (cluster.expenses.length === 0) {
                return oldCentroids[cluster.id];
            }
            return {
                amount: cluster.expenses.reduce((sum, p) => sum + p.amount, 0) / cluster.expenses.length,
                categoryValue: cluster.expenses.reduce((sum, p) => sum + p.categoryValue, 0) / cluster.expenses.length
            };
        });
        clustersResult.forEach((c, i) => c.centroid = centroids[i]);

        // Check convergence
        let converged = true;
        for (let i = 0; i < k; i++) {
            if (calculateDistance(
                { amount: oldCentroids[i].amount, categoryValue: oldCentroids[i].categoryValue },
                centroids[i], maxAmount, maxCategory) > 0.01) {
                converged = false;
                break;
            }
        }

        if (converged) {
            console.log(`K-means converged after ${iteration + 1} iterations`);
            break;
        }
    }

    clusters = clustersResult;
    
    // Generate analysis text
    let analysis = `K-Means Clustering Analysis (k=${k}):\n\n`;
    
    clustersResult.forEach((cluster, idx) => {
        analysis += `Cluster ${idx + 1}:\n`;
        analysis += `  Size: ${cluster.expenses.length} expenses\n`;
        analysis += `  Centroid Amount: ₹${cluster.centroid.amount.toFixed(2)}\n`;
        
        // Find dominant category
        const catCount = {};
        cluster.expenses.forEach(p => {
            catCount[p.expense.category] = (catCount[p.expense.category] || 0) + 1;
        });
        const dominant = Object.entries(catCount).sort((a, b) => b[1] - a[1])[0];
        analysis += `  Dominant Category: ${dominant ? dominant[0] : 'N/A'}\n`;
        
        if (cluster.expenses.length > 0) {
            const amounts = cluster.expenses.map(p => p.amount);
            const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
            const min = Math.min(...amounts);
            const max = Math.max(...amounts);
            analysis += `  Amount Range: ₹${min.toFixed(2)} - ₹${max.toFixed(2)}\n`;
            analysis += `  Average Amount: ₹${avg.toFixed(2)}\n`;
        }
        analysis += '\n';
    });

    document.getElementById('clusteringAnalysis').innerText = analysis;

    // Visualize clusters
    visualizeClusters();

    alert(`Clustering completed! Found ${clustersResult.length} clusters.`);
}

// Calculate weighted distance
function calculateDistance(point, centroid, maxAmount, maxCategory) {
    const amountNorm = (point.amount - centroid.amount) / (maxAmount || 1);
    const catNorm = (point.categoryValue - centroid.categoryValue) / Math.max(maxCategory, 1);
    return Math.sqrt(0.7 * amountNorm * amountNorm + 0.3 * catNorm * catNorm);
}

// Visualize clusters
function visualizeClusters() {
    const canvas = document.getElementById('clusterCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const container = canvas.parentElement;
    
    canvas.width = container.clientWidth || 400;
    canvas.height = container.clientHeight || 300;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (clusters.length === 0) {
        ctx.fillStyle = '#888';
        ctx.font = '14px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('Run clustering to see visualization', canvas.width / 2, canvas.height / 2);
        return;
    }

    const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F'
    ];

    const minAmount = Math.min(...expenses.map(e => e.amount));
    const maxAmount = Math.max(...expenses.map(e => e.amount));
    const categories = [...new Set(expenses.map(e => e.category))];
    
    const padding = 40;
    const plotWidth = canvas.width - 2 * padding;
    const plotHeight = canvas.height - 2 * padding;

    // Draw axes
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, canvas.height - padding);
    ctx.stroke();

    // Draw axis labels
    ctx.fillStyle = '#aaa';
    ctx.font = '10px Segoe UI';
    ctx.textAlign = 'center';
    
    // X-axis labels (amounts)
    for (let i = 0; i <= 5; i++) {
        const amount = minAmount + (maxAmount - minAmount) * i / 5;
        const x = padding + (plotWidth * i) / 5;
        ctx.fillText(`₹${amount.toFixed(0)}`, x, canvas.height - padding + 15);
    }
    
    // Y-axis labels (categories)
    categories.forEach((cat, i) => {
        const y = padding + (plotHeight * i) / Math.max(categories.length - 1, 1);
        ctx.textAlign = 'right';
        ctx.fillText(cat.substring(0, 8), padding - 5, y + 4);
    });

    // Draw points
    clusters.forEach((cluster, clusterIdx) => {
        ctx.fillStyle = colors[clusterIdx % colors.length];
        
        cluster.expenses.forEach(point => {
            const x = padding + (point.amount - minAmount) / (maxAmount - minAmount || 1) * plotWidth;
            const y = padding + (categories.indexOf(point.expense.category) / Math.max(categories.length - 1, 1)) * plotHeight;
            
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
        });

        // Draw centroid
        const cx = padding + (cluster.centroid.amount - minAmount) / (maxAmount - minAmount || 1) * plotWidth;
        const cy = padding + (cluster.centroid.categoryValue / Math.max(categories.length - 1, 1)) * plotHeight;
        
        ctx.fillStyle = colors[clusterIdx % colors.length];
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 8, cy);
        ctx.lineTo(cx, cy + 8);
        ctx.lineTo(cx - 8, cy);
        ctx.closePath();
        ctx.fill();
    });

    // Draw legend
    ctx.textAlign = 'left';
    let legendY = 20;
    clusters.forEach((cluster, i) => {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(canvas.width - 100, legendY, 12, 12);
        ctx.fillStyle = '#fff';
        ctx.fillText(`Cluster ${i + 1} (${cluster.expenses.length})`, canvas.width - 85, legendY + 10);
        legendY += 18;
    });
}

// View cluster details
function viewClusterDetails() {
    if (clusters.length === 0) {
        alert('Please run clustering first');
        return;
    }

    const detailsSection = document.getElementById('clusterDetails');
    const tabsContainer = document.getElementById('clusterTabs');
    const contentContainer = document.getElementById('clusterContent');

    detailsSection.style.display = 'block';
    tabsContainer.innerHTML = '';
    contentContainer.innerHTML = '';

    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F'];

    clusters.forEach((cluster, idx) => {
        const tab = document.createElement('button');
        tab.className = 'cluster-tab';
        tab.style.cssText = `padding: 10px 20px; margin: 5px; border: none; border-radius: 5px; cursor: pointer; background: ${colors[idx % colors.length]}; color: white; font-weight: bold;`;
        tab.textContent = `Cluster ${idx + 1} (${cluster.expenses.length})`;
        tab.onclick = () => showClusterTab(idx);
        tabsContainer.appendChild(tab);

        const content = document.createElement('div');
        content.id = `cluster-content-${idx}`;
        content.style.display = 'none';
        
        const amounts = cluster.expenses.map(p => p.amount);
        const avg = amounts.length > 0 ? amounts.reduce((a, b) => a + b, 0) / amounts.length : 0;
        const min = amounts.length > 0 ? Math.min(...amounts) : 0;
        const max = amounts.length > 0 ? Math.max(...amounts) : 0;
        
        let tableRows = cluster.expenses.map(p => 
            `<tr style="border-bottom: 1px solid #444;">
                <td style="padding: 8px;">${p.expense.id}</td>
                <td>${p.expense.date}</td>
                <td>${p.expense.category}</td>
                <td>₹${p.expense.amount.toFixed(2)}</td>
            </tr>`
        ).join('');

        content.innerHTML = `
            <div style="padding: 20px; background: rgba(255,255,255,0.05); border-radius: 10px; margin-top: 15px;">
                <h4 style="margin: 0 0 15px 0; color: ${colors[idx % colors.length]};">Cluster ${idx + 1} Details</h4>
                <p><strong>Size:</strong> ${cluster.expenses.length} expenses</p>
                <p><strong>Centroid Amount:</strong> ₹${cluster.centroid.amount.toFixed(2)}</p>
                <p><strong>Average Amount:</strong> ₹${avg.toFixed(2)}</p>
                <p><strong>Amount Range:</strong> ₹${min.toFixed(2)} - ₹${max.toFixed(2)}</p>
                <p><strong>Centroid Category Value:</strong> ${cluster.centroid.categoryValue.toFixed(2)}</p>
            </div>
            <table style="width: 100%; margin-top: 15px; border-collapse: collapse;">
                <thead>
                    <tr style="background: rgba(255,255,255,0.1);">
                        <th style="padding: 10px; text-align: left;">ID</th>
                        <th style="padding: 10px; text-align: left;">Date</th>
                        <th style="padding: 10px; text-align: left;">Category</th>
                        <th style="padding: 10px; text-align: left;">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${tableRows}
                </tbody>
            </table>
        `;
        contentContainer.appendChild(content);
    });

    // Show first tab by default
    if (clusters.length > 0) {
        showClusterTab(0);
    }
}

function showClusterTab(index) {
    const contents = document.querySelectorAll('.cluster-content');
    contents.forEach(c => c.style.display = 'none');
    document.getElementById(`cluster-content-${index}`).style.display = 'block';
}
