const state = { page: 'dashboard', records: [], categories: [], customers: [], products: [], orders: [], demos: [], labCategory: 'DDL', editing: null, searchTimer: null, searchRequest: 0, tableColumns: {} };
const titles = { dashboard: 'Dashboard', customers: 'Customers', products: 'Products', categories: 'Categories', orders: 'Orders', payments: 'Payments', reviews: 'Reviews', laboratory: 'SQL Laboratory', explorer: 'Query Explorer', erd: 'ER Diagram' };
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers }
  });
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const body = await response.text();
    if (/^\s*<!doctype html|^\s*<html/i.test(body)) {
      throw new Error('The API returned an HTML page instead of JSON. Another app may be using this URL. Open the ShopSphere address printed by its server (default: http://localhost:3001).');
    }
    throw new Error(`The API returned an unexpected response (${response.status}).`);
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
  return result;
}

function showNotice(message, type = 'success') {
  const area = document.getElementById('notice-area');
  area.innerHTML = `<div class="alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show py-2" role="alert">${escapeHtml(message)}<button type="button" class="btn-close py-2" data-bs-dismiss="alert" aria-label="Close"></button></div>`;
  window.setTimeout(() => { if (area.firstElementChild) bootstrap.Alert.getOrCreateInstance(area.firstElementChild).close(); }, 5000);
}

function tableMarkup(columns, rows, emptyText = 'No records found.') {
  if (!rows.length) return `<div class="table-responsive"><table class="table"><tbody><tr><td class="table-empty">${escapeHtml(emptyText)}</td></tr></tbody></table></div>`;
  return `<div class="table-responsive"><table class="table"><thead><tr>${columns.map((col) => `<th>${escapeHtml(col.label)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${columns.map((col) => `<td class="${col.strong ? 'strong-cell' : ''}">${col.render ? col.render(row[col.key], row) : escapeHtml(row[col.key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function statusBadge(status) {
  const safe = String(status || '').toLowerCase();
  return `<span class="badge-status status-${escapeHtml(safe)}">${escapeHtml(status)}</span>`;
}

function panel(title, caption, body, link = '') {
  return `<section class="panel"><div class="panel-header"><div><h2 class="panel-title">${escapeHtml(title)}</h2><div class="panel-caption">${escapeHtml(caption)}</div></div>${link}</div>${body}</section>`;
}

async function showPage(page) {
  state.page = page;
  document.getElementById('page-title').textContent = titles[page];
  document.querySelectorAll('.page-section').forEach((section) => section.classList.toggle('d-none', section.id !== `page-${page}`));
  document.querySelectorAll('.nav-link').forEach((button) => button.classList.toggle('active', button.dataset.page === page));
  document.getElementById('sidebar').classList.remove('open');
  if (page === 'dashboard') await loadDashboard();
  if (['customers', 'products', 'categories', 'orders', 'payments', 'reviews'].includes(page)) await loadTable(page);
  if (page === 'laboratory') await loadLaboratory();
  if (page === 'explorer') renderExplorer();
  if (page === 'erd') renderErDiagram();
}

async function loadDashboard() {
  const root = document.getElementById('page-dashboard');
  root.innerHTML = '<div class="empty-state">Loading dashboard from MySQL…</div>';
  try {
    const data = await api('/api/dashboard');
    const statItems = [
      ['Total Customers', data.stats.customers, 'bi-people', 'Registered accounts'],
      ['Total Products', data.stats.products, 'bi-box-seam', 'Active catalog'],
      ['Total Categories', data.stats.categories, 'bi-collection', 'Product groups'],
      ['Total Orders', data.stats.orders, 'bi-receipt', 'All order statuses'],
      ['Total Revenue', money(data.stats.revenue), 'bi-currency-rupee', 'Paid payments']
    ];
    const statCards = statItems.map(([label, value, icon, foot]) => `<article class="stat-card"><div class="stat-heading"><span>${label}</span><span class="stat-icon"><i class="bi ${icon}"></i></span></div><div class="stat-value">${escapeHtml(value)}</div><div class="stat-foot">${foot}</div></article>`).join('');
    const recent = tableMarkup([
      { key: 'order_id', label: 'Order', render: (v) => `<span class="strong-cell">#${escapeHtml(v)}</span>` },
      { key: 'customer_name', label: 'Customer', strong: true },
      { key: 'order_date', label: 'Date' },
      { key: 'total_amount', label: 'Amount', render: (v) => escapeHtml(money(v)) },
      { key: 'order_status', label: 'Status', render: (v) => statusBadge(v) }
    ], data.recentOrders);
    const maxUnits = Math.max(1, ...data.topProducts.map((item) => Number(item.units_sold)));
    const top = data.topProducts.length ? data.topProducts.map((item) => `<div class="bar-row"><span class="text-truncate">${escapeHtml(item.product_name)}</span><span class="bar-track"><span class="bar-fill d-block" style="width:${Math.max(3, Number(item.units_sold) / maxUnits * 100)}%"></span></span><span class="bar-count">${escapeHtml(item.units_sold)}</span></div>`).join('') : '<div class="empty-state">No product sales yet.</div>';
    const maxStatus = Math.max(1, ...data.orderStatuses.map((item) => Number(item.order_count)));
    const statuses = data.orderStatuses.map((item) => `<div class="bar-row"><span>${statusBadge(item.order_status)}</span><span class="bar-track"><span class="bar-fill d-block" style="width:${Math.max(4, Number(item.order_count) / maxStatus * 100)}%"></span></span><span class="bar-count">${escapeHtml(item.order_count)}</span></div>`).join('') || '<div class="empty-state">No orders yet.</div>';
    const latest = tableMarkup([
      { key: 'name', label: 'Customer', strong: true },
      { key: 'email', label: 'Email' },
      { key: 'city', label: 'City' }
    ], data.latestCustomers);
    root.innerHTML = `<div class="universal-search-panel">
        <label class="form-label" for="universal-search">Search everything</label>
        <div class="universal-search-box"><i class="bi bi-search"></i><input id="universal-search" class="form-control" type="search" placeholder="Find customers, products, categories or orders…" autocomplete="off"><span class="search-shortcut">MySQL</span></div>
        <div id="universal-search-results" class="universal-search-results d-none" role="listbox" aria-label="Search results"></div>
      </div>
      <div class="stats-grid">${statCards}</div>
      <div class="dashboard-grid">${panel('Recent orders', 'Latest activity across the store', recent, '<button class="panel-link" data-page="orders">View all</button>')}${panel('Order status overview', 'Order count by current status', statuses)}</div>
      <div class="dashboard-lower">${panel('Top-selling products', 'Units sold across all order items', top)}${panel('Latest customers', 'Recently registered customers', latest, '<button class="panel-link" data-page="customers">View all</button>')}</div>`;
  } catch (error) {
    root.innerHTML = `<div class="alert alert-danger">${escapeHtml(error.message)}${/ECONNREFUSED|database|mysql/i.test(error.message) ? ' Check MySQL setup and restart the server.' : ''}</div>`;
  }
}

