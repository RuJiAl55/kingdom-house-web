// Dibuja la carta con los datos vigentes (Supabase) y mantiene filtros y botones de pedido.
(async () => {
  await window.MENU_READY;
  const M = window.MENU, root = document.getElementById("menu-root"), chips = document.getElementById("chips");
  if (!M || !M.live || !root) return;
  const money = n => "$" + n.toFixed(2).replace(".", ",");
  const price = i => i.price != null ? money(i.price) : (i.opts && i.opts.some(o => o.p != null) ? "desde " + money(Math.min(...i.opts.filter(o => o.p != null).map(o => o.p))) : "");
  const img = i => i.img ? (/^https?:/.test(i.img) ? i.img : i.img) : null;
  const esc = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const crown = '<svg viewBox="0 0 40 30"><path d="M2 8l9 8 9-14 9 14 9-8-4 20H6z"/></svg>';
  const card = (c, i) => `<article class="dish in" data-cat="${c.id}">${img(i) ? `<img src="${esc(img(i))}" alt="${esc(i.name)}" loading="lazy">` : `<div class="noimg">${crown}</div>`}<div class="b"><h3>${esc(i.name)}</h3><p>${esc(i.desc)}</p><div class="price">${price(i)}${c.iva ? ' <small style="font-size:.7rem;color:var(--mute)">inc. IVA</small>' : ""}</div>${i.available === false ? '<span class="tag sold">Agotado</span>' : `<a class="btn ghost" href="pedido.html?add=${i.id}">Pedir a domicilio</a>`}<a class="btn ghost wa" href="#" data-wa="Buenas tardes. Quisiera reservar una mesa en Kingdom House para probar: ${esc(i.name)}.">Reservar para probarlo</a></div></article>`;
  const row = i => `<div class="prow"><span>${esc(i.name)}${i.available === false ? ' <span class="tag sold">Agotado</span>' : ""}<em>${esc(i.desc)}</em></span><b>${i.opts && i.opts.some(o => o.p != null) ? i.opts.map(o => o.l + " " + money(o.p)).join(" / ") : price(i)}</b>${i.available === false ? "" : `<a href="pedido.html?add=${i.id}" aria-label="Pedir ${esc(i.name)}">+</a>`}</div>`;
  root.innerHTML = M.cats.map(c => { const its = M.items.filter(i => i.cat === c.id); if (!its.length) return ""; return `<div data-cat="${c.id}"><h2 id="${c.id}" style="margin:56px 0 12px">${esc(c.name)}</h2>${c.note ? `<p class="lead" style="margin:-8px 0 22px">${esc(c.note)}</p>` : ""}${c.style === "list" ? `<div class="plist">${its.map(row).join("")}</div>` : `<div class="grid g4">${its.map(i => card(c, i)).join("")}</div>`}</div>`; }).join("");
  chips.innerHTML = `<button class="on" data-f="todo">Todo</button>` + M.cats.filter(c => M.items.some(i => i.cat === c.id)).map(c => `<button data-f="${c.id}">${esc(c.name)}</button>`).join("") + `<button data-f="bar">Bar y cervecería</button>`;
  chips.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    chips.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    document.querySelectorAll("[data-cat]").forEach(c => c.hidden = b.dataset.f !== "todo" && c.dataset.cat !== b.dataset.f);
  }));
  document.querySelectorAll("a[data-wa]").forEach(a => { a.href = `https://wa.me/${KH.whatsapp}?text=${encodeURIComponent(a.dataset.wa)}`; a.target = "_blank"; a.rel = "noopener"; });
})();
