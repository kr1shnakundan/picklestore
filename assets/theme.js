document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('[data-video-play]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();

      var card = btn.closest('[data-video-url]');
      var url = card ? card.getAttribute('data-video-url') : null;

      if (url) {
        window.open(url, '_blank');
      }
    });
  });

  /* =========================================================
     GLOBAL CART DRAWER
  ========================================================= */

  var drawer = document.getElementById('PBGlobalCartDrawer');
  var cartOverlay = document.getElementById('PBGlobalCartOverlay');
  var cartClose = document.getElementById('PBGlobalCartClose');
  var cartItems = document.getElementById('PBGlobalCartItems');
  var cartEmpty = document.getElementById('PBGlobalCartEmpty');
  var cartFooter = document.getElementById('PBGlobalCartFooter');
  var cartSubtotal = document.getElementById('PBGlobalCartSubtotal');

  var noteButton = document.getElementById('PBGlobalCartNoteButton');
  var noteWrap = document.getElementById('PBGlobalCartNoteWrap');
  var noteInput = document.getElementById('PBGlobalCartNote');
  var noteSave = document.getElementById('PBGlobalCartNoteSave');
  var noteStatus = document.getElementById('PBGlobalCartNoteStatus');

  var shippingButton = document.getElementById('PBGlobalCartShippingButton');
  var shippingInfo = document.getElementById('PBGlobalCartShippingInfo');



  var cartStyle = document.createElement('style');
  cartStyle.textContent = '#SiteHeaderFixed{z-index:100000!important}#PBGlobalCartDrawer{z-index:2147483001;height:100dvh;max-height:100dvh}#PBGlobalCartOverlay{z-index:2147483000}.pb-global-cart-header{flex-shrink:0}.pb-global-cart-footer{flex-shrink:0;max-height:50dvh;overflow:auto}.pb-global-cart-tools{grid-template-columns:1fr!important}.pb-continue-shopping{display:block;width:100%;padding:12px;border:1px solid #701e2b;background:#fff;color:#701e2b;cursor:pointer;text-align:center;margin:8px 0;font:inherit}.pb-note-summary{font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0}#PBNoteDialog{width:min(440px,calc(100% - 32px));max-height:85dvh;overflow:auto;box-sizing:border-box;padding:20px;border:1px solid #d8c7b5;background:#fffaf2;color:#45392f;border-radius:8px}#PBNoteDialog::backdrop{background:#0008}#PBNoteDialog textarea{font-size:16px;min-height:110px}#PBNoteDialog .pb-global-cart-note-save{min-height:44px}#PBNoteDialog h2{font-size:24px}#PBNoteDialogClose{float:right;background:none;border:0;font-size:26px;cursor:pointer;min-width:44px;min-height:44px}';
  document.head.appendChild(cartStyle);
  var noteSummary = document.createElement('p'); noteSummary.className='pb-note-summary'; noteSummary.hidden=true;
  if(cartFooter)cartFooter.prepend(noteSummary);
  function showSavedNote(value){noteSummary.textContent=value ? 'Saved order note: '+value : '';noteSummary.hidden=!value; if(noteButton)noteButton.textContent=value ? 'Edit order note' : 'Add order note'; var pageNote=document.getElementById('PBPageSavedNote');if(pageNote){pageNote.textContent=value ? 'Saved order note: '+value : 'No order note added.';}}
  var noteDialog=document.createElement('dialog');noteDialog.id='PBNoteDialog';noteDialog.setAttribute('aria-labelledby','PBNoteTitle');
  noteDialog.innerHTML='<button type="button" id="PBNoteDialogClose" aria-label="Close order note">×</button><h2 id="PBNoteTitle">Order note</h2><p>Add special instructions for your order, then select Save note.</p>';
  if(noteWrap){document.body.appendChild(noteDialog);noteDialog.appendChild(noteWrap);noteWrap.hidden=false;noteDialog.querySelector('button').addEventListener('click',function(){noteDialog.close();});noteDialog.addEventListener('close',function(){noteButton.setAttribute('aria-expanded','false');});}
  if(cartFooter){var continueButton=document.createElement('button');continueButton.type='button';continueButton.className='pb-continue-shopping';continueButton.textContent='Continue shopping';continueButton.addEventListener('click',closeCartDrawer);cartFooter.prepend(continueButton);}
  var cartPage=document.getElementById('PBCartPageContent');
  if(cartPage){var pageTools=document.createElement('div');pageTools.innerHTML='<a class="pb-continue-shopping" href="'+shopRoot()+'collections/all">Continue shopping</a><p id="PBPageSavedNote" class="pb-note-summary"></p><button type="button" class="pb-continue-shopping" id="PBPageEditNote">Add / edit order note</button>';cartPage.insertAdjacentElement('afterend',pageTools);pageTools.querySelector('button').addEventListener('click',function(){noteButton.click();});}

  // Cart tools: editable, persistent order note.
  var noteDirty = false;
  if (shippingButton) shippingButton.remove();
  if (shippingInfo) shippingInfo.remove();
  if (noteButton && noteWrap && noteInput && noteSave) {
    noteButton.setAttribute('aria-controls', 'PBGlobalCartNoteWrap');
    noteButton.setAttribute('aria-expanded', 'false');
    noteInput.setAttribute('aria-label', 'Order note');
    noteButton.addEventListener('click', function () {
      if (!noteDialog.open) noteDialog.showModal();
      noteButton.setAttribute('aria-expanded', 'true');
      noteInput.focus();
    });
    noteInput.addEventListener('input', function () {
      noteDirty = true;
      noteStatus.textContent = 'Unsaved note. Select Save note to keep it.';
    });
    noteSave.addEventListener('click', function () {
      if (busy) { noteStatus.textContent = 'Please wait for the cart update, then save your note.'; return; }
      var value = noteInput.value;
      noteSave.disabled = true;
      noteSave.textContent = 'SAVING…';
      noteStatus.textContent = 'Saving note…';
      commitCart('cart/update.js', {note:value}, false, 'Saving note…').then(function () {
        if (noteInput.value === value) { noteDirty = false; noteStatus.textContent = value ? 'Note saved.' : 'Note removed.'; }
        else noteStatus.textContent = 'You have newer changes. Select Save note to keep them.';
      }).catch(function () {
        noteStatus.textContent = 'Could not confirm your note was saved. Please try saving again.';
      }).finally(function () { noteSave.disabled = false; noteSave.textContent = 'SAVE NOTE'; });
    });
  }

  /* =========================================================
     SHOPIFY ROOT
  ========================================================= */

  function shopRoot() {
    var root =
      (window.Shopify &&
        window.Shopify.routes &&
        window.Shopify.routes.root) ||
      '/';

    return root.endsWith('/') ? root : root + '/';
  }

  /* =========================================================
     MONEY FORMAT
  ========================================================= */

  function formatMoney(cents) {
    var currency =
      (window.Shopify &&
        window.Shopify.currency &&
        window.Shopify.currency.active) ||
      'INR';

    var locale =
      document.documentElement.lang ||
      'en-IN';

    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currency
      }).format(Number(cents || 0) / 100);
    } catch (e) {
      return '₹' + (Number(cents || 0) / 100).toFixed(2);
    }
  }

  /* =========================================================
     ESCAPE HTML
  ========================================================= */

  function escapeHtml(value) {
    var div = document.createElement('div');

    div.textContent =
      value == null ? '' : String(value);

    return div.innerHTML;
  }

  /* =========================================================
     OPEN CART DRAWER
  ========================================================= */

  /* The phone's Back button (Android) closes the drawer through CloseWatcher.
     Do not add a history entry for this: stepping back from it makes the
     browser redraw the old page state, dark overlay included, for a second. */
  var closeWatcher = null;

  function openCartDrawer() {
    if (!drawer || !cartOverlay) return;

    if (window.CloseWatcher && !closeWatcher) {
      closeWatcher = new window.CloseWatcher();
      closeWatcher.onclose = function () { closeWatcher = null; closeCartDrawer(); };
    }
    cartOverlay.classList.add('is-open');
    drawer.classList.add('is-open');

    drawer.setAttribute('aria-hidden', 'false');
    cartOverlay.setAttribute('aria-hidden', 'false');

    document.body.style.overflow = 'hidden';
  }

  /* =========================================================
     CLOSE CART DRAWER
  ========================================================= */

  function closeCartDrawer() {
    if (!drawer || !cartOverlay) return;

    if (closeWatcher) { closeWatcher.destroy(); closeWatcher = null; }
    if (noteDialog && noteDialog.open) noteDialog.close();
    cartOverlay.classList.remove('is-open');
    drawer.classList.remove('is-open');

    drawer.setAttribute('aria-hidden', 'true');
    cartOverlay.setAttribute('aria-hidden', 'true');

    document.body.style.overflow = '';
  }

  /* =========================================================
     UPDATE HEADER CART COUNT
  ========================================================= */

  function updateCartCount(count) {
    document
      .querySelectorAll('[data-cart-count]')
      .forEach(function (el) {
        el.textContent = count;
      });
  }

  /* Free shipping bar at the top of the drawer (threshold from theme settings) */
  var shipBox = document.getElementById('PBGlobalCartShip');
  function renderShipBar(cart) {
    if (!shipBox) return;
    var free = Number(shipBox.getAttribute('data-free')) || 0;
    if (!free || !cart.item_count) { shipBox.hidden = true; return; }
    var total = Number(cart.total_price) || 0;
    var left = free - total;
    shipBox.hidden = false;
    shipBox.querySelector('[data-cart-shipbar]').style.width = Math.min(100, total / free * 100) + '%';
    var msg = shipBox.querySelector('[data-cart-shipmsg]');
    if (left > 0) msg.innerHTML = escapeHtml(shipBox.getAttribute('data-more')).replace('[amount]', '<b>' + formatMoney(left) + '</b>');
    else msg.innerHTML = '<b>' + escapeHtml(shipBox.getAttribute('data-done')) + '</b>';
  }

  /* "You may also like" under the cart lines. Products come from the collection
     chosen in Theme settings > Cart recommendations, else from Shopify's own
     recommendations for the newest item in the cart. */
  var recsBox = document.getElementById('PBGlobalCartRecs');
  var recsTrack = recsBox && recsBox.querySelector('[data-recs-track]');
  var recsCollection = [];
  var recsList = [];
  var recsFetched = {};
  var recsWanted = null;
  var recsKey = '';

  function recFromShopify(product) {
    var image = product.featured_image;
    return {
      id: product.id, title: product.title, url: product.url,
      image: (image && (image.src || image.url)) || image || '',
      variants: (product.variants || []).map(function (v) {
        return {id: v.id, title: v.title, price: v.price, compare: v.compare_at_price, available: v.available,
          image: (v.featured_image && v.featured_image.src) || ''};
      })
    };
  }

  function renderRecs(cart) {
    if (!recsBox) return;
    if (!cart.item_count) { recsBox.hidden = true; recsWanted = null; return; }
    if (recsBox.getAttribute('data-source') === 'collection') { paintRecs(recsCollection, cart); return; }
    var newest = cart.items[0] && cart.items[0].product_id;
    // a line still being added has no product id yet: keep the current list
    if (!newest) { paintRecs(recsList, cart); return; }
    recsWanted = newest;
    if (!recsFetched[newest]) {
      recsFetched[newest] = fetch(shopRoot() + 'recommendations/products.json?product_id=' + newest + '&limit=10&intent=related', {headers: {Accept: 'application/json'}})
        .then(function (response) { if (!response.ok) throw new Error('recommendations'); return response.json(); })
        .then(function (data) { return (data.products || []).map(recFromShopify); })
        .catch(function () { delete recsFetched[newest]; return []; });
    }
    recsFetched[newest].then(function (list) {
      if (recsWanted === newest) paintRecs(list, shownCart || cart);
    });
  }

  function recPrice(holder, variant) {
    holder.textContent = '';
    if (variant.compare > variant.price) {
      var was = document.createElement('s');
      was.textContent = formatMoney(variant.compare);
      holder.appendChild(was);
    }
    var now = document.createElement('b');
    now.textContent = formatMoney(variant.price);
    holder.appendChild(now);
  }

  function recCard(product) {
    function make(tag, className) { var el = document.createElement(tag); if (className) el.className = className; return el; }
    var available = product.variants.filter(function (v) { return v.available; });
    // same default as the product cards: the highest-priced variant in stock
    var chosen = available.reduce(function (a, b) { return b.price > a.price ? b : a; });
    var card = make('li', 'pb-cart-rec');
    card.setAttribute('data-rec', product.id);

    var media = make('a', 'pb-cart-rec__img');
    media.href = product.url; media.tabIndex = -1; media.setAttribute('aria-hidden', 'true');
    var picture = chosen.image || product.image;
    if (picture) {
      var img = make('img');
      img.src = sizedImage(picture, 200); img.alt = ''; img.width = 72; img.height = 72;
      media.appendChild(img);
    }

    var info = make('div', 'pb-cart-rec__info');
    var title = make('a', 'pb-cart-rec__title');
    title.href = product.url; title.textContent = product.title;
    var price = make('div', 'pb-cart-rec__price');
    recPrice(price, chosen);
    info.appendChild(title); info.appendChild(price);

    if (available.length > 1) {
      var select = make('select');
      select.setAttribute('aria-label', 'Option for ' + product.title);
      available.forEach(function (v) {
        var option = make('option');
        option.value = v.id; option.textContent = v.title; option.selected = v.id === chosen.id;
        select.appendChild(option);
      });
      info.appendChild(select);
    }

    var add = make('button', 'pb-cart-rec__add');
    add.type = 'button'; add.textContent = 'Add';
    add.setAttribute('aria-label', 'Add ' + product.title + ' to cart');
    add.setAttribute('data-rec-add', chosen.id);

    card.appendChild(media); card.appendChild(info); card.appendChild(add);
    return card;
  }

  function paintRecs(list, cart) {
    recsList = list;
    var limit = Number(recsBox.getAttribute('data-limit')) || 6;
    var shown = list.filter(function (product) {
      return product.variants.some(function (v) { return v.available; }) &&
        !cart.items.some(function (item) {
          return item.product_id === product.id || product.variants.some(function (v) { return String(v.id) === String(item.variant_id || item.id); });
        });
    }).slice(0, limit);
    recsBox.hidden = !shown.length;
    var key = shown.map(function (product) { return product.id; }).join();
    // unchanged list: keep the swipe position and any picked size
    if (key !== recsKey) {
      recsKey = key;
      var left = recsTrack.scrollLeft;
      recsTrack.textContent = '';
      shown.forEach(function (product) { recsTrack.appendChild(recCard(product)); });
      recsTrack.scrollLeft = left;
    }
    recsArrows();
  }

  function recsArrows() {
    var nav = recsBox.querySelector('[data-recs-nav]');
    var max = recsTrack.scrollWidth - recsTrack.clientWidth;
    nav.hidden = max < 2;
    nav.firstElementChild.disabled = recsTrack.scrollLeft < 2;
    nav.lastElementChild.disabled = recsTrack.scrollLeft > max - 2;
  }

  function recVariant(card, id) {
    var product = recsList.find(function (p) { return String(p.id) === card.getAttribute('data-rec'); });
    var variant = product && product.variants.find(function (v) { return String(v.id) === String(id); });
    return variant ? {product: product, variant: variant} : null;
  }

  if (recsBox) {
    var recsData = recsBox.querySelector('script[data-recs-json]');
    if (recsData) { try { recsCollection = JSON.parse(recsData.textContent); } catch (error) {} }
    recsTrack.addEventListener('scroll', recsArrows, {passive: true});
    window.addEventListener('resize', recsArrows);
    recsBox.addEventListener('change', function (event) {
      var card = event.target.closest('[data-rec]');
      var picked = card && recVariant(card, event.target.value);
      if (!picked) return;
      recPrice(card.querySelector('.pb-cart-rec__price'), picked.variant);
      card.querySelector('[data-rec-add]').setAttribute('data-rec-add', picked.variant.id);
      var img = card.querySelector('img');
      if (img) img.src = sizedImage(picked.variant.image || picked.product.image, 200);
    });
    recsBox.addEventListener('click', function (event) {
      var step = event.target.closest('[data-recs-step]');
      if (step) {
        var first = recsTrack.firstElementChild;
        if (first) recsTrack.scrollBy({left: Number(step.getAttribute('data-recs-step')) * (first.offsetWidth + 10), behavior: 'smooth'});
        return;
      }
      var add = event.target.closest('[data-rec-add]');
      var picked = add && recVariant(add.closest('[data-rec]'), add.getAttribute('data-rec-add'));
      if (!picked) return;
      var product = picked.product, variant = picked.variant;
      var message = recsBox.querySelector('[data-recs-msg]');
      message.textContent = '';
      add.disabled = true;
      window.PBCart.addItems([{id: variant.id, quantity: 1}], true, [{
        id: variant.id, quantity: 1, product_title: product.title,
        variant_title: variant.title === 'Default Title' ? '' : variant.title,
        image: variant.image || product.image, url: product.url, price: variant.price
      }]).catch(function (error) {
        message.textContent = error.message;
      }).finally(function () { add.disabled = false; });
    });
  }

  /* Cart images come back full size; ask the CDN for a small copy */
  function sizedImage(url, width) {
    if (!url || url.indexOf('width=') !== -1 || url.indexOf('data:') === 0) return url;
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 'width=' + width;
  }

  function renderCart(cart) {
    shownCart = cart;
    if (!cart._pending) confirmedCart = cart;

    /*
      IMPORTANT:
      Update header cart count FIRST.

      This means the header count still updates even if
      the drawer markup is missing.
    */

    updateCartCount(cart.item_count || 0);
    renderShipBar(cart);
    renderRecs(cart);
    if (!cart._pending) showSavedNote(cart.note || "");

    if (
      !cartItems ||
      !cartSubtotal ||
      !cartEmpty ||
      !cartFooter
    ) {
      return;
    }

    cartItems.innerHTML = '';

    if (!cart.item_count) {
      cartFooter.hidden = true;
      cartEmpty.hidden = false;
      return;
    }

    cartFooter.hidden = false;
    cartEmpty.hidden = true;

    cart.items.forEach(function (item, index) {
      var row = document.createElement('div');

      row.className = 'pb-global-cart-item';

      row.setAttribute(
        'data-line',
        index + 1
      );
      if (item.key) row.setAttribute('data-key', item.key);
      if (item._pending && String(item.key || '').indexOf('pending-') === 0) row.classList.add('is-pending');

      var image = sizedImage(item.image || '', 240);
      var variant = item.variant_title || '';
      var title =
        item.product_title ||
        item.title ||
        '';

      var itemUrl =
        item.url ||
        '#';

      row.innerHTML =
        '<div class="pb-global-cart-item-image">' +

          (
            image
              ? '<img src="' +
                escapeHtml(image) +
                '" width="120" height="120" decoding="async" alt="' +
                escapeHtml(title) +
                '">'
              : ''
          ) +

        '</div>' +

        '<div class="pb-global-cart-item-info">' +

          '<a class="pb-global-cart-item-title" href="' +
            escapeHtml(itemUrl) +
          '">' +

            escapeHtml(title) +

          '</a>' +

          (
            variant &&
            variant !== 'Default Title'

              ? '<div class="pb-global-cart-item-variant">' +
                  escapeHtml(variant) +
                '</div>'

              : ''
          ) +

          '<div class="pb-global-cart-item-price">' +

            (item._pending && item.final_line_price == null ? 'Updating…' : formatMoney(item.final_line_price)) +

          '</div>' +

          '<div class="pb-global-cart-item-bottom">' +

            '<div class="pb-global-cart-quantity">' +

              '<button ' +
                'type="button" ' +
                'data-cart-action="decrease" ' +
                'aria-label="Decrease quantity">' +

                '−' +

              '</button>' +

              '<span>' +

                item.quantity +

              '</span>' +

              '<button ' +
                'type="button" ' +
                'data-cart-action="increase" ' +
                'aria-label="Increase quantity">' +

                '+' +

              '</button>' +

            '</div>' +

            '<button ' +
              'type="button" ' +
              'class="pb-global-cart-remove" ' +
              'data-cart-action="remove">' +

              'Remove' +

            '</button>' +

          '</div>' +

        '</div>';

      cartItems.appendChild(row);
    });

    cartSubtotal.textContent =
      cart._pending && cart.total_price == null ? 'Updating…' : formatMoney(cart.total_price);

    if (noteInput && !noteDirty) {
      noteInput.value =
        cart.note || '';
    }
  }


  // Cart mutations return the cart section in the same response.
  var confirmedCart = null;
  var shownCart = null;
  var busy = false;
  var inflight = 0;
  var cartQueue = Promise.resolve();
  var revision = 0;
  var pageContent = document.getElementById('PBCartPageContent');
  var status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  /* For screen readers only: the drawer already shows the change */
  status.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0';
  if (cartItems) cartItems.insertAdjacentElement('beforebegin', status);
  var pageStatus = status.cloneNode(false);
  if (pageContent) pageContent.insertAdjacentElement('beforebegin', pageStatus);

  function announce(message) {
    status.textContent = message;
    pageStatus.textContent = message;
  }
  function setBusy(value) {
    busy = value;
    if (drawer) drawer.setAttribute('aria-busy', String(value));
    if (pageContent) pageContent.setAttribute('aria-busy', String(value));
    /* Quantity and remove buttons stay usable while a change is saving
       (changes are queued); only checkout waits for the saved cart. */
    document.querySelectorAll('.pb-checkout-btn').forEach(function (button) {
      button.disabled = value;
    });
  }
  function cartStateFromSection(html) {
    if (!html) return null;
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var state = doc.querySelector('[data-pb-cart-state]');
    if (!state) return null;
    var cart = JSON.parse(state.getAttribute('data-pb-cart-state'));
    if (!Array.isArray(cart.items)) return null;
    return {cart: cart, content: doc.getElementById('PBCartPageContent')};
  }
  function cartFromJsonSection(html) {
    if (!html) return null;
    var m = html.match(/<script[^>]*data-pb-cart-json[^>]*>([\s\S]*?)<\/script>/);
    if (!m) return null;
    var cart = JSON.parse(m[1]);
    return Array.isArray(cart.items) ? cart : null;
  }
  function renderPageFallback(cart) {
    if (!pageContent) return;
    if (!cart.item_count) {
      pageContent.innerHTML = '<div class="pb-empty"><h2>Your cart is empty</h2><a class="pb-continue" href="' + shopRoot() + '">CONTINUE SHOPPING</a></div>';
      return;
    }
    // Existing rows can be updated without reloading when section rendering fails.
    var rows = Array.from(pageContent.querySelectorAll('.pb-cart-row'));
    rows.forEach(function (row) {
      var key = row.getAttribute('data-cart-key');
      var item = cart.items.find(function (entry) { return entry.key === key; });
      if (!item) { row.remove(); return; }
      var line = cart.items.indexOf(item) + 1;
      row.setAttribute('data-cart-line', line);
      row.querySelectorAll('[data-line]').forEach(function (button) { button.setAttribute('data-line', line); });
      row.querySelector('.pb-cart-qty-value').textContent = item.quantity;
      row.querySelectorAll('.pb-cart-price, .pb-line-total').forEach(function (el) { el.textContent = item._pending ? 'Updating…' : formatMoney(item.final_line_price); });
    });
    var subtotal = pageContent.querySelector('.pb-subtotal strong');
    if (subtotal) subtotal.textContent = cart._pending ? 'Updating…' : formatMoney(cart.total_price);
  }
  function applyCart(cart, content) {
    renderCart(cart);
    if (pageContent) {
      if (content) pageContent.innerHTML = content.innerHTML;
      else renderPageFallback(cart);
    }
    setBusy(busy);
  }
  function getCart() {
    return fetch(shopRoot() + 'cart.js', {headers: {Accept: 'application/json'}, cache: 'no-store'})
      .then(function (response) { if (!response.ok) throw new Error('Unable to load cart.'); return response.json(); });
  }
  function refreshCart(openAfter) {
    var current = revision;
    if (openAfter) { openCartDrawer(); announce('Loading cart…'); }
    return getCart().then(function (cart) {
      if (current !== revision) return cart;
      applyCart(cart);
      announce('');
      return cart;
    });
  }
  function requestCart(path, payload) {
    var headers = {Accept: 'application/json'};
    // The cart page section is only rendered when that page is open; elsewhere
    // the light cart.js read is much faster.
    var wantSection = !!pageContent;
    /* cart/add.js only answers with the added line. Asking for the small
       pb-cart-json section returns the whole cart in the same response,
       so no second request (cart.js) is needed. */
    var secs = [];
    if (path === 'cart/add.js') secs.push('pb-cart-json');
    if (wantSection && path !== 'cart/change.js') secs.push('main-cart');
    if (payload instanceof FormData) {
      if (secs.length) {
        payload.set('sections', secs.join(','));
        if (wantSection) payload.set('sections_url', shopRoot() + 'cart');
      }
    } else {
      if (secs.length) {
        payload.sections = secs;
        if (wantSection) payload.sections_url = shopRoot() + 'cart';
      }
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(payload);
    }
    return fetch(shopRoot() + path, {method: 'POST', headers: headers, body: payload})
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) { var error = new Error(data.description || data.message || 'Unable to update cart.'); error.rejected = true; throw error; }
          return data;
        });
      });
  }
  // Render pending changes immediately; confirmed data remains the rollback source.
  function pendingCart(cart, path, payload, previews) {
    if (!cart) return null;
    var next = JSON.parse(JSON.stringify(cart));
    next._pending = true;
    if (path === 'cart/change.js') {
      var index = payload.id != null
        ? next.items.findIndex(function (item) { return item.key === payload.id; })
        : Number(payload.line) - 1;
      if (!next.items[index]) return null;
      if (!payload.quantity) next.items.splice(index, 1);
      else {
        var line = next.items[index];
        var unit = line.final_price != null ? line.final_price : (line.quantity ? line.final_line_price / line.quantity : null);
        line.quantity = payload.quantity; line._pending = true;
        line.final_line_price = unit != null ? unit * payload.quantity : null;
      }
    } else if (previews && previews.length) {
      previews.forEach(function (preview) {
        var existing = next.items.find(function (item) {
          return String(item.variant_id || item.id) === String(preview.id) &&
            !item.selling_plan_allocation && !Object.keys(item.properties || {}).length && !preview.hasProperties;
        });
        if (existing) {
          var each = existing.final_price != null ? existing.final_price : existing.final_line_price / existing.quantity;
          existing.quantity += preview.quantity; existing._pending = true;
          existing.final_line_price = each * existing.quantity;
        } else {
          next.items.unshift(Object.assign({}, preview, {
            key: 'pending-' + preview.id, variant_id: preview.id, _pending: true,
            final_price: preview.price != null ? preview.price : null,
            final_line_price: preview.price != null ? preview.price * preview.quantity : null
          }));
        }
      });
    } else return null;
    next.item_count = next.items.reduce(function (sum, item) { return sum + item.quantity; }, 0);
    var known = next.items.every(function (item) { return item.final_line_price != null && !isNaN(item.final_line_price); });
    next.total_price = known ? next.items.reduce(function (sum, item) { return sum + Number(item.final_line_price); }, 0) : null;
    return next;
  }
  function formPreview(form, data) {
    var hasProps = Array.from(data.keys()).some(function (key) { return key.indexOf('properties[') === 0 || key === 'selling_plan'; });
    // pb-* forms carry their own preview data, so the drawer can show the
    // new line instantly while Shopify confirms it.
    var info = form.querySelector('script[data-pb-preview]');
    if (info) {
      try {
        var p = JSON.parse(info.textContent);
        var v = (p.variants || {})[String(data.get('id'))] || {};
        return [{id: data.get('id'), quantity: Number(data.get('quantity')) || 1,
          product_title: p.title, variant_title: v.title || '',
          image: v.image || p.image || '', url: p.url || '#',
          price: v.price != null ? Number(v.price) : null, hasProperties: hasProps}];
      } catch (e) {}
    }
    var card = form.closest('article');
    if (!card) return null;
    var title = card.querySelector('[class$="__title"]');
    var link = card.querySelector('a[href*="/products/"]');
    var image = card.querySelector('img');
    if (!title || !link) return null;
    return [{id: data.get('id'), quantity: Number(data.get('quantity')), product_title: title.textContent.trim(),
      image: image ? image.src : '', url: link.href, hasProperties: Array.from(data.keys()).some(function (key) { return key.indexOf('properties[') === 0 || key === 'selling_plan'; })}];
  }
  /* Every cart change shows on screen at once. Requests then go to Shopify
     one after another (a queue), and the saved cart is shown when the last
     one is back, so quick clicks are never blocked or lost. */
  function commitCart(path, payload, openAfter, message, previews) {
    revision++;
    var pending = pendingCart(shownCart || confirmedCart, path, payload, previews);
    if (pending) applyCart(pending);
    if (openAfter) openCartDrawer();
    announce(pending ? 'Saving cart…' : message);
    inflight++;
    setBusy(true);
    var sectionContent = null;
    var run = function () {
      var previousPage = pageContent ? pageContent.innerHTML : null;
      var changed = false;
      return requestCart(path, payload).then(function (data) {
        changed = true;
        var section = null;
        try { section = cartStateFromSection(data.sections && data.sections['main-cart']); } catch (error) {}
        if (section) { sectionContent = section.content; return section.cart; }
        var fromJson = null;
        try { fromJson = cartFromJsonSection(data.sections && data.sections['pb-cart-json']); } catch (error) {}
        if (fromJson) return fromJson;
        if (typeof data.item_count === 'number') return data;
        return getCart();
      }).catch(function (error) {
        if (pageContent && previousPage !== null && !changed) pageContent.innerHTML = previousPage;
        error.changed = changed;
        throw error;
      });
    };
    var job = cartQueue.then(run, run);
    cartQueue = job.catch(function () {});
    return job.then(function (cart) {
      inflight--;
      confirmedCart = cart;
      // Later changes are still on screen; only show the saved cart once all are back.
      if (!inflight) { applyCart(cart, sectionContent); announce(''); setBusy(false); }
      document.dispatchEvent(new CustomEvent('pb:cart:updated', {detail: cart}));
      return cart;
    }, function (error) {
      inflight--;
      // Never retry a change by itself. Read the saved cart and show it.
      return getCart().then(function (cart) {
        confirmedCart = cart;
        if (!inflight) { applyCart(cart); setBusy(false); }
        if (error.rejected) { announce(error.message); throw error; }
        announce(error.changed ? '' : 'Connection interrupted. The cart now shows the saved items.');
        if (!error.changed) throw error;
        return cart;
      }, function () {
        if (!inflight) { if (confirmedCart) applyCart(confirmedCart); setBusy(false); }
        announce('Could not confirm the update. Refresh the cart before trying again.');
        throw error;
      });
    });
  }
  function addForm(form) {
    var data = new FormData(form);
    if (!data.get('id')) return Promise.reject(new Error('Please select a product option.'));
    data.set('quantity', String(Math.max(1, Math.floor(Number(data.get('quantity')) || 1))));
    var previews = formPreview(form, data);
    return commitCart('cart/add.js', data, true, 'Adding to cart…', previews);
  }
  window.PBCart = {
    refresh: refreshCart,
    addItems: function (items, openAfter, previews) { return commitCart('cart/add.js', {items: items}, openAfter !== false, 'Adding to cart…', previews); }
  };
  // Every link to the cart (header icon, menu, anywhere) opens the drawer.
  document.addEventListener('click', function (event) {
    if (!drawer || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest('a[href]');
    if (!link) return;
    var url;
    try { url = new URL(link.href, location.href); } catch (e) { return; }
    var isCart = link.hasAttribute('data-cart-drawer-open') ||
      (url.origin === location.origin && url.pathname.replace(/\/$/, '') === (shopRoot() + 'cart').replace(/\/$/, '') && !url.search);
    if (!isCart) return;
    event.preventDefault();
    var menuClose = document.querySelector('.mobile-menu.is-open [data-mobile-menu-close]');
    if (menuClose) menuClose.click();
    refreshCart(true).catch(function () {});
  });
  if (cartClose) cartClose.addEventListener('click', closeCartDrawer);
  if (cartOverlay) cartOverlay.addEventListener('click', closeCartDrawer);
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeCartDrawer(); });

  // Additions open the drawer.
  document.addEventListener('submit', function (event) {
    var form = event.target.closest('form');
    if (!form || !form.querySelector('[name="id"]') ||
        (form.id !== 'PBProductForm' && !/\/cart\/add/.test(form.getAttribute('action') || ''))) return;
    var button = form.querySelector('.pb-add-to-cart, [name="add"], button[type="submit"]');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (button.disabled || button.getAttribute('aria-busy') === 'true') return;
    var label = button.innerHTML;
    button.setAttribute('aria-busy', 'true');
    button.classList.add('is-adding');
    button.innerHTML = '<span>Adding…</span>';
    addForm(form).catch(function (error) {
      var message = form.querySelector('.pb-product-message');
      if (message) message.textContent = error.message;
    }).finally(function () {
      button.innerHTML = label;
      button.removeAttribute('aria-busy');
      button.classList.remove('is-adding');
      form.dispatchEvent(new CustomEvent('pb:cart:added', {bubbles: true}));
    });
  }, true);

  /* + / − / Remove: the drawer changes straight away. Quick taps on the
     same line are combined into one request a moment after the last tap. */
  var qtyWanted = {};
  var qtyTimer = {};
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-cart-action], .pb-cart-qty, .pb-remove-btn');
    if (!button) return;
    var row = button.closest('.pb-global-cart-item, .pb-cart-row');
    if (!row) return;
    event.preventDefault();
    var key = row.getAttribute('data-key') || row.getAttribute('data-cart-key');
    var action = button.getAttribute('data-cart-action');
    var remove = action === 'remove' || button.classList.contains('pb-remove-btn');
    var delta = action ? (action === 'increase' ? 1 : -1) : Number(button.getAttribute('data-delta'));
    if (!key || key.indexOf('pending-') === 0) {
      // Line not saved yet (just added): fall back to its line number once saved.
      if (key && key.indexOf('pending-') === 0) return;
      var line = Number(row.getAttribute('data-line') || row.getAttribute('data-cart-line'));
      var shownQty = Number((row.querySelector('.pb-global-cart-quantity span, .pb-cart-qty-value') || {}).textContent || 1);
      commitCart('cart/change.js', {line: line, quantity: remove ? 0 : Math.max(0, shownQty + delta)}, false, remove ? 'Removing item…' : 'Updating cart…').catch(function () {});
      return;
    }
    var items = (shownCart && shownCart.items) || [];
    var item = items.find(function (entry) { return entry.key === key; });
    var current = item ? item.quantity : Number((row.querySelector('.pb-global-cart-quantity span, .pb-cart-qty-value') || {}).textContent || 1);
    var wanted = remove ? 0 : Math.max(0, current + delta);
    qtyWanted[key] = wanted;
    var preview = pendingCart(shownCart || confirmedCart, 'cart/change.js', {id: key, quantity: wanted});
    if (preview) applyCart(preview);
    clearTimeout(qtyTimer[key]);
    qtyTimer[key] = setTimeout(function () {
      delete qtyTimer[key];
      commitCart('cart/change.js', {id: key, quantity: qtyWanted[key]}, false, wanted ? 'Updating cart…' : 'Removing item…').catch(function () {});
    }, wanted === 0 ? 0 : 300);
  });
  document.addEventListener('click', function (event) {
    if (busy && event.target.closest('a[href$="/checkout"]')) { event.preventDefault(); announce('Please wait for the cart update.'); }
  });
  // Back/Forward can restore a frozen page without DOMContentLoaded.
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    closeCartDrawer();
    if (!busy) refreshCart(false).catch(function () {});
  });
  /* Add-to-cart taps made before this script was ready were held by the
     small script in snippets/pb-head.liquid. Send them now. */
  window.PBCartReady = true;
  (window.__pbEarlyAdds || []).splice(0).forEach(function (form) {
    var b = form.querySelector('.is-early');
    if (b) b.classList.remove('is-early');
    if (form.requestSubmit) form.requestSubmit();
    else form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
  var initial = document.querySelector('[data-pb-cart-state]');
  if (initial) {
    try { renderCart(JSON.parse(initial.getAttribute('data-pb-cart-state'))); } catch (error) { refreshCart(false).catch(function () {}); }
  } else { refreshCart(false).catch(function () {}); }
});

