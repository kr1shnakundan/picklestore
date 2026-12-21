/*
 * Purani Barni – local section preview (dev only, not part of the theme).
 *
 * Renders the pb-* sections of a JSON template with liquidjs and mock store data,
 * then writes a static HTML page to dev/preview/out/. It is an approximation of
 * Shopify, good for checking layout and styling. The real check is `shopify theme dev`.
 *
 * Usage:  node dev/preview/render.js home
 *         node dev/preview/render.js product ker-sangri-pickle
 * Flags:  --chrome      also render the announcement bar, header and cart drawer
 *                       (with a fake cart API, so add to cart can be tried)
 *         --short-menu  header with five menu links instead of eight
 *         --design      as if inside the theme editor (request.design_mode)
 */
const fs = require('fs');
const path = require('path');
const { Liquid, Tag } = require('liquidjs');

const THEME = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'out');
const IMAGES = path.join(__dirname, 'images');
const FONTS = path.join(__dirname, 'fonts');
const mock = require('./mock/store.js');

/* ---------- source loading: strip {% schema %} and Ruby-style ? names ---------- */
function prep(src) {
  return src
    .replace(/{%-?\s*schema\s*-?%}[\s\S]*?{%-?\s*endschema\s*-?%}/g, '')
    .replace(/{%-?\s*javascript\s*-?%}[\s\S]*?{%-?\s*endjavascript\s*-?%}/g, '')
    .replace(/posted_successfully\?/g, 'posted_successfully');
}
const engine = new Liquid({
  root: [path.join(THEME, 'sections'), path.join(THEME, 'snippets')],
  partials: path.join(THEME, 'snippets'),
  extname: '.liquid',
  strictFilters: true,
  // Shopify's globals (settings, shop, routes…) are visible inside {% render %} too
  globals: mock.globals,
  fs: {
    readFileSync: (f) => prep(fs.readFileSync(f, 'utf8')),
    readFile: async (f) => prep(fs.readFileSync(f, 'utf8')),
    existsSync: fs.existsSync,
    exists: async (f) => fs.existsSync(f),
    contains: () => true,
    dirname: path.dirname,
    sep: path.sep,
    resolve: (root, file, ext) => path.resolve(root, file.endsWith(ext) ? file : file + ext),
  },
});

/* ---------- images ---------- */
const imageMap = require('./mock/images.json');
function localSrc(file) {
  const p = path.join(IMAGES, file);
  return fs.existsSync(p) ? '../images/' + file : null;
}
function img(file, alt = '', w = 1200, h = 1500) {
  return { src: file, alt, width: w, height: h, aspect_ratio: w / h, id: file, preview_image: null };
}
function resolveSetting(v) {
  if (typeof v === 'string' && v.startsWith('shopify://shop_images/')) {
    const name = v.replace('shopify://shop_images/', '');
    return img(imageMap[name] || name, '');
  }
  if (typeof v === 'string' && v.startsWith('shopify://collections/')) return v.replace('shopify://', '/');
  return v;
}
const PH = (label) => `<svg class="placeholder-svg" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;background:#e9dcc8"><text x="50%" y="50%" text-anchor="middle" font-size="20" fill="#9a7f63" font-family="sans-serif">${label}</text></svg>`;
function srcOf(x) {
  if (!x) return null;
  if (typeof x === 'string') return x;
  return x.src || (x.preview_image && x.preview_image.src) || null;
}

