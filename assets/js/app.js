/* =========================================================
   AM WEAR — منطق الصفحة: المعرض، السلة، الحساب، إتمام الطلب
   ========================================================= */
(function () {
  "use strict";

  var AMW = window.AMW;
  if (!AMW) return;

  var CFG = AMW.CONFIG;
  var PRODUCT = AMW.PRODUCTS[0];
  var STORAGE_KEY = "amwear.cart.v1";

  var state = {
    cart: [],
    color: PRODUCT.colorIds[0],
    size: null,
    qty: 1,
    imgIndex: 0,
    lastFocus: null
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function colorName(id) {
    for (var i = 0; i < AMW.COLORS.length; i++) if (AMW.COLORS[i].id === id) return AMW.COLORS[i].name;
    return id;
  }

  /* ---------------- السلة: تحميل وحفظ ---------------- */
  function loadCart() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data.filter(function (it) {
        return it && it.productId && it.colorId && it.size && Number(it.qty) > 0;
      }).map(function (it) {
        return { productId: it.productId, colorId: it.colorId, size: it.size, qty: Math.min(99, Math.max(1, Number(it.qty))) };
      });
    } catch (e) {
      return [];
    }
  }

  function saveCart() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart)); } catch (e) {}
  }

  function cartCount() {
    var n = 0;
    for (var i = 0; i < state.cart.length; i++) n += state.cart[i].qty;
    return n;
  }

  function addItem(productId, colorId, size, qty) {
    for (var i = 0; i < state.cart.length; i++) {
      var it = state.cart[i];
      if (it.productId === productId && it.colorId === colorId && it.size === size) {
        it.qty = Math.min(99, it.qty + qty);
        saveCart();
        return it;
      }
    }
    var item = { productId: productId, colorId: colorId, size: size, qty: Math.min(99, qty) };
    state.cart.push(item);
    saveCart();
    return item;
  }

  function removeAt(index) {
    state.cart.splice(index, 1);
    saveCart();
  }

  /* ---------------- المعرض ---------------- */
  function renderGallery() {
    var images = PRODUCT.images[state.color] || [];
    if (state.imgIndex >= images.length) state.imgIndex = 0;
    var current = images[state.imgIndex];
    var stage = $(".gallery__stage");
    var main = $("#galleryMain");
    if (!current || !main) return;
    main.src = current.src;
    main.alt = current.alt;
    if (stage) stage.style.setProperty("--bg", 'url("' + current.src + '")');
    $("#galleryTag").textContent = colorName(state.color);

    var thumbs = $("#galleryThumbs");
    thumbs.innerHTML = "";
    images.forEach(function (img, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "thumb" + (i === state.imgIndex ? " is-active" : "");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === state.imgIndex ? "true" : "false");
      b.setAttribute("aria-label", img.label);
      b.innerHTML = '<img src="' + img.src + '" alt="" width="120" height="160" loading="lazy" decoding="async"><span>' + img.label + "</span>";
      b.addEventListener("click", function () {
        state.imgIndex = i;
        renderGallery();
      });
      thumbs.appendChild(b);
    });
  }

  function renderColors() {
    var box = $("#colorPicker");
    box.innerHTML = "";
    AMW.COLORS.forEach(function (c) {
      if (PRODUCT.colorIds.indexOf(c.id) === -1) return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch" + (state.color === c.id ? " is-active" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", state.color === c.id ? "true" : "false");
      b.innerHTML = '<span class="swatch__dot" style="background:' + c.hex + '"></span><span>' + c.name + "</span>";
      b.addEventListener("click", function () {
        state.color = c.id;
        state.imgIndex = 0;
        renderColors();
        renderGallery();
      });
      box.appendChild(b);
    });
  }

  function renderSizes() {
    var box = $("#sizePicker");
    box.innerHTML = "";
    AMW.SIZES.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "size" + (state.size === s ? " is-active" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", state.size === s ? "true" : "false");
      b.textContent = s;
      b.setAttribute("dir", "ltr");
      b.addEventListener("click", function () {
        state.size = s;
        $("#sizeError").hidden = true;
        renderSizes();
        renderBuySummary();
      });
      box.appendChild(b);
    });
    $$("#sizeChartList li").forEach(function (li) {
      li.classList.toggle("is-active", li.getAttribute("data-size") === state.size);
    });
  }

  function renderSizeChart() {
    var list = $("#sizeChartList");
    if (!list || !AMW.SIZE_CHART) return;
    list.innerHTML = AMW.SIZE_CHART.map(function (row) {
      return '<li data-size="' + row.size + '"><b dir="ltr">' + row.size + "</b><span>من " + row.from +
        " إلى " + row.to + " كجم</span></li>";
    }).join("");
  }

  /* ---------------- الأسعار الثابتة (من data.js) ---------------- */
  function money(n) { return AMW.formatNum(n) + " " + CFG.currency; }

  function renderPrices() {
    var was = AMW.compareAtPrice();
    var one = AMW.unitPrice(1), two = AMW.unitPrice(2), three = AMW.unitPrice(3);
    var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
    set("heroNow", AMW.formatNum(one));
    set("heroWas", money(was));
    set("unitPriceWas", money(was));
    var t1 = AMW.totals([{ qty: 1 }]);
    var saveOne = t1.displaySave;
    var tag = function (id, txt) {
      var el = document.getElementById(id);
      if (!el) return;
      if (txt) { el.textContent = txt; el.hidden = false; } else { el.hidden = true; }
    };
    tag("heroSave", saveOne > 0 ? t1.saveLabel : "");
    tag("unitSave", saveOne > 0 ? t1.saveLabel : "");
    set("tier2", AMW.formatNum(two) + CFG.currency);
    set("tier3", AMW.formatNum(three) + CFG.currency);
  }

  /* ---------------- ملخص الشراء ---------------- */
  function renderBuySummary() {
    var inCart = cartCount();
    var after = inCart + state.qty;
    var unitNow = AMW.unitPrice(Math.max(inCart, 1));
    var unitAfter = AMW.unitPrice(after);
    var totalAfter = after * unitAfter;
    var baseAfter = after * AMW.compareAtPrice();

    $("#unitPriceNow").textContent = AMW.formatNum(unitNow);

    var note = "قطعة واحدة: " + money(AMW.unitPrice(1)) + " · قطعتين: " + money(AMW.unitPrice(2)) +
      " للقطعة · 3 قطع أو أكثر: " + money(AMW.unitPrice(3)) + " للقطعة";
    if (inCart > 0) {
      note = "في سلتك " + inCart + " قطعة — سعر القطعة دلوقتي " + AMW.formatNum(unitNow) + CFG.currency;
    }
    $("#tierNote").textContent = note;

    var el = $("#buySummary");
    if (!el) return;
    var html = "";
    html += '<div class="sum-row"><span>القطعة بعد الإضافة</span><b>' + AMW.formatNum(unitAfter) + " " + CFG.currency +
      ' <s class="was">' + money(AMW.compareAtPrice()) + "</s></b></div>";
    html += '<div class="sum-row"><span>الإجمالي بعد الإضافة (' + after + " قطعة)</span><b>" + AMW.formatNum(totalAfter) + " " + CFG.currency + "</b></div>";
    if (baseAfter > totalAfter) {
      html += '<div class="sum-row sum-row--save"><span>هتوفر</span><b>' + AMW.formatNum(baseAfter - totalAfter) + " " + CFG.currency + "</b></div>";
    }
    el.innerHTML = html;
  }

  /* ---------------- بطاقات العروض ---------------- */
  function renderOffers() {
    var grid = $("#offersGrid");
    if (!grid) return;
    var compare = AMW.compareAtPrice();
    var plans = [
      { qty: 1, title: "قطعة واحدة", sub: "تجرب الترنج مرة واحدة", hot: false },
      { qty: 2, title: "قطعتين", sub: "مقاسين أو لونين مختلفين", hot: false },
      { qty: 3, title: "3 قطع أو أكثر", sub: "أحسن سعر للقطعة", hot: true }
    ];
    grid.innerHTML = plans.map(function (p) {
      var unit = AMW.unitPrice(p.qty);
      var total = unit * p.qty;
      var t = AMW.totals([{ qty: p.qty }]);
      var save = t.displaySave;
      return '' +
        '<article class="offer' + (p.hot ? " offer--hot" : "") + '">' +
          (p.hot ? '<span class="offer__flag">الأكثر طلبًا</span>' : "") +
          '<span class="offer__qty">' + p.qty + (p.qty === 3 ? "+" : "") + "</span>" +
          "<h3>" + p.title + "</h3>" +
          '<p class="offer__sub">' + p.sub + "</p>" +
          '<p class="offer__price"><b>' + AMW.formatNum(unit) + "</b><span>" + CFG.currency + " / القطعة</span>" +
            '<s class="offer__was">' + AMW.formatNum(compare) + "</s></p>" +
          '<p class="offer__total">الإجمالي: <b>' + AMW.formatNum(total) + " " + CFG.currency + "</b>" +
            (save > 0 ? ' <s class="offer__total-was">بدل ' + AMW.formatNum(t.saveBasisTotal) + " " + CFG.currency + "</s>" : "") + "</p>" +
          (save > 0
            ? '<p class="offer__save">' + t.saveLabel + "</p>"
            : '<p class="offer__save offer__save--muted">السعر الأساسي</p>') +
          '<button class="btn ' + (p.hot ? "btn--dark" : "btn--ghost") + ' btn--block" type="button" data-offer-qty="' + p.qty + '">اختار العرض</button>' +
        "</article>";
    }).join("");

    $$("[data-offer-qty]", grid).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var q = Number(btn.getAttribute("data-offer-qty"));
        state.qty = q;
        $("#qtyInput").value = q;
        renderBuySummary();
        document.getElementById("product").scrollIntoView({ behavior: "smooth", block: "start" });
        toast("العرض اتحدد — اختار المقاس وأضف للسلة");
        if (!state.size) {
          setTimeout(function () {
            var first = $("#sizePicker .size");
            if (first) first.focus({ preventScroll: true });
          }, 450);
        }
      });
    });
  }

  /* ---------------- السلة: العرض ---------------- */
  function renderCart() {
    var body = $("#cartBody");
    var foot = $("#cartFoot");
    var count = cartCount();
    $("#cartCount").textContent = count;
    $("#mobileBarCount").textContent = count;

    if (!state.cart.length) {
      body.innerHTML =
        '<div class="cart-empty">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.1 10.4a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 8H6.4"/><circle cx="10" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></svg>' +
          "<p>السلة فاضية لسه</p>" +
          '<button class="btn btn--primary" type="button" id="emptyGoShop">اختار مقاسك</button>' +
        "</div>";
      foot.hidden = true;
      var go = $("#emptyGoShop");
      if (go) go.addEventListener("click", function () {
        closeCart();
        document.getElementById("product").scrollIntoView({ behavior: "smooth" });
      });
      return;
    }

    var t = AMW.totals(state.cart);
    body.innerHTML = state.cart.map(function (it, i) {
      var images = PRODUCT.images[it.colorId] || [];
      var thumb = images[0] ? images[0].src : "";
      var line = it.qty * t.unit;
      return '' +
        '<div class="cart-item">' +
          '<div class="cart-item__img"><img src="' + thumb + '" alt="" width="72" height="96" loading="lazy"></div>' +
          '<div class="cart-item__info">' +
            "<h3>" + PRODUCT.name + "</h3>" +
            '<p class="cart-item__meta">' + colorName(it.colorId) + ' · مقاس <span class="latin">' + it.size + "</span></p>" +
            '<div class="cart-item__row">' +
              '<div class="qty qty--sm" role="group" aria-label="كمية">' +
                '<button type="button" class="qty__btn" data-dec="' + i + '" aria-label="تقليل"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>' +
                '<span class="qty__val">' + it.qty + "</span>" +
                '<button type="button" class="qty__btn" data-inc="' + i + '" aria-label="زيادة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>' +
              "</div>" +
              '<span class="cart-item__line">' + AMW.formatNum(line) + " " + CFG.currency + "</span>" +
            "</div>" +
          "</div>" +
          '<button class="cart-item__del" type="button" data-del="' + i + '" aria-label="حذف ' + colorName(it.colorId) + " مقاس " + it.size + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>' +
          "</button>" +
        "</div>";
    }).join("");

    foot.hidden = false;
    $("#sumCount").textContent = t.count + " قطعة";
    $("#sumUnit").innerHTML = AMW.formatNum(t.unit) + " " + CFG.currency +
      ' <s class="was" id="sumUnitWas">' + AMW.formatNum(t.compareAt) + " " + CFG.currency + "</s>";
    $("#sumBase").textContent = AMW.formatNum(t.saveBasisTotal) + " " + CFG.currency;
    $("#sumSave").textContent = t.displaySave > 0 ? "−" + AMW.formatNum(t.displaySave) + " " + CFG.currency : "0 " + CFG.currency;
    $("#sumTotal").innerHTML = AMW.formatNum(t.total) + " " + CFG.currency +
      (t.displaySave > 0 ? ' <span class="save-tag save-tag--sm">' + t.saveLabel + "</span>" : "");

    $$("[data-inc]", body).forEach(function (b) {
      b.addEventListener("click", function () {
        var i = Number(b.getAttribute("data-inc"));
        state.cart[i].qty = Math.min(99, state.cart[i].qty + 1);
        saveCart(); renderCart(); renderBuySummary();
      });
    });
    $$("[data-dec]", body).forEach(function (b) {
      b.addEventListener("click", function () {
        var i = Number(b.getAttribute("data-dec"));
        if (state.cart[i].qty <= 1) {
          removeAt(i);
        } else {
          state.cart[i].qty -= 1;
          saveCart();
        }
        renderCart(); renderBuySummary();
      });
    });
    $$("[data-del]", body).forEach(function (b) {
      b.addEventListener("click", function () {
        removeAt(Number(b.getAttribute("data-del")));
        renderCart(); renderBuySummary();
        toast("اتشال من السلة");
      });
    });

    renderMobileBar();
  }

  function renderMobileBar() {
    var t = AMW.totals(state.cart);
    $("#mobileBarPrice").textContent = AMW.formatNum(t.count > 0 ? t.total : AMW.PRICING.base);
    var small = $("#mobileBarPrice").parentNode.querySelector("small");
    if (small) small.textContent = t.count > 0 ? "ج · " + t.count + " قطعة" : "ج · القطعة";
  }

  /* ---------------- إتمام الطلب ---------------- */
  function renderReview() {
    var t = AMW.totals(state.cart);
    var box = $("#checkoutReview");
    if (!box) return;
    box.innerHTML =
      '<h3 class="review__title">مراجعة الطلب</h3>' +
      '<ul class="review__list">' +
      state.cart.map(function (it) {
        return '<li><span>' + colorName(it.colorId) + ' · مقاس <span class="latin">' + it.size + '</span> × ' + it.qty + "</span><b>" +
          AMW.formatNum(it.qty * t.unit) + " " + CFG.currency + "</b></li>";
      }).join("") +
      "</ul>" +
      '<div class="review__totals">' +
        '<div><span>عدد القطع</span><b>' + t.count + "</b></div>" +
        '<div><span>سعر القطعة</span><b>' + AMW.formatNum(t.unit) + " " + CFG.currency +
          ' <s class="was">' + AMW.formatNum(t.compareAt) + " " + CFG.currency + "</s></b></div>" +
        '<div><span>' + (t.count > 1 ? "شراء منفصل" : "السعر قبل الخصم") + "</span><b>" + AMW.formatNum(t.saveBasisTotal) + " " + CFG.currency + "</b></div>" +
        (t.displaySave > 0 ? '<div class="review__save"><span>' + t.saveLabel + "</span><b>−" + AMW.formatNum(t.displaySave) + " " + CFG.currency + "</b></div>" : "") +
        '<div class="review__grand"><span>الإجمالي</span><b>' + AMW.formatNum(t.total) + " " + CFG.currency + "</b></div>" +
      "</div>";
  }

  function setError(field, msg) {
    var el = document.querySelector('[data-err="' + field + '"]');
    var input = $("#checkoutForm [name=" + field + "]");
    if (el) el.textContent = msg || "";
    if (input) input.classList.toggle("is-invalid", !!msg);
  }

  function validateForm() {
    var name = $("#fName").value.trim();
    var phone = $("#fPhone").value.trim();
    var gov = $("#fGov").value;
    var city = $("#fCity").value.trim();
    var address = $("#fAddress").value.trim();
    var firstBad = null;

    setError("name", ""); setError("phone", ""); setError("gov", ""); setError("city", ""); setError("address", "");

    if (name.length < 3) { setError("name", "اكتب الاسم بالكامل"); firstBad = firstBad || "fName"; }
    if (!AMW.isValidPhone(phone)) { setError("phone", "رقم موبايل مصري غير صحيح (مثال: 01012345678)"); firstBad = firstBad || "fPhone"; }
    if (!gov) { setError("gov", "اختار المحافظة"); firstBad = firstBad || "fGov"; }
    if (city.length < 2) { setError("city", "اكتب المدينة أو المنطقة"); firstBad = firstBad || "fCity"; }
    if (address.length < 8) { setError("address", "اكتب العنوان بالتفصيل (شارع، عمارة، دور)"); firstBad = firstBad || "fAddress"; }

    if (firstBad) {
      var f = document.getElementById(firstBad);
      if (f) f.focus();
      return null;
    }
    return { name: name, phone: AMW.normalizePhone(phone), gov: gov, city: city, address: address, notes: $("#fNotes").value.trim() };
  }

  function updateDeliveryNote() {
    var gov = $("#fGov").value;
    var city = $("#fCity").value;
    var el = $("#deliveryNote");
    if (!el) return;
    var free = AMW.isFreeDelivery(gov, city);
    el.classList.toggle("review__delivery--free", free);
    el.textContent = gov ? AMW.deliveryNote(gov, city) : "التوصيل مجاني داخل المحلة الكبرى — اختار المحافظة والمدينة.";
  }

  function sendOrder() {
    var customer = validateForm();
    if (!customer) {
      toast("راجع البيانات الناقصة الأول");
      return;
    }
    var t = AMW.totals(state.cart);
    var lines = state.cart.map(function (it) {
      return {
        title: PRODUCT.name,
        color: colorName(it.colorId),
        size: it.size,
        qty: it.qty,
        unit: t.unit,
        lineTotal: it.qty * t.unit
      };
    });
    var msg = AMW.buildOrderMessage({ customer: customer, lines: lines, totals: t });
    var url = AMW.whatsappUrl(msg);
    var win = window.open(url, "_blank", "noopener");
    if (!win) window.location.href = url;
    showOrderDone(customer, lines, t, msg);
    toast("اتفتحت رسالة واتساب — ابعت الرسالة وبنأكدلك الطلب");
  }

  /* ---------------- طبقات (Drawer / Modal) ---------------- */
  var overlay = $("#overlay");
  var drawer = $("#cartDrawer");
  var modal = $("#checkoutModal");

  function lockScroll(on) {
    document.documentElement.classList.toggle("no-scroll", on);
  }

  function openCart() {
    state.lastFocus = document.activeElement;
    drawer.hidden = false;
    overlay.hidden = false;
    lockScroll(true);
    $("#cartOpen").setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () {
      drawer.classList.add("is-open");
      overlay.classList.add("is-open");
    });
    var close = $("#cartClose");
    if (close) close.focus({ preventScroll: true });
    document.body.classList.add("ui-open");
  }

  function closeCart() {
    drawer.classList.remove("is-open");
    overlay.classList.remove("is-open");
    $("#cartOpen").setAttribute("aria-expanded", "false");
    document.body.classList.remove("ui-open");
    setTimeout(function () {
      drawer.hidden = true;
      if (modal.hidden) { overlay.hidden = true; lockScroll(false); }
      if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus({ preventScroll: true });
    }, 220);
  }

  function openCheckout() {
    if (!state.cart.length) { toast("السلة فاضية — اختار مقاسك الأول"); return; }
    state.lastFocus = document.activeElement;
    resetOrderDone();
    renderReview();
    updateDeliveryNote();
    modal.hidden = false;
    overlay.hidden = false;
    lockScroll(true);
    document.body.classList.add("ui-open");
    requestAnimationFrame(function () {
      modal.classList.add("is-open");
      overlay.classList.add("is-open");
    });
    var f = $("#fName");
    if (f) f.focus({ preventScroll: true });
  }

  function closeCheckout() {
    modal.classList.remove("is-open");
    overlay.classList.remove("is-open");
    document.body.classList.remove("ui-open");
    setTimeout(function () {
      modal.hidden = true;
      if (drawer.hidden) { overlay.hidden = true; lockScroll(false); }
      if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus({ preventScroll: true });
    }, 220);
  }

  var toastTimer;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add("is-on"); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-on");
      setTimeout(function () { el.hidden = true; }, 250);
    }, 2600);
  }

  /* ---------------- أحداث ---------------- */
  function bind() {
    $("#cartOpen").addEventListener("click", openCart);
    $("#cartClose").addEventListener("click", closeCart);
    $("#checkoutOpen").addEventListener("click", openCheckout);
    $("#checkoutClose").addEventListener("click", closeCheckout);
    $("#sendOrder").addEventListener("click", sendOrder);
    $("#cartClear").addEventListener("click", function () {
      state.cart = [];
      saveCart();
      renderCart();
      renderBuySummary();
      toast("السلة اتمسحت");
    });

    overlay.addEventListener("click", function () {
      if (!modal.hidden) closeCheckout();
      else if (!drawer.hidden) closeCart();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!modal.hidden) closeCheckout();
        else if (!drawer.hidden) closeCart();
      }
      if (e.key === "Tab") {
        var scope = !modal.hidden ? modal : (!drawer.hidden ? drawer : null);
        if (!scope) return;
        var focusables = $$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', scope)
          .filter(function (el) { return el.offsetParent !== null; });
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (!scope.contains(document.activeElement)) { first.focus(); e.preventDefault(); return; }
        if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
        else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
      }
    });

    // الكمية
    $("#qtyMinus").addEventListener("click", function () { setQty(state.qty - 1); });
    $("#qtyPlus").addEventListener("click", function () { setQty(state.qty + 1); });
    $("#qtyInput").addEventListener("input", function (e) {
      var v = parseInt(e.target.value, 10);
      if (!isNaN(v)) { state.qty = Math.min(99, Math.max(1, v)); }
      renderBuySummary();
    });
    $("#qtyInput").addEventListener("blur", function (e) {
      e.target.value = state.qty;
    });

    // إضافة للسلة
    $("#addToCart").addEventListener("click", function () {
      if (!state.size) {
        $("#sizeError").hidden = false;
        var picker = $("#sizePicker");
        if (picker) picker.scrollIntoView({ behavior: "smooth", block: "center" });
        toast("اختار المقاس الأول");
        return;
      }
      addItem(PRODUCT.id, state.color, state.size, state.qty);
      renderCart();
      renderBuySummary();
      openCart();
    });

    $("#sizeHelp").addEventListener("click", function () {
      var msg = "السلام عليكم، محتاج مساعدة في اختيار مقاس ترنج On الرياضي من AM WEAR 🙏";
      window.open(AMW.whatsappUrl(msg), "_blank", "noopener");
    });

    // الفوتر / الهيدر
    $("#fGov").addEventListener("change", updateDeliveryNote);
    $("#fCity").addEventListener("input", updateDeliveryNote);

    $("#mobileBarOrder").addEventListener("click", function () {
      document.getElementById("product").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("#mobileBarCart").addEventListener("click", openCart);

    window.addEventListener("hashchange", applyRoute);

    // أسئلة شائعة
    $$(".faq__q").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var panel = btn.nextElementSibling;
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        panel.style.maxHeight = open ? "0px" : panel.scrollHeight + "px";
      });
    });

    // هيدر عند التمرير + شريط الموبايل
    var header = $("#siteHeader");
    var hero = document.querySelector(".hero");
    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      header.classList.toggle("is-stuck", y > 8);
      var past = hero ? y > hero.offsetHeight * 0.6 : y > 300;
      document.body.classList.toggle("show-bar", past);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function setQty(v) {
    state.qty = Math.min(99, Math.max(1, v));
    $("#qtyInput").value = state.qty;
    renderBuySummary();
  }

  /* ---------------- تشغيل ---------------- */
  function init() {
    state.cart = loadCart();
    var yearEl = $("#year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    var gov = $("#fGov");
    if (gov) {
      AMW.GOVERNORATES.forEach(function (g) {
        var o = document.createElement("option");
        o.value = g; o.textContent = g;
        gov.appendChild(o);
      });
      gov.value = "";
    }

    var bulk = $("#bulkBtn");
    if (bulk) {
      bulk.href = AMW.whatsappUrl("السلام عليكم، عايز عرض سعر خاص لكمية كبيرة من ترنج On الرياضي. الكمية المطلوبة: ");
    }

    renderPrices();
    renderColors();
    renderGallery();
    renderSizeChart();
    renderSizes();
    renderOffers();
    renderStock();
    renderDeal();
    renderProducts(null);
    renderReviews();
    renderNewArrivals();
    applyRoute();
    renderCart();
    renderBuySummary();
    bind();
  }


  /* ---------- بادج الكمية المحدودة ---------- */
  function stockText(product) {
    var st = product && product.stock;
    if (typeof st === "number" && st > 0) return "فاضل " + AMW.formatNum(st) + " قطعة فقط";
    return "الكمية محدودة";
  }

  function renderStock() {
    var txt = stockText(AMW.PRODUCTS[0]);
    ["stockBadge", "stockBadgeHero"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = txt;
    });
  }

  /* ---------- العداد التنازلي (٢٤ ساعة لكل زائر) ---------- */
  var DEAL_KEY = "amw.dealStart";

  function dealEnd() {
    var span = (AMW.DEAL_HOURS || 24) * 3600 * 1000;
    var start = 0;
    try { start = parseInt(localStorage.getItem(DEAL_KEY) || "0", 10); } catch (e) { start = 0; }
    if (!start || isNaN(start)) start = Date.now();
    if (Date.now() >= start + span) start = Date.now();
    try { localStorage.setItem(DEAL_KEY, String(start)); } catch (e) {}
    return start + span;
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function renderDeal() {
    var end = dealEnd();
    var els = ["dealTimerHero", "dealTimerBar"]
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);
    if (!els.length) return;
    function tick() {
      if (Date.now() >= end) end = dealEnd();
      var s = Math.max(0, Math.floor((end - Date.now()) / 1000));
      var txt = pad2(Math.floor(s / 3600)) + ":" + pad2(Math.floor((s % 3600) / 60)) + ":" + pad2(s % 60);
      els.forEach(function (el) { el.textContent = txt; });
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- شبكة المنتجات ---------- */
  function renderProducts(filterCat) {
    var grid = $("#productsGrid");
    if (!grid) return;
    var list = (AMW.PRODUCTS || []).filter(function (p) {
      if (!filterCat) return true;
      if (p.category === filterCat) return true;
      return (p.name || "").indexOf("ترنج") !== -1 && filterCat === "ترنجات";
    });
    var prices = (AMW.PRICING.tiers || []).map(function (t) { return t.price; }).concat([AMW.PRICING.base]);
    var minPrice = Math.min.apply(null, prices);
    grid.innerHTML = list.map(function (p) {
      var imgs = p.images[p.colorIds[0]] || [];
      var first = imgs[0] || { src: "", alt: p.name };
      return '<article class="product-card">' +
        '<a class="product-card__media" href="#product">' +
          '<img src="' + first.src + '" alt="' + first.alt + '" loading="lazy" decoding="async">' +
          '<span class="badge-stock badge-stock--card">' + stockText(p) + '</span>' +
        '</a>' +
        '<div class="product-card__body">' +
          '<h3 class="product-card__name">' + p.name + '</h3>' +
          '<p class="product-card__price">من <b>' + AMW.formatNum(minPrice) + '</b> ' + CFG.currency + ' للقطعة</p>' +
          '<a class="btn btn--primary btn--block" href="#product">اطلب دلوقتي</a>' +
          '<div class="quick-add" data-qty="1">' +
            '<div class="quick-add__sizes">' +
              (AMW.SIZES || []).map(function (sz) {
                return '<button class="quick-add__size" type="button" data-size="' + sz + '">' + sz + '</button>';
              }).join("") +
            '</div>' +
            '<div class="quick-add__row">' +
              '<div class="quick-add__qty">' +
                '<button type="button" data-qa-step="-1" aria-label="تقليل">−</button>' +
                '<span>1</span>' +
                '<button type="button" data-qa-step="1" aria-label="زيادة">+</button>' +
              '</div>' +
              '<button class="btn btn--ghost btn--block" type="button" data-qa-add>ضيف بسرعة</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join("");
  }

  /* ---------- آراء العملاء ---------- */
  function renderReviews() {
    var wrap = $("#reviewsGrid");
    if (!wrap) return;
    var sec = document.getElementById("reviews");
    var list = (AMW.REVIEWS || []).filter(function (r) { return r && r.text; });
    if (!list.length) { if (sec) sec.hidden = true; wrap.innerHTML = ""; return; }
    if (sec) { sec.dataset.has = "1"; sec.setAttribute("data-has","1"); sec.setAttribute("data-has","1"); sec.hidden = false; }
    wrap.innerHTML = list.map(function (r) {
      var n = Math.max(0, Math.min(5, r.stars || 0));
      var stars = n ? new Array(n + 1).join("★") : "";
      return '<figure class="review">' +
        (stars ? '<div class="review__stars" aria-label="' + n + ' من 5">' + stars + '</div>' : '') +
        '<blockquote class="review__text">' + r.text + '</blockquote>' +
        '<figcaption class="review__who"><b>' + r.name + '</b><span>' + (r.city || "") + '</span></figcaption>' +
      '</figure>';
    }).join("");
  }


  /* ---------- وصل حديثًا ---------- */
  function renderNewArrivals() {
    var grid = $("#newArrivalsGrid");
    var sec = document.getElementById("new-arrivals");
    if (!grid || !sec) return;
    var list = (AMW.NEW_ARRIVALS || []).filter(Boolean);
    if (!list.length) { sec.dataset.has = ""; sec.removeAttribute("data-has"); sec.hidden = true; return; }
    sec.dataset.has = "1";
    var prices = (AMW.PRICING.tiers || []).map(function (t) { return t.price; }).concat([AMW.PRICING.base]);
    var minPrice = Math.min.apply(null, prices);
    grid.innerHTML = list.map(function (p) {
      var imgs = (p.images && p.colorIds && p.images[p.colorIds[0]]) || [];
      var first = imgs[0] || { src: "", alt: p.name || "" };
      return '<article class="product-card">' +
        '<a class="product-card__media" href="#product">' +
          '<img src="' + first.src + '" alt="' + first.alt + '" loading="lazy" decoding="async">' +
          (p.stock ? '<span class="badge-stock badge-stock--card">فاضل ' + AMW.formatNum(p.stock) + ' قطعة فقط</span>' : '') +
        '</a>' +
        '<div class="product-card__body">' +
          '<h3 class="product-card__name">' + (p.name || "") + '</h3>' +
          '<p class="product-card__price">من <b>' + AMW.formatNum(minPrice) + '</b> ' + CFG.currency + ' للقطعة</p>' +
          '<a class="btn btn--primary btn--block" href="#product">اطلب دلوقتي</a>' +
        '</div>' +
      '</article>';
    }).join("");
    sec.hidden = false;
  }

  /* ---------- توجيه بسيط بـhash (شغال على GitHub Pages) ---------- */
  var VIEWS = {
    home: ["hero", "product", "guarantee", "products", "new-arrivals", "reviews", "why", "offers", "how", "faq", "contact"],
    products: ["products", "product"],
    tracksuits: ["products", "product"],
    offers: ["offers"],
    contact: ["contact"]
  };
  var VIEW_KEYS = ["hero", "product", "guarantee", "products", "new-arrivals", "reviews", "why", "offers", "how", "faq", "contact"];

  function viewEl(key) {
    return key === "hero" ? document.querySelector(".hero") : document.getElementById(key);
  }

  function parseRoute() {
    var h = location.hash || "";
    if (h.indexOf("#/") !== 0) return null;
    var name = h.replace(/^#\//, "").replace(/\/+$/, "");
    if (!name) return "home";
    return VIEWS[name] ? name : "home";
  }

  function applyRoute() {
    var route = parseRoute();
    if (!route) return;
    state.route = route;
    var visible = VIEWS[route] || VIEWS.home;
    VIEW_KEYS.forEach(function (key) {
      var el = viewEl(key);
      if (!el) return;
      var show = visible.indexOf(key) !== -1;
      if (key === "new-arrivals") show = show && el.dataset.has === "1";
      if (key === "reviews") show = show && el.dataset.has === "1";
      el.hidden = !show;
    });
    $$(".nav a[data-nav]").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-nav") === route);
    });
    renderProducts(route === "tracksuits" ? "ترنجات" : null);
    window.scrollTo(0, 0);
  }

  /* ---------- ملخص الطلب بعد التأكيد ---------- */
  function newOrderRef() {
    var d = new Date();
    var stamp = String(d.getFullYear()).slice(2) + pad2(d.getMonth() + 1) + pad2(d.getDate());
    var rnd = String(Math.floor(Math.random() * 9000) + 1000);
    return "AMW-" + stamp + "-" + rnd;
  }

  function showOrderDone(customer, lines, t, msg) {
    var wrap = $("#orderDone");
    var body = $("#orderSummary");
    if (!wrap || !body) return;
    $("#orderRef").textContent = newOrderRef();
    var rows = lines.map(function (l) {
      return '<li><span>' + l.title + ' — ' + l.color + ' — مقاس <b class="latin">' + l.size + '</b></span>' +
        '<span>' + l.qty + ' × ' + AMW.formatNum(l.unit) + ' ' + CFG.currency + '</span></li>';
    }).join("");
    body.innerHTML =
      '<ul class="done__items">' + rows + '</ul>' +
      '<div class="done__row"><span>عدد القطع</span><b>' + t.count + '</b></div>' +
      '<div class="done__row"><span>سعر القطعة</span><b>' + AMW.formatNum(t.unit) + ' ' + CFG.currency + '</b></div>' +
      (t.displaySave > 0 ? '<div class="done__row"><span>التوفير</span><b>' + t.saveLabel + '</b></div>' : '') +
      '<div class="done__row done__row--total"><span>الإجمالي</span><b>' + AMW.formatNum(t.total) + ' ' + CFG.currency + '</b></div>' +
      '<div class="done__row"><span>الاسم</span><b>' + customer.name + '</b></div>' +
      '<div class="done__row"><span>الموبايل</span><b class="latin">' + customer.phone + '</b></div>' +
      '<div class="done__row"><span>العنوان</span><b>' + customer.gov + ' — ' + customer.city + ' — ' + customer.address + '</b></div>';
    var again = $("#orderWaAgain");
    if (again) again.href = AMW.whatsappUrl(msg);
    wrap.hidden = false;
    var mBody = document.querySelector(".modal__body");
    var mFoot = document.querySelector(".modal__foot");
    if (mBody) mBody.hidden = true;
    if (mFoot) mFoot.hidden = true;
  }

  function resetOrderDone() {
    var wrap = $("#orderDone");
    if (wrap) wrap.hidden = true;
    var mBody = document.querySelector(".modal__body");
    var mFoot = document.querySelector(".modal__foot");
    if (mBody) mBody.hidden = false;
    if (mFoot) mFoot.hidden = false;
  }

  AMW.toast = toast;
  AMW.quickAdd = function (size, qty, colorId) {
    addItem(PRODUCT.id, colorId || "black", size, qty || 1);
    renderCart();
    renderBuySummary();
    openCart();
    toast("اتضاف للسلة");
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
