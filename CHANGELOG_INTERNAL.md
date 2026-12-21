# Internal changelog

Not pushed to Shopify (listed in `.shopifyignore`). Newest first.

## 2026-12-22 – Footer logo and payment icons (branch `feature/pb-redesign`)

- Footer: logo picker with separate widths for desktop/tablet and phones; payment icons bottom right (setting to hide them); clearer help text for the small links menu.

## 2026-12-22 – Notify me (Stoq) on every sold-out product (branch `feature/pb-redesign`)

- New Notify me button (`pb-notify-button`) wherever Add to cart shows: product cards, product page
  (replaces the buy buttons when the variant is sold out), mobile sticky bar, combo upsell. It opens
  Stoq's pop-up through its JavaScript API. Tree banner unchanged. The combo upsell now stays for a
  sold-out pair, with Notify me.
- Theme settings > Back in stock: button text.
- Our Notify me button is solid like Add to cart and stays in the Add to cart position; Stoq's own
  automatic button (it put it under the title) is hidden once Stoq's pop-up is reachable.
- Notify me waits up to 1.5 s for Stoq to load, also tries `window.RestockRocket`, and when Stoq is missing
  on a page the product page opens with the pop-up already open (`?pb_notify=1`).

## 2026-12-21 – Back in stock with Stoq, free shipping only in Theme settings (branch `feature/pb-redesign`)

- Removed the theme's own Notify me pop-up and its setting. Sold-out cards now carry the hooks for the
  Stoq app (standard sold-out form, product id/handle on the card); our disabled Sold out button hides
  once Stoq's button is there.
- Free shipping is set only in Theme settings: new "Note under product grids" text there; removed the
  shipping note field from the bestsellers and collection sections and the "Show free shipping meter"
  checkbox from the product page (the meter shows whenever a threshold is set).

## 2026-12-20 – Phone sizing, menu overlay, timeline animation (branch `feature/pb-redesign`)

- Phones (up to 640 px): smaller headings, text, buttons and cards on the homepage, product, collection
  and Our story pages. Tablet and desktop sizes are unchanged.
- Homepage bestsellers and product page "You may also like": one card at a time with the next one
  peeking in (swipe).
- Testimonial and combo cards smaller on phones.
- Button text stays on one line on every screen size.
- Product and search cards show up to two lines of text under the title, falling back to the description.
- Menu, cart drawer, filters and search: the page behind no longer scrolls; fixed the menu overlay,
  which was not showing or only covered the header.
