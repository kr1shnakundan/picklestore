/*
 * Mock store data for the local preview. Prices are in paise, as in Shopify.
 * Image files are looked up in dev/preview/images/ (not committed); a missing
 * file shows as a labelled grey box.
 */
let nextId = 9000;
const img = (src, alt = '', w = 1200, h = 1500) => ({ src, alt, width: w, height: h, aspect_ratio: w / h, id: ++nextId });

function product(p) {
  const id = ++nextId;
  const variants = (p.variants || [{ title: 'Default Title', price: p.price, compare_at_price: p.compare_at_price || null }]).map((v) => ({
    id: ++nextId, available: v.available !== false, featured_media: null, unit_price_measurement: null, ...v,
  }));
  const images = (p.images || []).map((s, i) => img(s, (p.alts || [])[i] || p.title));
  const media = images.map((im) => ({ id: im.id, media_type: 'image', alt: im.alt, preview_image: im }));
  const available = variants.some((v) => v.available);
  return {
    id, title: p.title, handle: p.handle, url: '/products/' + p.handle, type: p.type || '',
    description: p.description || '', tags: p.tags || [], available,
    options: p.options || ['Size'],
    variants, has_only_default_variant: variants.length === 1 && variants[0].title === 'Default Title',
    selected_or_first_available_variant: variants.find((v) => v.available) || variants[0],
    images, media, featured_image: images[0] || null,
    featured_media: media[0] || null,
    collections: [{ title: 'All Pickles', url: '/collections/all' }],
    metafields: { custom: p.custom || {}, reviews: p.reviews || {}, shopify: p.shopify || {} },
  };
}
const mf = (value, type = 'single_line_text_field') => ({ value, type });

const mango = product({ title: 'Mango Pickle', handle: 'mango-pickle', images: ['h03.jpg'], variants: [{ title: '200 g', price: 19000 }, { title: '500 g', price: 42500, compare_at_price: 49900 }, { title: '1 kg', price: 79900, available: false }],
  custom: { intro: mf('Tangy, spicy and sun-cured raw mango.') } });
const greenChilli = product({ title: 'Green Chilli Pickle', handle: 'green-chilli-pickle', images: ['h04.jpg'], variants: [{ title: '200 g', price: 19000 }, { title: '500 g', price: 42500 }],
  custom: { intro: mf('Fresh green chillies with a sharp mustard kick.') } });
const lemon = product({ title: 'Lemon Pickle', handle: 'lemon-pickle', images: ['h05.jpg'], variants: [{ title: '200 g', price: 19000, available: false }],
  custom: { intro: mf('Sweet, sour and slow-aged in the sun.') } });
const redChilli = product({ title: 'Red Chilli Pickle', handle: 'red-chilli-pickle', images: ['h06.jpg'], variants: [{ title: '200 g', price: 22500 }],
  custom: { intro: mf('Bold red masala heat with a mustard-oil finish.') } });

const classic = product({ title: 'Classic Combo', handle: 'classic-combo', images: ['h07.jpg'], price: 39900, compare_at_price: 45000,
  custom: { intro: mf('The easiest way to try Purani Barni.') } });
const spicy = product({ title: 'The Spicy Combo', handle: 'the-spicy-combo', images: ['h08.jpg'], price: 42900, compare_at_price: 48000,
  custom: { intro: mf('For those who like it hot.') } });
const bestseller = product({ title: 'The Bestseller Combo', handle: 'the-bestseller-combo', images: ['p09.jpg'], price: 59900, compare_at_price: 67500,
  custom: { intro: mf('Three of our most-loved jars in one box: Lahsun Chutney, Lal Mirch and Ker Sangri.') } });
const four = product({ title: 'Pack of Four', handle: 'pack-of-four', images: ['h10.jpg'], price: 69900, compare_at_price: 80000,
  custom: { intro: mf('Any four 200 g jars') } });

const lasun = product({ title: 'Lasun Chatni', handle: 'lasun-chatni', images: ['p12.jpg'], variants: [{ title: '200 g', price: 22500 }],
  custom: { intro: mf('Garlicky, fiery and full of flavour.') } });
const mixed = product({ title: 'Mixed Pickle', handle: 'mixed-pickle', images: ['p13.jpg'], variants: [{ title: '200 g', price: 19000 }],
  custom: { intro: mf('A little of everything, in one jar.') } });
