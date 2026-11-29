# Static pharmacy page

One pharmacy page with no backend. Host this folder on any static host
(GitHub Pages, Netlify, Vercel, S3, any web server).

```
static-site/
  index.html            the page
  css/style.css         styles (light theme)
  js/app.js             starts everything
  js/data.js            reads store.json + the Excel file
  js/render.js          draws the profile and medicine table
  js/i18n.js            English + Hindi text
  data/store.json       store details (name, licence, pharmacist, settings)
  data/medicines.xlsx   medicine stock list
```

## Update the data

- **Store details:** edit `data/store.json`.
  - `tagline`, `about` and each item in `services` can be plain text or `{ "en": "...", "hi": "..." }`.
  - `phone` drives the Call buttons, `whatsapp` (digits with country code, e.g. `919876543210`) the WhatsApp buttons,
    `mapsUrl` (must start with `https://`) the Directions buttons. Leave one empty to hide its buttons.
  - `hours`: one entry per day (`mon` … `sun`) like `"08:00-22:00"`, or `"closed"`.
    "Open now / Closed" is worked out in India time.
  - **Replace the sample phone and WhatsApp numbers with the store's real ones before publishing.**
- **Medicines:** edit `data/medicines.xlsx` in Excel and upload it again.
  Keep the first row as headers:
  `brand_name, generic_name, manufacturer, stock_qty, ptr, ptc, mrp, updated_on`.
  Common names like `Medicine`, `Company`, `Stock` also work.
  The "Stock updated X days ago" badge uses the newest date in `updated_on`.

## Run locally

Browsers block `fetch` from `file://`, so open it through a small local server:

```
cd static-site
python3 -m http.server 8080
```

Then open http://localhost:8080
