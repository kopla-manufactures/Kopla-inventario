/* Kopla Inventario — SPA */
'use strict';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

// ---------- API ----------
async function api(path, options = {}) {
  const res = await fetch('/api' + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

// ---------- Utilidades ----------
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

function fmtQty(n) {
  return Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 });
}

function fmtDate(iso) {
  // SQLite guarda UTC "YYYY-MM-DD HH:MM:SS"
  const d = new Date(iso.replace(' ', 'T') + 'Z');
  return d.toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

// ---------- Sheets ----------
function openSheet(id) {
  closeSheets();
  $('#sheet-backdrop').classList.remove('hidden');
  $(id).classList.remove('hidden');
}
function closeSheets() {
  $('#sheet-backdrop').classList.add('hidden');
  $$('.sheet').forEach((s) => s.classList.add('hidden'));
}
$('#sheet-backdrop').addEventListener('click', closeSheets);

// ---------- Navegación ----------
const loaders = { inicio: loadDashboard, escanear: loadScanView, colores: loadColors, movimientos: loadMovements };

function showView(name) {
  $$('.view').forEach((v) => v.classList.add('hidden'));
  $('#view-' + name).classList.remove('hidden');
  $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === name));
  loaders[name]();
}
$$('.tab').forEach((t) => t.addEventListener('click', () => showView(t.dataset.view)));

// ---------- Dashboard ----------
async function loadDashboard() {
  const box = $('#dash-sections');
  try {
    const d = await api('/dashboard');
    $('#stat-colores').textContent = d.total_colors;
    $('#stat-bajo').textContent = d.low_stock_count;
    $('#tile-bajo').classList.toggle('alert', d.low_stock_count > 0);
    $('#stat-entradas').textContent = d.entradas_hoy;
    $('#stat-salidas').textContent = d.salidas_hoy;

    const sections = [];

    if (d.lowStock.length) {
      sections.push(`<div class="card"><h3>⚠️ Stock bajo</h3><ul>${d.lowStock.map((c) => colorRowHTML(c)).join('')}</ul></div>`);
    }
    if (d.topConsumed.length) {
      sections.push(`<div class="card"><h3>Más gastados (30 días)</h3><ul>${d.topConsumed.map((c) => `
        <li><button class="color-row" data-color-id="${c.id}">
          <span class="swatch" style="background:${esc(c.hex)}"></span>
          <span class="color-info"><span class="color-name">${esc(c.name)}</span></span>
          <span class="stock-badge">${fmtQty(c.consumed)} ${esc(c.unit)}<small>gastado</small></span>
        </button></li>`).join('')}</ul></div>`);
    }
    if (d.newColors.length) {
      sections.push(`<div class="card"><h3>Colores nuevos (30 días)</h3><ul>${d.newColors.map((c) => colorRowHTML(c)).join('')}</ul></div>`);
    }
    sections.push(`<div class="card"><h3>Últimos movimientos</h3>${
      d.recentMovements.length
        ? `<ul>${d.recentMovements.map(movementRowHTML).join('')}</ul>`
        : '<p class="empty">Todavía no hay movimientos. Registra tu primera entrada desde la pestaña Escanear o Colores.</p>'
    }</div>`);

    box.innerHTML = sections.join('');
    bindColorRows(box);
  } catch (e) {
    box.innerHTML = `<p class="error">No se pudo cargar el resumen: ${esc(e.message)}</p>`;
  }
}

// ---------- Colores ----------
let colorsCache = [];

function colorRowHTML(c, { editable = false } = {}) {
  const low = c.min_stock > 0 && c.stock <= c.min_stock;
  const inner = `
    <span class="swatch" style="background:${esc(c.hex)}"></span>
    <span class="color-info">
      <span class="color-name">${esc(c.name)} ${low ? '<span class="badge-low">bajo</span>' : ''}</span>
      <span class="color-meta">${esc(c.material || '')}${c.tag_count ? ` · ${c.tag_count} chip${c.tag_count > 1 ? 's' : ''} NFC` : ''}</span>
    </span>
    <span class="stock-badge ${low ? 'low' : ''}">${fmtQty(c.stock)} ${esc(c.unit)}<small>en stock</small></span>`;
  const row = `<button class="color-row" data-color-id="${c.id}" type="button">${inner}</button>`;
  return editable
    ? `<li class="li-edit">${row}<button class="edit-link" data-edit-id="${c.id}" type="button">Editar</button></li>`
    : `<li>${row}</li>`;
}