const configs = {
  customers: {
    title: 'Customers', description: 'Manage customer contact details stored in MySQL.', endpoint: '/api/customers',
    columns: [
      { key: 'customer_id', label: 'ID' }, { key: 'name', label: 'Name', strong: true }, { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' }, { key: 'city', label: 'City' }, { key: 'created_at', label: 'Joined' }
    ],
    fields: [
      { name: 'name', label: 'Full name', required: true }, { name: 'email', label: 'Email address', type: 'email', required: true },
      { name: 'phone', label: 'Phone', required: true }, { name: 'city', label: 'City', required: true }
    ]
  },
  products: {
    title: 'Products', description: 'Maintain product pricing, stock and category relationships.', endpoint: '/api/products',
    columns: [
      { key: 'product_id', label: 'ID' }, { key: 'product_name', label: 'Product', strong: true }, { key: 'category_name', label: 'Category' },
      { key: 'price', label: 'Price', render: (v) => escapeHtml(money(v)) }, { key: 'stock', label: 'Stock' }
    ],
    fields: [
      { name: 'product_name', label: 'Product name', required: true },
      { name: 'price', label: 'Price (₹)', type: 'number', min: 0, step: '.01', required: true },
      { name: 'stock', label: 'Stock quantity', type: 'number', min: 0, step: '1', required: true },
      { name: 'category_id', label: 'Category', type: 'categories', required: true }
    ]
  },
  categories: {
    title: 'Categories', description: 'Organize products into categories.', endpoint: '/api/categories',
    columns: [
      { key: 'category_id', label: 'ID' }, { key: 'category_name', label: 'Category', strong: true },
      { key: 'description', label: 'Description' }, { key: 'product_count', label: 'Products' }
    ],
    fields: [
      { name: 'category_name', label: 'Category name', required: true },
      { name: 'description', label: 'Description', type: 'textarea' }
    ]
  },
  orders: {
    title: 'Orders', description: 'Create orders, review line items and update order status.', endpoint: '/api/orders',
    columns: [
      { key: 'order_id', label: 'Order', render: (v) => `<span class="strong-cell">#${escapeHtml(v)}</span>` },
      { key: 'customer_name', label: 'Customer', strong: true }, { key: 'order_date', label: 'Date' },
      { key: 'items', label: 'Items' }, { key: 'total_amount', label: 'Total', render: (v) => escapeHtml(money(v)) },
      { key: 'order_status', label: 'Status', render: (v) => statusBadge(v) }
    ],
    fields: []
  },
  payments: {
    title: 'Payments', description: 'Manage one payment record per order.', endpoint: '/api/payments',
    columns: [
      { key: 'order_id', label: 'Order', render: (v) => `<span class="strong-cell">#${escapeHtml(v)}</span>` },
      { key: 'customer_name', label: 'Customer', strong: true }, { key: 'payment_date', label: 'Payment date' },
      { key: 'payment_method', label: 'Method' }, { key: 'amount', label: 'Amount', render: (v) => escapeHtml(money(v)) },
      { key: 'payment_status', label: 'Status', render: (v) => statusBadge(v) }
    ],
    fields: [
      { name: 'order_id', label: 'Order', type: 'orders', required: true, immutable: true },
      { name: 'payment_date', label: 'Payment date', type: 'date', required: true },
      { name: 'payment_method', label: 'Payment method', required: true },
      { name: 'payment_status', label: 'Payment status', type: 'payment-status', required: true },
      { name: 'amount', label: 'Amount (₹)', type: 'number', min: 0, step: '.01', required: true }
    ]
  },
  reviews: {
    title: 'Reviews', description: 'Manage customer reviews and product ratings.', endpoint: '/api/reviews',
    columns: [
      { key: 'customer_name', label: 'Customer', strong: true }, { key: 'product_name', label: 'Product', strong: true },
      { key: 'rating', label: 'Rating', render: (v) => `${escapeHtml(v)} / 5` },
      { key: 'review_text', label: 'Review' }, { key: 'review_date', label: 'Review date' }
    ],
    fields: [
      { name: 'customer_id', label: 'Customer', type: 'customers', required: true, immutable: true },
      { name: 'product_id', label: 'Product', type: 'products', required: true, immutable: true },
      { name: 'rating', label: 'Rating (1–5)', type: 'number', min: 1, max: 5, step: '1', required: true },
      { name: 'review_text', label: 'Review', type: 'textarea' },
      { name: 'review_date', label: 'Review date', type: 'date', required: true }
    ]
  }
};

async function loadTable(page) {
  const root = document.getElementById(`page-${page}`);
  const config = configs[page];
  root.innerHTML = '<div class="empty-state">Loading records…</div>';
  try {
    if (page === 'products') state.categories = await api('/api/categories');
    if (page === 'orders') {
      [state.customers, state.products] = await Promise.all([api('/api/customers'), api('/api/products')]);
    }
    if (page === 'payments') state.orders = await api('/api/orders');
    if (page === 'reviews') {
      [state.customers, state.products] = await Promise.all([api('/api/customers'), api('/api/products')]);
    }
    state.records = await api(config.endpoint);
    renderTablePage(page);
  } catch (error) {
    root.innerHTML = `<div class="alert alert-danger">${escapeHtml(error.message)}</div>`;
  }
}

function renderTablePage(page, query = '') {
  const root = document.getElementById(`page-${page}`);
  const config = configs[page];
  const records = [...state.records];
  const filtered = records.filter((row) => Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(query.toLowerCase())));
  const columns = [...config.columns, { key: '_actions', label: 'Actions', render: (_value, row) => {
    const id = getRecordId(page, row);
    return `<div class="row-actions">${page === 'orders' ? `<button class="icon-button" data-action="status" data-id="${escapeHtml(id)}" aria-label="Update status" title="Update status"><i class="bi bi-pencil"></i></button>` : `<button class="icon-button" data-action="edit" data-id="${escapeHtml(id)}" aria-label="Edit" title="Edit"><i class="bi bi-pencil"></i></button>`}<button class="icon-button danger" data-action="delete" data-id="${escapeHtml(id)}" aria-label="Delete" title="Delete"><i class="bi bi-trash3"></i></button></div>`;
  } }];
  state.tableColumns[page] = columns;
  const content = tableMarkup(columns, filtered, 'No matching records.');
  const noAvailablePaymentOrders = page === 'payments' &&
    (!state.orders.length || state.orders.every((order) => records.some((payment) => String(payment.order_id) === String(order.order_id))));
  const paymentNote = noAvailablePaymentOrders
    ? `<span class="payment-availability">${state.orders.length ? 'Every order already has a payment.' : 'Create an order before adding a payment.'}</span>`
    : '';
  const createAction = page === 'orders'
    ? '<button class="btn btn-primary text-nowrap" data-action="create-order"><i class="bi bi-plus-lg me-1"></i> New order</button>'
    : `<button class="btn btn-primary text-nowrap" data-action="create" ${noAvailablePaymentOrders ? 'disabled' : ''}>${page === 'payments' ? '<i class="bi bi-plus-lg me-1"></i> Add payment' : `<i class="bi bi-plus-lg me-1"></i> Add ${page === 'categories' ? 'category' : page.slice(0, -1)}`}</button>`;
  root.innerHTML = `<div class="table-panel"><div class="table-toolbar"><div><h2>${config.title}</h2><p>${config.description} <span class="ms-1">· ${records.length} total</span></p>${paymentNote}</div><div class="toolbar-actions"><input class="form-control search-input" id="table-search-${page}" data-table-search type="search" placeholder="Search ${config.title.toLowerCase()}…" aria-label="Search ${config.title.toLowerCase()}">${createAction}</div></div>${content}</div>`;
  const search = root.querySelector('[data-table-search]');
  search.addEventListener('input', () => {
    applyTableSearch(page, search.value);
  });
}

