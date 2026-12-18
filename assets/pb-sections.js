/* Purani Barni redesign – behaviour for the pb-* sections.
   Add to cart is handled by assets/theme.js: any form posting to /cart/add is
   intercepted there, added with AJAX and opens the cart drawer.
   Every init function is safe to run twice (theme editor reloads sections). */
(function () {
  'use strict';

  function once(el, key) {
    if (el.dataset[key]) return false;
    el.dataset[key] = '1';
    return true;
  }
  function root() {
    return (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
  }
  function money(cents, format) {
    var value = (cents / 100);
    var text = value.toLocaleString('en-IN', {
      minimumFractionDigits: value % 1 ? 2 : 0,
      maximumFractionDigits: 2
    });
    return (format || '₹{{amount}}').replace(/\{\{\s*amount[a-z_]*\s*\}\}/, text);
  }

  /* Reviews quote slider */
  function initSlider(el) {
    if (!once(el, 'pbInit')) return;
    var slides = [].slice.call(el.querySelectorAll('.pb-slide'));
    var dots = [].slice.call(el.querySelectorAll('.pb-dots i'));
    var i = 0;
    if (slides.length < 2) {
      var ctrl = el.querySelector('.pb-ctrl');
      if (ctrl) ctrl.hidden = true;
      return;
    }
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      dots.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
    }
    var p = el.querySelector('[data-prev]'), n = el.querySelector('[data-next]');
    if (p) p.addEventListener('click', function () { go(i - 1); });
    if (n) n.addEventListener('click', function () { go(i + 1); });
  }

  /* Combo slider: scroll-snap track with arrows and dots */
  function initCombo(el) {
    if (!once(el, 'pbInit')) return;
    var tr = el.querySelector('[data-cstrack]');
    var sl = [].slice.call(tr.children);
    var dw = el.querySelector('[data-csdots]');
    var pv = el.querySelector('[data-csprev]');
    var nx = el.querySelector('[data-csnext]');
    if (!sl.length) return;
    function per() { return Math.max(1, Math.round(tr.clientWidth / sl[0].getBoundingClientRect().width)); }
    function pages() { return Math.ceil(sl.length / per()); }
    function gap() { return sl[1] ? sl[1].getBoundingClientRect().left - sl[0].getBoundingClientRect().left : sl[0].getBoundingClientRect().width; }
    function page() { return Math.round(tr.scrollLeft / (gap() * per())); }
    function dots() {
      dw.innerHTML = '';
      for (var k = 0; k < pages(); k++) {
        var d = document.createElement('i');
        if (k === page()) d.className = 'is-on';
        dw.appendChild(d);
      }
      pv.disabled = page() <= 0;
      nx.disabled = page() >= pages() - 1;
      el.querySelector('.pb-ctrl').hidden = pages() < 2;
    }
    function go(k) {
      k = Math.max(0, Math.min(pages() - 1, k));
      var target = sl[Math.min(sl.length - 1, k * per())];
      tr.scrollTo({ left: tr.scrollLeft + target.getBoundingClientRect().left - tr.getBoundingClientRect().left, behavior: 'smooth' });
    }
    pv.addEventListener('click', function () { go(page() - 1); });
    nx.addEventListener('click', function () { go(page() + 1); });
    var t;
    tr.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(dots, 80); });
    window.addEventListener('resize', dots);
    dots();
  }

  /* Founders video: swap the play card for the Shopify-hosted video on click */
  function initFounders(el) {
    if (!once(el, 'pbInit')) return;
    var b = el.querySelector('[data-fd-play]');
    var tpl = el.querySelector('template');
    if (!b || !tpl) return;
    b.addEventListener('click', function () {
      el.appendChild(tpl.content.cloneNode(true));
      var v = el.querySelector('video');
      if (v) {
        v.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback');
        v.disablePictureInPicture = true;
        var p = v.play && v.play();
        if (p && p.catch) p.catch(function () {});
      }
      b.remove();
    });
  }

  /* Name meaning: hand-drawn arrows from the notes to points on the photo */
  function initArrows(svg) {
    var grid = svg.parentNode;
    var photo = grid.querySelector('.mn-photo');
    var notes = [].slice.call(grid.querySelectorAll('[data-mn-target]'));
    if (!photo) return;
    function draw() {
      if (getComputedStyle(svg).display === 'none') return;
      var g = grid.getBoundingClientRect(), ph = photo.getBoundingClientRect(), out = '';
      notes.forEach(function (n, i) {
        var t = n.getAttribute('data-mn-target').split(','), r = n.getBoundingClientRect();
        var sx = r.left - g.left - 10, sy = r.top - g.top + 16;
        var ex = ph.left - g.left + ph.width * (+t[0]), ey = ph.top - g.top + ph.height * (+t[1]);
        var dx = ex - sx, dy = ey - sy, bend = i % 2 ? -1 : 1;
        var c1x = sx + dx * 0.35, c1y = sy - 40 * bend + dy * 0.1, c2x = ex - dx * 0.25, c2y = ey - 30 * bend;
        out += '<path d="M' + sx + ' ' + sy + 'C' + c1x + ' ' + c1y + ' ' + c2x + ' ' + c2y + ' ' + ex + ' ' + ey + '"/>';
        var a = Math.atan2(ey - c2y, ex - c2x), L = 13;
        out += '<path d="M' + (ex - L * Math.cos(a - 0.5)) + ' ' + (ey - L * Math.sin(a - 0.5)) + 'L' + ex + ' ' + ey + 'L' + (ex - L * Math.cos(a + 0.5)) + ' ' + (ey - L * Math.sin(a + 0.5)) + '"/>';
      });
      svg.innerHTML = out;
    }
    draw();
    if (!once(svg, 'pbInit')) return;
    window.addEventListener('resize', draw);
    window.addEventListener('load', draw);
    if (document.fonts) document.fonts.ready.then(draw);
  }

  /* Reels: centred carousel, autoplay muted, tap to pause, mute toggle */
  function initReels(st) {
    if (!once(st, 'pbInit')) return;
    var cards = [].slice.call(st.querySelectorAll('[data-rl-card]'));
    var n = cards.length, cur = 0, muted = true, userPaused = false, timer;
    var sec = st.closest('section');
    var dots = sec.querySelector('[data-rl-dots]');
    if (!n) return;
    cards.forEach(function () { dots.appendChild(document.createElement('i')); });
    var dl = [].slice.call(dots.children);
    function off(i) { var d = (i - cur + n) % n; if (d > n / 2) d -= n; return d; }
    function layout() {
      var w = cards[0].offsetWidth;
      cards.forEach(function (c, i) {
        var d = off(i), a = Math.abs(d);
        c.style.setProperty('--x', (d * w * 0.92) + 'px');
        c.style.setProperty('--s', d === 0 ? 1.08 : a === 1 ? 0.86 : 0.74);
        c.style.setProperty('--o', a > 2 ? 0 : a === 2 ? 0.55 : 1);
        c.style.setProperty('--z', 10 - a);
        c.classList.toggle('is-on', d === 0);
        var v = c.querySelector('video');
        if (!v) return;
        if (d === 0) {
          v.muted = muted;
          if (!userPaused) { var p = v.play(); if (p) p.catch(function () {}); }
        } else {
          v.pause(); v.muted = true;
          try { v.currentTime = 0; } catch (e) {}
        }
        c.classList.toggle('is-paused', d === 0 && v.paused);
      });
      dl.forEach(function (d, i) { d.classList.toggle('is-on', i === cur); });
    }
    function arm() {
      clearInterval(timer);
      if (!userPaused && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        timer = setInterval(function () { cur = (cur + 1) % n; layout(); }, 6000);
      }
    }
    function go(i) { cur = (i + n) % n; userPaused = false; layout(); arm(); }
    cards.forEach(function (c, i) {
      c.addEventListener('click', function (e) {
        if (e.target.closest('[data-rl-mute]')) return;
        if (i !== cur) { go(i); return; }
        var v = c.querySelector('video');
        if (!v) return;
        if (v.paused) { userPaused = false; v.play(); arm(); } else { userPaused = true; v.pause(); clearInterval(timer); }
        c.classList.toggle('is-paused', v.paused);
      });
      var mb = c.querySelector('[data-rl-mute]');
      if (mb) mb.addEventListener('click', function () {
        muted = !muted;
        var v = c.querySelector('video');
        if (v) v.muted = muted;
        cards.forEach(function (k) {
          var b = k.querySelector('[data-rl-mute]');
          if (!b) return;
          b.setAttribute('aria-pressed', String(!muted));
          b.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
        });
      });
    });
    sec.querySelector('[data-rl-prev]').addEventListener('click', function () { go(cur - 1); });
    sec.querySelector('[data-rl-next]').addEventListener('click', function () { go(cur + 1); });
    st.addEventListener('mouseenter', function () { clearInterval(timer); });
    st.addEventListener('mouseleave', arm);
    window.addEventListener('resize', layout);
    layout();
    arm();
  }

  /* Product page: gallery, variant pick, price, quantity, free-shipping meter, buy now, sticky bar */
  function initGallery(gal) {
    if (!once(gal, 'pbInit')) return;
    var slides = [].slice.call(gal.querySelectorAll('.pdp-slide'));
    var thumbs = [].slice.call(gal.querySelectorAll('.pdp-gal__thumbs button'));
    var cnt = gal.querySelector('[data-gcount]');
    var i = 0;
    function go(n) {
      if (!slides.length) return;
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      thumbs.forEach(function (t, k) { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', String(k === i)); });
      if (cnt) cnt.textContent = (i + 1) + ' / ' + slides.length;
    }
    gal.pbGo = function (mediaId) {
      slides.forEach(function (s, k) { if (s.getAttribute('data-media-id') === String(mediaId)) go(k); });
    };
    thumbs.forEach(function (t, k) { t.addEventListener('click', function () { go(k); }); });
    var p = gal.querySelector('[data-gprev]'), n = gal.querySelector('[data-gnext]');
    if (p) p.addEventListener('click', function () { go(i - 1); });
    if (n) n.addEventListener('click', function () { go(i + 1); });
    var x0 = null, main = gal.querySelector('.pdp-gal__main');
    main.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    main.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  function initProduct(sec) {
    if (!once(sec, 'pbInit')) return;
    var dataEl = sec.querySelector('[data-pdp-json]');
    var form = sec.querySelector('[data-pdp-form]');
    if (!dataEl || !form) return;
    var data = JSON.parse(dataEl.textContent);
    var $ = function (s) { return sec.querySelector(s); };
    var qty = form.querySelector('[data-qty]');
    var gal = sec.querySelector('[data-gal]');
    function variant() {
      var r = form.querySelector('input[name=id]:checked') || form.querySelector('[name=id]');
      var id = r ? Number(r.value) : 0;
      for (var k = 0; k < data.variants.length; k++) if (data.variants[k].id === id) return data.variants[k];
      return data.variants[0];
    }
    function render(fromChange) {
      var v = variant();
      var q = Math.max(1, Number(qty.value) || 1);
      var fmt = data.money_format;
      var price = $('[data-price]'), mrp = $('[data-mrp]'), save = $('[data-save]');
      if (price) price.textContent = money(v.price, fmt);
      var hasMrp = v.compare_at_price && v.compare_at_price > v.price;
      if (mrp) { mrp.textContent = hasMrp ? money(v.compare_at_price, fmt) : ''; mrp.parentNode.hidden = !hasMrp; }
      if (save) {
        save.hidden = !hasMrp;
        if (hasMrp) save.textContent = 'Save ' + money(v.compare_at_price - v.price, fmt) + ' · ' + Math.round((v.compare_at_price - v.price) / v.compare_at_price * 100) + '% off';
      }
      var unit = $('[data-unit]');
      if (unit) {
        var txt = v.unit_text || (v.grams ? money(Math.round(v.price / v.grams * 100), fmt) + ' / 100 g' : '');
        unit.textContent = txt;
        unit.hidden = !txt;
        var sep = $('[data-unit-sep]');
        if (sep) sep.hidden = !txt;
      }
      var atcPrice = $('[data-atcprice]');
      if (atcPrice) atcPrice.textContent = money(v.price * q, fmt);
      var atc = $('[data-atc]'), lbl = $('[data-atclabel]');
      if (atc) {
        atc.disabled = !v.available;
        if (lbl) lbl.textContent = v.available ? data.labels.add : data.labels.sold_out;
        var sepP = $('[data-atcsep]');
        if (sepP) sepP.hidden = !v.available;
        if (atcPrice) atcPrice.hidden = !v.available;
      }
      if (atc) atc.setAttribute('aria-disabled', String(!v.available));
      sec.classList.toggle('is-soldout', !v.available);
      var now = $('[data-buynow]');
      if (now) now.hidden = !v.available;
      var sAtc = $('[data-stickyatc]');
      if (sAtc) { sAtc.disabled = !v.available; sAtc.textContent = v.available ? data.labels.add : data.labels.sold_out; }
      var sticky = $('[data-stickyinfo]');
      if (sticky) sticky.textContent = (v.title !== 'Default Title' ? v.title + ' · ' : '') + money(v.price, fmt);
      var bar = $('[data-shipbar]'), msg = $('[data-shipmsg]');
      if (bar && msg && data.free_shipping > 0) {
        var tot = data.cart_total + v.price * q, left = data.free_shipping - tot;
        bar.style.width = Math.min(100, tot / data.free_shipping * 100) + '%';
        msg.innerHTML = left > 0
          ? data.labels.ship_more.replace('[amount]', '<b>' + money(left, fmt) + '</b>')
          : data.labels.ship_done.replace('[free shipping]', '<b>free shipping</b>');
      }
      if (fromChange && v.featured_media_id && gal && gal.pbGo) gal.pbGo(v.featured_media_id);
      if (fromChange) {
        /* Let apps (notify-me, reviews) follow the chosen variant */
        sec.dispatchEvent(new CustomEvent('pb:variant:change', { bubbles: true, detail: { variant: v } }));
      }
      if (fromChange && data.update_url && window.history && history.replaceState) {
        var url = new URL(location.href);
        url.searchParams.set('variant', v.id);
        history.replaceState(history.state, '', url.toString());
      }
    }
    form.addEventListener('change', function (e) { if (e.target.name === 'id') render(true); });
    qty.addEventListener('input', function () { render(false); });
    var minus = form.querySelector('[data-qminus]'), plus = form.querySelector('[data-qplus]');
    if (minus) minus.addEventListener('click', function () { qty.value = Math.max(1, (Number(qty.value) || 1) - 1); render(false); });
    if (plus) plus.addEventListener('click', function () { qty.value = Math.min(Number(qty.max) || 99, (Number(qty.value) || 1) + 1); render(false); });

    /* Buy it now: add the selected variant, then go straight to checkout */
    var now = $('[data-buynow]');
    if (now) now.addEventListener('click', function () {
      now.disabled = true;
      var fd = new FormData(form);
      fetch(root() + 'cart/add.js', { method: 'POST', headers: { Accept: 'application/json' }, body: fd })
        .then(function (r) { if (!r.ok) throw new Error(); location.href = root() + 'checkout'; })
        .catch(function () { now.disabled = false; form.submit(); });
    });

    /* Free-shipping meter follows the cart when other items are added */
    document.addEventListener('pb:cart:updated', function (e) {
      if (e.detail && typeof e.detail.total_price === 'number') { data.cart_total = e.detail.total_price; render(false); }
    });

    /* Sticky add-to-cart bar on small screens */
    var bar = $('[data-sticky]'), atc = $('[data-atc]');
    if (bar && atc && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        var on = !es[0].isIntersecting && es[0].boundingClientRect.top < 0;
        bar.classList.toggle('is-on', on);
        bar.setAttribute('aria-hidden', String(!on));
      }).observe(atc);
      var sbtn = bar.querySelector('[data-stickyatc]');
      if (sbtn) sbtn.addEventListener('click', function () { atc.click(); });
    }
    render(false);
  }

  /* Product recommendations: fetched with the section rendering API */
  function initRecs(el) {
    if (!once(el, 'pbInit')) return;
    var url = el.getAttribute('data-url');
    if (!url) return;
    fetch(url).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var fresh = doc.querySelector('[data-pb-recs]');
      if (fresh && fresh.querySelector('.pb-card')) {
        el.innerHTML = fresh.innerHTML;
        var sec = el.closest('section');
        if (sec) sec.hidden = false;
      }
    }).catch(function () {});
  }

  /* Tree banner: product spots. Hover (or tap on touch screens) opens the card;
     a second tap on the jar goes to the product. */
  function initTree(el) {
    if (!once(el, 'pbInit')) return;
    var spots = [].slice.call(el.querySelectorAll('[data-pb-spot]'));
    var touch = matchMedia('(hover: none)');
    function place(spot) {
      var mobile = matchMedia('(max-width: 760px)').matches;
      var side = spot.getAttribute(mobile ? 'data-mside' : 'data-side') || 'right';
      spot.setAttribute('data-now', side);
      var pop = spot.querySelector('.pb-spot__pop');
      if (!pop) return;
      var r = pop.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      if (side === 'right' && r.right > vw - 8) spot.setAttribute('data-now', 'left');
      else if (side === 'left' && r.left < 8) spot.setAttribute('data-now', 'right');
    }
    function closeAll(except) {
      spots.forEach(function (s) { if (s !== except) s.classList.remove('is-open'); });
    }
    spots.forEach(function (spot) {
      place(spot);
      spot.addEventListener('mouseenter', function () { place(spot); });
      spot.addEventListener('focusin', function () { place(spot); });
      var hit = spot.querySelector('[data-spot-hit]');
      if (hit) hit.addEventListener('click', function (e) {
        if (!touch.matches || spot.classList.contains('is-open')) return;
        e.preventDefault();
        closeAll(spot);
        spot.classList.add('is-open');
        place(spot);
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-pb-spot]')) closeAll();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
    document.addEventListener('pb:cart:added', function () { closeAll(); });
    window.addEventListener('resize', function () { spots.forEach(place); });
    document.addEventListener('shopify:block:select', function (e) {
      var s = e.target.closest && e.target.closest('[data-pb-spot]');
      if (s && el.contains(s)) { closeAll(s); s.classList.add('is-open'); place(s); }
    });
    document.addEventListener('shopify:block:deselect', function () { closeAll(); });
  }

  function boot() {
    document.querySelectorAll('[data-pb-slider]').forEach(initSlider);
    document.querySelectorAll('[data-pb-cs]').forEach(initCombo);
    document.querySelectorAll('[data-fd-reel]').forEach(initFounders);
    document.querySelectorAll('[data-mn-arrows]').forEach(initArrows);
    document.querySelectorAll('[data-rl]').forEach(initReels);
    document.querySelectorAll('[data-gal]').forEach(initGallery);
    document.querySelectorAll('[data-pdp]').forEach(initProduct);
    document.querySelectorAll('[data-pb-recs]').forEach(initRecs);
    document.querySelectorAll('[data-pb-tree]').forEach(initTree);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  document.addEventListener('shopify:section:load', boot);
})();
