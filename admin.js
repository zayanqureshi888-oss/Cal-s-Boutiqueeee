const $ = id => document.getElementById(id), say = t => $("msg").textContent = t;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
if (!CMS.url) { say("Setup needed: add your Supabase URL and anon key to config.js (see README)."); throw 0; }
const db = supabase.createClient(CMS.url, CMS.key);
let d, dirty = false;
const changed = () => { dirty = true; say("Unsaved changes"); };
onbeforeunload = e => { if (dirty) e.preventDefault(); };
function field(label, value, set, long) { const i = el(long ? "textarea" : "input", { value: value ?? "" }); i.oninput = () => { set(i.value); changed(); }; return el("label", {}, label, i); }
async function shrink(f) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw Error("Use a JPG, PNG or WebP photo.");
  if (f.size > 25e6) throw Error("That photo is over 25 MB.");
  const b = await createImageBitmap(f), r = Math.min(1, 2200 / Math.max(b.width, b.height)), c = el("canvas", { width: b.width * r, height: b.height * r });
  c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, "image/webp", .86));
}
async function upload(file) {
  const blob = await shrink(file), name = crypto.randomUUID() + "." + blob.type.split("/")[1];
  const { data: { session } } = await db.auth.getSession();
  await new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open("POST", `${CMS.url}/storage/v1/object/photos/${name}`);
    x.setRequestHeader("Authorization", "Bearer " + session.access_token); x.setRequestHeader("apikey", CMS.key); x.setRequestHeader("Content-Type", blob.type);
    x.upload.onprogress = e => say(`Uploading ${file.name}: ${Math.round(e.loaded / e.total * 100)}%`);
    x.onload = () => x.status < 300 ? ok() : no(Error("Upload failed: " + x.responseText)); x.onerror = () => no(Error("Upload failed. Check your internet and try again.")); x.send(blob); });
  return db.storage.from("photos").getPublicUrl(name).data.publicUrl;
}
function picker(label, multiple, done) {
  const i = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp", multiple });
  i.onchange = async () => { try { for (const f of i.files) { done(await upload(f)); changed(); } say("Photo uploaded. Save or publish to keep it."); } catch (e) { say(e.message); } };
  return el("label", {}, label, i);
}
function list(title, key, fields) {
  const box = el("details", {}, el("summary", {}, title));
  const draw = () => { box.replaceChildren(box.firstChild);
    d[key].forEach((item, n) => { const card = el("div", { className: "card" });
      fields.forEach(f => { if (f === "image") { if (item.image) card.append(el("img", { src: item.image, alt: "" })); card.append(picker("Change Photo", false, u => { item.image = u; draw(); })); }
        else card.append(field(f, item[f], v => item[f] = f === "price" ? Math.max(0, +v || 0) : v, /desc|quote|answer/.test(f))); });
      [["↑ Move up", -1], ["↓ Move down", 1], ["Delete", 0]].forEach(([t, m]) => card.append(el("button", { textContent: t, onclick: () => { if (!m) { if (!confirm("Delete this item?")) return; d[key].splice(n, 1); } else if (d[key][n + m]) [d[key][n], d[key][n + m]] = [d[key][n + m], item]; changed(); draw(); box.open = true; } }), " "));
      box.append(card); });
    if (key === "gallery") box.append(picker("Upload New Photos", true, u => { d.gallery.push({ image: u, alt: "" }); draw(); }));
    else box.append(el("button", { textContent: "Add new", onclick: () => { d[key].push(key === "products" ? { id: crypto.randomUUID(), name: "", price: 0, category: "", description: "", image: "" } : {}); changed(); draw(); } })); };
  draw(); return box;
}
async function start() {
  const { data: ok } = await db.rpc("is_admin");
  if (!ok) { await db.auth.signOut(); return say("This account does not have permission to edit."); }
  const { data: row, error } = await db.from("site").select("data").eq("id", "draft").maybeSingle();
  if (error) return say("Could not load: " + error.message);
  d = { text: {}, links: {}, images: {}, products: structuredClone(PRODUCTS), gallery: [], testimonials: [], faqs: [], socials: [], email: SITE.email, ...row?.data };
  const page = new DOMParser().parseFromString(await (await fetch("index.html")).text(), "text/html");
  const texts = new Set(), w = page.createTreeWalker(page.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (n.nodeValue.trim().length > 1 && !n.parentElement.closest("script,style,svg")) texts.add(n.nodeValue.trim());
  const text = el("details", {}, el("summary", {}, "Edit Text"), ...[...texts].map(k => field(k.slice(0, 60), d.text[k] ?? k, v => d.text[k] = v, k.length > 60)));
  const links = el("details", {}, el("summary", {}, "Buttons and links"), ...[...page.querySelectorAll("a[href]")].map(a => [a.getAttribute("href"), a.textContent.trim()]).filter((v, i, all) => all.findIndex(x => x[0] === v[0]) === i).map(([h, t]) => field(t || h, d.links[h] ?? h, v => d.links[h] = v)));
  const photos = el("details", {}, el("summary", {}, "Main photos"));
  page.querySelectorAll("img[data-photo]").forEach(img => { const k = img.getAttribute("src"), v = d.images[k] ??= {}, see = el("img", { src: v.url || k, alt: "" });
    photos.append(el("div", { className: "card" }, see, picker("Change Photo", false, u => { v.url = u; see.src = u; }), field("Photo description (alt text)", v.alt || img.alt, x => v.alt = x))); });
  $("app").replaceChildren(el("p", {}, `Overview: ${d.products.length} products, ${d.gallery.length} gallery photos. Edit below, preview, then publish.`), field("Order email address", d.email, v => d.email = v), text, photos,
    list("Products and prices", "products", ["image", "name", "price", "category", "description", "alt"]), list("Gallery", "gallery", ["image", "alt"]), list("Customer reviews", "testimonials", ["quote", "name"]), list("FAQs", "faqs", ["question", "answer"]), list("Social media", "socials", ["label", "link"]), links);
  $("login").hidden = true; $("bar").hidden = false; say("");
}
async function save(id) { const { error } = await db.from("site").upsert({ id, data: d, updated_at: new Date().toISOString() }); if (error) { say("Not saved: " + error.message); return false; } return true; }
$("lf").onsubmit = async e => { e.preventDefault(); say("Logging in…"); const { error } = await db.auth.signInWithPassword({ email: $("em").value, password: $("pw").value }); error ? say(error.message) : start(); };
$("save").onclick = async () => { say("Saving…"); if (await save("draft")) { dirty = false; say("Draft saved."); } };
$("prev").onclick = async () => { const tab = open("", "_blank"); if (await save("draft")) { dirty = false; say("Draft saved."); tab.location = "index.html?preview=1"; } else tab.close(); };
$("pub").onclick = async () => { if (!confirm("Publish to the live website?")) return; say("Publishing…"); if (await save("draft") && await save("published")) { dirty = false; say("Published. Refresh your website to see it."); } };
$("out").onclick = async () => { await db.auth.signOut(); location.reload(); };
db.auth.getSession().then(({ data }) => data.session && start());