function movementRowHTML(m) {
  const sign = m.type === 'entrada' ? '+' : m.type === 'salida' ? '−' : '=';
  return `<li><div class="movement-row">
    <span class="swatch" style="background:${esc(m.hex)}"></span>
    <span class="color-info">
      <span class="color-name">${esc(m.color_name)}</span>
      <span class="color-meta">${fmtDate(m.created_at)}${m.note ? ' · ' + esc(m.note) : ''}</span>
    </span>
    ${m.source === 'nfc' ? '<span class="mov-src">NFC</span>' : ''}
    <span class="mov-qty ${m.type}">${sign}${fmtQty(m.quantity)} ${esc(m.unit)}</span>
  </div></li>`;
}

async function fetchColors() {
  colorsCache = await api('/colors');
  return colorsCache;
}

function renderColorList(listEl, colors, { editable = false } = {}) {
  if (!colors.length) {
    listEl.innerHTML = '<li><p class="empty">No hay colores todavía. Crea el primero con “+ Nuevo”.</p></li>';
    return;
  }
  listEl.innerHTML = colors.map((c) => colorRowHTML(c, { editable })).join('');
  bindColorRows(listEl);
  listEl.querySelectorAll('[data-edit-id]').forEach((b) => {
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openColorForm(colorsCache.find((c) => c.id === Number(b.dataset.editId)));
    });
  });
}

function bindColorRows(root) {
  root.querySelectorAll('[data-color-id]').forEach((b) => {
    b.addEventListener('click', () => openMovementSheet(Number(b.dataset.colorId)));
  });
}

async function loadColors() {
  const list = $('#color-list');
  list.innerHTML = '<li><p class="skeleton">Cargando…</p></li>';
  try {
    await fetchColors();
    applyColorFilter();
  } catch (e) {
    list.innerHTML = `<li><p class="error">${esc(e.message)}</p></li>`;
  }
}

function applyColorFilter() {
  const q = $('#color-search').value.trim().toLowerCase();
  const filtered = colorsCache.filter((c) =>
    !q || c.name.toLowerCase().includes(q) || (c.material || '').toLowerCase().includes(q)
  );
  renderColorList($('#color-list'), filtered, { editable: true });
}
$('#color-search').addEventListener('input', applyColorFilter);

// ---- Formulario de color ----
let editingColorId = null;

function openColorForm(color = null) {
  editingColorId = color ? color.id : null;
  $('#color-form-title').textContent = color ? 'Editar color' : 'Nuevo color';
  $('#cf-name').value = color ? color.name : '';
  $('#cf-hex').value = color ? color.hex : '#4477aa';
  $('#cf-material').value = color ? color.material : '';
  $('#cf-unit').value = color ? color.unit : 'kg';
  $('#cf-min').value = color ? color.min_stock : 0;
  $('#cf-stock').value = 0;
  $('#cf-stock-field').classList.toggle('hidden', !!color);
  $('#cf-delete').classList.toggle('hidden', !color);
  $('#cf-error').classList.add('hidden');
  openSheet('#sheet-color');
}

$('#btn-nuevo-color').addEventListener('click', () => openColorForm());

$('#form-color').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const body = {
    name: $('#cf-name').value,
    hex: $('#cf-hex').value,
    material: $('#cf-material').value,
    unit: $('#cf-unit').value,
    min_stock: Number($('#cf-min').value) || 0
  };
  try {
    if (editingColorId) {
      await api(`/colors/${editingColorId}`, { method: 'PUT', body });
      toast('Color actualizado');
    } else {
      body.stock = Number($('#cf-stock').value) || 0;
      await api('/colors', { method: 'POST', body });
      toast('Color creado');
    }
    closeSheets();
    loadColors();
  } catch (e) {
    const el = $('#cf-error');
    el.textContent = e.message;
    el.classList.remove('hidden');
  }
});