function applyTableSearch(page, query, exactId = null) {
  const root = document.getElementById(`page-${page}`);
  const idKey = { customers: 'customer_id', products: 'product_id', categories: 'category_id', orders: 'order_id' }[page];
  const matches = exactId === null
    ? state.records.filter((row) => Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(query.toLowerCase())))
    : state.records.filter((row) => String(row[idKey]) === String(exactId));
  const old = root.querySelector('.table-responsive');
  if (old) old.outerHTML = tableMarkup(state.tableColumns[page], matches, 'No matching records.');
}

function inputMarkup(field, value = '') {
  const id = `field-${field.name}`;
  const required = field.required ? 'required' : '';
  if (field.type === 'orders') {
    const paidOrders = new Set(state.records.map((payment) => String(payment.order_id)));
    const availableOrders = state.orders.filter((order) => String(order.order_id) === String(value) || !paidOrders.has(String(order.order_id)));
    return `<label class="form-label" for="${id}">${field.label}</label><select class="form-select mb-3" id="${id}" name="${field.name}" ${required}><option value="">Choose order</option>${availableOrders.map((order) => `<option value="${order.order_id}" ${String(order.order_id) === String(value) ? 'selected' : ''}>#${order.order_id} — ${escapeHtml(order.customer_name)} (${escapeHtml(money(order.total_amount))})</option>`).join('')}</select>`;
  }
  if (field.type === 'customers' || field.type === 'products') {
    const options = field.type === 'customers' ? state.customers : state.products;
    const idField = field.type === 'customers' ? 'customer_id' : 'product_id';
    const labelField = field.type === 'customers' ? 'name' : 'product_name';
    return `<label class="form-label" for="${id}">${field.label}</label><select class="form-select mb-3" id="${id}" name="${field.name}" ${required}><option value="">Choose ${field.type === 'customers' ? 'customer' : 'product'}</option>${options.map((option) => `<option value="${option[idField]}" ${String(option[idField]) === String(value) ? 'selected' : ''}>${escapeHtml(option[labelField])}</option>`).join('')}</select>`;
  }
  if (field.type === 'payment-status') {
    return `<label class="form-label" for="${id}">${field.label}</label><select class="form-select mb-3" id="${id}" name="${field.name}" ${required}>${['Pending', 'Paid', 'Failed', 'Refunded'].map((status) => `<option ${String(value || 'Pending') === status ? 'selected' : ''}>${status}</option>`).join('')}</select>`;
  }
  if (field.type === 'categories') {
    return `<label class="form-label" for="${id}">${field.label}</label><select class="form-select mb-3" id="${id}" name="${field.name}" ${required}><option value="">Choose category</option>${state.categories.map((cat) => `<option value="${cat.category_id}" ${String(cat.category_id) === String(value) ? 'selected' : ''}>${escapeHtml(cat.category_name)}</option>`).join('')}</select>`;
  }
  if (field.type === 'textarea') return `<label class="form-label" for="${id}">${field.label}</label><textarea class="form-control mb-3" id="${id}" name="${field.name}" rows="3">${escapeHtml(value)}</textarea>`;
  return `<label class="form-label" for="${id}">${field.label}</label><input class="form-control mb-3" id="${id}" name="${field.name}" type="${field.type || 'text'}" value="${escapeHtml(value)}" ${field.min !== undefined ? `min="${field.min}"` : ''} ${field.max !== undefined ? `max="${field.max}"` : ''} ${field.step ? `step="${field.step}"` : ''} ${required}>`;
}

