---
name: ZOUQ
description: Arabic-first demo shop for printed T-shirts.
colors:
  paper: "oklch(97.8% .004 85)"
  paper-2: "oklch(95.4% .005 85)"
  paper-3: "oklch(92.2% .006 85)"
  light: "oklch(99.6% .002 85)"
  ink: "oklch(19% .003 82)"
  ink-2: "oklch(31% .003 82)"
  muted: "oklch(46% .005 82)"
  rule: "oklch(85% .006 82)"
  edge: "oklch(76% .007 82)"
  focus: "oklch(51% .13 47)"
  error: "oklch(46% .15 32)"
typography:
  display-ar:
    fontFamily: "Outfit, Readex, sans-serif"
    fontSize: "clamp(1.75rem,2.28vi,2.5rem)"
    fontWeight: 620
    lineHeight: 1.4
    letterSpacing: "0"
  display-en:
    fontFamily: "Outfit, Readex, sans-serif"
    fontSize: "clamp(2rem,2.68vi,2.875rem)"
    fontWeight: 620
    lineHeight: 1.2
    letterSpacing: "-.025em"
  body:
    fontFamily: "Outfit, Readex, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  meter:
    fontFamily: "Outfit, sans-serif"
    fontSize: ".875rem"
    fontWeight: 500
rounded:
  radius: "8px"
  pill: "1000px"
spacing:
  pad: "clamp(24px,4.1vi,76px)"
  gutter: "clamp(24px, 4.3vi, 76px)"
  gap-columns: "24px"
components:
  primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.light}"
    rounded: "{rounded.pill}"
    padding: "0 28px"
  primary-hover:
    backgroundColor: "{colors.ink-2}"
  nav-arrow:
    size: "50px"
    rounded: "50%"
  icon-button:
    rounded: "50%"
  search-field:
    padding: "0 4px"
  filter:
    rounded: "{rounded.pill}"
    padding: "0 24px"
  size-option:
    rounded: "{rounded.radius}"
  face-control:
    rounded: "{rounded.pill}"
    padding: "4px"
  tile-photo:
    backgroundColor: "{colors.paper-2}"
  hanger:
    rounded: "4px"
---
# Design System: ZOUQ

## Overview

**The Hanging Rail**

ZOUQ opens on a metal rail with wooden hangers. The centre shirt faces the shopper. Angled neighbours show what comes next.

During inspection, keep the selected shirt sharp. Leave the adjacent garments visible through the blurred backdrop so shoppers can recognise their place.

- Warm paper and dark ink frame the prints.
- Arabic and English share the same controls and artwork.

## Colors

Use ink for primary actions and pressed choices. Paper deepens behind collection photos and hovered icons. Reserve copper for keyboard focus and red for errors. Keep the palette in `tokens.css`.

## Typography

Outfit sets Latin text and tabular figures. Readex Pro loads as Readex for Arabic. Centre the name and short description below the shirt. Use `assets/zouq.svg` for the wordmark.

## Layout

The rail spans up to 1680px. At widths up to 1050px, reduce neighbours from three to two per side and grid columns from four to three. At 760px and below, show one neighbour per side, two grid columns and stacked product details. At 600px and below, move arrows beside the title.

## Elevation & Depth

In `style.css`, apply drop shadows to the shirt silhouettes. When `.view-preview` opens, the selected shirt moves to the centre. The remaining hangers frame it on both sides with a responsive blur. Keep the print, colour tags and face controls sharp. The full product view uses a stronger paper overlay for legible shopping controls.

## Shapes

Round primary actions, filters and face controls into pills. Use circles for arrows and swatches. Size buttons and delivery choices share the smaller radius and a 1px border.

## Components

- **Rail** — `src/rail.js` coordinates dragging, arrows and position markers. Reverse navigation with the page direction. Keep the shirt geometry in `src/garments.js` independent of language.
- **Collection** — Pair bilingual search with colour, collection, available size and price sorting. Use the supplied prints in both the editorial panels and product tiles.
- **Inspection** — `src/views.js` groups zoom, front and back, swatches and six sizes. Show the selected swatch with a ring. Keep size labels and prices left to right.
- **360°** — Pair the on-model button with the front and back controls. Start at the selected side and size. Keep the orbit direction physical in both languages. Show garment measurements alongside the six sizes and keep the angle and zoom stable while the cut changes. Respect reduced motion and start playback only on request.
- **Measurements** — Open a full-length view with a height marker. Accept Arabic and Latin digits. Show the size estimate and availability separately. Restore the previous zoom on return so the shopper can compare garments at the same scale.
- **Bag and orders** — Keep the bag and tracking in end drawers. Checkout places the form and summary side by side on desktop and stacks them on mobile. Keep the simulation explicit.
- **Demo manager** — Use a full-width workspace for product, order and inventory lists. Pair each colour’s photo previews with its size counts. Keep the save action visible and stack editor sections on narrow screens.

## Do's and Don'ts

### Do
- **Do** keep the collar aligned when switching between front and back.
- **Do** support arrow keys, direct selection and reduced motion.

### Don't
- **Don't** mirror the artwork or add tracking to Arabic.
- **Don't** imply a payment or real order in either language.
