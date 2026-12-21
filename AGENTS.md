# AGENTS.md – Purani Barni Shopify theme

Notes for anyone (person or AI agent) changing this theme. Keep it short and current.

## Workflow (important)

1. Work on a branch, never on `main`. Open a pull request.
2. Preview locally (see "Local preview" below) before pushing to GitHub.
3. **Never push to Shopify and never edit the live theme from an agent.** Prashant pulls the branch,
   checks it with `shopify theme dev`, and pushes to Shopify himself.
4. Add a line to `CHANGELOG_INTERNAL.md` for every batch of changes.
5. Files listed in `.shopifyignore` (docs, `dev/`) never go to Shopify.

## Theme layout

- Online Store 2.0 theme: JSON templates in `templates/`, sections in `sections/`, snippets in `snippets/`.
- `layout/theme.liquid` loads `assets/theme.css`, `assets/theme.js`, the header/footer sections and the
  cart drawer. `theme.js` catches any form posting to `/cart/add`, adds with AJAX, opens the cart drawer
  and fires `pb:cart:updated` (detail = cart JSON).
- Older sections (`hero`, `craft-steps`, `story-quote`, the `_blocks` AI sections, …) are still in the repo.
  They have been removed from `templates/index.json`; in other templates they are kept but disabled.
  Delete the files once the new design is live.

## The redesign: `pb-*` files

Everything for the new homepage and product page is prefixed `pb-`:

| File | What it is |
| --- | --- |
| `snippets/pb-head.liquid` | Fonts, `pb-sections.css` and `pb-sections.js`. Rendered once from `layout/theme.liquid`. |
| `assets/pb-sections.css` | All styles. Scoped under the `.pb` class so old sections are untouched. |
| `assets/pb-sections.js` | Sliders, gallery, reels, founders video, product form (variants, price, free-shipping meter, sticky bar, Buy it now), recommendations. Re-inits on `shopify:section:load`. |
| `assets/pb-amp.woff2` | Lora ampersand ("PB Amp" font, `&` only). |
| `snippets/pb-product-card.liquid` | Product card used by grids, the combo slider and related products. |
| `snippets/pb-icon.liquid` | Line icons from the mockups (`{% render 'pb-icon', name: 'truck' %}`). |
| `snippets/pb-section-head.liquid` | Centred eyebrow + heading + text. |
| `sections/pb-*.liquid` | One section per mockup block. Every text and image is a setting or block. |

Homepage order (`templates/index.json`): hero → trust strip → image banner (family tree) → product grid →
combo slider → testimonials → ticker → name meaning → craft steps → founders → story tiles → reels → newsletter.

Product page order (`templates/product.json`): `pb-main-product` → trust strip → ways to enjoy → combo upsell →
reviews → related products → newsletter.

Rules for `pb-*` sections:
- Product page sections read everything from the product (title, variants, media, price, metafields). No
  product-specific text is hardcoded. `[product]` in a heading is replaced with the product's short name.
- Use plain `{% form 'product' %}` forms; `theme.js` handles the AJAX add.
- Prices use `money_without_trailing_zeros`.
- Keep new CSS inside `.pb …` selectors and new JS inside `pb-sections.js`.

## Product metafields used (all optional, namespace `custom`)

| Key | Type | Used for |
| --- | --- | --- |
| `eyebrow` | Single line text | Small line above the product title. Falls back to the product type. |
| `intro` | Multi-line text | Short paragraph under the rating; its first words on product and search cards (two lines); the combo's text in "Better together". Falls back to the start of the description, on cards too. |
| `flavour_notes` | List of single line text | Chips like Tangy / Spicy. Or use tags `Flavour: Tangy`. |
| `ingredients` | List of single line text (multi-line or rich text still work) | "Ingredients" accordion as bullets, two per row from 600 px (hidden if empty). |
| `combo_product` | Product reference | Combo shown in "Better together". Falls back to the section setting; the section hides when neither is set. |
| `ways_to_enjoy` | List of metaobjects (`Way to enjoy`: title, text, icon, image) | The three items in "On your plate". Falls back to the section's own blocks. Icon values: `roti`, `dal-rice`, `lunchbox`. |
| `card_size` | Single line text | Overrides the small size label above the title on one-size product cards (e.g. "3 × 200 g"). Optional; else the variant name. |

Shopify category metafields used (namespace `shopify`, filled under Category metafields on the product):
`dietary-preferences` shows as tick badges under the price ("Dietary badges" block); `allergen-information`
fills the "Allergen information" accordion (labels as a list; hidden if empty). Storage & shelf life text
is the same for every product and is set in the theme editor (accordion row).

Ratings come from `reviews.rating` / `reviews.rating_count` (filled by most review apps). Reviews themselves
come from the Judge.me app: add its app blocks in the editor (main product section and `pb-product-reviews`).

## Theme settings (Theme settings in the editor)

- **Free shipping:** the only place it is set. The threshold (in rupees), the note under product grids, the
  cart drawer bar on/off and its two messages. Sections have no shipping inputs; they read these. Free text
  fields (assurance items, accordions) can use `[threshold]`. Keep it the same as the shipping rate in Shopify admin.