function getRecordId(page, record) {
  if (page === 'reviews') return `${record.customer_id}/${record.product_id}`;
  if (page === 'payments' || page === 'orders') return record.order_id;
  const prefix = { customers: 'customer', products: 'product', categories: 'category' }[page];
  return record[`${prefix}_id`];
}

function openRecordModal(page, record = null) {
  const config = configs[page];
  state.editing = record ? { page, id: getRecordId(page, record), record } : { page, id: null, record: null };
  document.getElementById('record-modal-title').textContent = `${record ? 'Edit' : 'Add'} ${page === 'categories' ? 'category' : page.slice(0, -1)}`;
  document.getElementById('record-submit').textContent = record ? 'Save changes' : 'Create record';
  document.getElementById('record-form-fields').innerHTML = config.fields
    .filter((field) => !record || !field.immutable)
    .map((field) => inputMarkup(field, record?.[field.name] ?? '')).join('');
  bootstrap.Modal.getOrCreateInstance(document.getElementById('record-modal')).show();
}

function openOrderModal() {
  if (!state.customers.length || !state.products.length) {
    showNotice('Add at least one customer and product before creating an order.', 'error');
    return;
  }
  const fields = [
    { name: 'customer_id', label: 'Customer', type: 'select', required: true },
    { name: 'product_id', label: 'Product', type: 'product', required: true },
    { name: 'quantity', label: 'Quantity', type: 'number', min: 1, step: 1, required: true },
    { name: 'order_status', label: 'Initial status', type: 'status' },
    { name: 'order_date', label: 'Order date', type: 'date' }
  ];
  document.getElementById('record-modal-title').textContent = 'Create order';
  document.getElementById('record-submit').textContent = 'Create order';
  document.getElementById('record-form-fields').innerHTML = fields.map((field) => {
    const id = `field-${field.name}`;
    if (field.type === 'select') return `<label class="form-label" for="${id}">${field.label}</label><select class="form-select mb-3" name="${field.name}" id="${id}" required><option value="">Choose customer</option>${state.customers.map((c) => `<option value="${c.customer_id}">${escapeHtml(c.name)}</option>`).join('')}</select>`;
    if (field.type === 'product') return `<label class="form-label" for="${id}">${field.label}</label><select class="form-select mb-3" name="${field.name}" id="${id}" required><option value="">Choose product</option>${state.products.map((p) => `<option value="${p.product_id}">${escapeHtml(p.product_name)} — ${escapeHtml(money(p.price))}</option>`).join('')}</select>`;
    if (field.type === 'status') return `<label class="form-label" for="${id}">${field.label}</label><select class="form-select mb-3" name="${field.name}" id="${id}"><option>Pending</option><option>Processing</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option></select>`;
    return `<label class="form-label" for="${id}">${field.label}</label><input class="form-control mb-3" name="${field.name}" id="${id}" type="${field.type}" min="${field.min ?? ''}" step="${field.step ?? '1'}" value="${field.name === 'quantity' ? '1' : ''}" ${field.required ? 'required' : ''}>`;
  }).join('');
  state.editing = { page: 'orders', id: null, record: null };
  bootstrap.Modal.getOrCreateInstance(document.getElementById('record-modal')).show();
}

