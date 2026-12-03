// Panel de Kingdom House. Los permisos se aplican en el servidor (RLS de Supabase); esta pantalla solo los refleja.
const sb = supabase.createClient(SB.url, SB.key);
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const money = n => n == null ? "" : String(n);
let me = null, role = null, cats = [], items = [];

function toast(msg, bad) { const t = $("#toast"); t.textContent = msg; t.className = "toast show" + (bad ? " bad" : ""); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = "toast", 3200); }
async function log(action, target, detail) { await sb.from("audit").insert({ user_id: me.id, action, target, detail: detail || null }); }

// ---------- sesión
$("#login").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $("#email").value.trim(), password: $("#pass").value });
  if (error) return toast("Correo o contraseña incorrectos.", true);
  start();
});
$("#recover").addEventListener("click", async () => {
  const email = $("#email").value.trim();
  if (!email) return toast("Escriba su correo para recuperar el acceso.", true);
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href });
  toast(error ? "No se pudo enviar el correo." : "Le enviamos un enlace para restablecer su contraseña.", !!error);
});
$("#logout").addEventListener("click", async () => { await sb.auth.signOut(); location.reload(); });

async function start() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return show("login");
  me = user;
  const { data: a } = await sb.from("admins").select("role").eq("user_id", user.id).maybeSingle();
  if (!a) { await sb.auth.signOut(); show("login"); return toast("Su cuenta aún no tiene permisos. Pida al administrador que la active.", true); }
  role = a.role;
  $("#who").textContent = `${user.email} · ${role === "admin" ? "Administrador" : "Editor"}`;
  $$(".admin-only").forEach(e => e.hidden = role !== "admin");
  show("app"); loadMenu(); loadSettings();
}
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function show(id) { $("#login-box").hidden = id !== "login"; $("#app").hidden = id !== "app"; }
$$(".tab").forEach(t => t.addEventListener("click", () => {
  $$(".tab").forEach(x => x.classList.toggle("on", x === t));
  $$(".pane").forEach(p => p.hidden = p.id !== t.dataset.p);
  if (t.dataset.p === "p-hist") loadHist();
  if (t.dataset.p === "p-users") loadUsers();
}));

// ---------- carta
async function loadMenu() {
  const [c, i] = await Promise.all([sb.from("categories").select("*").order("sort"), sb.from("menu_items").select("*").order("sort")]);
  if (c.error || i.error) return toast("No se pudo cargar la carta.", true);
  cats = c.data; items = i.data;
  $("#seed").hidden = items.length > 0;
  renderMenu();
}
function renderMenu() {
  const q = $("#q").value.toLowerCase();
  $("#list").innerHTML = cats.map(c => {
    const its = items.filter(i => i.cat === c.id && (!q || i.name.toLowerCase().includes(q)));
    if (!its.length && q) return "";
    return `<section class="acat"><h3>${esc(c.name)} <button class="mini" data-newitem="${c.id}">+ Nuevo plato</button></h3>${its.map(rowHtml).join("") || '<p class="note">Sin platos.</p>'}</section>`;
  }).join("");
}
function rowHtml(i) {
  const opts = (i.opts || []).map(o => o.p != null ? `${o.l} | ${o.p}` : o.l).join("\n");
  return `<div class="arow ${i.hidden ? "dim" : ""}" data-id="${esc(i.id)}">
    <input class="f-name" value="${esc(i.name)}" aria-label="Nombre">
    <label class="pr">$<input class="f-price" inputmode="decimal" value="${money(i.price)}" placeholder="—" aria-label="Precio"></label>
    <label class="sw"><input type="checkbox" class="f-sold" ${i.available ? "" : "checked"}> Agotado</label>
    <label class="sw"><input type="checkbox" class="f-hide" ${i.hidden ? "checked" : ""}> Oculto</label>
    <button class="mini save">Guardar</button>
    <details><summary>Más</summary>
      <label>Descripción</label><textarea class="f-desc" rows="3">${esc(i.descr)}</textarea>
      <label>Opciones (una por línea: nombre | precio opcional)</label><textarea class="f-opts" rows="3">${esc(opts)}</textarea>
      <label>Foto</label><div class="ph-row">${i.img ? `<img src="${esc(i.img)}" alt="">` : ""}<input type="file" class="f-file" accept="image/jpeg,image/png,image/webp"></div>
      <label>Categoría</label><select class="f-cat">${cats.map(c => `<option value="${c.id}" ${c.id === i.cat ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
    </details></div>`;
}
$("#q").addEventListener("input", renderMenu);
function parseOpts(txt) {
  return txt.split("\n").map(l => l.trim()).filter(Boolean).map(l => { const [a, b] = l.split("|").map(x => x.trim()); const o = { l: a }; if (b) { const p = parseFloat(b.replace(",", ".")); if (!isNaN(p)) o.p = p; } return o; });
}
$("#list").addEventListener("click", async e => {
  const nb = e.target.closest("[data-newitem]");
  if (nb) {
    const name = prompt("Nombre del nuevo plato:"); if (!name) return;
    const id = name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36).slice(-4);
    const row = { id, cat: nb.dataset.newitem, name, descr: "", price: null, available: true, hidden: true, sort: 999, updated_by: me.id };
    const { error } = await sb.from("menu_items").insert(row);
    if (error) return toast("No se pudo crear el plato.", true);
    await log("crear plato", id); toast("Plato creado como oculto. Complete los datos y quite 'Oculto' para publicarlo."); return loadMenu();
  }
  const b = e.target.closest(".save"); if (!b) return;
  const r = b.closest(".arow"), id = r.dataset.id, old = items.find(i => i.id === id);
  const priceTxt = $(".f-price", r).value.trim().replace(",", ".");
  const price = priceTxt === "" ? null : parseFloat(priceTxt);
  if (priceTxt !== "" && (isNaN(price) || price < 0)) return toast("El precio no es válido.", true);
  const name = $(".f-name", r).value.trim(); if (!name) return toast("El nombre no puede estar vacío.", true);
  const patch = { name, price, available: !$(".f-sold", r).checked, hidden: $(".f-hide", r).checked, descr: $(".f-desc", r).value.trim(), opts: (() => { const o = parseOpts($(".f-opts", r).value); return o.length ? o : null; })(), cat: $(".f-cat", r).value, updated_at: new Date().toISOString(), updated_by: me.id };
  const file = $(".f-file", r).files[0];
  if (file) {
    if (file.size > 5 * 1024 * 1024) return toast("La foto supera 5 MB.", true);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast("Use una foto JPG, PNG o WebP.", true);
    const path = `platos/${id}-${Date.now()}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
    const up = await sb.storage.from("media").upload(path, file, { contentType: file.type });
    if (up.error) return toast("No se pudo subir la foto.", true);
    patch.img = sb.storage.from("media").getPublicUrl(path).data.publicUrl;
  }
  b.disabled = true;
  const { error } = await sb.from("menu_items").update(patch).eq("id", id);
  b.disabled = false;
  if (error) return toast("No se pudo guardar. ¿Su sesión sigue activa?", true);
  const diff = {}; ["name", "price", "available", "hidden"].forEach(k => { if (old[k] !== patch[k]) diff[k] = [old[k], patch[k]]; });
  await log("editar plato", id, diff); toast("Guardado. Ya aparece en la web."); loadMenu();
});
$("#seed").addEventListener("click", async () => {
  if (!confirm("Esto carga la carta inicial completa. ¿Continuar?")) return;
  const M = window.MENU;
  const c = await sb.from("categories").upsert(M.cats.map((c, n) => ({ id: c.id, name: c.name, note: c.note || "", sort: n })));
  if (c.error) return toast("No se pudo cargar las categorías.", true);
  const rows = M.items.map((i, n) => ({ id: i.id, cat: i.cat, name: i.name, descr: i.desc || "", price: i.price, img: i.img, opts: i.opts, available: true, hidden: false, sort: n, updated_by: me.id }));
  const r = await sb.from("menu_items").upsert(rows);
  if (r.error) return toast("No se pudo cargar los platos.", true);
  await log("cargar carta inicial", null, { platos: rows.length }); toast(`Carta cargada: ${rows.length} platos.`); loadMenu();
});

