// ============================================
//  GharKharcha — app.js
//  Household Monthly Finance Tracker
//  All amounts in Indian Rupees (₹)
// ============================================

// ─── CATEGORIES ───────────────────────────────────────────────────────────────
// Each category has an emoji, label, and a background colour for the icon chip

const CATEGORIES = [
  { id: "grocery",     label: "Grocery",     icon: "🛒", color: "#e8f7ef", bar: "#2a9d5c" },
  { id: "food",        label: "Food/Dining",  icon: "🍽️", color: "#fff4e0", bar: "#f59e0b" },
  { id: "transport",   label: "Transport",    icon: "🚗", color: "#eff5ff", bar: "#2563eb" },
  { id: "health",      label: "Health",       icon: "💊", color: "#fff1f1", bar: "#dc2626" },
  { id: "education",   label: "Education",    icon: "📚", color: "#f3eeff", bar: "#7c3aed" },
  { id: "streaming",   label: "OTT/Netflix",  icon: "📺", color: "#fdf0ea", bar: "#e8622a" },
  { id: "electricity", label: "Electricity",  icon: "⚡", color: "#fefce8", bar: "#ca8a04" },
  { id: "rent",        label: "Rent/EMI",     icon: "🏠", color: "#f0fdf4", bar: "#16a34a" },
  { id: "investment",  label: "Investment",   icon: "📈", color: "#eff5ff", bar: "#2563eb" },
  { id: "shopping",    label: "Shopping",     icon: "👗", color: "#fdf0ea", bar: "#e8622a" },
  { id: "mobile",      label: "Mobile/Net",   icon: "📱", color: "#f0f9ff", bar: "#0284c7" },
  { id: "other",       label: "Other",        icon: "📦", color: "#f5f5f5", bar: "#6b7280" },
];

// ─── STATE ────────────────────────────────────────────────────────────────────

let currentYear  = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-indexed

// All data keyed by "YYYY-MM" so each month is independent
let allData = JSON.parse(localStorage.getItem("gharkharcha_data")) || {};

let selectedCategory = CATEGORIES[0].id; // default selection

// Savings goal (shared across months for now)
let savingsGoal = JSON.parse(localStorage.getItem("gharkharcha_goal")) || null;

// ─── HELPERS ──────────────────────────────────────────────────────────────────

/** Format number as Indian Rupee string e.g. 150000 → ₹1,50,000 */
function fmt(n) {
  return "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

/** Get the storage key for the currently viewed month */
function monthKey() {
  return `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;
}

/** Get data object for current month (creates if missing) */
function monthData() {
  if (!allData[monthKey()]) {
    allData[monthKey()] = { salary: 0, expenses: [] };
  }
  return allData[monthKey()];
}

/** Save everything to localStorage */
function persist() {
  localStorage.setItem("gharkharcha_data", JSON.stringify(allData));
}

/** Escape HTML to prevent XSS */
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Get category object by id */
function getCat(id) {
  return CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

/** Format date string DD Mon */
function fmtDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

// ─── MONTH NAVIGATION ─────────────────────────────────────────────────────────

function changeMonth(dir) {
  currentMonth += dir;
  if (currentMonth > 11) { currentMonth = 0;  currentYear++; }
  if (currentMonth < 0)  { currentMonth = 11; currentYear--; }
  renderAll();
}

function renderMonthLabel() {
  const label = new Date(currentYear, currentMonth, 1)
    .toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  document.getElementById("monthLabel").textContent = label;
}

// ─── SALARY ───────────────────────────────────────────────────────────────────

function updateSalary() {
  const val = parseFloat(document.getElementById("salaryInput").value) || 0;
  monthData().salary = val;
  persist();
  renderSummary();
  renderBreakdown();
  renderGoal();
}

// ─── CATEGORY CHIP GRID ───────────────────────────────────────────────────────

function buildCatGrid() {
  const grid = document.getElementById("catGrid");
  grid.innerHTML = CATEGORIES.map(c => `
    <div class="cat-chip ${c.id === selectedCategory ? "selected" : ""}"
         onclick="selectCat('${c.id}')"
         data-id="${c.id}">
      <span class="chip-icon">${c.icon}</span>
      ${c.label}
    </div>
  `).join("");

  // Also populate the filter dropdown
  const sel = document.getElementById("filterCat");
  const prev = sel.value;
  sel.innerHTML = `<option value="all">All Categories</option>` +
    CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.label}</option>`).join("");
  sel.value = prev || "all";
}

