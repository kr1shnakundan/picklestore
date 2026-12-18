# Internal changelog

Not pushed to Shopify (listed in `.shopifyignore`). Newest first.

## 2026-12-18 – Redesign: homepage and product page (branch `feature/pb-redesign`)

- Added 13 homepage sections and 7 product page sections, all prefixed `pb-`, built from the approved
  mockups. Every text and image is editable in the theme editor.
- New `templates/index.json` and `templates/product.json` use the `pb-*` sections. The previous sections
  are still in both templates but disabled.
- Product page is fully dynamic: variants, prices, MRP and saving, unit price per 100 g, free-shipping meter,
  gallery, flavour chips, accordions, combo upsell, reviews and recommendations all come from the product.
- `layout/theme.liquid`: one added line, `{% render 'pb-head' %}`, loading the new CSS/JS.
- Responsive layouts for tablet and phone (the mockups are desktop only): phone hero stacks the photo
  above the copy, product rows swipe on tablet, the product page is two columns from 700 px, compact
  "ways to enjoy" rows and a sticky add-to-cart bar on phones. Checked at 390, 768, 1024 and 1440 px.
- Added `AGENTS.md`, `.shopifyignore`, this changelog and the local preview tool in `dev/preview/`.
