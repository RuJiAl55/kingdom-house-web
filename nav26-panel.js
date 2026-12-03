import { SITE, CAMPAIGN } from "./nav26-config.js";
import { dbReady, rpc } from "./nav26-data.js";
import { STATUSES, INTENTS, money, longDate } from "./nav26-core.js";
import { metrics, duplicates, toCSV } from "./nav26-metrics.js";

const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
// Demostración: solo en este computador, con datos ficticios rotulados y sin guardar nada.
const demo = !dbReady() && ["localhost","127.0.0.1"].includes(location.hostname) && new URLSearchParams(location.search).has("demo");
let token = null, leads = [], events = {}, content = {};
try { token = sessionStorage.getItem("kh_admin"); } catch {}

async function api(path, opts = {}) {
  const r = await fetch(SITE.supabaseUrl + path, { ...opts, headers: { apikey: SITE.supabaseAnonKey, Authorization: "Bearer " + token, "Content-Type": "application/json", ...opts.headers } });
  if (r.status === 401) { logout(); throw new Error("Sesión expirada"); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || "Error " + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
function banner(t) { $("#banner").textContent = t; $("#banner").hidden = !t; }
function logout() { token = null; try { sessionStorage.removeItem("kh_admin"); } catch {} location.reload(); }

async function load() {
  if (demo) {
    const base = { details: {}, attribution: { utm_source: "ejemplo", utm_campaign: "demo" }, status: "Nuevo lead", email: "ejemplo@ejemplo.test", deadline: "Hoy", time_slot: "Cena", corporate: false };
    leads = [
      { ...base, id: "1", created_at: new Date().toISOString(), name: "Ejemplo Uno", phone: "593900000001", type: "Cena familiar", guests: 4, event_date: "2026-12-24", intent: "Estoy listo para reservar", estimate: 120, score: 100, temperature: "Caliente", size_class: "Grupo pequeño" },
      { ...base, id: "2", created_at: new Date().toISOString(), name: "Ejemplo Dos", phone: "593900000002", type: "Cena empresarial", company: "Empresa de ejemplo", corporate: true, guests: 40, event_date: "2026-12-18", intent: "Necesito una cotización para mi empresa", estimate: 1200, score: 75, temperature: "Caliente", size_class: "Evento de alto valor", status: "Reserva confirmada", confirmed_guests: 36, confirmed_amount: 1080 },
    ];
    events = { visitors: 100, started: 20, completed: 8, whatsapp: 5 }; content = CAMPAIGN;
  } else {
    leads = [];
    for (let from = 0; ; from += 1000) { const page = await api(`/rest/v1/kh_leads?select=*&order=created_at.desc&limit=1000&offset=${from}`); leads.push(...page); if (page.length < 1000) break; }
    events = await rpc("kh_dashboard_events", {}, token);
    content = { ...CAMPAIGN, ...(await api("/rest/v1/kh_content?select=content&id=eq.1"))[0]?.content };
  }
  $("#nav").hidden = false; $("#login").hidden = true;
  dashboard(); table(); editor(); tab("dash");
}
function tab(id) {
  ["dash","leads","content"].forEach(s => $("#" + s).hidden = s !== id);
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === id));
}

function dashboard() {
  const m = metrics(leads, events);
  const kpi = (l, v) => `<div class="kpi">${l}<strong>${v}</strong></div>`;
  const funnel = [["Visitantes", m.visitors], ["Formularios iniciados", m.started], ["Leads calificados", m.qualified], ["Solicitudes por WhatsApp (clics)", m.whatsapp], ["Reservaciones confirmadas", m.confirmed]];
  const max = Math.max(1, ...funnel.map(f => f[1]));
  const list = (title, rows) => `<h2>${title}</h2>${rows.length ? `<div class="scroll"><table>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>` : "<p>Sin datos todavía.</p>"}`;
  $("#dash").innerHTML = `<div class="kpis">${[
    ["Visitantes", m.visitors], ["Formularios iniciados", m.started], ["Formularios completados", m.completed], ["Leads generados", m.leads], ["Leads calientes", m.hot], ["Leads empresariales", m.corporate], ["Clics en WhatsApp", m.whatsapp], ["Reservaciones confirmadas", m.confirmed], ["Asistentes confirmados", m.confirmedGuests], ["Ingresos potenciales (no son ventas)", money(m.potential)], ["Ingresos confirmados", money(m.revenue)], ["Conversión lead → reserva", m.conversion + "%"], ["Valor promedio por reservación", money(m.average)]].map(a => kpi(...a)).join("")}</div>
    <h2>Embudo</h2>${funnel.map(([l, v]) => `<div class="bar"><span>${l}</span><i style="width:${v / max * 60}%"></i><b>${v}</b></div>`).join("")}
    <p><small>Visitas, formularios y clics solo cuentan a visitantes que aceptaron la medición; los leads cuentan todos.</small></p>
    ${list("Fechas con mayor demanda (personas solicitadas)", m.dates.map(([d, n]) => [longDate(d), n]))}
    ${list("Campañas (campaña · leads · reservas · ingreso confirmado)", m.campaigns.map(c => [c.name, c.leads, c.confirmed, money(c.revenue)]))}`;
}

