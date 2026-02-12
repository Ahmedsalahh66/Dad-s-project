// State Management
const STATE = {
    inventory: [],
    expenses: [],
    theme: 'light'
};

// DOM Elements
const views = document.querySelectorAll('.view');
const navLinks = document.querySelectorAll('.nav-links li');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = themeToggle.querySelector('i');
const pageTitle = document.getElementById('page-title');
const currentDate = document.getElementById('current-date');

// Keys for LocalStorage
const STORAGE_KEYS = {
    INVENTORY: 'inv_app_inventory',
    EXPENSES: 'inv_app_expenses',
    THEME: 'inv_app_theme'
};

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupEventListeners();
    updateDashboard();
    renderInventory();
    renderExpenses();
    updateDate();
});

function loadData() {
    // Load Theme
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    setTheme(savedTheme);

    // Load Data
    const savedInventory = localStorage.getItem(STORAGE_KEYS.INVENTORY);
    const savedExpenses = localStorage.getItem(STORAGE_KEYS.EXPENSES);

    if (savedInventory) STATE.inventory = JSON.parse(savedInventory);
    if (savedExpenses) STATE.expenses = JSON.parse(savedExpenses);
}

function saveData() {
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(STATE.inventory));
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(STATE.expenses));
    updateDashboard();
}

function setupEventListeners() {
    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            const tabName = link.dataset.tab;
            switchView(tabName);

            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        const newTheme = STATE.theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
    });

    // Forms
    document.getElementById('inventory-form').addEventListener('submit', handleAddInventory);
    document.getElementById('expense-form').addEventListener('submit', handleAddExpense);

    // Sidebar Toggle
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.querySelector('.sidebar');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }

    // Close Sidebar when clicking outside or on a link (Mobile)
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
            const isClickInsideSidebar = sidebar.contains(e.target);
            const isClickOnToggle = menuToggle.contains(e.target);

            if (!isClickInsideSidebar && !isClickOnToggle && sidebar.classList.contains('active')) {
                sidebar.classList.remove('active');
            }
        }
    });

    // Close on link click
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('active');
            }
        });
    });

    // Search
    document.getElementById('inventory-search').addEventListener('input', (e) => renderInventory(e.target.value));
    document.getElementById('expense-search').addEventListener('input', (e) => renderExpenses(e.target.value));
}

// UI Logic
function switchView(viewId) {
    views.forEach(view => {
        view.classList.remove('active-view');
        if (view.id === viewId) view.classList.add('active-view');
    });

    // Update Title
    const titles = {
        'dashboard': 'لوحة التحكم',
        'inventory': 'إدارة المخزن',
        'expenses': 'المصروفات',
        'settings': 'الإعدادات'
    };
    pageTitle.textContent = titles[viewId] || 'التطبيق';
}

function setTheme(theme) {
    STATE.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);

    // Update Icon
    themeIcon.className = theme === 'light' ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
    themeToggle.querySelector('span').textContent = theme === 'light' ? 'الوضع الليلي' : 'الوضع النهاري';
}

function updateDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', calendar: 'gregory' };
    currentDate.textContent = new Date().toLocaleDateString('ar-EG', options);
}

// Logic: Dashboard & Calculations
function updateDashboard() {
    let totalInventoryValue = 0;

    // Calculate Inventory Value based on Purchase Price
    STATE.inventory.forEach(item => {
        totalInventoryValue += (parseFloat(item.buyPrice) * parseInt(item.quantity));
    });

    let totalExpenses = 0;
    STATE.expenses.forEach(exp => {
        totalExpenses += parseFloat(exp.amount);
    });

    // Approximate Net Profit (Simplistic: Inventory Value (potential sales value) - Cost ?)
    // Request asked for: "صافي الارباح" (Net Profit). 
    // Usually Net Profit = Total Sales - Total Expenses - Cost of Goods Sold.
    // Since we don't have a "Sales" module yet, we can show "Expected Profit from Current Stock"
    // OR just show Inventory Value vs Expenses. 
    // Let's interpret "Net Profit" as: (Total Expected Sales Value of current Stock - Cost of Stock) - Expenses
    // This is "Potential Net Profit".

    let totalExpectedSales = 0;
    STATE.inventory.forEach(item => {
        totalExpectedSales += (parseFloat(item.sellPrice) * parseInt(item.quantity));
    });

    const potentialProfit = (totalExpectedSales - totalInventoryValue) - totalExpenses;

    document.getElementById('inventory-value').textContent = formatCurrency(totalInventoryValue);
    document.getElementById('expenses-value').textContent = formatCurrency(totalExpenses);

    const profitEl = document.getElementById('net-profit-value');
    profitEl.textContent = formatCurrency(potentialProfit);
    profitEl.style.color = potentialProfit >= 0 ? 'var(--accent)' : 'var(--danger)';
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(amount);
}

