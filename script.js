const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STORAGE_KEY = 'bucks2bar-data';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const rowsEl = document.getElementById('dataRows');
const emptyEl = document.getElementById('chartEmpty');
let chart = null;

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.income) && Array.isArray(saved.expense)) return saved;
  } catch (e) { /* ignore corrupt or unavailable storage */ }
  return { income: Array(12).fill(''), expense: Array(12).fill('') };
}

function buildRows() {
  const saved = loadData();
  MONTHS.forEach((month, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <th scope="row" class="fw-normal">${month}</th>
      <td>${inputGroup('income', i, saved.income[i])}</td>
      <td>${inputGroup('expense', i, saved.expense[i])}</td>`;
    rowsEl.appendChild(tr);
  });
}

function inputGroup(type, index, value) {
  return `
    <div class="input-group input-group-sm">
      <span class="input-group-text">$</span>
      <input type="number" min="0" step="0.01" inputmode="decimal" class="form-control"
             data-type="${type}" data-index="${index}" value="${value ?? ''}"
             aria-label="${MONTHS[index]} ${type} in USD" placeholder="0.00">
    </div>`;
}

function readValues(type) {
  return [...rowsEl.querySelectorAll(`input[data-type="${type}"]`)].map(input => {
    const n = parseFloat(input.value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
}

function rawValues(type) {
  return [...rowsEl.querySelectorAll(`input[data-type="${type}"]`)].map(i => i.value);
}

function sum(arr) {
  return arr.reduce((a, b) => a + b, 0);
}

function updateTotalsAndSave() {
  const income = readValues('income');
  const expense = readValues('expense');
  document.getElementById('totalIncome').textContent = usd.format(sum(income));
  document.getElementById('totalExpense').textContent = usd.format(sum(expense));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ income: rawValues('income'), expense: rawValues('expense') }));
  } catch (e) { /* storage unavailable */ }
}

function renderChart() {
  const income = readValues('income');
  const expense = readValues('expense');
  emptyEl.classList.toggle('d-none', sum(income) + sum(expense) > 0);

  if (chart) chart.destroy();
  chart = new Chart(document.getElementById('barChart'), {
    type: 'bar',
    data: {
      labels: MONTHS,
      datasets: [
        { label: 'Income', data: income, backgroundColor: 'rgba(25, 135, 84, 0.8)' },
        { label: 'Expenses', data: expense, backgroundColor: 'rgba(220, 53, 69, 0.8)' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: { display: true, text: 'Monthly Income vs. Expenses (USD)' },
        tooltip: {
          callbacks: { label: ctx => `${ctx.dataset.label}: ${usd.format(ctx.parsed.y)}` }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: 'Amount (USD)' },
          ticks: { callback: value => usd.format(value) }
        }
      }
    }
  });
}

rowsEl.addEventListener('input', updateTotalsAndSave);

document.getElementById('clearBtn').addEventListener('click', () => {
  rowsEl.querySelectorAll('input').forEach(input => { input.value = ''; });
  updateTotalsAndSave();
});

document.getElementById('viewChartBtn').addEventListener('click', () => {
  bootstrap.Tab.getOrCreateInstance(document.getElementById('chart-tab')).show();
});

// ---- File upload (CSV, Excel, PDF) ----
const FULL_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december'];
const statusEl = document.getElementById('uploadStatus');
const fileInput = document.getElementById('fileInput');

function showStatus(message, type) {
  statusEl.textContent = message;
  statusEl.className = `alert alert-${type} mt-2 mb-0 py-2`;
}

function monthIndexOf(cell) {
  const token = String(cell ?? '').trim().toLowerCase().replace(/\.$/, '');
  if (token === 'sept') return 8;
  return FULL_MONTHS.findIndex(full => token === full || token === full.slice(0, 3));
}

function toNumber(cell) {
  if (typeof cell === 'number') return cell;
  const text = String(cell ?? '').trim();
  const negative = /^\(.*\)$/.test(text) || text.startsWith('-');
  const n = parseFloat(text.replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? (negative ? -n : n) : NaN;
}

// rows: array of arrays of cells. Uses the header row to locate Income/Expenses columns.
function extractFinances(rows) {
  let incomeCol = 1;
  let expenseCol = 2;
  for (const row of rows) {
    const labels = row.map(c => String(c ?? '').trim().toLowerCase());
    const inc = labels.findIndex(l => l.startsWith('income'));
    const exp = labels.findIndex(l => l.startsWith('expense'));
    if (inc !== -1 && exp !== -1) {
      incomeCol = inc;
      expenseCol = exp;
      break;
    }
  }

  const result = { income: Array(12).fill(''), expense: Array(12).fill(''), count: 0 };
  for (const row of rows) {
    const first = row.find(c => String(c ?? '').trim() !== '');
    const month = monthIndexOf(first);
    if (month === -1) continue;
    const offset = row.indexOf(first);
    const income = toNumber(row[incomeCol + offset]);
    const expense = toNumber(row[expenseCol + offset]);
    if (Number.isNaN(income) && Number.isNaN(expense)) continue;
    result.income[month] = Number.isNaN(income) ? '' : Math.max(income, 0);
    result.expense[month] = Number.isNaN(expense) ? '' : Math.max(expense, 0);
    result.count++;
  }
  return result;
}

async function readSpreadsheet(file) {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' });
}

async function readPdf(file) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const rows = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const { items } = await (await pdf.getPage(p)).getTextContent();
    // Group text fragments into lines by their vertical position
    const lines = [];
    items.filter(it => it.str.trim()).forEach(it => {
      const y = it.transform[5];
      let line = lines.find(l => Math.abs(l.y - y) < 2);
      if (!line) lines.push(line = { y, parts: [] });
      line.parts.push({ x: it.transform[4], text: it.str.trim() });
    });
    lines.sort((a, b) => b.y - a.y).forEach(line => {
      const text = line.parts.sort((a, b) => a.x - b.x).map(part => part.text).join(' ');
      rows.push(text.split(/\s+/));
    });
  }
  return rows;
}

async function handleFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  try {
    let rows;
    if (['csv', 'xlsx', 'xls'].includes(ext)) rows = await readSpreadsheet(file);
    else if (ext === 'pdf') rows = await readPdf(file);
    else return showStatus('Unsupported file type. Please upload a CSV, Excel (.xlsx/.xls) or PDF file.', 'danger');

    const data = extractFinances(rows);
    if (data.count === 0) {
      return showStatus('No monthly rows found. Make sure the file has a Month column followed by Income and Expenses.', 'warning');
    }
    ['income', 'expense'].forEach(type => {
      rowsEl.querySelectorAll(`input[data-type="${type}"]`).forEach((input, i) => { input.value = data[type][i]; });
    });
    updateTotalsAndSave();
    showStatus(`Loaded ${data.count} month(s) from ${file.name}.`, 'success');
  } catch (e) {
    showStatus(`Could not read ${file.name}. The file may be corrupted or protected.`, 'danger');
  }
}

document.getElementById('uploadBtn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) handleFile(fileInput.files[0]);
  fileInput.value = ''; // allow re-uploading the same file
});

// Render once the Chart pane is visible so the canvas sizes correctly
document.getElementById('chart-tab').addEventListener('shown.bs.tab', renderChart);

document.getElementById('downloadBtn').addEventListener('click', () => {
  if (!chart) renderChart();
  // Draw onto a white background; the chart canvas itself is transparent
  const source = chart.canvas;
  const out = document.createElement('canvas');
  out.width = source.width;
  out.height = source.height;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(source, 0, 0);

  const link = document.createElement('a');
  link.href = out.toDataURL('image/png');
  link.download = 'bucks2bar-chart.png';
  link.click();
});

// ---- Username validation ----
const usernameForm = document.getElementById('usernameForm');
const usernameInput = document.getElementById('username');
const usernameFeedback = document.getElementById('usernameFeedback');
const usernameSuccess = document.getElementById('usernameSuccess');

function usernameErrors(value) {
  const errors = [];
  if (value.length < 5) errors.push('at least 5 characters');
  if (!/[A-Z]/.test(value)) errors.push('one uppercase letter');
  if (!/[0-9]/.test(value)) errors.push('one number');
  if (!/[^A-Za-z0-9\s]/.test(value)) errors.push('one special character');
  return errors;
}

usernameForm.addEventListener('submit', event => {
  event.preventDefault();
  const errors = usernameErrors(usernameInput.value);
  usernameInput.classList.toggle('is-invalid', errors.length > 0);
  usernameInput.setAttribute('aria-invalid', errors.length > 0);
  usernameSuccess.classList.toggle('d-none', errors.length > 0);
  if (errors.length) {
    usernameFeedback.textContent = `Username must contain ${errors.join(', ')}.`;
  } else {
    usernameSuccess.textContent = `Username "${usernameInput.value}" accepted.`;
  }
});

// Clear a previous result once the user edits the field
usernameInput.addEventListener('input', () => {
  usernameInput.classList.remove('is-invalid');
  usernameInput.removeAttribute('aria-invalid');
  usernameSuccess.classList.add('d-none');
});

buildRows();
updateTotalsAndSave();