$('#cf-delete').addEventListener('click', async () => {
  if (!editingColorId) return;
  const c = colorsCache.find((x) => x.id === editingColorId);
  if (!confirm(`¿Eliminar "${c?.name}"? Se borrará también su historial de movimientos.`)) return;
  try {
    await api(`/colors/${editingColorId}`, { method: 'DELETE' });
    toast('Color eliminado');
    closeSheets();
    loadColors();
  } catch (e) {
    const el = $('#cf-error');
    el.textContent = e.message;
    el.classList.remove('hidden');
  }
});

// ---------- Sheet de movimiento ----------
let movColor = null;
let movType = 'salida';
let movSource = 'manual';

async function openMovementSheet(colorId, { source = 'manual' } = {}) {
  try {
    movColor = await api(`/colors/${colorId}`);
  } catch (e) {
    toast(e.message);
    return;
  }
  movSource = source;
  setMovType('salida');
  $('#mov-swatch').style.background = movColor.hex;
  $('#mov-title').textContent = movColor.name;
  $('#mov-stock').textContent = `Stock actual: ${fmtQty(movColor.stock)} ${movColor.unit}`;
  $('#mov-unit').textContent = movColor.unit;
  $('#mov-qty').value = '';
  $('#mov-note').value = '';
  $('#mov-error').classList.add('hidden');
  $('#mov-presets').innerHTML = [0.25, 0.5, 1, 5].map((n) =>
    `<button type="button" class="preset" data-qty="${n}">${fmtQty(n)}</button>`
  ).join('');
  $('#mov-presets').querySelectorAll('.preset').forEach((b) =>
    b.addEventListener('click', () => { $('#mov-qty').value = b.dataset.qty; })
  );
  openSheet('#sheet-movimiento');
  setTimeout(() => $('#mov-qty').focus(), 150);
}

function setMovType(type) {
  movType = type;
  $$('#sheet-movimiento .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.mtype === type));
  const labels = { salida: 'Registrar salida', entrada: 'Registrar entrada', ajuste: 'Ajustar stock' };
  $('#mov-submit').textContent = labels[type];
  $('#mov-qty-label').textContent = type === 'ajuste' ? 'Nuevo stock total' : 'Cantidad';
}
$$('#sheet-movimiento .seg-btn').forEach((b) =>
  b.addEventListener('click', () => setMovType(b.dataset.mtype))
);

$('#form-movimiento').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const btn = $('#mov-submit');
  btn.disabled = true;
  try {
    const m = await api('/movements', {
      method: 'POST',
      body: {
        color_id: movColor.id,
        type: movType,
        quantity: Number($('#mov-qty').value),
        note: $('#mov-note').value,
        source: movSource
      }
    });
    closeSheets();
    toast(`${movColor.name}: quedan ${fmtQty(m.stock_after)} ${movColor.unit}`);
    const active = $('.tab.active').dataset.view;
    loaders[active]();
  } catch (e) {
    const el = $('#mov-error');
    el.textContent = e.message;
    el.classList.remove('hidden');
  } finally {
    btn.disabled = false;
  }
});

// ---------- Escanear (NFC + manual) ----------
let nfcReader = null;
let nfcActive = false;

function nfcSupported() {
  return 'NDEFReader' in window;
}

function setNfcStatus(msg, isError = false) {
  const el = $('#nfc-status');
  el.textContent = msg;
  el.classList.toggle('error', isError);
}

async function loadScanView() {
  if (!nfcSupported()) {
    $('#btn-scan').disabled = true;
    setNfcStatus('Este dispositivo no soporta NFC en el navegador (necesitas Chrome en Android). Usa la búsqueda manual de abajo.', true);
  }
  try {
    await fetchColors();
    renderScanResults();
  } catch (e) {
    toast(e.message);
  }
}