async function submitRecord(event) {
  event.preventDefault();
  if (state.editing?.statusOnly) {
    const status = new FormData(event.currentTarget).get('order_status');
    try {
      await api(`/api/orders/${state.editing.id}`, { method: 'PUT', body: JSON.stringify({ order_status: status }) });
      bootstrap.Modal.getOrCreateInstance(document.getElementById('record-modal')).hide();
      showNotice('Order status updated.');
      await loadTable('orders');
      await loadDashboard();
    } catch (error) { showNotice(error.message, 'error'); }
    return;
  }
  if (!event.currentTarget.reportValidity()) return;
  const form = new FormData(event.currentTarget);
  const values = Object.fromEntries(form.entries());
  const { page, id } = state.editing;
  try {
    if (page === 'orders') {
      const { product_id, quantity, ...order } = values;
      order.customer_id = Number(order.customer_id);
      order.items = [{ product_id: Number(product_id), quantity: Number(quantity) }];
      await api('/api/orders', { method: 'POST', body: JSON.stringify(order) });
      showNotice('Order created successfully.');
    } else {
      if (page === 'products') { values.price = Number(values.price); values.stock = Number(values.stock); values.category_id = Number(values.category_id); }
      if (page === 'payments') values.amount = Number(values.amount);
      if (page === 'reviews') values.rating = Number(values.rating);
      const endpoint = `${configs[page].endpoint}${id ? `/${id}` : ''}`;
      await api(endpoint, { method: id ? 'PUT' : 'POST', body: JSON.stringify(values) });
      showNotice(`${configs[page].title.slice(0, -1)} ${id ? 'updated' : 'created'} successfully.`);
    }
    bootstrap.Modal.getOrCreateInstance(document.getElementById('record-modal')).hide();
    await loadTable(page);
    await loadDashboard();
  } catch (error) {
    showNotice(error.message, 'error');
  }
}

async function deleteRecord(page, id) {
  if (!window.confirm(`Delete this ${page === 'orders' ? 'order' : page.slice(0, -1)}? This cannot be undone.`)) return;
  try {
    await api(`${configs[page].endpoint}/${id}`, { method: 'DELETE' });
    showNotice('Record deleted successfully.');
    await loadTable(page);
    await loadDashboard();
  } catch (error) { showNotice(error.message, 'error'); }
}

function editOrderStatus(order) {
  document.getElementById('record-modal-title').textContent = `Update order #${order.order_id}`;
  document.getElementById('record-submit').textContent = 'Save status';
  document.getElementById('record-form-fields').innerHTML = `<label class="form-label" for="field-order_status">Order status</label><select class="form-select" name="order_status" id="field-order_status"><option ${order.order_status === 'Pending' ? 'selected' : ''}>Pending</option><option ${order.order_status === 'Processing' ? 'selected' : ''}>Processing</option><option ${order.order_status === 'Shipped' ? 'selected' : ''}>Shipped</option><option ${order.order_status === 'Delivered' ? 'selected' : ''}>Delivered</option><option ${order.order_status === 'Cancelled' ? 'selected' : ''}>Cancelled</option></select>`;
  state.editing = { page: 'orders', id: order.order_id, statusOnly: true };
  bootstrap.Modal.getOrCreateInstance(document.getElementById('record-modal')).show();
}