function selectCat(id) {
  selectedCategory = id;
  document.querySelectorAll(".cat-chip").forEach(el => {
    el.classList.toggle("selected", el.dataset.id === id);
  });
}

// ─── ADD EXPENSE ──────────────────────────────────────────────────────────────

function addExpense() {
  const name   = document.getElementById("expName").value.trim();
  const amount = parseFloat(document.getElementById("expAmount").value);
  const date   = document.getElementById("expDate").value;
  const note   = document.getElementById("expNote").value.trim();

  if (!name)                 { alert("Please enter what you spent on."); return; }
  if (!amount || amount <= 0){ alert("Please enter a valid amount."); return; }
  if (!date)                 { alert("Please select a date."); return; }

  const expense = {
    id:       Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
    name,
    amount,
    category: selectedCategory,
    date,
    note
  };

  monthData().expenses.push(expense);
  persist();
  renderAll();

  // Clear fields (keep date & category for quick consecutive entry)
  document.getElementById("expName").value   = "";
  document.getElementById("expAmount").value = "";
  document.getElementById("expNote").value   = "";
}

// ─── DELETE EXPENSE ───────────────────────────────────────────────────────────

function deleteExpense(id) {
  if (!confirm("Delete this expense?")) return;
  monthData().expenses = monthData().expenses.filter(e => e.id !== id);
  persist();
  renderAll();
}

// ─── SUMMARY CARDS + HEADER PILLS ─────────────────────────────────────────────

function renderSummary() {
  const data     = monthData();
  const salary   = data.salary || 0;
  const expenses = data.expenses || [];

  // Separate investment category from regular spending
  const totalSpent    = expenses.filter(e => e.category !== "investment").reduce((s, e) => s + e.amount, 0);
  const totalInvested = expenses.filter(e => e.category === "investment").reduce((s, e) => s + e.amount, 0);
  const netSavings    = salary - totalSpent - totalInvested;

  document.getElementById("cardSalary").textContent  = fmt(salary);
  document.getElementById("cardSpent").textContent   = fmt(totalSpent);
  document.getElementById("cardInvest").textContent  = fmt(totalInvested);

  const savEl = document.getElementById("cardSavings");
  savEl.textContent = fmt(netSavings);
  savEl.style.color = netSavings < 0 ? "var(--red)" : "var(--green)";

  // Header pills
  document.getElementById("headerSpent").textContent    = fmt(totalSpent);
  document.getElementById("headerSaved").textContent    = fmt(Math.max(0, netSavings));
  document.getElementById("headerInvested").textContent = fmt(totalInvested);

  // Budget progress bar (% of salary spent + invested)
  const totalOut = totalSpent + totalInvested;
  const pct = salary > 0 ? Math.min(100, Math.round((totalOut / salary) * 100)) : 0;
  document.getElementById("budgetBarFill").style.width = pct + "%";
  document.getElementById("budgetBarPct").textContent  = salary > 0
    ? `${pct}% of salary used`
    : "Enter your salary above";
}

// ─── CATEGORY BREAKDOWN ───────────────────────────────────────────────────────

function renderBreakdown() {
  const expenses = monthData().expenses || [];
  const container = document.getElementById("breakdownList");

  if (expenses.length === 0) {
    container.innerHTML = `<p class="empty-text">No expenses this month yet.</p>`;
    return;
  }

  // Aggregate by category
  const totals = {};
  let grandTotal = 0;
  expenses.forEach(e => {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
    grandTotal += e.amount;
  });

  // Sort by amount descending
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  container.innerHTML = sorted.map(([catId, total]) => {
    const cat = getCat(catId);
    const pct = grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0;
    return `
      <div class="breakdown-item">
        <div class="breakdown-row">
          <span class="breakdown-name">
            <span>${cat.icon}</span>${cat.label}
          </span>
          <span class="breakdown-amt">${fmt(total)}</span>
        </div>
        <div class="breakdown-bar-track">
          <div class="breakdown-bar-fill"
               style="width:${pct}%; background:${cat.bar}"></div>
        </div>
        <div class="breakdown-row">
          <span></span>
          <span class="breakdown-pct">${pct}% of total spend</span>
        </div>
      </div>
    `;
  }).join("");
}

// ─── TRANSACTION LIST ─────────────────────────────────────────────────────────

