/* ==========================================================================
   CALS BOUTIQUE — script.js
   Cart (saved in the browser), product rendering, filters, popups,
   checkout + custom request via prefilled email (no fake payments/success).
   Motion: GSAP + ScrollTrigger. Skipped for reduced-motion; custom cursor
   and magnetic/tilt effects only on fine pointers (mouse).
   ========================================================================== */

(() => {
  "use strict";

  /* ---------- Setup ---------- */
  const root = document.documentElement;
  root.classList.add("js");

  const SITE = window.SITE || { email: "hello@calsboutique.com", freeShippingOver: 65 };
  const PRODUCTS = (window.PRODUCTS || []).filter((p) => p && p.id);
  const TILES = window.CATEGORY_TILES || [];
  const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
  const CART_KEY = "cals-boutique-cart-v1";

  const hasGSAP = typeof window.gsap !== "undefined";
  const hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasGSAP && hasST) gsap.registerPlugin(ScrollTrigger);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const motion = hasGSAP && !reduce;

  /* ---------- Helpers ---------- */
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));
  const rand = (min, max) => min + Math.random() * (max - min);
  const esc = (value = "") =>
    String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[ch]);
  const money = (n) => "$" + (Number.isInteger(n) ? String(n) : n.toFixed(2));

  /* ---------- Cart state ---------- */
  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((i) => i && typeof i.id === "string" && Number.isInteger(i.qty) && i.qty > 0)
        .filter((i) => byId.has(i.id));
    } catch (err) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.items));
    } catch (err) {
      /* storage unavailable (private mode): cart still works for this visit */
    }
  }

  const state = { items: loadCart() };

  function cartLines() {
    return state.items
      .map((i) => ({ p: byId.get(i.id), qty: i.qty }))
      .filter((l) => l.p);
  }

  function addToCart(id) {
    if (!byId.has(id)) return;
    const item = state.items.find((i) => i.id === id);
    if (item) item.qty = Math.min(item.qty + 1, 99);
    else state.items.push({ id, qty: 1 });
    saveCart();
    renderCart();
  }

  function setQty(id, qty) {
    const item = state.items.find((i) => i.id === id);
    if (!item) return;
    if (qty <= 0) {
      removeFromCart(id);
      return;
    }
    item.qty = Math.min(qty, 99);
    saveCart();
    renderCart();
  }

  function changeQty(id, delta) {
    const item = state.items.find((i) => i.id === id);
    if (item) setQty(id, item.qty + delta);
  }

  function removeFromCart(id) {
    state.items = state.items.filter((i) => i.id !== id);
    saveCart();
    renderCart();
  }

  /* ---------- Markup builders ---------- */
  function mediaHTML(name, image, alt, kicker = "Photo coming soon") {
    return `<div class="ph" aria-hidden="true"><span class="ph-kicker">${esc(kicker)}</span><span class="ph-name">${esc(name)}</span></div><img data-photo src="${esc(image)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  }

  function cardHTML(p) {
    return `
      <article class="card" data-id="${esc(p.id)}" data-category="${esc(p.category)}">
        <div class="card-inner">
          <button class="card-media media" type="button" data-open="${esc(p.id)}" data-cursor="view" aria-label="View details for ${esc(p.name)}">
            ${mediaHTML(p.name, p.image, p.alt || p.name)}
          </button>
          <span class="tag-wrap" aria-hidden="true"><span class="tag">${money(p.price)}</span></span>
          <div class="card-body">
            <p class="card-cat">${esc(p.category)}</p>
            <h3 class="card-name">${esc(p.name)}</h3>
            <p class="card-desc">${esc(p.description)}</p>
            <div class="card-actions">
              <button class="btn btn-ghost btn-sm magnetic" type="button" data-open="${esc(p.id)}">Details</button>
              <button class="btn btn-solid btn-sm magnetic" type="button" data-add="${esc(p.id)}">Add to Cart</button>
            </div>
          </div>
        </div>
      </article>`;
  }

  function lineHTML({ p, qty }) {
    return `
      <li class="cart-line">
        <div class="cart-thumb media">${mediaHTML(p.name, p.image, p.alt || p.name, "")}</div>
        <div>
          <p class="cart-name">${esc(p.name)}</p>
          <p class="cart-cat">${esc(p.category)}</p>
          <div class="qty" role="group" aria-label="Quantity for ${esc(p.name)}">
            <button type="button" data-dec="${esc(p.id)}" aria-label="Decrease quantity">&minus;</button>
            <span aria-live="polite">${qty}</span>
            <button type="button" data-inc="${esc(p.id)}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="cart-right">
          <p class="cart-price">${money(p.price * qty)}</p>
          <button class="remove" type="button" data-remove="${esc(p.id)}">Remove</button>
        </div>
      </li>`;
  }

  /* ---------- Renderers ---------- */
  function renderTiles() {
    const host = $("#catGrid");
    if (!host) return;
    host.innerHTML = TILES.map((t) => {
      const n = PRODUCTS.filter((p) => p.category === t.category).length;
      return `
        <button class="cat-tile" type="button" data-cat-filter="${esc(t.category)}" aria-label="Shop ${esc(t.label)}">
          <span class="media">${mediaHTML(t.label, t.image, t.alt || t.label, "Collection")}</span>
          <span class="cat-shade" aria-hidden="true"></span>
          <span class="cat-label">
            <span class="cat-count">${n} ${n === 1 ? "piece" : "pieces"}</span>
            <span class="cat-name">${esc(t.label)}</span>
          </span>
        </button>`;
    }).join("");
  }

  function renderFilters() {
    const host = $("#filters");
    if (!host) return;
    const cats = [...new Set(PRODUCTS.map((p) => p.category))];
    host.innerHTML = ["All", ...cats]
      .map((c) => `<button class="chip" type="button" data-filter="${esc(c)}" aria-pressed="${c === "All"}">${esc(c)}</button>`)
      .join("");
  }

  function renderProducts() {
    const grid = $("#productGrid");
    if (!grid) return;
    grid.innerHTML = PRODUCTS.map(cardHTML).join("");
  }

  function renderCart() {
    const lines = cartLines();
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);

    $$("[data-cart-count]").forEach((el) => {
      const before = el.textContent;
      el.textContent = String(count);
      el.hidden = count === 0;
      if (motion && count > 0 && before !== String(count)) {
        gsap.fromTo(el, { scale: 0.4 }, { scale: 1, duration: 0.7, ease: "back.out(2.5)" });
      }
    });

    const cartBtn = $("#cartBtn");
    if (cartBtn) cartBtn.setAttribute("aria-label", `Open cart, ${count} ${count === 1 ? "item" : "items"}`);

    const list = $("#cartList");
    list.innerHTML = lines.map(lineHTML).join("");
    list.hidden = lines.length === 0;
    $("#cartEmpty").hidden = lines.length > 0;
    $("#cartSubtotal").textContent = money(subtotal);
    $("#checkoutBtn").disabled = lines.length === 0;
    $("#drawerCount").textContent = count ? `(${count})` : "";

    const remaining = SITE.freeShippingOver - subtotal;
    $("#shipNote").textContent =
      lines.length === 0
        ? `Free shipping on personalized orders over ${money(SITE.freeShippingOver)}.`
        : remaining > 0
          ? `You're ${money(remaining)} away from free shipping on personalized orders.`
          : "Your order qualifies for free shipping.";
  }

  /* ---------- Filters ---------- */
  function setFilter(cat) {
    const grid = $("#productGrid");
    if (!grid) return;
    $$("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === cat)));

    const shown = [];
    grid.querySelectorAll(".card").forEach((card) => {
      const show = cat === "All" || card.dataset.category === cat;
      card.hidden = !show;
      if (show) shown.push(card);
    });

    if (motion && shown.length) {
      gsap.fromTo(
        shown,
        { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, ease: "expo.out", clearProps: "opacity,transform" }
      );
    }
  }

  /* ---------- Popups ---------- */
  const detailDialog = $("#detailDialog");
  const cartDialog = $("#cartDialog");

  function showDialog(d) {
    if (typeof d.showModal === "function") {
      if (!d.open) d.showModal();
    } else {
      d.setAttribute("open", "");
    }
  }

  function openDetail(id) {
    const p = byId.get(id);
    if (!p) return;
    $("#detailMedia").innerHTML = mediaHTML(p.name, p.image, p.alt || p.name);
    $("#detailCat").textContent = p.category;
    $("#detailTitle").textContent = p.name;
    $("#detailPrice").textContent = money(p.price);
    $("#detailDesc").textContent = p.description;
    $("#detailAdd").dataset.add = p.id;
    showDialog(detailDialog);
    if (motion) {
      gsap.fromTo(detailDialog, { y: 30, opacity: 0, scale: 0.985 }, { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: "expo.out" });
    }
  }

  function openCart() {
    renderCart();
    showDialog(cartDialog);
    if (motion) {
      gsap.fromTo(cartDialog, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: "expo.out" });
      gsap.from("#cartList .cart-line", { x: 18, opacity: 0, duration: 0.7, stagger: 0.06, ease: "expo.out", delay: 0.1 });
    }
  }

  /* ---------- Email hand-off (checkout + custom requests) ---------- */
  function openMail(subject, body) {
    window.location.href =
      `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function checkout() {
    const lines = cartLines();
    if (!lines.length) return;
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    const body = [
      "Hello Cals Boutique,",
      "",
      "I would like to place this order:",
      "",
      ...lines.map(({ p, qty }) => `- ${p.name} x${qty} (${money(p.price * qty)})`),
      "",
      `Subtotal: ${money(subtotal)}`,
      "",
      "Please confirm my order, payment, and shipping details.",
      "Personalization (names, dates, lettering, colors):",
      "",
      "Thank you!"
    ].join("\n");
    openMail(`Order request: ${count} ${count === 1 ? "item" : "items"}`, body);
  }

  /* ---------- Motion feedback ---------- */
  function wiggle(el) {
    if (!motion || !el) return;
    gsap.timeline()
      .to(el, { rotation: -14, duration: 0.08, ease: "power1.out" })
      .to(el, { rotation: 12, duration: 0.1 })
      .to(el, { rotation: -8, duration: 0.1 })
      .to(el, { rotation: 5, duration: 0.09 })
      .to(el, { rotation: 0, duration: 0.12 });
  }

  const GIFT_SVG = `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><rect x="3" y="10" width="22" height="15" rx="2" fill="#C77D65"/><rect x="2" y="6.5" width="24" height="5.5" rx="1.6" fill="#F7EFE4"/><rect x="12.5" y="6.5" width="3" height="18.5" fill="#7B8B79"/><path d="M14 6.5C10 0.5 5 3.5 8 6.5M14 6.5C18 0.5 23 3.5 20 6.5" fill="none" stroke="#7B8B79" stroke-width="1.6" stroke-linecap="round"/></svg>`;

  function flyGift(from) {
    const target = $("#cartBtn");
    if (!motion || !from || !target) return;
    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const size = 28;

    const g = document.createElement("span");
    g.className = "fly-gift";
    g.setAttribute("aria-hidden", "true");
    g.innerHTML = GIFT_SVG;
    document.body.appendChild(g);

    const sx = a.left + a.width / 2 - size / 2;
    const sy = a.top + a.height / 2 - size / 2;
    const tx = b.left + b.width / 2 - size / 2;
    const ty = b.top + b.height / 2 - size / 2;
    const mx = sx + (tx - sx) * 0.45;
    const my = Math.min(sy, ty) - 150;

    gsap.set(g, { x: sx, y: sy, scale: 0.6, opacity: 1, rotation: -8 });
    gsap.timeline({ onComplete: () => { g.remove(); wiggle(target); } })
      .to(g, { x: mx, y: my, scale: 1.05, rotation: 10, duration: 0.5, ease: "power2.out" })
      .to(g, { x: tx, y: ty, scale: 0.35, rotation: 0, duration: 0.6, ease: "power2.in" })
      .to(g, { opacity: 0, duration: 0.12 }, "-=0.12");
  }

  /* ---------- Header, menu, nav ---------- */
  function initHeader() {
    const bar = $(".announce");
    const setBar = () => {
      if (bar) root.style.setProperty("--bar-h", bar.offsetHeight + "px");
    };
    setBar();
    window.addEventListener("resize", setBar, { passive: true });

    let ticking = false;
    const update = () => {
      root.classList.toggle("is-scrolled", window.scrollY > 40);
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  function initMenu() {
    const btn = $("#menuBtn");
    const menu = $("#mobileMenu");
    if (!btn || !menu) return;

    const setOpen = (open) => {
      root.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.setAttribute("aria-hidden", String(!open));
    };

    btn.addEventListener("click", () => setOpen(!root.classList.contains("menu-open")));
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
    window.matchMedia("(min-width: 981px)").addEventListener("change", (e) => {
      if (e.matches) setOpen(false);
    });
    setOpen(false);
  }

  function initNavSpy() {
    if (!("IntersectionObserver" in window)) return;
    const links = $$(".nav a");
    const sections = links
      .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
      .filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => io.observe(s));
  }

  /* ---------- Cinematic motion (GSAP) ---------- */
  function spawnDust() {
    const host = $(".dust");
    if (!host) return;
    const count = window.innerWidth < 700 ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      const size = rand(1.5, 3.4);
      s.style.width = size + "px";
      s.style.height = size + "px";
      s.style.left = rand(0, 100) + "%";
      s.style.top = rand(30, 100) + "%";
      host.appendChild(s);
      gsap.fromTo(
        s,
        { opacity: 0, x: 0, y: 0 },
        {
          opacity: rand(0.25, 0.6),
          x: rand(-40, 40),
          y: -rand(50, 150),
          duration: rand(8, 15),
          delay: rand(0, 6),
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true
        }
      );
    }
  }

  function initMotion() {
    /* Hero: slow settling zoom, headline rising line by line, floating dust */
    if ($(".hero")) {
      gsap.fromTo(".hero-media", { scale: 1.14 }, { scale: 1, duration: 9, ease: "power2.out" });
      gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.2 })
        .from(".hero .eyebrow", { y: 18, opacity: 0, duration: 1.2 }, 0)
        .from(".hero-title .line-in", { yPercent: 110, duration: 1.7, stagger: 0.18 }, 0.25)
        .from(".hero-lede, .hero-ctas, .hero-points", { y: 26, opacity: 0, duration: 1.4, stagger: 0.14 }, 1);
      spawnDust();
    }

    /* Gentle reveals */
    gsap.utils.toArray("[data-reveal]").forEach((el) => {
      gsap.from(el, {
        y: 40,
        opacity: 0,
        duration: 1.4,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true }
      });
    });

    gsap.utils.toArray("[data-reveal-stagger]").forEach((group) => {
      gsap.from(group.children, {
        y: 36,
        opacity: 0,
        duration: 1.3,
        stagger: 0.12,
        ease: "expo.out",
        scrollTrigger: { trigger: group, start: "top 86%", once: true }
      });
    });

    /* Curtain reveals: a panel lifts away to show each photo */
    gsap.utils.toArray("[data-curtain]").forEach((el) => {
      const panel = el.querySelector(".curtain-panel");
      if (!panel) return;
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top 80%", once: true } })
        .to(panel, { yPercent: -101, duration: 1.8, ease: "expo.inOut" });
    });

    /* Parallax photos */
    gsap.utils.toArray("[data-parallax]").forEach((img) => {
      gsap.fromTo(
        img,
        { yPercent: -5 },
        {
          yPercent: 5,
          ease: "none",
          scrollTrigger: {
            trigger: img.parentElement,
            start: "top bottom",
            end: "bottom top",
            scrub: true
          }
        }
      );
    });

    /* Thread that stitches itself down the order steps */
    const steps = $(".steps");
    if (steps) {
      gsap.fromTo(
        ".thread-fill",
        { clipPath: "inset(0% 0% 100% 0%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          ease: "none",
          scrollTrigger: { trigger: steps, start: "top 92%", end: "bottom 80%", scrub: true }
        }
      );
      gsap.utils.toArray(".step").forEach((step) => {
        ScrollTrigger.create({
          trigger: step,
          start: "top 66%",
          onEnter: () => step.classList.add("is-on"),
          onLeaveBack: () => step.classList.remove("is-on")
        });
      });
    }
  }

  /* Fine-pointer only: ribbon-bow cursor, magnetic buttons, card tilt */
  function initCursor() {
    const cursor = $("#cursor");
    if (!cursor) return;
    const bow = cursor.querySelector(".cursor-bow");
    const view = cursor.querySelector(".cursor-view");
    root.classList.add("has-cursor");
    gsap.set(view, { scale: 0.4, opacity: 0 });

    const xTo = gsap.quickTo(cursor, "x", { duration: 0.42, ease: "power3" });
    const yTo = gsap.quickTo(cursor, "y", { duration: 0.42, ease: "power3" });
    const tiltTo = gsap.quickTo(bow, "rotation", { duration: 0.6, ease: "power3.out" });
    let lastX = null;
    let viewOn = false;

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        cursor.classList.add("is-on");
        xTo(e.clientX);
        yTo(e.clientY);
        if (lastX !== null) tiltTo(gsap.utils.clamp(-24, 24, (e.clientX - lastX) * 1.5));
        lastX = e.clientX;
      },
      { passive: true }
    );

    document.addEventListener("pointerover", (e) => {
      const hit = false;
      if (hit === viewOn) return;
      viewOn = hit;
      cursor.classList.toggle("is-view", hit);
      gsap.to(bow, { scale: hit ? 0.2 : 1, opacity: hit ? 0 : 1, duration: 0.45, ease: "power3.out" });
      gsap.to(view, { scale: hit ? 1 : 0.4, opacity: hit ? 1 : 0, duration: 0.6, ease: "expo.out" });
    });

    document.addEventListener("mouseout", (e) => {
      if (!e.relatedTarget) cursor.classList.remove("is-on");
    });
  }

  function initMagnetic() {
    $$(".magnetic").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.7, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.7, ease: "power3.out" });
      el.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.2);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
      });
      el.addEventListener("pointerleave", () => {
        xTo(0);
        yTo(0);
      });
    });
  }

  function initTilt() {
    const grid = $("#productGrid");
    if (!grid) return;
    let current = null;

    const reset = (card) => {
      if (!card) return;
      gsap.to(card.querySelector(".card-inner"), {
        rotationX: 0,
        rotationY: 0,
        duration: 0.9,
        ease: "power3.out",
        overwrite: "auto"
      });
    };

    grid.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest(".card");
      if (card !== current) {
        reset(current);
        current = card;
      }
      if (!card) return;
      const inner = card.querySelector(".card-inner");
      const r = inner.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(inner, {
        rotationY: px * 8,
        rotationX: -py * 7,
        transformPerspective: 900,
        duration: 0.9,
        ease: "power3.out",
        overwrite: "auto"
      });
    });

    grid.addEventListener("pointerleave", () => {
      reset(current);
      current = null;
    });
  }

  /* ---------- Photos: hide broken images so the placeholder shows ---------- */
  function initPhotoFallbacks() {
    document.addEventListener(
      "error",
      (e) => {
        const t = e.target;
        if (t && t.tagName === "IMG" && t.hasAttribute("data-photo")) t.style.display = "none";
      },
      true
    );
    $$("img[data-photo]").forEach((img) => {
      if (img.loading !== "lazy" && img.complete && img.naturalWidth === 0) img.style.display = "none";
    });
  }

  /* ---------- Event wiring ---------- */
  function bindEvents() {
    document.addEventListener("click", (e) => {
      const t = e.target;

      const add = t.closest("[data-add]");
      if (add) {
        const fromDialog = !!add.closest("dialog");
        addToCart(add.dataset.add);
        if (fromDialog) wiggle($("#cartBtn"));
        else flyGift(add);
        return;
      }

      const open = t.closest("[data-open]");
      if (open) {
        openDetail(open.dataset.open);
        return;
      }

      const chip = t.closest("[data-filter]");
      if (chip) {
        setFilter(chip.dataset.filter);
        return;
      }

      const catBtn = t.closest("[data-cat-filter]");
      if (catBtn) {
        setFilter(catBtn.dataset.catFilter);
        const shop = $("#shop");
        if (shop) shop.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        return;
      }

      if (t.closest("[data-cart-open]")) {
        openCart();
        return;
      }

      const closer = t.closest("[data-close-dialog]");
      if (closer) {
        const d = closer.closest("dialog");
        if (d) d.close();
        return;
      }

      const inc = t.closest("[data-inc]");
      if (inc) {
        changeQty(inc.dataset.inc, 1);
        return;
      }

      const dec = t.closest("[data-dec]");
      if (dec) {
        changeQty(dec.dataset.dec, -1);
        return;
      }

      const rm = t.closest("[data-remove]");
      if (rm) {
        removeFromCart(rm.dataset.remove);
        return;
      }

      if (t.closest("#checkoutBtn")) checkout();
    });

    /* Click on the backdrop closes popups */
    [detailDialog, cartDialog].forEach((d) => {
      if (!d) return;
      d.addEventListener("click", (e) => {
        if (e.target === d) d.close();
      });
    });

    /* Custom request form: opens a prefilled email, shows no fake success */
    const form = $("#customForm");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        const type = String(fd.get("type") || "Custom piece").trim();
        const qty = String(fd.get("quantity") || "1").trim();
        const text = String(fd.get("personalization") || "").trim();
        const colors = String(fd.get("colors") || "").trim();
        const email = String(fd.get("email") || "").trim();
        const body = [
          "Hello Cals Boutique,",
          "",
          "I would like to request a custom order.",
          "",
          `Product: ${type}`,
          `Quantity: ${qty}`,
          `Personalization text: ${text || "To discuss"}`,
          `Colors: ${colors || "To discuss"}`,
          `My email: ${email}`,
          "",
          "Thank you!"
        ].join("\n");
        openMail(`Custom order request: ${type}`, body);
      });
    }
  }

  /* ---------- Boot ---------- */
  function init() {
    renderTiles();
    renderFilters();
    renderProducts();
    renderCart();
    initPhotoFallbacks();
    initHeader();
    initMenu();
    initNavSpy();
    bindEvents();

    if (motion) {
      initMotion();
      if (canHover) {
        initCursor();
        initMagnetic();
        initTilt();
      }
    }

    if (hasST) window.addEventListener("load", () => ScrollTrigger.refresh());
  }

  init();
})();

// Custom order section appears without waiting
if (window.gsap) document.querySelectorAll("#customForm, .section.custom [data-reveal]").forEach((el) => gsap.getTweensOf(el).forEach((t) => t.timeScale(2.5)));