// ---------- información
async function loadSettings() {
  const { data } = await sb.from("settings").select("*");
  const s = Object.fromEntries((data || []).map(x => [x.key, x.value]));
  $("#s-wa").value = s.whatsapp || ""; $("#s-delivery").checked = s.delivery_enabled !== false && s.delivery_enabled !== "false"; $("#s-hours").value = s.hours || "";
}
$("#settings").addEventListener("submit", async e => {
  e.preventDefault();
  const wa = $("#s-wa").value.replace(/\D/g, "");
  if (wa.length < 10) return toast("Escriba el número con código de país, por ejemplo 593987427586.", true);
  const rows = [{ key: "whatsapp", value: wa }, { key: "delivery_enabled", value: $("#s-delivery").checked }, { key: "hours", value: $("#s-hours").value.trim() }];
  const { error } = await sb.from("settings").upsert(rows);
  if (error) return toast("Solo un administrador puede cambiar estos datos.", true);
  await log("editar información", "settings", { whatsapp: wa }); toast("Información guardada.");
});

// ---------- historial y usuarios
async function loadHist() {
  const { data } = await sb.from("audit").select("*").order("at", { ascending: false }).limit(60);
  $("#hist").innerHTML = (data || []).map(a => `<div class="hrow"><b>${new Date(a.at).toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}</b> · ${esc(a.action)} ${esc(a.target || "")} <small>${esc(a.detail ? JSON.stringify(a.detail) : "")}</small></div>`).join("") || "<p class='note'>Sin cambios registrados.</p>";
}
async function loadUsers() {
  const { data } = await sb.from("admins").select("*");
  $("#users").innerHTML = (data || []).map(u => `<div class="hrow">${esc(u.user_id.slice(0, 8))}… · <b>${u.role === "admin" ? "Administrador" : "Editor"}</b> ${u.user_id === me.id ? "(usted)" : `<button class="mini" data-rm="${u.user_id}">Quitar acceso</button>`}</div>`).join("");
}
$("#adduser").addEventListener("submit", async e => {
  e.preventDefault();
  const { error } = await sb.rpc("add_staff", { p_email: $("#u-email").value.trim(), p_role: $("#u-role").value });
  if (error) return toast("No se pudo dar acceso. El usuario debe existir primero en Authentication.", true);
  await log("dar acceso", $("#u-email").value.trim(), { rol: $("#u-role").value }); toast("Acceso concedido."); loadUsers();
});
$("#users").addEventListener("click", async e => {
  const b = e.target.closest("[data-rm]"); if (!b || !confirm("¿Quitar el acceso a este usuario?")) return;
  const { error } = await sb.from("admins").delete().eq("user_id", b.dataset.rm);
  if (error) return toast("No se pudo quitar el acceso.", true);
  await log("quitar acceso", b.dataset.rm); loadUsers();
});

sb.auth.onAuthStateChange(ev => { if (ev === "PASSWORD_RECOVERY") { const p = prompt("Escriba su nueva contraseña (mínimo 8 caracteres):"); if (p && p.length >= 8) sb.auth.updateUser({ password: p }).then(() => toast("Contraseña actualizada.")); } });
start();
