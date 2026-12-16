/* AM WEAR — حركة خفيفة: reveal / parallax / count-up / megatext / quick add */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Scroll reveal ---- */
  function initReveal() {
    var els = [].slice.call(document.querySelectorAll(
      ".section__head,.hero__copy,.hero__media,.product-card,.review,.offer,.guarantee,.gallery,.buybox,.contact__wa,.contact__social"
    ));
    els.forEach(function (el, i) {
      if (el.classList.contains("reveal")) return;
      el.classList.add("reveal");
      var d = i % 3;
      if (d === 1) el.classList.add("reveal--d1");
      if (d === 2) el.classList.add("reveal--d2");
    });
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---- Parallax + megatext ---- */
  function initScrollFx() {
    if (reduce) return;
    var media = document.querySelector(".hero__media");
    var mega = document.querySelector(".megatext__line");
    var ticking = false;
    function frame() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset;
      if (media && y < 900) {
        media.style.transform = "translate3d(0," + (y * 0.06).toFixed(2) + "px,0)";
      }
      if (mega) {
        var rect = mega.parentElement.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          var p = 1 - (rect.top + rect.height / 2) / (window.innerHeight + rect.height / 2);
          mega.style.transform = "translate3d(" + (-p * 220).toFixed(1) + "px,0,0)";
        }
      }
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(frame); }
    }, { passive: true });
    frame();
  }

  /* ---- عدّاد أرقام ---- */
  function countUp(el) {
    var target = Number(el.getAttribute("data-count"));
    if (!target || reduce) return;
    var dur = 900, start = performance.now();
    function step(t) {
      var k = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = AMW.formatNum(Math.round(target * eased));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function initCounters() {
    var els = [].slice.call(document.querySelectorAll("#heroNow,#unitPriceNow"));
    if (!els.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var txt = (e.target.textContent || "").replace(/[^\d٠-٩]/g, "");
        var num = Number(txt.replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }));
        if (num > 0) { e.target.setAttribute("data-count", num); countUp(e.target); }
        io.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---- نبضة عدّاد السلة ---- */
  function initCartBump() {
    var count = document.getElementById("cartCount");
    if (!count) return;
    var mo = new MutationObserver(function () {
      count.classList.remove("bump");
      void count.offsetWidth;
      count.classList.add("bump");
    });
    mo.observe(count, { childList: true, characterData: true, subtree: true });
  }

  /* ---- Quick add في كروت المنتجات ---- */
  function initQuickAdd() {
    document.addEventListener("click", function (e) {
      var sz = e.target.closest(".quick-add__size");
      if (sz) {
        var box = sz.closest(".quick-add");
        [].slice.call(box.querySelectorAll(".quick-add__size")).forEach(function (b) { b.classList.remove("is-on"); });
        sz.classList.add("is-on");
        box.setAttribute("data-size", sz.getAttribute("data-size"));
        return;
      }
      var q = e.target.closest("[data-qa-step]");
      if (q) {
        var wrap = q.closest(".quick-add");
        var cur = Number(wrap.getAttribute("data-qty") || 1);
        cur = Math.max(1, Math.min(20, cur + Number(q.getAttribute("data-qa-step"))));
        wrap.setAttribute("data-qty", cur);
        wrap.querySelector(".quick-add__qty span").textContent = cur;
        return;
      }
      var add = e.target.closest("[data-qa-add]");
      if (add) {
        var card = add.closest(".quick-add");
        var size = card.getAttribute("data-size");
        var qty = Number(card.getAttribute("data-qty") || 1);
        if (!size) {
          if (window.AMW && AMW.toast) AMW.toast("اختار المقاس الأول");
          var first = card.querySelector(".quick-add__size");
          if (first) first.classList.add("is-on"), card.setAttribute("data-size", first.getAttribute("data-size"));
          return;
        }
        if (window.AMW && AMW.quickAdd) AMW.quickAdd(size, qty, "black");
      }
    });
  }


  /* ---- 3D: tilt + hero depth ---- */
  function init3D() {
    if (reduce) return;
    var media = document.querySelector(".hero__media");
    var copy = document.querySelector(".hero__copy");
    if (media) media.classList.add("tilt-3d");
    var gal = document.querySelector(".gallery__main");
    if (gal) gal.classList.add("tilt-3d");

    function tilt(el, max) {
      if (!el) return;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = "rotateY(" + (px * max).toFixed(2) + "deg) rotateX(" + (-py * max).toFixed(2) + "deg)";
      }, { passive: true });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    }
    tilt(media, 8);
    tilt(gal, 6);

    var ticking = false;
    function depth() {
      ticking = false;
      var y = window.scrollY || 0;
      if (y > 800) return;
      if (copy) copy.style.transform = "translate3d(0," + (y * -0.035).toFixed(2) + "px,0)";
      if (media) media.style.zIndex = "1";
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(depth); }
    }, { passive: true });
  }

  function init() {
    init3D();
    initReveal();
    initScrollFx();
    initCounters();
    initCartBump();
    initQuickAdd();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