const mango2 = { ...mango, featured_image: { ...mango.featured_image, src: 'p10.jpg' } };
const red2 = { ...redChilli, featured_image: { ...redChilli.featured_image, src: 'p11.jpg' } };

/* The product the mockup was drawn for: every optional metafield filled in. */
const kerSangri = product({
  title: 'Ker Sangri Pickle', handle: 'ker-sangri-pickle',
  images: ['p05.jpg', 'p06.jpg', 'p07.jpg', 'p08.jpg'],
  alts: ['Ker Sangri Pickle jar with a bowl of pickle', 'Texture :: Close-up of ker sangri pickle texture', 'Serving idea :: Ker Sangri pickle served with a lunchbox meal', 'Ingredients :: Purani Barni jars with fresh ingredients'],
  variants: [
    { title: '200 g', price: 22500, compare_at_price: 29900 },
    { title: '500 g', price: 49900, compare_at_price: 64900 },
  ],
  description: '<p>A traditional Rajasthani kair sangri achaar. Ker (wild desert berries) and sangri (dried beans of the khejri tree) are soaked, softened and blended with whole spices and oil, then left to mature in small batches.</p><p>The result is tangy and earthy, with a gentle chilli warmth that builds slowly.</p>',
  tags: ['Flavour: Tangy', 'Flavour: Spicy', 'Flavour: Earthy'],
  shopify: {
    'dietary-preferences': mf([{ label: mf('No preservatives') }, { label: mf('No artificial colors') }], 'list.metaobject_reference'),
    'allergen-information': mf([{ label: mf('Mustard') }], 'list.metaobject_reference'),
  },
  custom: {
    eyebrow: mf('Traditional Rajasthani recipe'),
    intro: mf('Tender ker berries and sangri beans, blended with whole spices and slow-matured in small batches. A desert classic with a tangy, earthy bite.', 'multi_line_text_field'),
    ingredients: mf(['Ker (desert berries)', 'Sangri (khejri beans)', 'Cold-pressed mustard oil', 'Rock salt', 'Red chilli', 'Fennel seeds', 'Turmeric', 'Nigella seeds'], 'list.single_line_text_field'),
    combo_product: mf(bestseller, 'product_reference'),
    ways_to_enjoy: mf([
      { title: mf('With bajra roti'), text: mf('A spoon of Ker Sangri beside hot bajra roti and a dollop of ghee.'), icon: mf('roti') },
      { title: mf('With dal-rice'), text: mf('Mix a little into dal-rice. The tang lifts the whole plate.'), icon: mf('dal-rice') },
      { title: mf('In the tiffin'), text: mf('Pack it with paratha or poori for a taste of home at work.'), icon: mf('lunchbox') },
    ], 'list.metaobject_reference'),
  },
});

/* A plain product with no metafields, one size and no sale price: shows the fallbacks. */
const plainMango = product({
  title: 'Mango Pickle', handle: 'mango-pickle-plain', images: ['h03.jpg', 'p10.jpg'], type: 'Achaar',
  description: '<p>Raw mango pieces, sun-cured and mixed with our family masala in mustard oil.</p>',
  price: 19000,
});

const all = [mango, greenChilli, lemon, redChilli, classic, spicy, bestseller, four, lasun, mixed, kerSangri];
const productsByHandle = Object.fromEntries([...all, plainMango].map((p) => [p.handle, p]));
const coll = (handle, title, products) => ({ id: ++nextId, handle, title, url: '/collections/' + handle, products, products_count: products.length });
const collections = {
  all: coll('all', 'All Pickles', [mango, greenChilli, lemon, redChilli, lasun, mixed, kerSangri]),
  combos: coll('combos', 'Combos', [classic, spicy, bestseller, four]),
};