function renderTransactions() {
  const expenses   = monthData().expenses || [];
  const filterCat  = document.getElementById("filterCat").value;
  const container  = document.getElementById("txnList");

  let visible = expenses;
  if (filterCat !== "all") visible = expenses.filter(e => e.category === filterCat);

  if (visible.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span>🧾</span>
        <p>${expenses.length === 0
          ? "No expenses added yet.<br/>Start by entering your salary and adding expenses!"
          : "No expenses in this category."
        }</p>
      </div>`;
    return;
  }

  // Sort newest first
  const sorted = [...visible].sort((a, b) => new Date(b.date) - new Date(a.date));

  container.innerHTML = sorted.map(e => {
    const cat = getCat(e.category);
    return `
      <div class="txn-item">
        <div class="txn-cat-icon" style="background:${cat.color}">${cat.icon}</div>
        <div class="txn-info">
          <div class="txn-name">${esc(e.name)}</div>
          <div class="txn-sub">
            <span>${cat.label}</span>
            <span>${fmtDate(e.date)}</span>
            ${e.note ? `<span>· ${esc(e.note)}</span>` : ""}
          </div>
        </div>
        <div class="txn-right">
          <span class="txn-amount">−${fmt(e.amount)}</span>
          <button class="txn-del" onclick="deleteExpense('${e.id}')" title="Delete">✕</button>
        </div>
      </div>
    `;
  }).join("");
}

// ─── SAVINGS GOAL ─────────────────────────────────────────────────────────────

function setGoal() {
  const name   = document.getElementById("goalName").value.trim();
  const target = parseFloat(document.getElementById("goalTarget").value);

  if (!name)               { alert("Please enter a goal name."); return; }
  if (!target || target <= 0){ alert("Please enter a valid target amount."); return; }

  savingsGoal = { name, target };
  localStorage.setItem("gharkharcha_goal", JSON.stringify(savingsGoal));
  renderGoal();
}

function renderGoal() {
  const display = document.getElementById("goalDisplay");
  if (!savingsGoal) { display.style.display = "none"; return; }

  const data     = monthData();
  const salary   = data.salary || 0;
  const expenses = data.expenses || [];
  const totalOut = expenses.reduce((s, e) => s + e.amount, 0);
  const saved    = Math.max(0, salary - totalOut);
  const pct      = Math.min(100, Math.round((saved / savingsGoal.target) * 100));

  display.style.display = "block";
  document.getElementById("goalNameDisplay").textContent = savingsGoal.name;
  document.getElementById("goalPctDisplay").textContent  = `${pct}%`;
  document.getElementById("goalFill").style.width        = pct + "%";
  document.getElementById("goalSavedAmt").textContent    = `Saved: ${fmt(saved)}`;
  document.getElementById("goalTargetAmt").textContent   = `Goal: ${fmt(savingsGoal.target)}`;
}

// ─── EXPORT CSV ───────────────────────────────────────────────────────────────

function exportCSV() {
  const expenses = monthData().expenses || [];
  if (expenses.length === 0) { alert("No expenses to export this month."); return; }

  const monthName = new Date(currentYear, currentMonth, 1)
    .toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const header = ["Date", "Name", "Category", "Amount (INR)", "Note"];
  const rows = expenses
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(e => [
      fmtDate(e.date),
      `"${e.name}"`,
      getCat(e.category).label,
      e.amount.toFixed(2),
      `"${e.note || ""}"`
    ].join(","));

  const csv  = [`GharKharcha Export — ${monthName}`, header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `gharkharcha_${monthKey()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── RENDER ALL ───────────────────────────────────────────────────────────────

function renderAll() {
  renderMonthLabel();
  renderSummary();
  renderBreakdown();
  renderTransactions();
  renderGoal();
}

// ─── INIT ─────────────────────────────────────────────────────────────────────

function init() {
  // Set today's date as default
  document.getElementById("expDate").value = new Date().toISOString().split("T")[0];

  // Build category chips and filter dropdown
  buildCatGrid();

  // Pre-fill salary input if data exists for current month
  const salary = monthData().salary || 0;
  if (salary > 0) document.getElementById("salaryInput").value = salary;

  // Pre-fill goal inputs if goal exists
  if (savingsGoal) {
    document.getElementById("goalName").value   = savingsGoal.name;
    document.getElementById("goalTarget").value = savingsGoal.target;
  }

  renderAll();
}

window.addEventListener("DOMContentLoaded", init);
