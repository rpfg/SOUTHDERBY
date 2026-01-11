const API_KEY = 'AIzaSyDnQPBVIY-hChWThux9R8WknqvuDHsDFog';
const SPREADSHEET_ID = '1EsKdp2ELP-1Ggw30QwNz7acFRbxL7qbnHLhr3BJ9TtQ';
const ROWS_PER_PAGE = 50;

const SHEETS = {
  FR1: 'FR1!B5:N',
  FR2: 'FR2!B5:O'
};

let allData = [];
let filteredData = [];
let headers = [];
let currentPage = 1;
let currentSheet = 'FR1';
let sortColumn = null;
let sortDirection = 'asc'; // asc | desc

/* ---------------- FETCH DATA ---------------- */
async function fetchData(sheetName) {
  const range = SHEETS[sheetName];
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${range}?key=${API_KEY}`;

  const res = await fetch(url);
  const data = await res.json();

  headers = data.values[0] || [];
  allData = data.values.slice(1);
  filteredData = [...allData];

  currentPage = 1;
  sortColumn = null;
  sortDirection = 'asc';

  renderTable();
  renderPagination();
  updateResultCount();
}

/* ---------------- RENDER TABLE ---------------- */
function renderTable() {
  const start = (currentPage - 1) * ROWS_PER_PAGE;
  const end = start + ROWS_PER_PAGE;
  const pageData = filteredData.slice(start, end);

  let html = '<table><thead><tr>';

  headers.forEach((h, i) => {
    let arrow = '';
    if (sortColumn === i) {
      arrow = sortDirection === 'asc' ? ' ▲' : ' ▼';
    }
    html += `<th onclick="sortBy(${i})" style="cursor:pointer">${h}${arrow}</th>`;
  });

  html += '</tr></thead><tbody>';

  pageData.forEach(row => {
    html += '<tr>';
    headers.forEach((_, i) => {
      const cell = row[i] || '';
      html += `<td>${highlight(cell)}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody></table>';
  document.getElementById('tableContainer').innerHTML = html;

  updateResultCount();
}

/* ---------------- SEARCH ---------------- */
function highlight(text) {
  const q = document.getElementById('searchInput').value.trim();
  if (!q) return text;
  return text.replace(new RegExp(`(${q})`, 'gi'), `<span class="highlight">$1</span>`);
}

document.getElementById('searchInput').addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  filteredData = allData.filter(row =>
    row.some(cell => (cell || '').toLowerCase().includes(q))
  );

  currentPage = 1;
  sortColumn = null;
  sortDirection = 'asc';

  renderTable();
  renderPagination();
});

document.getElementById('clearSearch').addEventListener('click', () => {
  document.getElementById('searchInput').value = '';
  filteredData = [...allData];

  currentPage = 1;
  sortColumn = null;
  sortDirection = 'asc';

  renderTable();
  renderPagination();
});

/* ---------------- SORT ---------------- */
function sortBy(colIndex) {
  if (sortColumn === colIndex) {
    sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
  } else {
    sortColumn = colIndex;
    sortDirection = 'asc';
  }

  filteredData.sort((a, b) => {
    const valA = a[colIndex] || '';
    const valB = b[colIndex] || '';

    const numA = parseFloat(valA.toString().replace(/,/g, ''));
    const numB = parseFloat(valB.toString().replace(/,/g, ''));

    let result;
    if (!isNaN(numA) && !isNaN(numB)) {
      result = numA - numB;
    } else {
      result = valA.toString().localeCompare(valB.toString(), undefined, {
        numeric: true,
        sensitivity: 'base'
      });
    }

    return sortDirection === 'asc' ? result : -result;
  });

  currentPage = 1;
  renderTable();
  renderPagination();
}

window.sortBy = sortBy;

/* ---------------- PAGINATION ---------------- */
function renderPagination() {
  const paginationEl = document.getElementById('pagination');
  const totalPages = Math.ceil(filteredData.length / ROWS_PER_PAGE);
  const maxVisible = 4;

  paginationEl.innerHTML = '';
  if (totalPages <= 1) return;

  let html = '';

  html += `<span class="page-btn" onclick="goPage(1)">&laquo;</span>`;
  html += `<span class="page-btn" onclick="goPage(${Math.max(1, currentPage - 1)})">&lsaquo;</span>`;

  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let end = start + maxVisible - 1;

  if (end > totalPages) {
    end = totalPages;
    start = Math.max(1, end - maxVisible + 1);
  }

  if (start > 1) {
    html += `<span class="page-btn" onclick="goPage(1)">1</span>`;
    if (start > 2) html += `<span class="ellipsis">...</span>`;
  }

  for (let i = start; i <= end; i++) {
    html += `<span class="page-btn ${i === currentPage ? 'active' : ''}"
      onclick="goPage(${i})">${i}</span>`;
  }

  if (end < totalPages) {
    if (end < totalPages - 1) html += `<span class="ellipsis">...</span>`;
    html += `<span class="page-btn" onclick="goPage(${totalPages})">${totalPages}</span>`;
  }

  html += `<span class="page-btn" onclick="goPage(${Math.min(totalPages, currentPage + 1)})">&rsaquo;</span>`;
  html += `<span class="page-btn" onclick="goPage(${totalPages})">&raquo;</span>`;

  paginationEl.innerHTML = html;
}

/* ---------------- GO PAGE ---------------- */
function goPage(page) {
  currentPage = page;
  renderTable();
  renderPagination();
}

window.goPage = goPage;

/* ---------------- RESULT COUNT ---------------- */
function updateResultCount() {
  const el = document.getElementById('resultCount');
  if (!el) return;

  const total = filteredData.length;
  if (total === 0) {
    el.textContent = '0 results';
    return;
  }

  const start = (currentPage - 1) * ROWS_PER_PAGE + 1;
  const end = Math.min(currentPage * ROWS_PER_PAGE, total);
  el.textContent = `${start}-${end} of ${total} results`;
}

/* ---------------- TABS ---------------- */
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentSheet = tab.dataset.sheet;
    fetchData(currentSheet);
  });
});

/* ---------------- INIT ---------------- */
fetchData(currentSheet);


function lockColumnWidths() {
  const table = document.querySelector('#tableContainer table');
  if (!table) return;

  const ths = table.querySelectorAll('th');
  const tds = table.querySelectorAll('tr:first-child td');

  ths.forEach((th, i) => {
    const width = th.offsetWidth + 'px';
    th.style.width = width;
    if (tds[i]) tds[i].style.width = width;
  });
}

renderTable();
lockColumnWidths();


