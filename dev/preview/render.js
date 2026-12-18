/*
 * Purani Barni – local section preview (dev only, not part of the theme).
 *
 * Renders the pb-* sections of a JSON template with liquidjs and mock store data,
 * then writes a static HTML page to dev/preview/out/. It is an approximation of
 * Shopify, good for checking layout and styling. The real check is `shopify theme dev`.
 *
 * Usage:  node dev/preview/render.js home
 *         node dev/preview/render.js product ker-sangri-pickle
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
engine.registerFilter('asset_url', (f) => '../../../assets/' + f);
engine.registerFilter('stylesheet_tag', (u) => `<link rel="stylesheet" href="${u}">`);
engine.registerFilter('video_tag', (v, ...args) => {
  const poster = v && v.preview_image ? localSrc(v.preview_image.src) : '';
  return `<video muted playsinline loop preload="metadata"${poster ? ` poster="${poster}"` : ''} style="width:100%;height:100%;object-fit:cover"></video>`;
});
engine.registerFilter('external_video_tag', () => '<div style="position:absolute;inset:0;background:#2b1a14"></div>');
engine.registerFilter('json', (v) => JSON.stringify(v === undefined ? null : v));
engine.registerFilter('metafield_tag', (m) => (m && m.value) || '');
engine.registerFilter('default_errors', (e) => (e ? String(e) : ''));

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
  const blocks = (data.block_order || []).map((bid) => {
    const b = data.blocks[bid];
    const bs = {};
    for (const [k, v] of Object.entries(b.settings || {})) bs[k] = resolveSetting(v);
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
function page(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} – PB preview</title>
<style>${fontFaces()}
:root{--color-maroon:#7a1f2b;--color-maroon-dark:#5c1620;--color-cream:#f5ecdd;--color-cream-dark:#ece0c9;--color-gold:#b8862f;--color-text:#3a2a20;--font-heading:'Playfair Display',serif;--font-body:'Lora',serif;--page-width:1280px}
</style>
<link rel="stylesheet" href="../../../assets/theme.css">
<link rel="stylesheet" href="../../../assets/pb-sections.css">
<script src="../../../assets/pb-sections.js" defer></script>
</head><body><main id="MainContent">${body}</main></body></html>`;
}

(async () => {
  const which = process.argv[2] || 'home';
  fs.mkdirSync(OUT, { recursive: true });
  if (which === 'home') {
    const body = await renderPage('index.json', { template: { name: 'index' } });
    fs.writeFileSync(path.join(OUT, 'home.html'), page('Home', body));
    console.log('wrote out/home.html');
  } else {
    const handle = process.argv[3] || 'ker-sangri-pickle';
    const product = mock.productsByHandle[handle];
    if (!product) throw new Error('no mock product ' + handle);
    const recs = mock.related(product);
    const body = await renderPage('product.json', {
      product, template: { name: 'product' }, collection: null,
      recommendations: { performed: true, products_count: recs.length, products: recs },
    });
    fs.writeFileSync(path.join(OUT, `product-${handle}.html`), page(product.title, body));
    console.log(`wrote out/product-${handle}.html`);
  }
})();
