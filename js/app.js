// Entry point: load store.json + medicines.xlsx, then draw the page.
import { TEXT, fmt, savedLang, saveLang, applyText } from './i18n.js';
import { loadStore, loadMedicines, latestUpdate, daysSince } from './data.js';
import { renderStore, renderStoreText, renderStats, renderMedicines, setBadge, el } from './render.js';

const $ = (id) => document.getElementById(id);

const state = {
  lang: savedLang(),
  store: null,
  records: [],
  fields: [],
  loaded: false,
  failed: false,
};

const t = () => TEXT[state.lang];
const settings = () => ({ overdueDays: 7, markupLimit: 100, lowStockBelow: 10, ...(state.store?.settings || {}) });

function showFreshness() {
  if (state.failed) return setBadge('red', t().loadFailed);
  if (!state.loaded) return;
  const days = daysSince(latestUpdate(state.records));
  if (days === null) return setBadge('amber', t().noUpdateDate);
  if (days > settings().overdueDays) return setBadge('amber', fmt(t().overdue, { n: days }));
  setBadge('green', days === 0 ? t().updatedToday : days === 1 ? t().updatedOneDay : fmt(t().updatedDaysAgo, { n: days }));
}

function drawList() {
  if (state.failed) {
    $('medicine-list').replaceChildren(el('div', 'card empty', t().loadFailedText));
    $('medicine-count').textContent = '';
    return;
  }
  if (!state.loaded) return;
  const shown = renderMedicines($('medicine-list'), state.records, state.fields, {
    t: t(),
    settings: settings(),
    query: $('medicine-search').value,
  });
  $('medicine-count').textContent = fmt(t().count, { n: shown, total: state.records.length });
}

// Language toggle: re-label everything without reloading data.
function applyLanguage() {
  document.documentElement.lang = state.lang;
  applyText(t());
  $('lang-btn').textContent = t().switchTo;
  if (state.store) renderStoreText(state.store, state.lang, t());
  showFreshness();
  drawList();
}

// Phones: show medicine rows as cards.
const phone = window.matchMedia('(max-width: 640px)');
const applyLayout = () => $('medicine-list').classList.toggle('as-cards', phone.matches);
phone.addEventListener('change', applyLayout);

async function start() {
  applyLayout();
  applyLanguage();

  try {
    state.store = await loadStore();
    renderStore(state.store);
    renderStoreText(state.store, state.lang, t());

    const { records, fields } = await loadMedicines(state.store.medicinesFile || 'data/medicines.xlsx');
    Object.assign(state, { records, fields, loaded: true });
    renderStats(records);
    $('medicine-search').disabled = false;
  } catch (err) {
    console.error(err);
    state.failed = true;
  }
  showFreshness();
  drawList();
}

$('lang-btn').addEventListener('click', () => {
  state.lang = state.lang === 'en' ? 'hi' : 'en';
  saveLang(state.lang);
  applyLanguage();
});
$('medicine-search').addEventListener('input', drawList);

// Keep "Open now" correct if the page stays open.
setInterval(() => { if (state.store) renderStoreText(state.store, state.lang, t()); }, 60 * 1000);

start();