- Cart drawer: swipeable product recommendations under the items (Theme settings > Cart
  recommendations; a chosen collection, else Shopify's related products).
- Cart drawer close: removed the browser-history step, which made the dark overlay come back for a
  second. Android's Back button still closes the cart (CloseWatcher).
- Our story: journey milestones animate in, the centre line grows, cards about 10% taller.

## 2026-12-20 – Our story page: newsletter

- Added the homepage newsletter section (same settings) after Way forward; the footer follows as on every page.

## 2026-12-20 – Our story page (rebuilt from Prashant's reference)

- Removed the first Our story attempt (its template, five sections and styles).
- New template `templates/page.our-story.json` with its own layout: `pb-os-tiles` (one large and two small photo tiles), `pb-os-story` (title, photo with question and answer, story card with Read more and a button to the timeline), `pb-os-journey` (journey timeline, anchor #journey), `pb-os-forward` (Way forward cards and closing text). Texts marked [Placeholder] need the real story.

## 2026-12-20 – Collection description hidden

- The collection page no longer shows the collection description under the title (section setting, now off).

## 2026-12-20 – Collection page tweaks

- Sold-out products show after the available ones on each page (setting "Show sold-out products last").
- Free-shipping note above the grid (setting; uses Theme settings > Free shipping).
- No product count in the bar, and no line above the filter/sort bar.

## 2026-12-20 – Collection page, wider headings, founders fallback, Combos menu

- New `sections/pb-main-collection.liquid` on `templates/collection.json` (the two old AI-generated grids are kept but disabled): shows the collection being viewed, Shopify filters (Search & Discovery) in a drop-down panel (drawer on phones), sort menu at the top right, active-filter chips, pagination, homepage product cards. Filtering/sorting/paging swap the grid in place (section rendering) and update the address.
- Section headings (`.pb-head`, `.rj-head`) are up to 1000px wide so short overflows stay on one line; the text under them stays 640px.
- Founders reel: the video sits in the card from the start (first frame or cover image under 40% black); no maroon layer. Without a video the card is dark, not maroon.
- Header product dropdown (Combos): 520px wide so names fit in two lines; "View all" link and its setting removed.

## 2026-12-20 – Clickable cards, founder video overlay, tree sold-out button

- Product and combo cards (and collection grid and search cards) open the product page from anywhere on the card; variant buttons, Add to cart and Notify me keep working (`.pb-stretch` link, `pb-sections.css`).
- Founders video: 40% black layer over the cover instead of maroon; the play card comes back (over the paused frame) when the video is paused or ends.
- Tree banner pop-up: sold-out products show a single "View" button.

## 2026-12-20 – Rupee sign level with the digits

- Prices use lining figures (`font-variant-numeric: lining-nums`) so the digits sit level with ₹: cards, product page, sticky bar, Better together, search results and the cart.

## 2026-12-20 – Fewer product metafields

- Removed `custom.short_name`, `custom.short_description` and `custom.combo_contents` from the code.
- "Better together" uses the product's own title and the combo's `custom.intro` (else its description).
- Product cards show the start of `custom.intro` (two lines at most); combo cards no longer have a separate contents line.

## 2026-12-20 – Ingredients as bullets

- `custom.ingredients` can be a list of single line text; the Ingredients accordion shows it as bullets, two per row on tablet and desktop, one per row on phones. Old multi-line or rich text values still show.

## 2026-12-20 – Product page: dietary badges and allergen information

- New "Dietary badges" block under the price, from Shopify's category metafield Dietary preferences.
- New "Allergen information" accordion from the category metafield Allergen information; the Ingredients accordion no longer mentions allergens.
- Storage & shelf life now uses the text set in the theme editor for every product (no `custom.storage`).
- Accordion rows can show category metafields (lists of labels) via `snippets/pb-mo-labels.liquid`.

## 2026-12-20 – Product page trust badges

- No thin lines between the trust badges on the product page (`templates/product.json`, `pb_trust` › dividers off), same as the homepage.

## 2026-12-20 – Variant buttons on product cards

- All product cards in the store show every variant as a button and open on the highest-priced in-stock variant.
- Choosing a variant changes the price, compare-at price, photo (if the variant has one) and what Add to cart adds.

## 2026-12-20 – Bigger testimonial cards

- Review cards are wider and taller with more space inside: three across on desktop, two on tablets, one wide card on phones.

## 2026-12-19 (later) – Homepage polish (branch `feature/pb-redesign`)

- Testimonials drift at an even speed (no stop-start) and sit inside the page width.
- Purani Barni background: two diagonal edges, 5px apart at the top right (undone the same day at Prashant's request; back to the earlier soft bands).
- Headings keep each sentence or clause together and break only after "." or "," when needed (`chunkHeading` in pb-sections.js).
- Founders: steps panel joined to the bottom of the video card (later the same day the step panel was removed altogether at Prashant's request).
- Reels: new default layout "three reels, centre one in front" with dots (image 4); the five-reel row is still a setting.

## 2026-12-19 – Homepage template clean-up (branch `feature/pb-redesign`)

- Removed the 22 disabled old sections from `templates/index.json`. Their section and block files are unchanged.

## 2026-12-19 – Homepage from the v6 mockup, faster cart (branch `feature/pb-redesign`)

- Trust icons without dividers (homepage only); Notify me as a pop-up form on sold-out cards.
- Testimonials rebuilt as the v6 card deck without the ornament lines; endless on desktop and phone.
- Purani Barni name section: soft diagonal band background (setting).
- Founders: wider text column and three animated steps under the video (Step blocks).
- New `pb-story-rows` section in place of the story tiles; reels, newsletter and footer rebuilt.
- Endless motion for reels, announcement bar and testimonials.
- Cart: one request per add, instant +/−/remove with combined requests, small drawer images, early taps held.
- Theme settings: new Social media group.

## 2026-12-18 – Changes 1 to 19 from review (branch `feature/pb-redesign`)

- Header: combo collection products in the Combo Packs dropdown (desktop and mobile); logo always centred
  (an old `theme.css` rule had turned the header into flex); menu moves to a second row or the menu button
  when it does not fit; cart icon and all cart links open the drawer.
- Cart: drawer opens at once with the item shown before the server answers; quick repeat adds are queued;
  free-shipping bar at the top of the drawer, threshold in Theme settings.
- New announcement bar (rotating messages, above the header). New `config/settings_schema.json` groups.
- Removed 7 unused `ai_gen` blocks and the prompt comments in the 13 used ones.
- `.shopifyignore`: preview, screenshot, design and document files.
- Pickle tree: product hotspots with a hover card (tap on phones), positions set in the editor.
- Sold-out cards work with back-in-stock apps; founders video from a Shopify video only.
- Product page: buy box as blocks (Judge.me app block slot), sticky gallery, dynamic eyebrow/intro,
  "Ways to enjoy [product]" from a metaobject list, "Better together" from `custom.combo_product`,
  recommendations intent setting, reviews heading with the product name.
- Glass-jar mentions replaced ("Packed with care", "Handcrafted in Rajasthan"); `jar` icons removed.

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
