/* Vivaio Siracusa — "La tua lista" (carrello leggero)
   File NUOVO, da caricare DOPO script.js del sito ufficiale.
   Non modifica script.js, styles.css, immagini o logo: inietta solo
   il pulsante in header, il pulsante "+ Lista" sulle schede, il pulsante
   "Aggiungi alla lista" nella finestra prodotto e il cassetto della lista.
   Riprende i dati già presenti nel sito ufficiale:
   - products (29 varietà, con .sizes per prodotto), sizes, PHONE, euro()
   - selectedProduct, sizeSelect, quantityInput, dialog
   La lista è salvata in localStorage con la stessa chiave della demo
   ("vivaio-siracusa-lista") e l'invio è un unico messaggio WhatsApp. */

(function () {
  "use strict";

  /* Se il sito ufficiale non è caricato come atteso, non fare nulla
     di rumoroso: la pagina resta esattamente com'era. */
  if (typeof products === "undefined" || typeof euro !== "function") return;

  var PHONE_NUMBER = (typeof PHONE !== "undefined" && PHONE) ? PHONE : "393925286921";
  var WA_BASE = "https://wa.me/" + PHONE_NUMBER + "?text=";
  var STORAGE_KEY = "vivaio-siracusa-lista";

  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];

  function productById(id) {
    return products.find(function (p) { return p.id === id; });
  }
  function sizeOf(product, sizeIdx) {
    var list = (product && product.sizes) || (typeof sizes !== "undefined" ? sizes : []);
    return list[sizeIdx] || list[0];
  }
  function cartTotal() {
    return cart.reduce(function (t, item) {
      var p = productById(item.productId);
      var s = sizeOf(p, item.sizeIdx);
      return t + (s ? s.price * item.qty : 0);
    }, 0);
  }
  function saveCart() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (e) {}
    renderCart();
  }
  function addToCart(productId, sizeIdx, qty) {
    var key = productId + "-" + sizeIdx;
    var found = null;
    cart.forEach(function (item) { if (item.key === key) found = item; });
    if (found) {
      found.qty = Math.min(99, found.qty + qty);
    } else {
      cart.push({ key: key, productId: productId, sizeIdx: sizeIdx, qty: qty });
    }
    saveCart();
  }

  /* ---------- Cassetto lista (creato via JS, niente modifiche a index.html
     oltre alle 2 righe di inclusione di cart.css / cart.js) ---------- */
  var overlay = document.createElement("div");
  overlay.className = "cart-overlay";
  overlay.id = "cart-overlay";
  overlay.hidden = true;

  var drawer = document.createElement("aside");
  drawer.className = "cart-drawer";
  drawer.id = "cart-drawer";
  drawer.setAttribute("aria-label", "La tua lista");
  drawer.hidden = true;
  drawer.innerHTML =
    '<div class="cart-head"><h2>La tua lista</h2>' +
    '<button class="cart-close" id="cart-close" type="button" aria-label="Chiudi la lista">\u00d7</button></div>' +
    '<p class="cart-empty" id="cart-empty">La lista \u00e8 vuota. Aggiungi una pianta dal catalogo: scegli formato e quantit\u00e0.</p>' +
    '<ul class="cart-items" id="cart-items"></ul>' +
    '<div class="cart-foot" id="cart-foot" hidden>' +
    '<div class="cart-total"><small>TOTALE INDICATIVO (esclusa consegna)</small><strong id="cart-total">\u20ac0</strong></div>' +
    '<button class="primary-cta cart-send" id="cart-send" type="button">Invia la lista su WhatsApp <span aria-hidden="true">\u2197</span></button>' +
    '<button class="cart-clear" id="cart-clear" type="button">Svuota la lista</button>' +
    '<p class="cart-note">Disponibilit\u00e0, costi e tempi di consegna vengono confermati dal vivaio dopo l\u0027invio.</p>' +
    '</div>';

  document.body.appendChild(overlay);
  document.body.appendChild(drawer);

  function renderCart() {
    var countEl = document.getElementById("cart-count");
    var list = document.getElementById("cart-items");
    var emptyEl = document.getElementById("cart-empty");
    var footEl = document.getElementById("cart-foot");
    var totalEl = document.getElementById("cart-total");
    if (!list) return;
    if (countEl) countEl.textContent = cart.reduce(function (t, i) { return t + i.qty; }, 0);
    emptyEl.style.display = cart.length ? "none" : "block";
    footEl.hidden = !cart.length;
    list.innerHTML = cart.map(function (item) {
      var p = productById(item.productId);
      var s = sizeOf(p, item.sizeIdx);
      if (!p || !s) return "";
      return '<li><div><h4>' + p.name + '</h4><div class="cart-meta">' +
        s.label + ' \u00b7 ' + euro(s.price) + ' cad.</div></div>' +
        '<div class="cart-line-price">' + euro(s.price * item.qty) + '</div>' +
        '<div class="cart-qty">' +
        '<button type="button" data-dec="' + item.key + '" aria-label="Diminuisci quantit\u00e0">\u2212</button>' +
        '<span>' + item.qty + '</span>' +
        '<button type="button" data-inc="' + item.key + '" aria-label="Aumenta quantit\u00e0">\uff0b</button>' +
        '<button type="button" class="cart-remove" data-remove="' + item.key + '">Rimuovi</button>' +
        '</div></li>';
    }).join("");
    totalEl.textContent = euro(cartTotal());
    list.querySelectorAll("[data-inc]").forEach(function (b) {
      b.addEventListener("click", function () {
        var it = null;
        cart.forEach(function (x) { if (x.key === b.dataset.inc) it = x; });
        if (it) { it.qty = Math.min(99, it.qty + 1); saveCart(); }
      });
    });
    list.querySelectorAll("[data-dec]").forEach(function (b) {
      b.addEventListener("click", function () {
        var it = null;
        cart.forEach(function (x) { if (x.key === b.dataset.dec) it = x; });
        if (!it) return;
        it.qty -= 1;
        if (it.qty <= 0) cart = cart.filter(function (x) { return x.key !== it.key; });
        saveCart();
      });
    });
    list.querySelectorAll("[data-remove]").forEach(function (b) {
      b.addEventListener("click", function () {
        cart = cart.filter(function (x) { return x.key !== b.dataset.remove; });
        saveCart();
      });
    });
  }

  function openCart() {
    drawer.hidden = false;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeCart() {
    drawer.hidden = true;
    overlay.hidden = true;
    document.body.style.overflow = "";
  }

  document.getElementById("cart-close").addEventListener("click", closeCart);
  overlay.addEventListener("click", closeCart);
  document.getElementById("cart-clear").addEventListener("click", function () {
    cart = [];
    saveCart();
  });
  document.getElementById("cart-send").addEventListener("click", function () {
    if (!cart.length) return;
    var lines = cart.map(function (item) {
      var p = productById(item.productId);
      var s = sizeOf(p, item.sizeIdx);
      return "\u2022 " + p.name + " \u2014 " + s.label + " \u00d7 " + item.qty +
        " \u2014 " + euro(s.price * item.qty);
    }).join("\n");
    var message = "Ciao Vivaio Siracusa, vorrei ordinare:\n" + lines +
      "\n\nTotale indicativo: " + euro(cartTotal()) +
      "\nComune di consegna: " +
      "\nSpazio (balcone/terrazzo/giardino): " +
      "\n\u00c8 un regalo? s\u00ec/no" +
      "\nVi allego qui una foto dello spazio (se serve consiglio)." +
      "\n\nPotete confermarmi disponibilit\u00e0, costo e giorno di consegna?";
    window.open(WA_BASE + encodeURIComponent(message), "_blank");
  });

  /* ---------- Pulsante in header ---------- */
  var header = document.querySelector(".site-header");
  var headerCta = header ? header.querySelector(".header-cta") : null;
  if (header && !document.getElementById("cart-open")) {
    var cartButton = document.createElement("button");
    cartButton.className = "cart-button";
    cartButton.id = "cart-open";
    cartButton.type = "button";
    cartButton.setAttribute("aria-label", "Apri la tua lista");
    cartButton.innerHTML = 'La tua lista <span class="cart-count" id="cart-count">0</span>';
    cartButton.addEventListener("click", openCart);
    if (headerCta) header.insertBefore(cartButton, headerCta);
    else header.appendChild(cartButton);
    /* Galleggiante solo dopo l'ingresso nel catalogo: il bottone viene
       spostato nel body (l'header ha backdrop-filter, che rende fixed
       relativo all'header) e rimesso al suo posto tornando in alto. */
    var catalog = document.getElementById("catalogo");
    var floating = false;
    function setFloating(on) {
      if (on === floating) return;
      floating = on;
      if (on) {
        document.body.appendChild(cartButton);
        cartButton.classList.add("is-floating");
      } else {
        cartButton.classList.remove("is-floating");
        if (headerCta) header.insertBefore(cartButton, headerCta);
        else header.appendChild(cartButton);
      }
    }
    function onScroll() {
      if (!catalog) { setFloating(window.scrollY > window.innerHeight * 0.8); return; }
      setFloating(catalog.getBoundingClientRect().top <= window.innerHeight * 0.55);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  } else if (document.getElementById("cart-open")) {
    document.getElementById("cart-open").addEventListener("click", openCart);
  }

  /* ---------- Pulsante "+ Lista" sulle schede ---------- */
  function injectCardButtons() {
    var grid = document.getElementById("products");
    if (!grid) return;
    grid.querySelectorAll(".product-card").forEach(function (card) {
      if (card.querySelector(".card-add")) return;
      var bottom = card.querySelector(".card-bottom");
      if (!bottom) return;
      var id = Number(card.dataset.id);
      var p = productById(id);
      if (!p) return;
      var btn = document.createElement("button");
      btn.className = "card-add";
      btn.type = "button";
      btn.dataset.add = String(id);
      btn.setAttribute("aria-label", "Aggiungi " + p.name + " alla lista (Vaso 10)");
      btn.textContent = "\uff0b Lista";
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        e.preventDefault();
        addToCart(id, 0, 1);
        showToast("Aggiunto alla lista");
      });
      bottom.appendChild(btn);
    });
  }
  /* renderProducts() del sito ufficiale ricrea la griglia a ogni
     ricerca/filtro/preferiti: re-inietta i pulsanti a ogni cambiamento. */
  var gridEl = document.getElementById("products");
  if (gridEl && typeof MutationObserver !== "undefined") {
    new MutationObserver(function () { injectCardButtons(); }).observe(gridEl, { childList: true });
  }
  injectCardButtons();

  /* ---------- Pulsante "Aggiungi alla lista" nella finestra prodotto ---------- */
  var orderButton = document.getElementById("order-button");
  if (orderButton && !document.getElementById("add-to-list")) {
    var addBtn = document.createElement("button");
    addBtn.id = "add-to-list";
    addBtn.className = "primary-cta dialog-order dialog-add-list";
    addBtn.type = "button";
    addBtn.innerHTML = 'Aggiungi alla lista <span aria-hidden="true">\uff0b</span>';
    addBtn.addEventListener("click", function () {
      if (typeof selectedProduct === "undefined" || !selectedProduct) return;
      var sizeIdx = Number((typeof sizeSelect !== "undefined" && sizeSelect ? sizeSelect.value : 0)) || 0;
      var qty = 1;
      try {
        qty = Math.max(1, Math.min(99, Number(quantityInput.value) || 1));
        quantityInput.value = qty;
      } catch (e) {}
      addToCart(selectedProduct.id, sizeIdx, qty);
      if (typeof dialog !== "undefined" && dialog && typeof dialog.close === "function") dialog.close();
      showToast("Aggiunto alla lista");
      openCart();
    });
    orderButton.parentNode.insertBefore(addBtn, orderButton);
  }

  /* ---------- Toast ---------- */
  var toastTimer;
  function showToast(text) {
    var t = document.querySelector(".cart-toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "cart-toast";
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }

  renderCart();
})();
