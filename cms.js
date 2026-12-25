(async () => {
  const C = window.CMS || {};
  try {
    if (C.url && window.supabase) {
      const db = supabase.createClient(C.url, C.key);
      const id = location.search.includes("preview") ? "draft" : "published";
      const { data } = await db.from("site").select("data").eq("id", id).maybeSingle();
      if (data) apply(data.data);
    }
  } catch (e) { console.error("Content could not load", e); }
  const s = document.createElement("script"); s.src = "script.js"; document.body.append(s);
  function apply(d) {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const k = n.nodeValue.trim(); if (d.text && k in d.text && !n.parentElement.closest("script,style")) n.nodeValue = n.nodeValue.replace(k, () => d.text[k]); }
    document.querySelectorAll("a[href]").forEach(a => { const v = d.links?.[a.getAttribute("href")]; if (v && /^(https?:|mailto:|tel:|#)/i.test(v)) a.setAttribute("href", v); });
    document.querySelectorAll("img[data-photo]").forEach(i => { const v = d.images?.[i.getAttribute("src")]; if (v) { if (v.url) i.src = v.url; if (v.alt) i.alt = v.alt; } });
    if (d.email) window.SITE.email = d.email;
    if (d.products) { window.PRODUCTS = d.products; window.CATEGORY_TILES.forEach(t => { const p = d.products.find(p => p.category === t.category); if (p) t.image = p.image; }); }
    const esc = s => String(s || "").replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
    const add = (title, list, f) => { if (!list?.length) return; const s = document.createElement("section"); s.className = "section"; s.innerHTML = `<div class="wrap"><h2 class="h2">${title}</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px">${list.map(f).join("")}</div></div>`; document.querySelector(".site-footer").before(s); };
    add("Gallery", d.gallery?.filter(g => g.image), g => `<img src="${esc(g.image)}" alt="${esc(g.alt)}" loading="lazy" style="width:100%;aspect-ratio:4/5;object-fit:cover">`);
    add("Kind words", d.testimonials, t => `<blockquote style="margin:0"><p>${esc(t.quote)}</p><strong>${esc(t.name)}</strong></blockquote>`);
    add("Questions", d.faqs, f => `<details><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`);
    add("Follow us", d.socials, s => /^https:/i.test(s.link) ? `<a href="${esc(s.link)}" rel="noopener">${esc(s.label)}</a>` : "");
  }
})();