/* Main menu with many links, so the header's fold-to-menu-button behaviour can be checked */
const link = (title, url, extra = {}) => ({ title, url, type: 'http_link', object: null, links: [], ...extra });
const mainMenu = {
  links: [
    link('Home', '/'),
    link('Shop All', '/collections/all', { type: 'collection_link', object: collections.all }),
    link('Combo Packs', '/collections/combos', { type: 'collection_link', object: collections.combos }),
    link('Pickles', '/collections/all', { links: [link('Mango Pickle', '/products/mango-pickle'), link('Lemon Pickle', '/products/lemon-pickle')] }),
    link('Our Story', '/pages/about-us'),
    link('Bulk Orders', '/pages/bulk'),
    link('Track Order', '/pages/track'),
    link('Contact', '/pages/contact'),
  ],
};
const shortMenu = { links: mainMenu.links.slice(0, 5) };
const L = (t, u) => ({ title: t, url: u, links: [] });
const footerShop = { links: [L('All Pickles', '/collections/all'), L('Combos', '/collections/combos'), L('Bestsellers', '/collections/bestsellers')] };
const footerHelp = { links: [L('Contact Us', '/pages/contact'), L('About Us', '/pages/about-us'), L('Shipping Policy', '/policies/shipping-policy')] };
const footerPolicies = { links: [L('Terms of Service', '/policies/terms-of-service'), L('Refund Policy', '/policies/refund-policy'), L('Privacy Policy', '/policies/privacy-policy')] };
const footerLegal = { links: [L('Shipping', '/policies/shipping-policy'), L('Refunds', '/policies/refund-policy'), L('Privacy', '/policies/privacy-policy')] };

/* Collection page with Shopify-style filters and sort options (preview only) */
function collectionPage(filtered) {
  const products = [classic, spicy, bestseller, four, mango, greenChilli, lemon, redChilli, lasun, mixed, kerSangri];
  const v = (label, count, active = false) => ({ label, value: label, count, active, param_name: 'filter.v.availability', url_to_remove: '/collections/all' });
  const avail = { label: 'Availability', type: 'boolean', values: [v('In stock', 10, filtered), v('Out of stock', 1)] };
  avail.active_values = avail.values.filter((x) => x.active);
  const type = { label: 'Product type', type: 'list', values: [{ ...v('Pickle', 7), param_name: 'filter.p.product_type' }, { ...v('Combo', 4), param_name: 'filter.p.product_type' }, { ...v('Chutney', 0), param_name: 'filter.p.product_type' }] };
  type.active_values = [];
  const price = { label: 'Price', type: 'price_range', range_max: 79900, url_to_remove: '/collections/all',
    min_value: { param_name: 'filter.v.price.gte', value: null }, max_value: { param_name: 'filter.v.price.lte', value: filtered ? 50000 : null } };
  return {
    id: ++nextId, handle: 'all', title: 'All Pickles', url: '/collections/all',
    description: '<p>Small-batch achaar and chutneys, made the old way in Rajasthan.</p>',
    products, products_count: products.length, sort_by: null, default_sort_by: 'manual',
    sort_options: [['manual', 'Featured'], ['best-selling', 'Best selling'], ['title-ascending', 'Alphabetically, A-Z'], ['price-ascending', 'Price, low to high'], ['price-descending', 'Price, high to low'], ['created-descending', 'Date, new to old']].map(([value, name]) => ({ value, name })),
    filters: [avail, price, type],
  };
}

module.exports = {
  collectionPage,
  productsByHandle, collections, mainMenu, shortMenu, footerShop, footerHelp, footerPolicies, footerLegal,
  /* products for the tree banner spots, in block order (only used in the preview) */
  spotProducts: [mango, redChilli, greenChilli, mixed, lemon, kerSangri, lasun],
  fill: {
    'pb-combo-slider': { collection: 'combos' },
    'pb-featured-products': { collection: 'all' },
    'pb-name-meaning': { image: 'shopify://shop_images/h11.jpg' },
  },
  related: (p) => [mango2, red2, lasun, mixed].filter((x) => x.handle !== p.handle),
  globals: {
    shop: { name: 'Purani Barni', money_format: '₹{{amount_no_decimals}}', enabled_payment_types: ['visa', 'master', 'american_express', 'rupay', 'google_pay', 'upi'] },
    cart: { total_price: 0, item_count: 0 },
    routes: { root_url: '/', cart_url: '/cart', all_products_collection_url: '/collections/all', product_recommendations_url: '/recommendations/products' },
    request: { design_mode: false, locale: { iso_code: 'en' } },
    collections,
    settings: { pb_free_shipping: 449, pb_cart_ship_bar: true, pb_ship_more_text: 'Add [amount] more for free shipping', pb_ship_done_text: 'You have unlocked free shipping', pb_notify_label: 'Notify me', pb_ship_note: 'Free shipping on orders above [threshold]', pb_cart_recs: true, pb_cart_recs_heading: 'You may also like', pb_cart_recs_collection: collections.all, pb_cart_recs_limit: 6, social_instagram_link: 'https://instagram.com/puranibarni', social_facebook_link: 'https://facebook.com/', social_youtube_link: 'https://youtube.com/', social_tiktok_link: '' },
  },
};
