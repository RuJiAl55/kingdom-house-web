// Pedido a domicilio: carrito en el navegador, resumen y envío por WhatsApp
(async () => {
  await window.MENU_READY;
  const M = window.MENU, KEY = "kh_pedido2";
  const money = n => "$" + n.toFixed(2).replace(".", ",");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const find = id => M.items.find(i => i.id === id);
  const key = (id, o) => o ? id + "|" + o : id;
  const parse = k => { const [id, o] = k.split("|"); return { it: find(id), opt: o || "" }; };
  const unit = (it, o) => { const op = (it.opts || []).find(x => x.l === o); return op && op.p != null ? op.p : it.price; };
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { cart = {}; }
  Object.keys(cart).forEach(k => { if (!parse(k).it) delete cart[k]; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch {} };

  const priceTxt = it => it.price != null ? money(it.price) : (it.opts && it.opts.some(o => o.p != null) ? "desde " + money(Math.min(...it.opts.filter(o => o.p != null).map(o => o.p))) : "");
  const list = $("#items");
  list.innerHTML = M.cats.map(c => `<div data-cat="${c.id}" style="grid-column:1/-1"><h2 style="font-size:2rem;margin:26px 0 4px">${c.name}</h2>${c.note ? `<p class="note" style="margin:0">${c.note}</p>` : ""}</div>` +
    M.items.filter(i => i.cat === c.id).map(i => `<article class="item" data-cat="${c.id}" data-id="${i.id}">${i.img ? `<img src="${i.img}" alt="${i.name}" loading="lazy">` : `<div class="ph"></div>`}<div><h3>${i.name}${i.available === false ? ' <span class="tag sold">Agotado</span>' : ""}</h3>${i.desc ? `<p>${i.desc}</p>` : ""}${i.opts ? `<select aria-label="Opción de ${i.name}">${i.opts.map(o => `<option value="${o.l}">${o.l}${o.p != null ? " — " + money(o.p) : ""}</option>`).join("")}</select>` : ""}<div class="row"><span class="price">${priceTxt(i)}</span>${i.available === false ? "" : `<button class="add" data-add aria-label="Agregar ${i.name} al pedido">+</button>`}</div></div></article>`).join("")).join("");

  function totals() {
    let sub = 0, n = 0;
    Object.entries(cart).forEach(([k, q]) => { const { it, opt } = parse(k); n += q; sub += unit(it, opt) * q; });
    return { sub, n };
  }
  function render() {
    const ks = Object.keys(cart), t = totals();
    $("#lines").innerHTML = ks.length ? ks.map(k => { const { it, opt } = parse(k), q = cart[k]; return `<div class="line"><span>${it.name}${opt ? ` <small>(${opt})</small>` : ""}<br><span class="qty" data-k="${k}"><button data-d="-1" aria-label="Quitar uno">−</button><b>${q}</b><button data-d="1" aria-label="Agregar uno">+</button></span></span><span>${money(unit(it, opt) * q)}</span></div>`; }).join("") : `<p class="empty">Aún no ha agregado platos. Toque + en cualquier plato.</p>`;
    $("#sub").textContent = money(t.sub);
    $("#cartbar-n").textContent = t.n;
    $("#cartbar-t").textContent = money(t.sub);
    $("#cartbar").hidden = !t.n;
    $("#send").disabled = !t.n;
    save();
  }
  function bump(k, d) {
    cart[k] = Math.max(0, (cart[k] || 0) + d); if (!cart[k]) delete cart[k];
    if (d > 0 && window.track) track("pedido_agregar", { item: k.split("|")[0] });
    render();
  }
  list.addEventListener("click", e => {
    const b = e.target.closest("[data-add]"); if (!b) return;
    const el = b.closest(".item"), sel = $("select", el);
    bump(key(el.dataset.id, sel ? sel.value : ""), 1);
    b.textContent = "✓"; setTimeout(() => b.textContent = "+", 700);
  });
  $("#lines").addEventListener("click", e => { const b = e.target.closest("button[data-d]"); if (b) bump(b.closest(".qty").dataset.k, +b.dataset.d); });
  $("#clear").addEventListener("click", () => { cart = {}; render(); });

  $$("#shopchips button").forEach(b => b.addEventListener("click", () => {
    $$("#shopchips button").forEach(x => x.classList.toggle("on", x === b));
    $$("#items [data-cat]").forEach(el => el.hidden = b.dataset.f !== "todo" && el.dataset.cat !== b.dataset.f);
  }));

  const mode = () => ($("input[name=modo]:checked") || {}).value;
  $$("input[name=modo]").forEach(r => r.addEventListener("change", () => { $("#dir").hidden = mode() !== "A domicilio"; $("#dir input").required = mode() === "A domicilio"; }));

  function message(f) {
    const g = n => (f.elements[n]?.value || "").trim(), t = totals();
    const lines = Object.entries(cart).map(([k, q]) => { const { it, opt } = parse(k); return `• ${q} × ${it.name}${opt ? " (" + opt + ")" : ""} — ${money(unit(it, opt) * q)}`; });
    let m = `Buenas tardes. Quisiera hacer un pedido en Kingdom House:\n\n${lines.join("\n")}\n\nSubtotal: ${money(t.sub)}\nModalidad: ${mode()}`;
    if (mode() === "A domicilio") m += `\nDirección: ${g("direccion")}${g("referencia") ? " (" + g("referencia") + ")" : ""}\n(Costo de envío por confirmar)`;
    m += `\nNombre: ${g("nombre")}\nTeléfono: ${g("telefono")}`;
    if (g("pago")) m += `\nForma de pago: ${g("pago")}`;
    if (g("notas")) m += `\nNotas: ${g("notas")}`;
    return m + "\n\nGracias.";
  }
  const f = $("#checkout");
  f.addEventListener("submit", e => {
    e.preventDefault();
    if (!totals().n || !f.reportValidity()) return;
    const msg = message(f);
    if (window.track) track("wa_pedido", { items: totals().n });
    const w = window.open(`https://wa.me/${KH.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    const fb = $(".fallback", f); $("textarea", fb).value = msg;
    setTimeout(() => fb.classList.add("show"), w ? 1800 : 0);
  });
  $(".copy", f).addEventListener("click", async ev => { const ta = $(".fallback textarea", f); try { await navigator.clipboard.writeText(ta.value); ev.target.textContent = "Mensaje copiado"; } catch { ta.select(); } });

  const add = new URLSearchParams(location.search).get("add");
  if (add && find(add) && find(add).available !== false) { const it = find(add); const k = key(add, it.opts ? it.opts[0].l : ""); if (!cart[k]) cart[k] = 1; }
  render();
})();
