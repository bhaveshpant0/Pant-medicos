// Draws the store profile and the medicine table. All values go in as text, never HTML.
import { toNumber, markupPercent } from './data.js';
import { fmt, pick } from './i18n.js';
import { DAYS, formatRange, openStatus } from './hours.js';

const $ = (id) => document.getElementById(id);

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const initials = (name) =>
  String(name).split(/\s+/).filter((w) => /^[a-z0-9]/i.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

const money = (v) => {
  const n = toNumber(v);
  return n === null ? '—' : '₹' + n.toFixed(2);
};

// Only allow safe link types from store.json.
const digits = (s) => String(s || '').replace(/\D/g, '');
const httpsOnly = (url) => (/^https:\/\//i.test(String(url || '')) ? url : '');

function setLink(id, href) {
  const a = $(id);
  if (!a) return;
  a.hidden = !href;
  if (href) a.href = href;
}

function fillAvatar(node, store) {
  node.replaceChildren();
  if (store.pharmacistPhoto) {
    const img = el('img');
    img.src = store.pharmacistPhoto;
    img.alt = store.pharmacistName;
    node.append(img);
  } else {
    node.textContent = initials(store.pharmacistName);
  }
}

// Parts that do not change with language. Call once.
export function renderStore(store) {
  document.title = store.name;
  const logo = initials(store.name);
  $('nav-logo').textContent = logo;
  $('nav-name').textContent = store.name;
  $('store-name').textContent = store.name;
  $('footer-name').textContent = store.name;

  for (const id of ['store-address', 'visit-address']) $(id).textContent = store.address;
  for (const id of ['licence-no', 'hero-licence', 'footer-licence']) $(id).textContent = store.drugLicenceNo;
  for (const id of ['proprietor', 'hero-proprietor']) $(id).textContent = store.proprietorOrAuthorisedPerson;
  $('gst-no').textContent = store.gstNo;
  for (const id of ['pharmacist-name', 'hero-pharmacist']) $(id).textContent = store.pharmacistName;
  $('pharmacist-reg').textContent = store.pharmacistRegNo;
  $('hospital-badge').hidden = !store.isHospitalStore;
  fillAvatar($('pharmacist-avatar'), store);
  fillAvatar($('hero-avatar'), store);

  // Contact links
  const tel = digits(store.phone) ? 'tel:' + String(store.phone).replace(/[^\d+]/g, '') : '';
  const wa = digits(store.whatsapp) ? 'https://wa.me/' + digits(store.whatsapp) : '';
  const maps = httpsOnly(store.mapsUrl);
  setLink('btn-call', tel);
  setLink('nav-call', tel);
  setLink('btn-whatsapp', wa);
  setLink('visit-whatsapp', wa);
  setLink('btn-directions', maps);
  setLink('visit-directions', maps);
  $('visit-phone-line').hidden = !tel;
  if (tel) {
    $('visit-phone').href = tel;
    $('visit-phone').textContent = store.phone;
  }
}

// Parts that depend on language or time. Call on start and on every language switch.
export function renderStoreText(store, lang, t) {
  $('store-tagline').textContent = pick(store.tagline, lang);
  $('store-about').textContent = pick(store.about, lang);

  $('store-since').hidden = !store.since;
  if (store.since) $('store-since').textContent = fmt(t.since, { year: store.since });

  const services = $('store-services');
  services.replaceChildren(...(store.services || []).map((s) => el('li', '', pick(s, lang))));

  // Open / closed
  const hours = store.hours || {};
  const status = openStatus(hours);
  const badge = $('open-badge');
  badge.hidden = !store.hours;
  if (store.hours) {
    badge.className = 'badge ' + (status.open ? 'badge-green badge-dot' : 'badge-grey');
    badge.textContent = status.open ? t.openNow : t.closedNow;
  }
  // Weekly hours, today highlighted
  $('hours-list').replaceChildren(...DAYS.map((day) => {
    const li = el('li', day === status.today ? 'is-today' : '');
    li.append(el('span', '', t.days[day]), el('span', '', formatRange(hours[day]) || t.closed));
    return li;
  }));

  $('footer-copy').textContent = fmt(t.copyright, { year: new Date().getFullYear(), name: store.name });
}

export function renderStats(records) {
  const out = records.filter((r) => toNumber(r.stock_qty) === 0).length;
  $('stat-total').textContent = records.length;
  $('stat-in').textContent = records.length - out;
  $('stat-out').textContent = out;
}

export function setBadge(kind, text) {
  const badge = $('status-badge');
  badge.className = 'badge badge-' + kind;
  badge.removeAttribute('data-i18n');
  badge.textContent = text;
}

function cell(field, r, fields, t, settings) {
  if (field === 'brand_name') {
    const wrap = el('div');
    wrap.append(el('div', 'med-name', r.brand_name));
    if (fields.includes('generic_name') && r.generic_name) wrap.append(el('div', 'muted small', r.generic_name));
    return wrap;
  }
  if (field === 'stock_qty') {
    const n = toNumber(r.stock_qty);
    if (n === null) return el('span', 'muted', '—');
    if (n === 0) return el('span', 'stock-pill stock-out', t.outOfStock);
    return el('span', 'stock-pill' + (n < settings.lowStockBelow ? ' stock-low' : ''), String(n));
  }
  if (field === 'markup') {
    const m = markupPercent(r.ptr, r.ptc);
    if (m === null) return el('span', 'muted', '—');
    return el('span', m > settings.markupLimit ? 'markup-high' : '', m.toFixed(0) + '%');
  }
  if (field === 'ptr' || field === 'ptc' || field === 'mrp') return el('span', '', money(r[field]));
  return el('span', '', String(r[field] || '—'));
}

// Returns how many rows are shown.
export function renderMedicines(container, records, fields, { t, settings, query }) {
  const q = query.trim().toLowerCase();
  const rows = q
    ? records.filter((r) => [r.brand_name, r.generic_name, r.manufacturer].some((v) => v.toLowerCase().includes(q)))
    : records;

  container.replaceChildren();
  if (!rows.length) {
    container.append(el('div', 'card empty', q ? t.noMatch : t.noMedicines));
    return 0;
  }

  const cols = [
    ['brand_name', t.colMedicine],
    ['manufacturer', t.colManufacturer],
    ['stock_qty', t.colStock],
    ['ptr', t.colPtr],
    ['ptc', t.colPtc],
    ['markup', t.colMarkup],
    ['mrp', t.colMrp],
  ].filter(([f]) => (f === 'markup' ? fields.includes('ptr') && fields.includes('ptc') : fields.includes(f)));

  const table = el('table', 'med-table');
  const head = el('tr');
  cols.forEach(([, label]) => head.append(el('th', '', label)));
  const thead = el('thead');
  thead.append(head);

  const body = el('tbody');
  rows.forEach((r) => {
    const tr = el('tr');
    cols.forEach(([field, label]) => {
      const td = el('td');
      td.dataset.label = label; // shown on phones
      td.append(cell(field, r, fields, t, settings));
      tr.append(td);
    });
    body.append(tr);
  });

  table.append(thead, body);
  container.append(table);
  return rows.length;
}