// Logic: Inventory
function handleAddInventory(e) {
    e.preventDefault();
    const formData = new FormData(e.target);

    const newItem = {
        id: Date.now(),
        name: formData.get('name'),
        quantity: formData.get('quantity'),
        buyPrice: formData.get('buyPrice'),
        sellPrice: formData.get('sellPrice')
    };

    STATE.inventory.unshift(newItem); // Add to top
    saveData();
    closeModal('inventory-modal');
    e.target.reset();
    renderInventory();

    // Show simple alert or toast (optional)
}

function renderInventory(searchQuery = '') {
    const tbody = document.getElementById('inventory-list');
    tbody.innerHTML = '';

    const filtered = STATE.inventory.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));

    filtered.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td data-label="المنتج">${item.name}</td>
            <td data-label="الكمية">${item.quantity}</td>
            <td data-label="سعر الشراء">${formatCurrency(item.buyPrice)}</td>
            <td data-label="سعر البيع">${formatCurrency(item.sellPrice)}</td>
            <td data-label="الإجمالي">${formatCurrency(item.buyPrice * item.quantity)}</td>
            <td>
                <button class="action-btn delete" onclick="deleteInventory(${item.id})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function deleteInventory(id) {
    if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
        STATE.inventory = STATE.inventory.filter(item => item.id !== id);
        saveData();
        renderInventory();
    }
}

// Logic: Expenses
function handleAddExpense(e) {
    e.preventDefault();
    const formData = new FormData(e.target);

    const newExpense = {
        id: Date.now(),
        title: formData.get('title'),
        amount: formData.get('amount'),
        notes: formData.get('notes'),
        date: new Date().toISOString()
    };

    STATE.expenses.unshift(newExpense);
    saveData();
    closeModal('expense-modal');
    e.target.reset();
    renderExpenses();
}

function renderExpenses(searchQuery = '') {
    const tbody = document.getElementById('expenses-list');
    tbody.innerHTML = '';

    const filtered = STATE.expenses.filter(item => item.title.toLowerCase().includes(searchQuery.toLowerCase()));

    filtered.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td data-label="البند">${item.title}</td>
            <td data-label="التكلفة">${formatCurrency(item.amount)}</td>
            <td data-label="التاريخ">${new Date(item.date).toLocaleDateString('ar-EG')}</td>
            <td data-label="ملاحظات"><small>${item.notes || '-'}</small></td>
            <td>
                <button class="action-btn delete" onclick="deleteExpense(${item.id})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function deleteExpense(id) {
    if (confirm('هل أنت متأكد من حذف هذا المصروف؟')) {
        STATE.expenses = STATE.expenses.filter(item => item.id !== id);
        saveData();
        renderExpenses();
    }
}

// Utils: Modals
window.openModal = function (modalId) {
    document.getElementById(modalId).classList.add('open');
}

window.closeModal = function (modalId) {
    document.getElementById(modalId).classList.remove('open');
}

// Close modal when clicking outside
window.onclick = function (event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('open');
    }
}

window.clearAllData = function () {
    if (confirm('تحذير: هذا سيقوم بمسح جميع البيانات المسجلة. هل أنت متأكد؟')) {
        localStorage.clear();
        location.reload();
    }
}

// Expose functions to window for onclick handlers in HTML
window.deleteInventory = deleteInventory;
window.deleteExpense = deleteExpense;