/* Purani Barni live product search. */
(function () {
  function initSearch() {
    if (document.getElementById('pb-live-search')) return;
    var root = (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
    var style = document.createElement('style');
    style.textContent = '#pb-live-search{box-sizing:border-box;position:fixed;inset:24px 0 auto;width:min(760px,calc(100% - 32px));max-height:calc(100dvh - 48px);margin:0 auto;padding:0;border:1px solid #e3d6c5;border-radius:10px;background:#fffaf2;color:#45392f;box-shadow:0 16px 60px #0003;overflow:auto;z-index:2147483647}#pb-live-search::backdrop{background:#0007}.pb-search-top{display:flex;align-items:center;justify-content:space-between;padding:14px 18px 8px}.pb-search-top label{font-size:18px;color:#701e2b}.pb-search-close{background:none;border:0;font-size:28px;color:inherit;width:44px;height:44px;cursor:pointer}.pb-search-form{display:flex;margin:0 18px 12px;border:1px solid #94735b;border-radius:5px;background:white;overflow:hidden}.pb-search-form:focus-within{outline:2px solid #701e2b;outline-offset:2px}.pb-search-input{min-width:0;width:100%;border:0;background:white;padding:14px;font:16px Arial,sans-serif;color:#29231e;outline:none}.pb-search-submit{border:0;background:#701e2b;color:white;padding:0 18px;cursor:pointer}.pb-search-status{margin:0;padding:4px 18px 12px;font:14px/1.5 Arial,sans-serif;color:#766658}.pb-search-results{margin:0;padding:0;list-style:none}.pb-search-result{display:flex;gap:14px;align-items:center;padding:12px 18px;border-top:1px solid #eee4d8;text-decoration:none;color:#45392f;font:16px/1.4 Arial,sans-serif;min-height:66px}.pb-search-result:hover,.pb-search-result:focus{background:#f3e7d6;outline:2px solid #701e2b;outline-offset:-2px}.pb-search-result img{width:48px;height:48px;object-fit:cover;border-radius:4px}.pb-search-all[hidden]{display:none}.pb-search-all{display:block;padding:17px 18px;color:#701e2b;border-top:1px solid #e3d6c5;font-weight:bold;text-decoration:underline}@media(max-width:600px){#pb-live-search{inset:12px 0 auto;width:calc(100% - 20px);max-height:calc(100dvh - 24px)}.pb-search-form{margin-left:12px;margin-right:12px}.pb-search-top{padding-left:12px;padding-right:8px}.pb-search-submit{padding:0 12px}}';
    document.head.appendChild(style);
    var dialog = document.createElement('dialog');
    dialog.id = 'pb-live-search';
    dialog.setAttribute('aria-label', 'Search products');
    dialog.innerHTML = '<div class="pb-search-top"><label for="pb-search-input">Search our products</label><button type="button" class="pb-search-close" aria-label="Close search">×</button></div><form class="pb-search-form" role="search"><input id="pb-search-input" class="pb-search-input" type="search" name="q" placeholder="Search pickles, chutneys and more…" autocomplete="off" aria-controls="pb-search-results" autofocus><input type="hidden" name="type" value="product"><button class="pb-search-submit" type="submit">Search</button></form><p class="pb-search-status" role="status" aria-live="polite">Start typing to find your favourite pickle.</p><ul id="pb-search-results" class="pb-search-results" aria-label="Product suggestions"></ul><a class="pb-search-all" hidden>View all results</a>';
    document.body.appendChild(dialog);
    var input = dialog.querySelector('input[type=search]'), form = dialog.querySelector('form'), results = dialog.querySelector('ul'), status = dialog.querySelector('[role=status]'), all = dialog.querySelector('.pb-search-all');
    form.action = root + 'search';
    var timer, controller, sequence = 0, opener, cache = new Map();
    function cancel() {clearTimeout(timer); sequence++; if(controller) controller.abort();}
    function clear() {results.replaceChildren(); all.hidden=true;}
    function render(products, query) {
      clear();
      products.forEach(function(product) {
        var li=document.createElement('li'), link=document.createElement('a');
        var url = new URL(product.url, location.origin);
        if (url.origin !== location.origin) return;
        link.href=url.href; link.className='pb-search-result';
        if(product.image){var img=document.createElement('img');img.src=product.image;img.alt='';img.width=48;img.height=48;link.appendChild(img);}
        var title=document.createElement('span');title.textContent=product.title;link.appendChild(title);li.appendChild(link);results.appendChild(li);
      });
      status.textContent=products.length ? products.length+(products.length===1?' product suggestion':' product suggestions') : 'No matching products. Try another word or search all results.';
      all.href=root+'search?type=product&q='+encodeURIComponent(query);all.textContent='View all results for “'+query+'”';all.hidden=false;
    }
    input.addEventListener('input',function(){
      cancel(); clear(); var query=input.value.trim(), ticket=sequence;
      if(!query){status.textContent='Start typing to find your favourite pickle.';return;}
      status.textContent='Searching…';
      if(cache.has(query.toLowerCase())){render(cache.get(query.toLowerCase()),query);return;}
      timer=setTimeout(async function(){
        controller=new AbortController();
        try {
          var response=await fetch(root+'search/suggest.json?q='+encodeURIComponent(query)+'&resources[type]=product&resources[limit]=6&resources[options][unavailable_products]=last',{signal:controller.signal});
          if(!response.ok) throw new Error('Search unavailable');
          var data=await response.json();
          if(ticket!==sequence || !dialog.open) return;
          var products=data.resources.results.products || [];
          cache.set(query.toLowerCase(),products);render(products,query);
        }catch(error){if(error.name==='AbortError'||ticket!==sequence)return;status.textContent='Suggestions are temporarily unavailable. Press Search to see results.';}
      },180);
    });
    dialog.querySelector('.pb-search-close').addEventListener('click',function(){dialog.close();});
    dialog.addEventListener('click',function(event){if(event.target===dialog){var r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
    dialog.addEventListener('close',function(){cancel();if(opener && opener.isConnected)opener.focus();});
    dialog.addEventListener('keydown',function(event){
      if(event.key!=='ArrowDown' && event.key!=='ArrowUp')return;
      var links=Array.from(results.querySelectorAll('a'));if(!links.length)return;
      var index=links.indexOf(document.activeElement);event.preventDefault();
      if(event.key==='ArrowDown')links[(index+1)%links.length].focus();
      else if(index<=0)input.focus();else links[index-1].focus();
    });
    document.addEventListener('click',function(event){
      var trigger=event.target.closest('.header-search, .mobile-menu__footer-link');
      if(!trigger || new URL(trigger.href,location.href).pathname !== root+'search' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
      event.preventDefault();opener=trigger;
      var closeMenu=document.querySelector('.mobile-menu.is-open [data-mobile-menu-close]');if(closeMenu)closeMenu.click();
      if(!dialog.open)dialog.showModal();input.focus();input.select();if(input.value.trim())input.dispatchEvent(new Event('input'));
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initSearch);else initSearch();
})();
  