# ZOUQ · ذوق

[Live demo](https://zouq-gamma.vercel.app/) · [العربية](../README.md) · [Test runs](https://github.com/momenarman-max/zouq/actions/workflows/storefront.yml)

ZOUQ is an Arabic-first T-shirt storefront built with HTML, CSS and JavaScript. Choose **EN** in the header to switch languages. Navigation, type and the direction of the clothes rail adapt to the selected language.

[![The English storefront with the Palm Sunset T-shirt facing forward](screenshots/rail-en.jpg)](https://zouq-gamma.vercel.app/)

## Try it

- **Explore the rail.** Hover over a shirt, swipe on a phone or use the arrow keys. Click to bring a shirt into focus. Use its hanging tags to change colour and the front and back controls to turn it around.
- **Find a print.** Search in Arabic or English, filter by collection, colour and available size, or sort by price. Try [The Great Wave in black](https://zouq-gamma.vercel.app/?design=wave&colour=black).
- **Check out.** Edit a size or quantity in the bag. Apply `ZOUQ10` for 10% off the items. Standard delivery is free from $75 before discounts. Pickup is free and express delivery is $9.
- **Track a demo order.** Use the sample checkout details. Open **My orders** and **Demo store manager** in two tabs on the same origin and browser profile. Advance the order in the manager to see the receipt update. Cancel before dispatch or pickup readiness to restore reserved stock.

**Demo scope.** No payment or shipment takes place. Every visitor manages their own browser data. There is no shared inventory, customer authentication or protected admin service. The order history excludes the recipient’s name, phone number and address. Clearing site data removes local orders and stock changes.

## Run locally

Open `index.html` directly after extracting the [source archive](https://github.com/momenarman-max/zouq/archive/refs/heads/main.zip), or use Node.js 24 and npm to run the preview server at [127.0.0.1:4173](http://127.0.0.1:4173). The storefront loads its own images and fonts. No runtime packages, API keys or environment files are required.

```sh
git clone https://github.com/momenarman-max/zouq.git
cd zouq
npm start
```

## Test and build

```sh
npm ci
npx playwright install chromium
npm test
```

`npm test` builds the public files, starts a temporary server on an available port, checks image routes and runs both browser suites. Each suite uses a fresh browser context. To run a different engine, install its Playwright browser and set `ENGINE` to `firefox` or `webkit` before testing.

| File | Coverage |
| --- | --- |
| [store.cjs](../tests/store.cjs) | Hover, preview, keyboard, touch in Chromium, responsive layouts, language, favourites and bag persistence |
| [commerce.cjs](../tests/commerce.cjs) | Size availability, discounts, delivery, checkout privacy, status changes across tabs, cancellation and reorder |

The [workflow](../.github/workflows/storefront.yml) runs on pull requests and pushes to `main`. Vercel builds `main` with `node build.cjs` and serves `dist/`. To build without running tests, use `npm run build`.

## Project guide

| Location | What to change |
| --- | --- |
| [Catalog](../src/catalog.js) and [product photos](../assets/products/) | Bilingual copy, prices and the 20 original two-sided photos for 11 designs |
| [Garments](../src/garments.js) and [rail](../src/rail.js) | SVG clipping, front and back artwork, movement and gestures |
| [Boutique](../src/boutique.js), [views](../src/views.js) and [shop](../src/shop.js) | Collections, search, product screens, interactions and browser storage |
| [Commerce](../src/commerce.js) and [orders](../src/orders.js) | Availability, totals, shipping, discount, receipts and demo inventory |
| [Design](../DESIGN.md) and [product brief](../PRODUCT.md) | Visual conventions, accessibility and demo boundaries |

The original photo files are unchanged. When one sleeve overlaps another in a two-sided image, the display fills the hidden cuff from the opposite sleeve in the same photo. See the font licences for [Outfit](../assets/fonts/outfit-LICENSE.txt) and [Readex Pro](../assets/fonts/readex-pro-LICENSE.txt).
