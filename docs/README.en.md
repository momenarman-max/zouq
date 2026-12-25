# ZOUQ · ذوق

[Live demo](https://zouq-gamma.vercel.app/) · [Store manager](https://zouq-gamma.vercel.app/?admin=products) · [العربية](../README.md) · [Test runs](https://github.com/momenarman-max/zouq/actions/workflows/storefront.yml)

ZOUQ is an Arabic-first T-shirt storefront built with HTML, CSS and JavaScript. Choose **EN** in the header to switch languages. Navigation, type and the direction of the clothes rail adapt to the selected language.

[![The English storefront with the Palm Sunset T-shirt facing forward](screenshots/rail-en.jpg)](https://zouq-gamma.vercel.app/)

## Try it

- **Explore the rail.** Hover over a shirt, swipe on a phone or use the arrow keys. Click to bring a shirt into focus. Use its hanging tags to change colour and the front and back controls to turn it around.
- **Find a print.** Search in Arabic or English, filter by collection, colour and available size, or sort by price. Try [The Great Wave in black](https://zouq-gamma.vercel.app/?design=wave&colour=black).
- **Check out.** Edit a size or quantity in the bag. Apply `ZOUQ10` for 10% off the items. Standard delivery is free from $75 before discounts. Pickup is free and express delivery is $9.
- **Track a demo order.** Use the sample checkout details. Open **My orders** and **Demo store manager** in two tabs on the same origin and browser profile. Advance the order in the manager to see the receipt update. Cancel before dispatch or pickup readiness to restore reserved stock.

**Demo scope.** No payment or shipment takes place. Every visitor manages their own browser data. There is no shared inventory, customer authentication or protected admin service. The order history excludes the recipient’s name, phone number and address. Clearing site data removes local orders and stock changes.

## See the shirt on a model

Choose **On model 360°** from a hanger preview or the product page. Open [Palm Sunset](https://zouq-gamma.vercel.app/?design=palm&colour=black&view=360) or [Space Division](https://zouq-gamma.vercel.app/?design=orbit&colour=white&view=360) directly. Drag horizontally, use the slider or arrow keys, or choose **Spin**. Zoom in for a close look at the print or out for a full-length view. Switching colour also updates the product page.

Compare [XS](https://zouq-gamma.vercel.app/?design=palm&colour=black&view=360&size=XS) and [XXL](https://zouq-gamma.vercel.app/?design=palm&colour=black&view=360&size=XXL). Changing size adjusts the width, length and sleeves without moving the camera. The viewer shows flat garment measurements in centimetres. Choose **Continue with** to take the displayed size to the product page. Crossed-out sizes are sold out in the current colour.

### Find my size

Select [Find my size](https://zouq-gamma.vercel.app/?design=orbit&colour=white&view=fit) on a product or enter measurements in the 360° viewer. The demo accepts heights from 130 to 220 cm and weights from 35 to 200 kg. The full-length preview updates as you type. Choose **Try size** to compare sizes on the same body. If the suggested size sells out, the viewer identifies it and shows the closest available option in that colour.

[![Height and weight entry and a size estimate](screenshots/fit-en.jpg)](https://zouq-gamma.vercel.app/?design=orbit&colour=white&view=fit)

[![Space Division in S on the model, seen from behind](screenshots/studio-en.jpg)](https://zouq-gamma.vercel.app/?design=orbit&colour=white&view=360&size=S)

The demo estimates proportions and fit. People of the same height and weight can have different shoulders and chest measurements. Compare the guide with a tee that fits you. The page keeps measurements in memory across designs. Clear them under **Edit measurements** or reload the page. They stay out of orders, product links and browser storage. For custom designs, upload one centred, straight-on photo per side.

The shop loads the [Mint model](https://mint.gg/free-3d-models/man-in-casual-clothes) from a local [CC0 asset](../assets/studio/LICENSE.txt) on first use. [Model rendering](../src/model.js) uses WebGL with a Canvas 2D software fallback. [The viewer](../src/studio.js) switches designs without downloading the model again on the same page.

## ZOUQ in your words

Swipe through [customer reviews](https://zouq-gamma.vercel.app/#feedback) or use the arrows. Select a photo to open that design. Choose **Write a review** to rate the shopping experience or an individual T-shirt from one to five stars. First name and size are optional.

Six bilingual samples are labelled as examples. Your own reviews stay in this browser and appear alongside the samples in [the manager](https://zouq-gamma.vercel.app/?admin=reviews). Filter by design or star rating, edit a review or confirm its removal. The average updates across open tabs.

[![Sample review and product photo for Palm Sunset](screenshots/feedback-en.jpg)](https://zouq-gamma.vercel.app/#feedback)

## Manage the demo

Open [Products](https://zouq-gamma.vercel.app/?admin=products) or select **Demo store manager** from the shop menu. Choose **EN** to switch to English.

1. Choose **Add T-shirt** or **Edit**. Enter at least one name and a USD price. Set the collection, optional bilingual captions and descriptions, and the side that faces forward.
2. For each colour, select a ZOUQ photo set or upload front and back views. Use a single shirt per image, ideally on a transparent background. JPG, PNG and WebP files up to 12 MB each are supported.
3. Set each size count. Unchecking a size sets it to zero. Save and preview the design in the store.
4. Open [Orders](https://zouq-gamma.vercel.app/?admin=orders) and create a sample order to reserve one item. Search by order number or design name, filter by status and open a receipt to advance or cancel it. Reordering uses current prices and stock. The original receipt keeps its name, photo and price.

[![Editing the Peace Over Pressure T-shirt, with both sides and six stock counts](screenshots/editor-en.jpg)](https://zouq-gamma.vercel.app/?admin=products)

Product edits, stock and receipts use localStorage. Uploaded photos are resized in the browser and stored in IndexedDB. They never leave that browser. Clearing site data removes the changes.

## Run locally

You can browse the rail by opening `index.html` after extracting the [source archive](https://github.com/momenarman-max/zouq/archive/refs/heads/main.zip). For the 3D viewer, use the live site or run the preview server with Node.js 24 and npm at [127.0.0.1:4173](http://127.0.0.1:4173). The shop serves its own photos, fonts and model. No runtime packages, API keys or environment files are required.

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

`npm test` builds the public files, starts a temporary server on an available port, checks image routes and runs six browser suites. Each suite uses a fresh browser context. To run a different engine, install its Playwright browser and set `ENGINE` to `firefox` or `webkit` before testing.

| File | Coverage |
| --- | --- |
| [store.cjs](../tests/store.cjs) | Hover, preview, keyboard, touch in Chromium, responsive layouts, language, favourites and bag persistence |
| [commerce.cjs](../tests/commerce.cjs) | Size availability, discounts, delivery, checkout privacy, status changes across tabs, cancellation and reorder |
| [manager.cjs](../tests/manager.cjs) | Product creation and edits, uploads, reload, size counts, order filters, historic receipts and responsive layouts |
| [studio.cjs](../tests/studio.cjs) | Rendered width, hem and cuff across six sizes, selection, rotation, prints, colours, zoom, playback, touch, software fallback and all 18 original variants in Chromium |
| [fit.cjs](../tests/fit.cjs) | Height and build in the rendered image, input validation, recommendations, stock, bag selection and measurement privacy |
| [reviews.cjs](../tests/reviews.cjs) | Reviews, touch in Chromium, filters, validation, edits, removal and manager updates across tabs |

The [workflow](../.github/workflows/storefront.yml) runs on pull requests and pushes to `main`. Vercel builds `main` with `node build.cjs` and serves `dist/`. To build without running tests, use `npm run build`.

## Project guide

| Location | What to change |
| --- | --- |
| [Catalog](../src/catalog.js) and [product photos](../assets/products/) | Shared `sizeChart` in centimetres, bilingual copy, prices and the 20 original two-sided photos for 11 designs |
| [Fit estimates](../src/fit.js) | Demo calibration, comparison of estimated flat dimensions with the size chart and garment ease |
| [Garments](../src/garments.js) and [rail](../src/rail.js) | SVG clipping, front and back artwork, movement and gestures |
| [Boutique](../src/boutique.js), [views](../src/views.js) and [shop](../src/shop.js) | Collections, search, product screens, interactions and browser storage |
| [Reviews](../src/reviews.js) and [styles](../reviews.css) | Sample stories, review form, product ratings and manager filters |
| [Commerce](../src/commerce.js) and [orders](../src/orders.js) | Availability, totals, shipping, discount, receipts and demo inventory |
| [Manager](../src/manager.js), [editor](../src/editor.js) and [inventory](../src/inventory.js) | Demo dashboard, product changes and local photo storage |
| [Design](../DESIGN.md) and [product brief](../PRODUCT.md) | Visual conventions, accessibility and demo boundaries |

The original photo files are unchanged. When one sleeve overlaps another in a two-sided image, the display fills the hidden cuff from the opposite sleeve in the same photo. See the font licences for [Outfit](../assets/fonts/outfit-LICENSE.txt) and [Readex Pro](../assets/fonts/readex-pro-LICENSE.txt).