function filtered() {
  const q = $("#q").value.toLowerCase(), co = $("#fCompany").value.toLowerCase(), key = $("#sort").value;
  return leads.filter(l => (!q || `${l.name} ${l.phone} ${l.email}`.toLowerCase().includes(q))
    && (!$("#fDate").value || l.event_date === $("#fDate").value) && (!$("#fIntent").value || l.intent === $("#fIntent").value)
    && (!$("#fStatus").value || l.status === $("#fStatus").value) && (!$("#fTemp").value || l.temperature === $("#fTemp").value)
    && (!$("#fMin").value || l.guests >= Number($("#fMin").value)) && (!co || (l.company || "").toLowerCase().includes(co)))
    .sort((a, b) => key === "created_at" ? b.created_at.localeCompare(a.created_at) : b[key] - a[key]);
}
function table() {
  const dup = duplicates(leads), rows = filtered();
  $("#count").textContent = `${rows.length} registros · valor potencial ${money(rows.reduce((s, l) => s + Number(l.estimate), 0))}`;
  $("#rows").innerHTML = rows.map(l => `<tr data-id="${esc(l.id)}" tabindex="0">${[
    new Date(l.created_at).toLocaleString("es-EC", { timeZone: "America/Guayaquil" }), l.name + (dup.has(l.id) ? " ⚠ posible duplicado" : ""), l.phone, l.email, l.type, l.company, l.guests, l.event_date, l.time_slot, money(l.estimate), l.intent, l.score].map(v => `<td>${esc(v)}</td>`).join("")
    }<td><span class="tag ${esc(l.temperature)}">${esc(l.temperature)}</span></td><td>${l.corporate ? "Corporativa · " : ""}${esc(l.size_class)}</td>${[l.attribution?.utm_source, l.attribution?.utm_campaign, l.status, l.owner, l.notes].map(v => `<td>${esc(v)}</td>`).join("")}</tr>`).join("");
}
function detail(id) {
  const l = leads.find(x => x.id === id), d = $("#detail");
  d.innerHTML = `<form method="dialog"><h2>${esc(l.name)}</h2>
    <p><a href="https://wa.me/${esc(String(l.phone).replace(/\D/g, ""))}" target="_blank" rel="noopener">Abrir WhatsApp</a> · ${esc(l.email)}</p>
    <p>${Object.entries({ ...l.details, ...l.attribution }).filter(([, v]) => v && String(v)).map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`).join("<br>")}</p>
    <label>Estado<select name="status">${STATUSES.map(s => `<option ${s === l.status ? "selected" : ""}>${s}</option>`).join("")}</select></label>
    <label>Responsable<input name="owner" maxlength="80" value="${esc(l.owner)}"></label>
    <label>Observaciones<textarea name="notes" maxlength="2000">${esc(l.notes)}</textarea></label>
    <label>Asistentes confirmados<input name="confirmed_guests" type="number" min="1" max="500" value="${esc(l.confirmed_guests)}"></label>
    <label>Ingreso confirmado (USD)<input name="confirmed_amount" type="number" min="0" step="0.01" value="${esc(l.confirmed_amount)}"></label>
    <button class="main" value="save">Guardar</button> <button value="cancel">Cerrar</button> <button value="delete">Eliminar datos</button></form>`;
  d.returnValue = "";
  d.onclose = async () => {
    const f = new FormData(d.querySelector("form"));
    try {
      if (d.returnValue === "save") {
        const patch = Object.fromEntries(f);
        patch.confirmed_guests = Number(patch.confirmed_guests) || null;
        patch.confirmed_amount = patch.confirmed_amount === "" ? null : Number(patch.confirmed_amount);
        if (patch.status === "Reserva confirmada" && (!patch.confirmed_guests || patch.confirmed_amount === null)) return alert("Para confirmar indique asistentes e ingreso confirmados. No se guardó.");
        if (!demo) await api("/rest/v1/kh_leads?id=eq." + l.id, { method: "PATCH", body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }) });
        Object.assign(l, patch);
      } else if (d.returnValue === "delete" && confirm("¿Eliminar definitivamente este registro? No se puede deshacer.")) {
        if (!demo) await api("/rest/v1/kh_leads?id=eq." + l.id, { method: "DELETE" });
        leads = leads.filter(x => x !== l);
      } else return;
      dashboard(); table();
    } catch (e) { alert("No se pudo guardar: " + e.message); }
  };
  d.showModal();
}

function editor() {
  const row = a => `<div class="row artist"><input type="date" value="${esc(a.date)}" aria-label="Fecha"><input value="${esc(a.name)}" placeholder="Artista"><input value="${esc(a.genre)}" placeholder="Género o tributo"><input value="${esc(a.foto)}" placeholder="nav26-foto.jpg"></div>`;
  $("#content").innerHTML = `<h2>Precio y horarios</h2><div class="row"><label>Precio por persona<br><input id="ePrice" type="number" min="1" value="${esc(content.price)}"></label><label>Hora del show<br><input id="eShow" value="${esc(content.showTime)}"></label><label>Horario fechas destacadas<br><input id="eHours" value="${esc(content.specialHours)}"></label></div>
    <label>Fechas destacadas (AAAA-MM-DD, separadas por coma)<br><input id="eDates" style="width:100%" value="${esc(content.specialDates.join(", "))}"></label>
    <h2>Artistas</h2><div id="eArtists">${content.artists.map(row).join("")}</div><button id="addArtist">Agregar artista</button>
    <h2>Disponibilidad real</h2><p>Una línea por fecha: <code>2026-12-24 = Sin disponibilidad</code> o <code>= Últimos espacios</code></p><textarea id="eAvail" rows="5" style="width:100%">${esc(Object.entries(content.availability).map(([k, v]) => `${k} = ${v}`).join("\n"))}</textarea>
    <h2>Foto del plato, videos, galería y reseñas</h2><textarea id="eMore" rows="12" style="width:100%">${esc(JSON.stringify({ menuPhoto: content.menuPhoto, videos: content.videos, gallery: content.gallery, reviews: content.reviews }, null, 2))}</textarea>
    <p><button class="main" id="saveContent">Publicar cambios</button> <span id="saved" role="status"></span></p>
    <p><small>Dejar un artista sin nombre lo elimina. Los textos fijos de la página y las preguntas frecuentes se editan en el código.</small></p>`;
  $("#addArtist").onclick = () => $("#eArtists").insertAdjacentHTML("beforeend", row({}));
  $("#saveContent").onclick = async () => {
    try {
      const next = { ...JSON.parse($("#eMore").value), price: Number($("#ePrice").value), showTime: $("#eShow").value, specialHours: $("#eHours").value,
        specialDates: $("#eDates").value.split(",").map(s => s.trim()).filter(Boolean),
        artists: [...document.querySelectorAll(".artist")].map(r => { const [date, name, genre, foto] = [...r.querySelectorAll("input")].map(i => i.value.trim()); return { date, name, genre, foto }; }).filter(a => a.name && a.date),
        availability: Object.fromEntries($("#eAvail").value.split("\n").map(l => l.split("=").map(s => s.trim())).filter(p => p[0] && p[1])) };
      if (!(next.price > 0)) throw new Error("Precio no válido");
      if (demo) return $("#saved").textContent = "Demostración: no se guardó nada.";
      await api("/rest/v1/kh_content?id=eq.1", { method: "PATCH", body: JSON.stringify({ content: next, updated_at: new Date().toISOString() }) });
      content = next; $("#saved").textContent = "Publicado ✓";
    } catch (e) { $("#saved").textContent = "No se guardó: " + e.message; }
  };
}

$("#fIntent").innerHTML = `<option value="">Intención</option>` + Object.keys(INTENTS).map(s => `<option>${s}</option>`).join("");
$("#fStatus").innerHTML = `<option value="">Estado</option>` + STATUSES.map(s => `<option>${s}</option>`).join("");
document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => tab(b.dataset.tab));
document.querySelectorAll(".filters input,.filters select").forEach(i => i.addEventListener("input", table));
$("#rows").onclick = e => { const r = e.target.closest("tr"); if (r) detail(r.dataset.id); };
$("#rows").onkeydown = e => { if (e.key === "Enter") detail(e.target.dataset.id); };
$("#logout").onclick = logout;
$("#reload").onclick = () => load().catch(e => banner(e.message));
$("#csv").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([toCSV(filtered())], { type: "text/csv;charset=utf-8" }));
  a.download = "leads-kingdom-house.csv"; a.click(); URL.revokeObjectURL(a.href);
};
$("#login").onsubmit = async e => {
  e.preventDefault(); $("#loginError").textContent = "";
  try {
    const r = await fetch(SITE.supabaseUrl + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: SITE.supabaseAnonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email: $("#user").value, password: $("#pass").value }) });
    const j = await r.json(); if (!r.ok) throw new Error("Credenciales no válidas.");
    token = j.access_token; try { sessionStorage.setItem("kh_admin", token); } catch {}
    if (!(await rpc("is_admin", {}, token))) { token = null; throw new Error("Este usuario no tiene permiso de administrador."); }
    await load();
  } catch (x) { $("#loginError").textContent = x.message; }
};

if (demo) { banner("DEMOSTRACIÓN CON DATOS FICTICIOS · Nada se guarda."); load(); }
else if (!dbReady()) banner("El almacenamiento persistente todavía NO está habilitado: no hay base de datos conectada y no se está guardando ningún lead. Configure Supabase (ver README).");
else if (token) load().catch(e => banner(e.message));
else $("#login").hidden = false;
