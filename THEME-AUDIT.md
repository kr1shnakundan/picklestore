# Theme audit, 18 December 2026

Static scan of the local theme files, plus Shopify Theme Check. Pages were not rendered in a browser, and nothing in Shopify admin was checked. No theme file was changed.

## 1. Counts

| Type | Total | In use | Only in disabled entries | Not used anywhere |
|---|---|---|---|---|
| Templates | 19 (10 JSON, 9 Liquid) | 19 | 0 | 0 |
| Sections | 22 | 14 | 6 | 2 |
| Theme blocks (`blocks/`) | 20 | 4 | 9 | 7 |
| Snippets | 5 | 4 | 0 | 1 |
| Assets | 3 | 2 | 0 | 1 |
| Layouts | 1 | 1 | 0 | 0 |

Config and locales have 2 files each.

**Pages:** the theme has 2 page templates (`page.json` and `page.rapid-search-results-page.liquid`). The actual pages (About, Contact and so on) are stored in Shopify admin, so they cannot be counted from these files.

## 2. Sections by template

`layout/theme.liquid` adds `announcement-bar`, `header` and `footer` around every template.

| Template | Active | Disabled (does not render) |
|---|---|---|
| index.json | `hero`, `craft-steps`, `story-quote`, `story-stats`, blocks `544f955` and `da0c252`, 2 Reelup app sections | `heirloom-tree`, `video-gallery`, `collection-intro`, `promo-banner`, blocks `e3bd71c`, `8bdd5d3`, `de36480`, `c5ca3e0`, `8c3265e`, `9d38ea9` |
| product.json | block `7b94dbc` | `main-product`, blocks `d5c8ee0`, `311643b` |
| collection.json | block `76d984f` | `main-collection`, block `5cb3397` |
| search.json | `main-search` | |
| cart.json | `main-cart` | |
| article.json | `main-article` | |
| blog.json | `main-blog` | |
| list-collections.json | `main-list-collections` | |
| page.json | `main-page` | |
| 404.json | `main-404` | |
| page.rapid-search-results-page.liquid | no sections; renders snippet `rapid-search-results-skeleton` | |
| gift_card.liquid | no sections | |
| customers/ (account, activate_account, addresses, login, order, register, reset_password) | no sections | |

`index.json` also holds 4 empty block sections with no content: `17845469616d6597bf`, `17851395526a55ea98`, `17853975934ba60e47`, `178539877882844049`.

### Snippets

| Snippet | Used by |
|---|---|
| pb-cart-drawer | layout/theme.liquid |
| rapid-search-settings | layout/theme.liquid |
| rapid-search-results-template-v2 | main-search, main-collection (disabled) |
| rapid-search-results-skeleton | page.rapid-search-results-page, rapid-search-results-template-v2 |
| otsb-navigation-bar-base | only otsb-navigation-bar-1, which is itself unused |

## 3. Broken code

### Serious

1. **Every collection page shows the same products.** `blocks/ai_gen_block_76d984f.liquid` reads only its own settings, never the collection being visited. `templates/collection.json` pins it to `frontpage` with a manual list of 11 products.
2. **`templates/gift_card.liquid`** is a full HTML document without `{% layout none %}`, so it gets wrapped inside the theme layout. `gift_card | image_url` will not produce a QR code.
3. **`templates/customers/reset_password.liquid`** uses the "send reset email" form (`recover_customer_password`). It needs `reset_customer_password` with password and confirmation fields, so customers cannot set a new password.
4. **`templates/customers/activate_account.liquid`** has no password confirmation field, so activation is likely to fail.
5. **`templates/customers/login.liquid`** has no forgot-password form, no register link and no error messages.

Items 3 to 5 matter only if the store uses legacy customer accounts. With Shopify's newer customer accounts these templates are not used.

### Smaller

6. **Zoom button does nothing** (`blocks/ai_gen_block_7b94dbc.liquid`, live product page). The script looks for `[data-zoom]`, the button has no such attribute, and the handler is empty.
7. **"Filter" on the collection page is only a text label** (`blocks/ai_gen_block_76d984f.liquid`).
8. **`sections/otsb-navigation-bar-1.liquid`** has trailing commas in its schema and a deprecated font. It is unused.
9. **No pagination** in `main-search`, `main-blog` or `main-list-collections`, so each stops at the first 50 items.

### Theme Check: 34 offences, mostly not breakage

| Count | Check | Meaning |
|---|---|---|
| 19 | ImgWidthAndHeight | Layout shift and speed; pages still work |
| 7 | TranslationKeyExists | In `rapid-search-results-template-v2`; the code has a fallback title |
| 4 | ExcessiveSettingsCount | Very large block settings lists |
| 3 | RemoteAsset | Google Fonts loaded from outside Shopify |
| 1 | DeprecatedFontsOnSectionsAndBlocks | Item 8 above |

All snippet, section, block and asset references point to files that exist.

## 4. Unused files

### A. Referenced nowhere (11 files)

- `blocks/ai_gen_block_2456193.liquid` (Premium product page)
- `blocks/ai_gen_block_2dad8db.liquid` (Product collection grid)
- `blocks/ai_gen_block_3de2b3c.liquid` (Icon features)
- `blocks/ai_gen_block_47ca14f.liquid` (Automatic product gallery)
- `blocks/ai_gen_block_7d13d67.liquid` (Product collection grid)
- `blocks/ai_gen_block_8f186b9.liquid` (Product collection grid)
- `blocks/ai_gen_block_e1fa436.liquid` (Icon features)
- `sections/icon-features.liquid`
- `sections/otsb-navigation-bar-1.liquid`
- `snippets/otsb-navigation-bar-base.liquid`
- `assets/otsb-navigation-bar.min.js`

The three `otsb` files appear to come from the OT Theme Sections app, whose app embed is still enabled. Check that you do not plan to use its navigation bar.

### B. Referenced only by disabled entries (15 files)

Remove the disabled entry from the JSON template first (in the theme editor, delete the hidden section or block), then delete the file.

| File | Entry in |
|---|---|
| sections/heirloom-tree.liquid | index.json |
| sections/video-gallery.liquid | index.json |
| sections/collection-intro.liquid | index.json |
| sections/promo-banner.liquid | index.json |
| sections/main-product.liquid | product.json |
| sections/main-collection.liquid | collection.json (**keep until broken item 1 is fixed**) |
| blocks/ai_gen_block_e3bd71c.liquid | index.json |
| blocks/ai_gen_block_8bdd5d3.liquid | index.json |
| blocks/ai_gen_block_de36480.liquid | index.json |
| blocks/ai_gen_block_c5ca3e0.liquid | index.json |
| blocks/ai_gen_block_8c3265e.liquid | index.json |
| blocks/ai_gen_block_9d38ea9.liquid | index.json |
| blocks/ai_gen_block_d5c8ee0.liquid | product.json |
| blocks/ai_gen_block_311643b.liquid | product.json |
| blocks/ai_gen_block_5cb3397.liquid | collection.json |

Disabled items are sometimes kept for seasonal reuse, so confirm none of these are wanted.

### Keep

- The Rapid Search snippets and page template: the Rapid Search app embed is enabled.
- The page template is only used if a page in admin is assigned to it.

### Before deleting

This folder is not a git repository, so deleted files cannot be recovered from it. Duplicate the theme in Shopify admin or make a zip copy first.