- **Back in stock:** the Stoq app (App embeds > Stoq on). Wherever Add to cart would show for a sold-out
  product the theme shows Notify me (`snippets/pb-notify-button.liquid`): product cards (homepage,
  combos, related products, collection), the product page (replaces the buy buttons; `.is-soldout`),
  its mobile sticky bar and the combo upsell. The tree banner is left out on purpose. The button calls
  `window._RestockRocket.openModal(product, variantId)` (`initNotify` in `pb-sections.js`); it waits 1.5 s for
  Stoq's script, and if Stoq is missing on that page type a card opens the product page with `?pb_notify=1`,
  where the pop-up opens by itself. That Stoq must be switched on for Collection / Home / Search pages in its app. Stoq also adds buttons of its own (its Collection / Home /
  Product page options), often under the title: once its pop-up is reachable (`html.pb-stoq-api`) those are
  hidden inside cards and the buy box and only ours shows; if it is not reachable theirs stays (rules at
  the end of `pb-sections.css`). Button text: Theme settings >
  Back in stock. Form, emails and design are set in the Stoq app.

Do not add `config/settings_data.json` to the repo: pushing it would overwrite the store's saved settings.

## Header and cart

- The logo stays centred. When the menu does not fit beside it, it moves to its own row under the logo
  (1000 px and up) or into the menu button (below that). Script and CSS at the end of `sections/header.liquid`.
- The header setting "Collection whose products show in its dropdown" lists that collection's products under its menu link.
- Menu, cart drawer, filters and search lock page scrolling (rule in `pb-sections.css`). Do not put a
  `transform` on `.site-header-fixed-wrapper`: the menu overlay would only cover the header.
- Cart drawer recommendations: Theme settings > Cart recommendations (collection, or Shopify's picks
  when empty). Markup in `snippets/pb-cart-drawer.liquid`, script `renderRecs` in `assets/theme.js`.
- The drawer must not use `history.pushState`/`back`: closing it then flashed the overlay again.
- Every cart link and the cart icon open the cart drawer (`assets/theme.js`). `/cart` stays as a fallback.
- Cart speed: `cart/add.js` asks for `sections/pb-cart-json.liquid` so the whole cart comes back in the
  same response (one request per add). Cart changes show at once and go to Shopify one after another;
  quick +/− taps on a line are combined into one `cart/change.js` (by line item key). Add-to-cart taps
  made before `theme.js` has loaded are held by the small script in `snippets/pb-head.liquid`.
- Cart drawer images use the CDN `width=` parameter; never show `item.image` at full size.

## Product cards: variant buttons (store-wide)

- Every product card shows a button per variant (`snippets/pb-variant-pills.liquid`): homepage grids and
  related products (`snippets/pb-product-card.liquid`), the collection grid blocks
  (`blocks/ai_gen_block_76d984f.liquid`, `blocks/ai_gen_block_5cb3397.liquid`) and search results.
- The card opens on the highest-priced variant that is in stock (or the highest-priced one if all are sold
  out). Price, compare-at price, image and Add to cart follow the chosen button (`initCardVariants` in
  `assets/pb-sections.js`). Sold-out variants are struck through and can't be picked.
- The whole card links to the product page (title link stretched with `.pb-stretch`); pills and forms sit above it.
- Products with only the default variant show no buttons. The product page keeps Shopify's own
  selected/first available variant; it does not share this code.

## Our story page

- `templates/page.our-story.json`, assigned to the About us page (handle `about-us`, which the founders and story buttons link to). Sections: `pb-os-tiles`, `pb-os-story`, `pb-os-journey`, `pb-os-forward`; Read more is `initOsMore` in `assets/pb-sections.js`.

## Collection page

- `sections/pb-main-collection.liquid`: filters come from the Search & Discovery app (Online Store › Filters); sort options are Shopify's; the default order is the collection's own Sort setting. Grid uses `pb-product-card`. JS: `initCollection` in `assets/pb-sections.js`.

## Homepage sections changed from the v6 mockup

- `pb-testimonials`: card deck (stack, then an endless row); phones swipe and loop. Card looks repeat in fives.
- `pb-founders`: video card beside the quote (the step panel under the video was removed on Dec 19 at the client's request).
- `pb-story-rows` (new, replaces `pb-story-mosaic` on the homepage): photo with an overlapping card per Row block.
- `pb-reels`: endless ring; copies fill the ring when there are few reels. Instagram link per section
  or from Theme settings › Social media.
- Homepage bestsellers and "You may also like" swipe one card at a time on phones (`pb-grid--swipe`).
- `pb-newsletter`: centred form. Sign-ups become customers with email marketing consent and the
  `newsletter` tag; Shopify sends nothing unless double opt-in or Shopify Email/another app is set up.
- `footer`: v6 layout; logo (own widths for desktop and phones) or brand name; social icons from Theme settings › Social media (`snippets/pb-social-icons.liquid`); bottom bar with copyright, small links (a menu) and payment icons from Shopify's enabled payment types.
- `pb-trust-strip`: "Thin lines between icons" setting (off on the homepage and the product page).
- `pb-name-meaning`: diagonal band background setting.
- Rules from the client: no arch shapes anywhere; no flower/lotus ornament lines on review cards.
Gallery captions: write an image's alt text as `Caption :: description`.

## Breakpoints

The mockups are desktop only; tablet and phone layouts are our own, at the end of `assets/pb-sections.css`.
Phone is up to 640 px (hero stacks at 760 px; phone sizes are the last block of the stylesheet), tablet 641 to 1024 px, desktop above. The product page is
two columns from 700 px. Check 390, 768, 1024 and 1440 px in the local preview after any layout change.

## Local preview

`dev/preview/` renders the `pb-*` sections with liquidjs and mock data, then takes screenshots.
It is an approximation of Shopify for layout checks; the real check is `shopify theme dev`.
See `dev/preview/README.md`. Flags for `render.js`: `--chrome` (announcement bar, header and cart drawer
with a fake cart API), `--short-menu` (five menu links), `--design` (as if in the theme editor).
