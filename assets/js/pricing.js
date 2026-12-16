/* =========================================================
   AM WEAR — محرك الأسعار ورسالة الواتساب
   دوال صافية (من غير DOM) عشان تقدر تختبرها لوحدها.
   ========================================================= */
(function (root) {
  var AMW = (root.AMW = root.AMW || {});

  function cfg() {
    return AMW.CONFIG || { base: 899, currency: "ج" };
  }

  /** سعر القطعة حسب إجمالي عدد القطع */
  function unitPrice(qty) {
    var pricing = AMW.PRICING || { base: 899, tiers: [{ min: 1, price: 899 }] };
    var q = Number(qty) || 0;
    if (q <= 0) return pricing.base;
    for (var i = 0; i < pricing.tiers.length; i++) {
      if (q >= pricing.tiers[i].min) return pricing.tiers[i].price;
    }
    return pricing.base;
  }

  function formatNum(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  function money(n) {
    return formatNum(n) + " " + (cfg().currency || "ج");
  }

  /** السعر الأصلي للقطعة قبل الخصم (اللي بيتكتب مشطوب) */
  function compareAtPrice() {
    var pricing = AMW.PRICING || {};
    var n = Number(pricing.compareAt);
    if (!n || n <= 0) n = Number(pricing.base) || 899;
    return n;
  }

  /** إجماليات السلة: عدد القطع، سعر القطعة، الإجمالي، والتوفير على أساس السعر الأصلي */
  function totals(items) {
    var list = items || [];
    var count = 0;
    for (var i = 0; i < list.length; i++) count += Number(list[i].qty) || 0;
    var unit = unitPrice(count);
    var compareAt = compareAtPrice();
    var compareTotal = count * compareAt;
    var total = count * unit;
    /* التوفير المعروض: القطعة الواحدة بتتقارن بالسعر الأصلي 1,200،
       ومن قطعتين وطالع بتتقارن بشراء نفس الكمية بسعر القطعة الواحدة (base). */
    var basePrice = unitPrice(1);
    var singleTotal = count * basePrice;
    var saveVsSingle = Math.max(0, singleTotal - total);
    var displaySave = count === 1 ? Math.max(0, compareAt - unit) : saveVsSingle;
    var saveBasisTotal = count === 1 ? compareAt : singleTotal;
    var saveLabel = count === 1
      ? "توفر " + formatNum(displaySave) + " ج"
      : "توفر " + formatNum(displaySave) + " ج عن شراء " +
        (count === 2 ? "قطعتين منفصلين" : count + " قطع منفصلة");
    return {
      count: count,
      unit: unit,
      compareAt: compareAt,
      compareTotal: compareTotal,
      base: compareTotal,
      total: total,
      savings: Math.max(0, compareTotal - total),
      displaySave: displaySave,
      saveBasisTotal: saveBasisTotal,
      saveLabel: displaySave > 0 ? saveLabel : "",
      singleTotal: singleTotal,
      basePrice: basePrice,
      discountPct: compareTotal > 0 ? Math.round(((compareTotal - total) / compareTotal) * 100) : 0
    };
  }

  /** تنظيف رقم الموبايل المصري */
  function normalizePhone(raw) {
    var digits = String(raw || "").replace(/[^\d]/g, "");
    if (digits.indexOf("0020") === 0) digits = digits.slice(4);
    else if (digits.indexOf("20") === 0 && digits.length === 12) digits = digits.slice(2);
    return digits;
  }

  function isValidPhone(raw) {
    return /^01[0125]\d{8}$/.test(normalizePhone(raw));
  }

  /** ملاحظة التوصيل حسب المحافظة والمدينة */
  function isFreeDelivery(gov, city) {
    var c = AMW.CONFIG || {};
    var g = String(gov || "").trim();
    var t = String(city || "").trim();
    if (g !== c.freeDeliveryGov) return false;
    return t.indexOf("المحلة") !== -1 || t.indexOf("محلة") !== -1;
  }

  function deliveryNote(gov, city) {
    var c = AMW.CONFIG || {};
    if (isFreeDelivery(gov, city)) {
      return "التوصيل مجاني داخل " + (c.freeDeliveryArea || "المحلة الكبرى") + ".";
    }
    return "التوصيل خارج " + (c.freeDeliveryArea || "المحلة الكبرى") +
      " — بنأكد تكلفة التوصيل معاك على واتساب قبل الشحن.";
  }

  /**
   * بناء رسالة الطلب على واتساب.
   * order = { customer:{name,phone,gov,city,address,notes}, lines:[{title,color,size,qty,unit,lineTotal}], totals:{...} }
   */
  function buildOrderMessage(order) {
    var c = cfg();
    var t = order.totals;
    var out = [];
    out.push("*طلب جديد من " + (c.storeName || "AM WEAR") + "*");
    out.push("");
    out.push("👤 *الاسم:* " + order.customer.name);
    out.push("📱 *الموبايل:* " + order.customer.phone);
    out.push("📍 *المحافظة:* " + order.customer.gov);
    out.push("🏙️ *المدينة / المنطقة:* " + order.customer.city);
    out.push("🏠 *العنوان:* " + order.customer.address);
    if (order.customer.notes) out.push("📝 *ملاحظات:* " + order.customer.notes);
    out.push("");
    out.push("*الطلب:*");
    order.lines.forEach(function (line, i) {
      out.push((i + 1) + ") " + line.title + " — " + line.color + " — مقاس " + line.size);
      out.push("   " + line.qty + " × " + formatNum(line.unit) + " " + (c.currency || "ج") +
        " = " + formatNum(line.lineTotal) + " " + (c.currency || "ج"));
    });
    out.push("");
    out.push("📦 *عدد القطع:* " + t.count);
    out.push("🏷️ *سعر القطعة:* " + formatNum(t.unit) + " " + (c.currency || "ج") +
      (t.compareAt > t.unit ? " (بدل " + formatNum(t.compareAt) + " " + (c.currency || "ج") + ")" : ""));
    if (t.savings > 0) {
      out.push("🧾 *سعر الشراء منفصل:* " + formatNum(t.saveBasisTotal || t.compareTotal || t.base) + " " + (c.currency || "ج"));
      out.push("🎁 *التوفير:* " + formatNum(t.displaySave || t.savings) + " " + (c.currency || "ج") +
        (t.count > 1 ? " (عن شراء " + t.count + " قطع منفصلة)" : " (بدل " + formatNum(t.compareAt) + " " + (c.currency || "ج") + ")"));
    }
    out.push("✅ *الإجمالي النهائي:* " + formatNum(t.total) + " " + (c.currency || "ج"));
    out.push("");
    out.push("🚚 *التوصيل:* " + deliveryNote(order.customer.gov, order.customer.city));
    out.push("💵 *الدفع:* عند الاستلام");
    return out.join("\n");
  }

  function whatsappUrl(text) {
    var phone = (AMW.CONFIG && AMW.CONFIG.whatsapp) || "201031441064";
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent(text || "");
  }

  AMW.unitPrice = unitPrice;
  AMW.compareAtPrice = compareAtPrice;
  AMW.totals = totals;
  AMW.formatNum = formatNum;
  AMW.money = money;
  AMW.normalizePhone = normalizePhone;
  AMW.isValidPhone = isValidPhone;
  AMW.isFreeDelivery = isFreeDelivery;
  AMW.deliveryNote = deliveryNote;
  AMW.buildOrderMessage = buildOrderMessage;
  AMW.whatsappUrl = whatsappUrl;

  if (typeof module === "object" && module.exports) module.exports = AMW;
})(typeof globalThis !== "undefined" ? globalThis : this);