async function loadLaboratory() {
  const root = document.getElementById('page-laboratory');
  root.innerHTML = '<div class="empty-state">Loading SQL demonstration catalog…</div>';
  try {
    state.demos = await api('/api/queries/catalog');
    renderLaboratory();
  } catch (error) { root.innerHTML = `<div class="alert alert-danger">${escapeHtml(error.message)}</div>`; }
}

function renderResult(result, host) {
  const messageClass = result.success === false ? 'sql-message error' : 'sql-message';
  let content = `<div class="${messageClass}"><i class="bi ${result.success === false ? 'bi-exclamation-circle' : 'bi-check-circle'} me-1"></i>${escapeHtml(result.message || '')}</div>`;
  if (result.rows?.length) {
    const columns = result.columns || Object.keys(result.rows[0]);
    content += `<div class="table-responsive"><table class="table"><thead><tr>${columns.map((col) => `<th>${escapeHtml(col)}</th>`).join('')}</tr></thead><tbody>${result.rows.map((row) => `<tr>${columns.map((col) => `<td>${escapeHtml(typeof row[col] === 'object' && row[col] !== null ? JSON.stringify(row[col]) : row[col])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  } else if (result.affectedRows !== undefined && result.affectedRows > 0) {
    content += `<div class="sql-help">${escapeHtml(result.affectedRows)} row(s) affected.</div>`;
  }
  if (result.truncated) content += '<div class="sql-help mt-2">Showing the first 200 results.</div>';
  if (result.manual) content += `<pre class="sql-code mt-2">${escapeHtml(result.sql)}</pre><div class="sql-help">For safety this DCL script was not run by the application. Use a MySQL Workbench account with appropriate privileges.</div>`;
  host.innerHTML = content;
}

function renderLaboratory() {
  const root = document.getElementById('page-laboratory');
  const categories = [...new Set(state.demos.map((demo) => demo.category))];
  if (!categories.includes(state.labCategory)) state.labCategory = categories[0];
  const active = state.demos.filter((demo) => demo.category === state.labCategory);
  const tabs = categories.map((category) => `<button class="sql-tab ${category === state.labCategory ? 'active' : ''}" data-action="lab-category" data-category="${escapeHtml(category)}"><span>${escapeHtml(category)}</span><span class="sql-tab-count">${state.demos.filter((d) => d.category === category).length}</span></button>`).join('');
  const cards = active.map((demo) => `<article class="sql-card" id="demo-${escapeHtml(demo.id)}"><div class="sql-card-header"><div><h3>${escapeHtml(demo.name)}</h3><p>${escapeHtml(demo.explanation)}</p></div><button class="btn btn-sm ${demo.manual ? 'btn-light' : 'btn-primary'} text-nowrap" data-action="run-demo" data-id="${escapeHtml(demo.id)}">${demo.manual ? 'View script' : '<i class="bi bi-play-fill me-1"></i> Execute'}</button></div><pre class="sql-code">${escapeHtml(demo.sql)}</pre><div class="sql-result" id="result-${escapeHtml(demo.id)}"></div></article>`).join('');
  root.innerHTML = `<div class="sql-layout"><aside class="sql-tabs" aria-label="SQL concepts">${tabs}</aside><div class="sql-main"><p class="sql-intro">Each example uses a fixed, server-controlled SQL template against your MySQL database. DDL and DML exercises use isolated lab tables; the seven application tables stay protected from destructive demos.</p>${cards}</div></div>`;
}

function renderExplorer() {
  document.getElementById('page-explorer').innerHTML = `<div class="editor-panel">
    <div class="table-toolbar p-0 mb-3"><div><h2>Read-only SQL editor</h2><p>Run a SELECT against the seven ShopSphere tables. Writes and restricted functions are blocked.</p></div><span class="badge-status">DQL</span></div>
    <label class="form-label" for="query-editor">SQL query</label>
    <textarea id="query-editor" class="form-control" spellcheck="false" aria-label="Read-only SQL editor">SELECT customer_id, name, city FROM Customers ORDER BY name LIMIT 10</textarea>
    <div class="editor-actions"><div class="d-flex gap-2"><button class="btn btn-primary" id="run-query"><i class="bi bi-play-fill me-1"></i> Execute query</button><button class="btn btn-light" id="clear-query">Clear</button></div><span class="sql-help">Single SELECT · 3-second limit · up to 200 rows</span></div>
    <div id="explorer-result" class="sql-result"></div>
  </div>`;
}

function renderErDiagram() {
  const tables = [
    { name: 'Customers', kind: 'Strong entity', icon: 'bi-people', fields: [['customer_id', 'PK'], ['name', ''], ['email', 'UK'], ['phone', ''], ['city', ''], ['created_at', '']] },
    { name: 'Categories', kind: 'Strong entity', icon: 'bi-collection', fields: [['category_id', 'PK'], ['category_name', 'UK'], ['description', '']] },
    { name: 'Products', kind: 'Strong entity', icon: 'bi-box-seam', fields: [['product_id', 'PK'], ['product_name', ''], ['price', ''], ['stock', ''], ['category_id', 'FK']] },
    { name: 'Orders', kind: 'Strong entity', icon: 'bi-receipt', fields: [['order_id', 'PK'], ['customer_id', 'FK'], ['order_date', ''], ['total_amount', ''], ['order_status', '']] },
    { name: 'Order_Items', kind: 'Associative / weak table', icon: 'bi-list-check', fields: [['order_id', 'PK, FK'], ['product_id', 'PK, FK'], ['quantity', ''], ['price', '']] },
    { name: 'Payments', kind: 'Weak entity', icon: 'bi-credit-card', fields: [['order_id', 'PK, FK'], ['payment_date', ''], ['payment_method', ''], ['payment_status', ''], ['amount', '']] },
    { name: 'Reviews', kind: 'Associative / weak table', icon: 'bi-star', fields: [['customer_id', 'PK, FK'], ['product_id', 'PK, FK'], ['rating', ''], ['review_text', ''], ['review_date', '']] }
  ];
  const relationships = [
    ['Customers', '1 : N', 'places', 'Orders', 'Orders.customer_id → Customers.customer_id'],
    ['Categories', '1 : N', 'contains', 'Products', 'Products.category_id → Categories.category_id'],
    ['Orders', 'M : N', 'CONTAINS via Order_Items', 'Products', 'Order_Items stores quantity and price; composite PK (order_id, product_id)'],
    ['Orders', '1 : 0..1', 'has payment', 'Payments', 'Payments.order_id is both PK and FK'],
    ['Customers', 'M : N', 'REVIEWS via Reviews', 'Products', 'Reviews has composite PK (customer_id, product_id)']
  ];
  const cards = tables.map((table) => `<article class="er-table-card">
    <header class="er-table-header"><span class="er-table-icon"><i class="bi ${table.icon}"></i></span><div><h3>${table.name}</h3><span>${table.kind}</span></div></header>
    <ul class="er-field-list">${table.fields.map(([field, key]) => `<li><code>${field}</code>${key ? `<span class="er-key-badge">${key}</span>` : ''}</li>`).join('')}</ul>
  </article>`).join('');
  const links = relationships.map(([left, cardinality, name, right, detail]) => `<article class="er-relation-card">
    <div class="er-relation-endpoint">${left}</div><div class="er-relation-connector"><span class="er-cardinality">${cardinality}</span><span class="er-relation-line"></span><span class="er-relation-name">${name}</span><span class="er-relation-line"></span><i class="bi bi-arrow-right"></i></div><div class="er-relation-endpoint">${right}</div>
    <p>${detail}</p>
  </article>`).join('');
  document.getElementById('page-erd').innerHTML = `<section class="er-intro panel">
      <div class="er-intro-icon"><i class="bi bi-diagram-3"></i></div><div><h2>ShopSphere relational model</h2><p>Seven core tables mapped from the ER design. PK = primary key, FK = foreign key, UK = unique key.</p></div>
    </section>
    <section class="er-section"><div class="er-section-heading"><div><h2>Tables and attributes</h2><p>Primary keys identify rows; foreign keys connect related tables.</p></div><div class="er-legend"><span><i class="er-legend-dot strong"></i>Strong entity</span><span><i class="er-legend-dot weak"></i>Weak / associative</span></div></div><div class="er-schema-grid">${cards}</div></section>
    <section class="er-section"><div class="er-section-heading"><div><h2>Relationships and cardinality</h2><p>Associative tables resolve the many-to-many relationships.</p></div></div><div class="er-relations-grid">${links}</div></section>`;
}

document.addEventListener('click', async (event) => {
  const searchResult = event.target.closest('[data-search-result]');
  if (searchResult) {
    const page = searchResult.dataset.searchPage;
    await showPage(page);
    const tableSearch = document.querySelector(`#page-${page} [data-table-search]`);
    if (tableSearch) {
      tableSearch.value = searchResult.dataset.searchId;
      applyTableSearch(page, tableSearch.value, searchResult.dataset.searchId);
    }
    return;
  }
  const pageButton = event.target.closest('[data-page]');
  if (pageButton) { await showPage(pageButton.dataset.page); return; }
  const action = event.target.closest('[data-action]');
  if (!action) return;
  const page = state.page;
  if (action.dataset.action === 'create') openRecordModal(page);
  if (action.dataset.action === 'create-order') openOrderModal();
  if (action.dataset.action === 'edit') openRecordModal(page, state.records.find((row) => String(getRecordId(page, row)) === action.dataset.id));
  if (action.dataset.action === 'delete') await deleteRecord(page, action.dataset.id);
  if (action.dataset.action === 'status') editOrderStatus(state.records.find((row) => String(row.order_id) === action.dataset.id));
  if (action.dataset.action === 'lab-category') { state.labCategory = action.dataset.category; renderLaboratory(); }
  if (action.dataset.action === 'run-demo') {
    const demo = state.demos.find((item) => item.id === action.dataset.id);
    const host = document.getElementById(`result-${action.dataset.id}`);
    action.disabled = true;
    host.innerHTML = '<div class="sql-help">Running query against MySQL…</div>';
    try { renderResult(await api(`/api/queries/lab/${encodeURIComponent(demo.id)}`, { method: 'POST', body: '{}' }), host); }
    catch (error) { renderResult({ success: false, message: error.message }, host); }
    finally { action.disabled = false; }
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id !== 'universal-search') return;
  const input = event.target;
  const results = document.getElementById('universal-search-results');
  const query = input.value.trim();
  const requestId = ++state.searchRequest;
  window.clearTimeout(state.searchTimer);

  if (query.length < 2) {
    results.classList.toggle('d-none', !query);
    results.innerHTML = query ? '<div class="search-empty">Type at least two characters to search.</div>' : '';
    return;
  }

  results.classList.remove('d-none');
  results.innerHTML = '<div class="search-empty"><span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Searching the database…</div>';
  state.searchTimer = window.setTimeout(async () => {
    try {
      const matches = await api(`/api/dashboard/search?q=${encodeURIComponent(query)}`);
      if (requestId !== state.searchRequest) return;
      results.innerHTML = matches.length
        ? matches.map((match) => `<button class="universal-search-result" type="button" role="option" data-search-result data-search-page="${escapeHtml(match.target_page)}" data-search-id="${escapeHtml(match.id)}"><span class="search-result-icon"><i class="bi ${match.target_page === 'customers' ? 'bi-person' : match.target_page === 'products' ? 'bi-box-seam' : match.target_page === 'categories' ? 'bi-collection' : 'bi-receipt'}"></i></span><span class="search-result-text"><strong>${escapeHtml(match.title)}</strong><small>${escapeHtml(match.detail)}</small></span><span class="search-result-type">${escapeHtml(match.type)}</span></button>`).join('')
        : '<div class="search-empty">No matching records found.</div>';
    } catch (error) {
      if (requestId === state.searchRequest) results.innerHTML = `<div class="search-empty text-danger">${escapeHtml(error.message)}</div>`;
    }
  }, 250);
});

document.addEventListener('click', async (event) => {
  if (event.target.closest('#run-query')) {
    const button = event.target.closest('#run-query');
    const host = document.getElementById('explorer-result');
    button.disabled = true;
    host.innerHTML = '<div class="sql-help">Executing read-only query…</div>';
    try { renderResult(await api('/api/queries/explorer', { method: 'POST', body: JSON.stringify({ sql: document.getElementById('query-editor').value }) }), host); }
    catch (error) { renderResult({ success: false, message: error.message }, host); }
    finally { button.disabled = false; }
  }
  if (event.target.closest('#clear-query')) {
    document.getElementById('query-editor').value = '';
    document.getElementById('explorer-result').innerHTML = '';
  }
});

document.getElementById('record-form').addEventListener('submit', submitRecord);
document.getElementById('menu-toggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
document.getElementById('today-label').textContent = new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date());

function showLogin(error = '') {
  document.getElementById('app-shell').classList.add('d-none');
  document.getElementById('login-screen').classList.remove('d-none');
  const message = document.getElementById('login-error');
  message.textContent = error;
  message.classList.toggle('d-none', !error);
}

async function showApplication() {
  document.getElementById('login-screen').classList.add('d-none');
  document.getElementById('app-shell').classList.remove('d-none');
  try {
    await api('/api/health');
    document.getElementById('db-state').textContent = 'Connected';
    document.querySelector('.db-dot').classList.add('connected');
  } catch {
    document.getElementById('db-state').textContent = 'Unavailable';
    document.querySelector('.db-dot').classList.remove('connected');
  }
  await showPage('dashboard');
}

document.getElementById('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  if (!formElement.reportValidity()) return;
  const submitButton = document.getElementById('login-submit');
  submitButton.disabled = true;
  try {
    const form = new FormData(formElement);
    await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ id: form.get('id'), password: form.get('password') })
    });
    formElement.reset();
    await showApplication();
  } catch (error) {
    showLogin(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById('logout-button').addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
    showLogin();
  } catch (error) {
    showNotice(error.message, 'error');
  }
});

api('/api/auth/session').then(showApplication).catch(() => showLogin());
