// Data Management
let transactions = [];
let budget = parseFloat(localStorage.getItem('budget')) || 5000;
let transactionUnsubscribe = null;

// Elements
const balanceEl = document.getElementById('total-balance');
const incomeEl = document.getElementById('total-income');
const expenseEl = document.getElementById('total-expense');
const transactionListEl = document.getElementById('transaction-list');
const transactionForm = document.getElementById('transaction-form');
const budgetEl = document.getElementById('budget-val');

// Initialize Dashboard and Listeners
function init() {
    auth.onAuthStateChanged(user => {
        if (user) {
            setupFirestoreListener(user.uid);
        } else {
            if (transactionUnsubscribe) transactionUnsubscribe();
            transactions = [];
            updateUI();
        }
    });
    
    if (budgetEl) budgetEl.innerText = `$${budget.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
}

// Setup Real-time Firestore Listener
function setupFirestoreListener(userId) {
    if (transactionUnsubscribe) transactionUnsubscribe();

    transactionUnsubscribe = db.collection('users').doc(userId).collection('expenses')
        .orderBy('timestamp', 'desc')
        .onSnapshot(snapshot => {
            transactions = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                // Convert timestamp to string if available
                date: doc.data().date || (doc.data().timestamp ? doc.data().timestamp.toDate().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A')
            }));
            updateUI();
        }, error => {
            console.error("Firestore error:", error);
        });
}

function updateUI() {
    updateSummary();
    renderTransactions();
    if (typeof renderCharts === 'function') renderCharts();
    if (typeof renderFullList === 'function') renderFullList();
}

// Update Summary Cards
function updateSummary() {
    const total = transactions.reduce((acc, item) => acc + item.amount, 0);
    const income = transactions
        .filter(item => item.amount > 0)
        .reduce((acc, item) => acc + item.amount, 0);
    const expense = transactions
        .filter(item => item.amount < 0)
        .reduce((acc, item) => acc + item.amount, 0) * -1;

    if (balanceEl) balanceEl.innerText = `$${total.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (incomeEl) incomeEl.innerText = `$${income.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (expenseEl) expenseEl.innerText = `$${expense.toLocaleString(undefined, {minimumFractionDigits: 2})}`;

    if (expense > budget) {
        sessionStorage.setItem('budgetWarningShown', 'true');
    }
}

// Render Transactions (Dashboard View)
function renderTransactions() {
    if (!transactionListEl) return;
    transactionListEl.innerHTML = '';

    const displayList = transactions.slice(0, 5); // Already ordered by desc date from Firestore

    if (displayList.length === 0) {
        transactionListEl.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">No transactions yet.</p>';
        return;
    }

    displayList.forEach(transaction => {
        const sign = transaction.amount < 0 ? '-' : '+';
        const colorClass = transaction.amount < 0 ? 'expense-text' : 'income-text';
        const icon = getCategoryIcon(transaction.category);
        
        const item = document.createElement('div');
        item.classList.add('transaction-item');
        item.innerHTML = `
            <div class="t-info">
                <div class="t-icon">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="t-details">
                    <h4>${transaction.description}</h4>
                    <p>${transaction.category} • ${transaction.date}</p>
                </div>
            </div>
            <div class="t-amount ${colorClass}">
                ${sign}$${Math.abs(transaction.amount).toFixed(2)}
            </div>
        `;
        transactionListEl.appendChild(item);
    });
}

function getCategoryIcon(cat) {
    const icons = {
        'Food': 'fa-utensils',
        'Travel': 'fa-plane',
        'Shopping': 'fa-shopping-cart',
        'Bills': 'fa-file-invoice',
        'Others': 'fa-ellipsis-h',
        'Salary': 'fa-money-bill-wave'
    };
    return icons[cat] || 'fa-dollar-sign';
}

// Add Transaction to Firestore
if (transactionForm) {
    transactionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const user = auth.currentUser;
        if (!user) {
            alert("Please login first");
            return;
        }

        const desc = document.getElementById('desc').value;
        const amountValue = parseFloat(document.getElementById('amount').value);
        const type = document.getElementById('type').value;
        const category = document.getElementById('category').value;
        const dateRaw = document.getElementById('date').value;
        
        const dateObj = new Date(dateRaw);
        const formattedDate = dateObj.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
        const amount = type === 'expense' ? -Math.abs(amountValue) : Math.abs(amountValue);

        try {
            await db.collection('users').doc(user.uid).collection('expenses').add({
                description: desc,
                amount: amount,
                category: category,
                date: formattedDate,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });

            transactionForm.reset();
            document.getElementById('date').valueAsDate = new Date();
            closeModal('add-modal');
        } catch (error) {
            alert("Error adding transaction: " + error.message);
        }
    });
}

// Modal Handlers
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'flex';
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'none';
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

// Auth Check
function checkAuth() {
    auth.onAuthStateChanged(user => {
        const path = window.location.pathname;
        const isLandingPage = path === '/' || path.endsWith('index.html');
        const isAuthPage = path.endsWith('auth.html');

        if (!user && !isLandingPage && !isAuthPage) {
            window.location.href = 'auth.html';
        } else if (user && isAuthPage) {
            window.location.href = 'dashboard.html';
        }
    });
}

function logout() {
    auth.signOut().then(() => {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userId');
        window.location.href = 'index.html';
    });
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.toggle('active');
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    init();
});
