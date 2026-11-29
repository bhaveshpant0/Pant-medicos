// Loads store.json and the medicines Excel file. Uses the global XLSX (SheetJS) from index.html.

// Header names people use in Excel, mapped to our standard fields.
const ALIASES = {
  brand_name: ['brand_name', 'brand', 'medicine', 'medicine_name', 'name', 'product'],
  generic_name: ['generic_name', 'generic', 'salt', 'composition'],
  manufacturer: ['manufacturer', 'company', 'mfg'],
  stock_qty: ['stock_qty', 'stock', 'qty', 'quantity'],
  ptr: ['ptr', 'price_to_retailer'],
  ptc: ['ptc', 'price_to_consumer', 'selling_price'],
  mrp: ['mrp'],
  updated_on: ['updated_on', 'updated', 'last_updated', 'date'],
};
const FIELDS = Object.keys(ALIASES);
const normalise = (h) => String(h).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

export async function loadStore(url = 'data/store.json') {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error('store.json: HTTP ' + res.status);
  return res.json();
}

// Returns { records, fields } where fields = standard fields found in the sheet.
export async function loadMedicines(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error('medicines: HTTP ' + res.status);

  const wb = XLSX.read(await res.arrayBuffer(), { cellDates: true });
  const sheet = wb.Sheets.Medicines || wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  if (!rows.length) return { records: [], fields: [] };

  // Match sheet headers to our fields.
  const headerFor = {};
  for (const header of Object.keys(rows[0])) {
    const key = normalise(header);
    const field = FIELDS.find((f) => ALIASES[f].includes(key));
    if (field && !headerFor[field]) headerFor[field] = header;
  }

  const records = rows
    .map((row) => {
      const rec = {};
      for (const f of FIELDS) rec[f] = headerFor[f] !== undefined ? row[headerFor[f]] : '';
      rec.brand_name = String(rec.brand_name).trim();
      rec.generic_name = String(rec.generic_name).trim();
      rec.manufacturer = String(rec.manufacturer).trim();
      return rec;
    })
    .filter((r) => r.brand_name);

  return { records, fields: Object.keys(headerFor) };
}

// ---------- small helpers ----------
export function toNumber(v) {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  if (typeof v === 'number') return v;
  const n = Number(String(v).replace(/[₹,\s]/g, ''));
  return Number.isFinite(n) ? n : null;
}

export function markupPercent(ptr, ptc) {
  const a = toNumber(ptr);
  const b = toNumber(ptc);
  return a && b !== null && a > 0 ? ((b - a) / a) * 100 : null;
}

// Excel date cell (Date) or text like 2026-11-27 / 27/11/2026.
export function parseDate(v) {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
  const s = String(v || '').trim();
  if (!s) return null;
  const dmy = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  const d = dmy ? new Date(+dmy[3], +dmy[2] - 1, +dmy[1]) : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function latestUpdate(records) {
  return records.reduce((latest, r) => {
    const d = parseDate(r.updated_on);
    return d && (!latest || d > latest) ? d : latest;
  }, null);
}

export function daysSince(date) {
  return date ? Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000)) : null;
}