/* ---------- filters ---------- */
const money = (c) => {
  c = Number(c) || 0;
  const v = c / 100;
  return '₹' + (Number.isInteger(v) ? v.toLocaleString('en-IN') : v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
};
engine.registerFilter('money_without_trailing_zeros', money);
engine.registerFilter('money', money);
engine.registerFilter('image_url', (x, ...args) => {
  const s = srcOf(x);
  if (!s) return '';
  const local = localSrc(s);
  return local || ('missing-image:' + s);
});
function attrsFrom(args) {
  const o = {};
  for (const a of args) if (Array.isArray(a)) o[a[0]] = a[1];
  return o;
}
engine.registerFilter('image_tag', (url, ...args) => {
  const o = attrsFrom(args);
  delete o.widths; delete o.sizes;
  if (!url || String(url).startsWith('missing-image:')) {
    return `<span class="pv-missing" style="display:block;width:100%;height:100%;${o.style || ''}">${PH(String(url).replace('missing-image:', '') || 'image')}</span>`;
  }
  const attrs = Object.entries(o).map(([k, v]) => (v === true ? k : `${k}="${String(v).replace(/"/g, '&quot;')}"`)).join(' ');
  return `<img src="${url}" ${attrs}>`;
});
engine.registerFilter('placeholder_svg_tag', (name) => PH(name));
engine.registerFilter('payment_type_svg_tag', (type, ...args) => `<svg class="${attrsFrom(args).class || ''}" viewBox="0 0 38 24" role="img" aria-label="${type}"><rect width="38" height="24" rx="3" fill="#fff"/><text x="19" y="15" text-anchor="middle" font-size="7" font-family="sans-serif" fill="#333">${String(type).slice(0, 7)}</text></svg>`);
engine.registerFilter('asset_url', (f) => '../../../assets/' + f);
engine.registerFilter('stylesheet_tag', (u) => `<link rel="stylesheet" href="${u}">`);
engine.registerFilter('video_tag', (v, ...args) => {
  const poster = v && v.preview_image ? localSrc(v.preview_image.src) : '';
  return `<video muted playsinline loop preload="metadata"${poster ? ` poster="${poster}"` : ''} style="width:100%;height:100%;object-fit:cover"></video>`;
});
engine.registerFilter('external_video_tag', () => '<div style="position:absolute;inset:0;background:#2b1a14"></div>');
engine.registerFilter('handle', (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
engine.registerFilter('json', (v) => JSON.stringify(v === undefined ? null : v));
engine.registerFilter('metafield_tag', (m) => (m && m.value) || '');
engine.registerFilter('default_errors', (e) => (e ? String(e) : ''));

/* ---------- {% paginate %} (preview: everything on one page, page 1 of 2 shown) ---------- */
engine.registerTag('paginate', class extends Tag {
  constructor(token, remain, liquid) {
    super(token, remain, liquid);
    this.tpls = [];
    const stream = liquid.parser.parseStream(remain)
      .on('tag:endpaginate', () => stream.stop())
      .on('template', (t) => this.tpls.push(t))
      .on('end', () => { throw new Error('paginate not closed'); });
    stream.start();
  }
  * render(ctx, emitter) {
    ctx.push({ paginate: { pages: 2, current_page: 1, previous: null, next: { url: '?page=2' },
      parts: [{ title: 1, is_link: false }, { title: 2, is_link: true, url: '?page=2' }] } });
    const html = yield this.liquid.renderer.renderTemplates(this.tpls, ctx);
    ctx.pop();
    emitter.write(html);
  }
});
engine.registerFilter('money_without_currency', (c) => ((Number(c) || 0) / 100).toFixed(2));

/* ---------- {% form %} ---------- */
engine.registerTag('form', class extends Tag {
  constructor(token, remain, liquid) {
    super(token, remain, liquid);
    this.argsText = token.args;
    this.tpls = [];
    const stream = liquid.parser.parseStream(remain)
      .on('tag:endform', () => stream.stop())
      .on('template', (t) => this.tpls.push(t))
      .on('end', () => { throw new Error('form not closed'); });
    stream.start();
  }
  * render(ctx, emitter) {
    const parts = splitArgs(this.argsText);
    const type = parts.shift().replace(/['"]/g, '');
    const attrs = {};
    for (const p of parts) {
      const m = p.match(/^([\w-]+)\s*:\s*([\s\S]+)$/);
      if (m) attrs[m[1]] = this.liquid.evalValueSync(m[2], ctx);
    }
    const action = { product: '/cart/add', contact: '/contact', customer: '/contact#newsletter' }[type] || '/' + type;
    const attrStr = Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ');
    ctx.push({ form: { posted_successfully: false, errors: null } });
    const html = yield this.liquid.renderer.renderTemplates(this.tpls, ctx);
    ctx.pop();
    emitter.write(`<form method="post" action="${action}" accept-charset="UTF-8" ${attrStr}><input type="hidden" name="form_type" value="${type}">${html}</form>`);
  }
});
function splitArgs(s) {
  const out = []; let cur = ''; let q = null;
  for (const ch of s) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === ',') { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/* ---------- sections ---------- */
function readTemplate(name) {
  const t = fs.readFileSync(path.join(THEME, 'templates', name), 'utf8');
  return JSON.parse(t.slice(t.indexOf('*/') + 2));
}
function sectionObject(id, data) {
  const settings = {};
  for (const [k, v] of Object.entries(data.settings || {})) settings[k] = resolveSetting(v);
  // Settings left empty in the template (e.g. the combos collection) get a mock value here
  for (const [k, v] of Object.entries((mock.fill[data.type]) || {})) if (settings[k] == null || settings[k] === '') settings[k] = resolveSetting(v);
  if (settings.collection && typeof settings.collection === 'string') settings.collection = mock.collections[settings.collection] || null;
  if (settings.combo && typeof settings.combo === 'string') settings.combo = mock.productsByHandle[settings.combo] || null;
  let spot = 0;
  const blocks = (data.block_order || []).map((bid) => {
    const b = data.blocks[bid];
    const bs = {};
    for (const [k, v] of Object.entries(b.settings || {})) bs[k] = resolveSetting(v);
    if (typeof bs.product === 'string') bs.product = mock.productsByHandle[bs.product] || null;
    // Tree banner spots are left without products in the template; fill them for the preview
    if (b.type === 'spot' && !bs.product) bs.product = mock.spotProducts[spot] || null;
    if (b.type === 'spot') spot++;
    return { id: bid, type: b.type, settings: bs, shopify_attributes: '' };
  });
  return { id, settings, blocks };
}
async function renderPage(templateName, extra) {
  const tpl = readTemplate(templateName);
  let html = '';
  for (const id of tpl.order) {
    const data = tpl.sections[id];
    if (data.disabled || !data.type.startsWith('pb-')) continue;
    const section = sectionObject(id, data);
    const scope = Object.assign({}, mock.globals, extra, { section });
    try {
      const out = await engine.renderFile(data.type, scope);
      html += `\n<div id="shopify-section-${id}" class="shopify-section pb-section" data-pv="${data.type}">${out}</div>`;
    } catch (e) {
      html += `<pre style="background:#fdd;padding:12px;white-space:pre-wrap">${data.type}: ${e.message}</pre>`;
      console.error(data.type, e.message);
    }
  }
  return html;
}
function fontFaces() {
  const fam = { Kalam: 'Kalam', Lora: 'Lora', PlayfairDisplay: 'Playfair Display' };
  if (!fs.existsSync(FONTS)) return '';
  return fs.readdirSync(FONTS).filter((f) => f.endsWith('.woff2')).map((f) => {
    const [name, style, weight] = f.replace('.woff2', '').split('-');
    if (!fam[name]) return '';
    return `@font-face{font-family:"${fam[name]}";font-style:${style};font-weight:${weight};src:url("../fonts/${f}") format("woff2")}`;
  }).join('\n');
}
/* ---------- optional store chrome: announcement bar, header, cart drawer ---------- */
const CHROME = process.argv.includes('--chrome');
const DESIGN = process.argv.includes('--design');
const MENU = process.argv.includes('--short-menu') ? 'shortMenu' : 'mainMenu';
async function renderChrome(extra) {
  const g = Object.assign({}, mock.globals, extra);
  const ann = { id: 'announcement-bar', settings: { show: true, speed: 5, bg_color: '#5d171f', text_color: '#f4e4c8', text: '' },
    blocks: [
      { id: 'm1', type: 'message', settings: { text: 'Free shipping on orders above ₹449', link: '' }, shopify_attributes: '' },
      { id: 'm2', type: 'message', settings: { text: 'Handmade in small batches in Rajasthan', link: '/pages/about-us' }, shopify_attributes: '' },
    ] };
  const hdr = { id: 'header', settings: { logo: null, menu: mock[MENU], bg_color: '#fffaf2', text_color: '#3a2a20', product_menu_collection: process.argv.includes('--product-menu') ? (mock.collections || {}).combos || null : null, product_menu_limit: 8 }, blocks: [] };
  const a = await engine.renderFile('announcement-bar', Object.assign({}, g, { section: ann }));
  const h = await engine.renderFile('header', Object.assign({}, g, { section: hdr }));
  const d = await engine.renderFile('pb-cart-drawer', g);
  const ft = { id: 'footer', settings: { logo: process.argv.includes('--footer-logo') ? img('logo.png', 'Purani Barni', 800, 300) : null, logo_width: Number(process.env.FOOTER_LOGO_W) || 180, logo_width_mobile: Number(process.env.FOOTER_LOGO_WM) || 140, show_payment: true, tagline: 'Ghar jaisa nahi, ghar se hi.', about: 'Handmade, sun-cured pickles, made in small batches.', copyright: 'Purani Barni Pickle & Co. All rights reserved.', bottom_menu: mock.footerLegal },
    blocks: [
      { id: 'f1', type: 'column', settings: { title: 'Shop', menu: mock.footerShop }, shopify_attributes: '' },
      { id: 'f2', type: 'column', settings: { title: 'Help', menu: mock.footerHelp }, shopify_attributes: '' },
      { id: 'f3', type: 'column', settings: { title: 'Policies', menu: mock.footerPolicies }, shopify_attributes: '' },
    ] };
  const f = await engine.renderFile('footer', Object.assign({}, g, { section: ft }));
  const layout = fs.readFileSync(path.join(THEME, 'layout/theme.liquid'), 'utf8');
  const css = (layout.match(/<style>[\s\S]*?--site-header-height[\s\S]*?<\/style>/) || [''])[0];
  const js = (layout.match(/<script>\s*\(function \(\) \{\s*'use strict';[\s\S]*?setupFixedHeader[\s\S]*?<\/script>/) || [''])[0];
  return { top: `<div class="site-header-fixed-wrapper" id="SiteHeaderFixed"><div class="shopify-section">${a}</div><div class="shopify-section">${h}</div></div>`, bottom: f + d + js, head: css };
}
const CART_STUB = `<script>
/* Preview only: a fake cart API so the drawer can be tried without a store */
(function(){
  var cart={token:'x',note:'',item_count:0,total_price:0,items:[]};
  function json(o){return Promise.resolve(new Response(JSON.stringify(o),{status:200,headers:{'Content-Type':'application/json'}}));}
  var real=window.fetch;
  window.fetch=function(url,opt){
    url=String(url);
    if(/cart\\.js/.test(url)) { window.__pbCalls=(window.__pbCalls||[]).concat(['cart.js']); return new Promise(function(r){setTimeout(function(){r(json(cart))},120)}); }
    if(/cart\\/add\\.js/.test(url)){
      var body=opt&&opt.body, id, q=1;
      if(body instanceof FormData){id=body.get('id');q=Number(body.get('quantity'))||1;}
      else { var line=JSON.parse(body).items[0]; id=line.id; q=line.quantity; }
      var info=window.__pbLastPreview||{}, found={};
      var box=document.querySelector('script[data-recs-json]');
      (box?JSON.parse(box.textContent):[]).forEach(function(p){p.variants.forEach(function(v){ if(String(v.id)===String(id)) found={product_id:p.id,title:p.title,url:p.url,image:p.image,price:v.price,vt:v.title==='Default Title'?'':v.title}; });});
      if(found.product_id) info=found;
      var it=cart.items.find(function(i){return String(i.variant_id)===String(id)});
      if(it){it.quantity+=q;it.final_line_price=it.final_price*it.quantity;}
      else cart.items.unshift({key:'k'+id,product_id:info.product_id,id:Number(id),variant_id:Number(id),quantity:q,product_title:info.title||'Item',variant_title:info.vt||'',image:info.image||'',url:info.url||'#',final_price:info.price||0,final_line_price:(info.price||0)*q,properties:{}});
      cart.item_count=cart.items.reduce(function(s,i){return s+i.quantity},0);
      cart.total_price=cart.items.reduce(function(s,i){return s+i.final_line_price},0);
      var wantJson=body instanceof FormData && /pb-cart-json/.test(body.get('sections')||'');
      var out={items:[]}; if(wantJson) out.sections={'pb-cart-json':'<div><script type="application/json" data-pb-cart-json>'+JSON.stringify(cart)+'<\\/script></div>'};
      window.__pbCalls=(window.__pbCalls||[]).concat(['add'+(wantJson?'+cart':'')]);
      return new Promise(function(r){setTimeout(function(){r(json(out))},400)});
    }
    if(/cart\\/change\\.js/.test(url)){
      var b=JSON.parse(opt.body), idx=b.id!=null?cart.items.findIndex(function(i){return i.key===b.id}):Number(b.line)-1;
      window.__pbCalls=(window.__pbCalls||[]).concat(['change']);
      if(idx>-1){ if(!b.quantity) cart.items.splice(idx,1); else {cart.items[idx].quantity=b.quantity;cart.items[idx].final_line_price=cart.items[idx].final_price*b.quantity;} }
      cart.item_count=cart.items.reduce(function(s,i){return s+i.quantity},0);
      cart.total_price=cart.items.reduce(function(s,i){return s+i.final_line_price},0);
      return new Promise(function(r){setTimeout(function(){r(json(cart))},400)});
    }
    return real?real.apply(this,arguments):Promise.reject(new Error('offline'));
  };
  document.addEventListener('submit',function(e){
    var f=e.target, s=f.querySelector&&f.querySelector('script[data-pb-preview]');
    if(!s)return; var p=JSON.parse(s.textContent), v=(p.variants||{})[f.querySelector('[name=id]:checked, [name=id]').value]||{};
    window.__pbLastPreview={title:p.title,url:p.url,image:v.image||p.image,price:v.price,vt:v.title==='Default Title'?'':v.title};
  },true);
})();
</script>`;

function page(title, body, chrome) {
  chrome = chrome || { top: '', bottom: '', head: '' };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} – PB preview</title>
<style>${fontFaces()}
:root{--color-maroon:#7a1f2b;--color-maroon-dark:#5c1620;--color-cream:#f5ecdd;--color-cream-dark:#ece0c9;--color-gold:#b8862f;--color-text:#3a2a20;--font-heading:'Playfair Display',serif;--font-body:'Lora',serif;--page-width:1280px}
</style>
<link rel="stylesheet" href="../../../assets/theme.css">
<link rel="stylesheet" href="../../../assets/pb-sections.css">
<script src="../../../assets/pb-sections.js" defer></script>
${chrome.head}${CHROME ? CART_STUB + '<script src="../../../assets/theme.js"></script>' : ''}
</head><body>${chrome.top}<main id="MainContent">${body}</main>${chrome.bottom}</body></html>`;
}

(async () => {
  const which = process.argv[2] || 'home';
  fs.mkdirSync(OUT, { recursive: true });
  if (which === 'home') {
    const extra = { template: { name: 'index' }, request: { design_mode: DESIGN, locale: { iso_code: 'en' } } };
    const body = await renderPage('index.json', extra);
    const chrome = CHROME ? await renderChrome(extra) : null;
    const name = 'home' + (CHROME ? '-chrome' : '') + (process.argv.includes('--footer-logo') ? '-logo' : '') + (MENU === 'shortMenu' ? '-short' : '') + (DESIGN ? '-design' : '');
    fs.writeFileSync(path.join(OUT, name + '.html'), page('Home', body, chrome));
    console.log('wrote out/' + name + '.html');
  } else if (which === 'page') {
    const tpl = process.argv[3] || 'our-story';
    const extra = { page: { title: 'Our story', content: '' }, template: { name: 'page', suffix: tpl }, request: { design_mode: DESIGN, locale: { iso_code: 'en' } } };
    const body = await renderPage('page.' + tpl + '.json', extra);
    const chrome = CHROME ? await renderChrome(extra) : null;
    const name = 'page-' + tpl + (CHROME ? '-chrome' : '');
    fs.writeFileSync(path.join(OUT, name + '.html'), page('Our story', body, chrome));
    console.log('wrote out/' + name + '.html');
  } else if (which === 'collection') {
    const c = mock.collectionPage(process.argv.includes('--filtered'));
    const extra = { collection: c, template: { name: 'collection' }, request: { design_mode: DESIGN, locale: { iso_code: 'en' } } };
    const body = await renderPage('collection.json', extra);
    const chrome = CHROME ? await renderChrome(extra) : null;
    const name = 'collection' + (process.argv.includes('--filtered') ? '-filtered' : '') + (CHROME ? '-chrome' : '');
    fs.writeFileSync(path.join(OUT, name + '.html'), page(c.title, body, chrome));
    console.log('wrote out/' + name + '.html');
  } else {
    const handle = process.argv[3] || 'ker-sangri-pickle';
    const product = mock.productsByHandle[handle];
    if (!product) throw new Error('no mock product ' + handle);
    const recs = mock.related(product);
    const extra = {
      product, template: { name: 'product' }, collection: null,
      request: { design_mode: DESIGN, locale: { iso_code: 'en' } },
      recommendations: { performed: true, products_count: recs.length, products: recs },
    };
    const body = await renderPage('product.json', extra);
    const chrome = CHROME ? await renderChrome(extra) : null;
    const name = `product-${handle}` + (CHROME ? '-chrome' : '') + (DESIGN ? '-design' : '');
    fs.writeFileSync(path.join(OUT, name + '.html'), page(product.title, body, chrome));
    console.log('wrote out/' + name + '.html');
  }
})();