function renderScanResults() {
  const q = $('#scan-search').value.trim().toLowerCase();
  const filtered = colorsCache.filter((c) => !q || c.name.toLowerCase().includes(q));
  renderColorList($('#scan-results'), filtered.slice(0, 20));
}
$('#scan-search').addEventListener('input', renderScanResults);

$('#btn-scan').addEventListener('click', async () => {
  if (!nfcSupported()) return;
  if (nfcActive) return;
  try {
    nfcReader = new NDEFReader();
    await nfcReader.scan();
    nfcActive = true;
    $('#btn-scan').classList.add('scanning');
    setNfcStatus('Escaneando… acerca el chip al celular.');

    nfcReader.onreading = (event) => handleNfcRead(event.serialNumber);
    nfcReader.onreadingerror = () => setNfcStatus('No se pudo leer el chip. Inténtalo de nuevo.', true);
  } catch (e) {
    setNfcStatus(
      e.name === 'NotAllowedError'
        ? 'Permiso de NFC denegado. Actívalo en la configuración del sitio.'
        : `Error al iniciar NFC: ${e.message}`,
      true
    );
  }
});

async function handleNfcRead(serialNumber) {
  if (!serialNumber) {
    setNfcStatus('El chip no expone número de serie. Usa otro tipo de chip (NTAG213/215/216 funcionan bien).', true);
    return;
  }
  if (navigator.vibrate) navigator.vibrate(80);
  setNfcStatus(`Chip leído: ${serialNumber}`);
  try {
    const tag = await api(`/tags/${encodeURIComponent(serialNumber)}`);
    openMovementSheet(tag.id, { source: 'nfc' });
  } catch {
    openLinkSheet(serialNumber);
  }
}

// ---- Vincular chip nuevo ----
let pendingUid = null;

async function openLinkSheet(uid) {
  pendingUid = uid;
  $('#vinc-uid').textContent = uid;
  $('#vinc-search').value = '';
  $('#vinc-error').classList.add('hidden');
  try {
    await fetchColors();
  } catch (e) {
    toast(e.message);
    return;
  }
  renderLinkResults();
  openSheet('#sheet-vincular');
}

function renderLinkResults() {
  const q = $('#vinc-search').value.trim().toLowerCase();
  const filtered = colorsCache.filter((c) => !q || c.name.toLowerCase().includes(q));
  const list = $('#vinc-results');
  if (!filtered.length) {
    list.innerHTML = '<li><p class="empty">Sin resultados. Crea el color primero en la pestaña Colores.</p></li>';
    return;
  }
  list.innerHTML = filtered.slice(0, 20).map((c) => `
    <li><button class="color-row" data-link-id="${c.id}">
      <span class="swatch" style="background:${esc(c.hex)}"></span>
      <span class="color-info"><span class="color-name">${esc(c.name)}</span>
      <span class="color-meta">${esc(c.material || '')}</span></span>
    </button></li>`).join('');
  list.querySelectorAll('[data-link-id]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        await api('/tags', { method: 'POST', body: { uid: pendingUid, color_id: Number(b.dataset.linkId) } });
        toast('Chip vinculado ✓');
        openMovementSheet(Number(b.dataset.linkId), { source: 'nfc' });
      } catch (e) {
        const el = $('#vinc-error');
        el.textContent = e.message;
        el.classList.remove('hidden');
      }
    });
  });
}
$('#vinc-search').addEventListener('input', renderLinkResults);

// ---------- Movimientos ----------
let movFilter = '';

async function loadMovements() {
  const list = $('#movement-list');
  list.innerHTML = '<li><p class="skeleton">Cargando…</p></li>';
  try {
    const movements = await api('/movements' + (movFilter ? `?type=${movFilter}` : ''));
    list.innerHTML = movements.length
      ? movements.map(movementRowHTML).join('')
      : '<li><p class="empty">No hay movimientos con este filtro.</p></li>';
  } catch (e) {
    list.innerHTML = `<li><p class="error">${esc(e.message)}</p></li>`;
  }
}

$$('#view-movimientos .chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    $$('#view-movimientos .chip').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    movFilter = chip.dataset.type;
    loadMovements();
  });
});

// ---------- Init ----------
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
showView('inicio');
