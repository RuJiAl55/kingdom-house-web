import { SITE } from "./nav26-config.js";
import * as K from "./nav26-core.js";
import { loadCampaign, dbReady, rpc } from "./nav26-data.js";
import { track, setConsent, consentAnswered, attribution, uuid } from "./nav26-analytics.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const C = await loadCampaign();
const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });
const blank = () => ({ submissionId: uuid(), type: "", guests: 2, date: "", time: "", priorities: [], extras: [] });
let state = blank(), step = 1, started = false, leadSent = false;
try { const s = JSON.parse(sessionStorage.getItem("kh_form")); if (s) ({ state, step, started, leadSent } = s); } catch {}
const persist = () => { try { sessionStorage.setItem("kh_form", JSON.stringify({ state, step, started, leadSent })); } catch {} };

/* ---------- contenido desde configuración ---------- */
$$("[data-price]").forEach(e => e.textContent = K.money(C.price));
$$("[data-address]").forEach(e => e.textContent = SITE.address);
$$("[data-wa]").forEach(a => { a.href = SITE.whatsappShortLink; a.addEventListener("click", () => track("whatsapp_click", { origin: "direct" })); });
$("#map").src = "https://www.google.com/maps?q=" + encodeURIComponent(SITE.mapQuery) + "&output=embed";
$("#directions").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(SITE.mapQuery);
$("#socials").innerHTML = SITE.socials.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join("");
if (C.menuPhoto) { $("#menuPhoto").src = C.menuPhoto; $("#menuPhotoBox").hidden = false; }

const short = d => new Intl.DateTimeFormat("es-EC", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
$("#artists").innerHTML = C.artists.map(a => `
  <article class="artist reveal">
    <div class="artist-photo">${a.foto ? `<a href="${esc(a.foto)}" target="_blank" rel="noopener" aria-label="Ampliar el flyer de ${esc(a.name)}"><img src="${esc(a.foto)}" alt="Flyer de ${esc(a.name)}, ${esc(short(a.date))}, ${esc(C.showTime)}" width="1086" height="1448" loading="lazy"></a>` : `<span aria-hidden="true">♪</span>`}</div>
    <p class="eyebrow">${esc(short(a.date))} · ${esc(C.showTime)}</p>
    <h3>${esc(a.name)}</h3><p>${esc(a.genre)}</p>
    <button class="btn ghost" data-date="${esc(a.date)}" ${a.date < today ? "disabled" : ""}>${a.date < today ? "Fecha pasada" : "Reservar esta fecha"}</button>
  </article>`).join("");
$("#dates").innerHTML = C.specialDates.map(d => `
  <button class="datecard reveal" data-date="${d}" ${d < today ? "disabled" : ""}>
    <b>${Number(d.slice(8))}</b><span>diciembre</span><small>${esc(C.specialHours)}</small>
    ${C.availability[d] ? `<em>${esc(C.availability[d])}</em>` : ""}
  </button>`).join("");

if (C.videos.length) $("#videos").innerHTML = C.videos.map(v => `
  <figure class="${v.wide ? "wide" : ""}"><video controls playsinline preload="none" poster="${esc(v.poster)}"><source src="${esc(v.src)}" type="video/mp4"></video><figcaption>${esc(v.title)}</figcaption></figure>`).join("");
else $("#videos").hidden = true;
$("#gallery").innerHTML = C.gallery.map(([f, alt]) => `<img src="nav26-${esc(f)}.jpg" alt="${esc(alt)}" loading="lazy">`).join("");
if (C.reviews.length) { $("#reviews").hidden = false; $("#reviews").innerHTML = C.reviews.map(r => `<blockquote>${esc(r.texto)}<cite>${esc(r.autor)} · ${esc(r.fuente)}</cite></blockquote>`).join(""); }
$$("video").forEach(v => v.addEventListener("play", () => $$("video").forEach(o => o !== v && o.pause())));

if (K.bonusActive(C, today)) {
  $$("[data-bonus]").forEach(e => e.hidden = false);
  $$("[data-bonus-date]").forEach(e => e.textContent = C.bonus.deadline);
  $$("[data-bonus-gift]").forEach(e => e.textContent = C.bonus.gift);
}

/* ---------- formulario ---------- */
const choices = (name, list, multi) => list.map(o => `
  <label class="chip"><input type="${multi ? "checkbox" : "radio"}" name="${name}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("");
$("#builder").insertAdjacentHTML("beforeend", K.MENU.map(g => `
  <fieldset class="field"><legend>${esc(g.title)} · elija ${g.pick}</legend><div class="dishes">${g.options.map(([n, desc]) => `
    <label class="chip"><input type="${g.pick > 1 ? "checkbox" : "radio"}" name="${g.key}" value="${esc(n)}"><span><b>${esc(n)}</b>${desc ? `<small>${esc(desc)}</small>` : ""}</span></label>`).join("")}</div>
    <p class="hint" data-count="${g.key}"></p><p class="error" data-error="${g.key}" role="alert"></p></fieldset>`).join(""));
$("#groupMenu").innerHTML = K.MENU.map(g => `<details><summary>${esc(g.title)} · elija ${g.pick} de ${g.options.length}</summary>${g.options.map(([n, desc]) => `<p><strong>${esc(n)}</strong>${desc ? "<br>" + esc(desc) : ""}</p>`).join("")}</details>`).join("");
function menuState() {
  const group = K.isGroup(state.guests);
  $("#builder").hidden = !group;
  $("#houseMenu").hidden = group;
  $("#s-menu").textContent = group ? "Armado a su elección" : "Menú de la casa";
  K.MENU.filter(g => g.pick > 1).forEach(g => {
    const n = K.chosen(state, g).length;
    $$(`#planner [name="${g.key}"]`).forEach(i => i.disabled = !i.checked && n >= g.pick);
    $(`[data-count="${g.key}"]`).textContent = `Lleva ${n} de ${g.pick}.`;
  });
}
$("#c-type").innerHTML = choices("type", K.TYPES);
$("#c-priorities").innerHTML = choices("priorities", K.PRIORITIES, true);
$("#c-extras").innerHTML = choices("extras", K.EXTRAS, true);
$("#c-intent").innerHTML = choices("intent", Object.keys(K.INTENTS));
$("#c-deadline").innerHTML = choices("deadline", Object.keys(K.DEADLINES));

function renderCalendar() {
  const music = new Set(C.artists.map(a => a.date));
  let h = ["L","M","M","J","V","S","D"].map(d => `<i>${d}</i>`).join("") + "<span></span>"; // 1 dic 2026 = martes
  for (let n = 1; n <= 31; n++) {
    const d = `2026-12-${String(n).padStart(2, "0")}`;
    const off = d < today || C.availability[d] === "Sin disponibilidad";
    h += `<button type="button" data-day="${d}" ${off ? "disabled" : ""} aria-pressed="${state.date === d}" class="${music.has(d) ? "music" : ""}" aria-label="${n} de diciembre${music.has(d) ? ", con música en vivo" : ""}">${n}</button>`;
  }
  $("#calendar").innerHTML = h;
  const a = C.artists.find(x => x.date === state.date);
  $("#dateInfo").textContent = !state.date ? "Seleccione un día. ♪ indica música en vivo programada."
    : `${K.longDate(state.date)}. ${a ? `Música en vivo: ${a.name} (${a.genre}), ${C.showTime}.` : "Sin música en vivo programada."} ${C.availability[state.date] || ""}`;
}
function renderTimes() {
  const list = K.timesFor(state.date, C);
  if (state.time && !list.includes(state.time)) state.time = "";
  $("#f-time").innerHTML = `<option value="">Elija la hora</option>` + list.map(t => `<option>${esc(t)}</option>`).join("");
  const serve = K.menuTimes(state.time, C);
  if (state.menuTime && !serve.includes(state.menuTime)) state.menuTime = "";
  $("#f-menuTime").innerHTML = `<option value="">${serve.length ? "Elija la hora" : state.time ? "Por confirmar" : "Primero elija la hora de reserva"}</option>` + serve.map(t => `<option>${esc(t)}</option>`).join("");
  $("#timeInfo").textContent = (C.specialDates.includes(state.date) ? `En esta fecha, de ${C.specialHours} el servicio es exclusivo del menú navideño. ` : "Atendemos de 11h00 a 24h00. ") + "Sujeto a confirmación.";
}
function fill() {
  $$("#planner [name]").forEach(el => {
    const v = state[el.name];
    if (el.type === "radio") el.checked = v === el.value;
    else if (el.type === "checkbox" && el.value !== "on") el.checked = (v || []).includes(el.value);
    else if (el.type === "checkbox") el.checked = !!v;
    else if (el !== document.activeElement) el.value = v ?? "";
  });
}
function calc() {
  const n = K.validGuests(state.guests) ? Number(state.guests) : 0;
  $("#s-date").textContent = state.date ? K.longDate(state.date) : "Por elegir";
  $("#s-time").textContent = state.time || "Por elegir";
  $("#s-guests").textContent = n || "—";
  $("#s-total").textContent = K.money(K.total(n, C.price));
  menuState();
  $("#s-deposit").textContent = K.money(K.deposit(n, C));
  $("#corp").hidden = !K.isCorporate({ type: state.type, intent: state.intent });
}
function sync() { renderCalendar(); renderTimes(); fill(); calc(); persist(); }

function begin() { if (!started) { started = true; track("form_start"); persist(); } }
function setDate(d) { state.date = d; begin(); track("date_select", { date: d }); clearError("date"); sync(); }

const err = (name, msg) => { const e = $(`[data-error="${name}"]`); if (e) e.textContent = msg; $$(`#planner [name="${name}"]`).forEach(i => i.setAttribute("aria-invalid", !!msg)); return !msg; };
const clearError = n => err(n, "");
const RULES = {
  type: () => state.type ? "" : "Elija el tipo de celebración.",
  guests: () => K.validGuests(state.guests) ? "" : "Ingrese entre 1 y 500 personas.",
  date: () => !state.date ? "Seleccione una fecha." : (state.date < today || state.date < "2026-12-01" || state.date > "2026-12-31") ? "Elija una fecha vigente de diciembre 2026." : "",
  time: () => state.time ? "" : "Elija un horario.",
  name: () => String(state.name || "").trim().split(/\s+/).length >= 2 ? "" : "Escriba su nombre y apellido.",
  phone: () => K.normalizePhone(state.phone) ? "" : "Número no válido. Ejemplo: 0991234567.",
  email: () => K.validEmail(state.email) ? "" : "Correo no válido.",
  corpEmail: () => !state.corpEmail || K.validEmail(state.corpEmail) ? "" : "Correo no válido.",
  company: () => state.company?.trim() ? "" : "Indique la empresa o institución.",
  dataConsent: () => state.dataConsent ? "" : "Necesitamos su autorización para gestionar la solicitud.",
  intent: () => state.intent ? "" : "Seleccione una opción.",
  deadline: () => state.deadline ? "" : "Seleccione una opción.",
};
K.MENU.forEach(g => RULES[g.key] = () => K.chosen(state, g).length === g.pick ? "" : `Elija ${g.pick} en ${g.title}.`);
RULES.menuTime = () => state.time === "Horario flexible" || state.menuTime ? "" : "Elija a qué hora servimos el menú.";
RULES.terms = () => state.terms ? "" : "Para continuar debe aceptar las condiciones de reserva.";
const stepFields = n => ({ 1: ["type","guests","date","time","menuTime"], 2: K.isGroup(state.guests) ? K.MENU.map(g => g.key) : [], 3: ["name","phone","email","guests3","date","dataConsent", ...(K.CORPORATE.includes(state.type) ? ["company","corpEmail"] : [])], 4: ["intent","deadline","terms"] }[n] || []).map(f => f === "guests3" ? "guests" : f);
function validate(n) {
  const bad = stepFields(n).filter(f => !err(f, RULES[f]()));
  if (bad.length) { const el = $(`.step[data-step="${n}"] [data-error="${bad[0]}"]`) || $(`.step[data-step="${n}"]`); el.closest(".field")?.scrollIntoView({ block: "center" }); el.closest(".field")?.querySelector("input,button:not(:disabled)")?.focus({ preventScroll: true }); }
  return !bad.length;
}
function show(n, scroll = true) {
  step = n; persist();
  $$(".step").forEach(s => s.hidden = Number(s.dataset.step) !== n);
  $("#progressBar").style.width = Math.min(n, 4) * 25 + "%";
  $("#progressText").textContent = n <= 4 ? `Etapa ${n} de 4` : "Resumen";
  $("#back").hidden = n === 1; $("#next").hidden = n > 4;
  $("#next").textContent = n === 4 ? "Ver mi resumen" : "Continuar";
  $("#back").textContent = n === 5 ? "Editar mis datos" : "Volver";
  if (n === 5) summary();
  if (scroll) $("#reservar").scrollIntoView();
}
function summary() {
  const msg = K.whatsappMessage(state, C);
  $("#summary").innerHTML = K.summaryRows(state, C).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  $("#send").textContent = K.ctaLabel(state);
  $("#send").href = K.whatsappUrl(SITE.whatsappNumber, msg) || SITE.whatsappShortLink;
  $("#copy").onclick = async () => {
    try { await navigator.clipboard.writeText(msg); $("#copy").textContent = "Resumen copiado ✓"; }
    catch { $("#manual").hidden = false; $("#manual").value = msg; $("#manual").select(); }
  };
}
async function save() {
  const note = $("#saveNote");
  if (!dbReady()) { note.textContent = "Su solicitud todavía no ha sido registrada en nuestro sistema: para que la recibamos, envíela por WhatsApp."; return; }
  note.textContent = "Registrando su solicitud…";
  try {
    const corp = K.isCorporate(state);
    delete state.allergies;
    const data = { ...state,
      menuTipo: K.isGroup(state.guests) ? "Armado a elección" : "Menú de la casa", phone: K.normalizePhone(state.phone), website: $("#website").value, attribution };
    if (!K.isGroup(state.guests)) K.MENU.forEach(g => delete data[g.key]);
    if (!corp) ["company","role","corpEmail","staff","invoice","decider","proposal"].forEach(k => delete data[k]);
    await rpc("kh_submit_lead", { payload: data });
    note.textContent = "Solicitud registrada. Falta enviarla por WhatsApp para recibir atención. La reservación aún no está confirmada.";
    if (!leadSent) { leadSent = true; persist(); track("lead", { value: K.total(state.guests, C.price), currency: "USD" }, state.submissionId); if (corp) track("corporate_request"); }
  } catch (e) {
    console.error(e);
    note.textContent = "No pudimos registrar su solicitud. No se preocupe: envíela por WhatsApp y la atenderemos.";
  }
}

$("#planner").addEventListener("input", e => {
  const el = e.target; if (!el.name || el.id === "website") return;
  if (el.type === "checkbox" && el.value !== "on") {
    let list = $$(`#planner [name="${el.name}"]:checked`).map(i => i.value);
    if (el.name === "extras" && el.checked) list = el.value === "Ninguno por el momento" ? [el.value] : list.filter(v => v !== "Ninguno por el momento");
    state[el.name] = list;
  } else state[el.name] = el.type === "checkbox" ? el.checked : el.value;
  begin();
  if (el.name === "date" || el.name === "time") { sync(); } else { fill(); calc(); persist(); }
  if (RULES[el.name] && $(`[data-error="${el.name}"]`)?.textContent) $$(`[data-error="${el.name}"]`).forEach(x => x.textContent = RULES[el.name]());
});
$("#planner").addEventListener("focusout", e => { const n = e.target.name; if (["name","phone","email","corpEmail"].includes(n) && e.target.value) err(n, RULES[n]()); });
$("#calendar").addEventListener("click", e => { const d = e.target.dataset.day; if (d) setDate(d); });
$$("[data-guests]").forEach(b => b.addEventListener("click", () => { state.guests = Math.min(500, Math.max(1, (Number(state.guests) || 0) + Number(b.dataset.guests))); begin(); fill(); calc(); persist(); }));
// errores repetidos (guests y date aparecen en las etapas 1 y 3)
const setAll = (n, m) => { $$(`[data-error="${n}"]`).forEach(e => e.textContent = m); return !m; };
$("#planner").addEventListener("submit", e => {
  e.preventDefault();
  if (step > 4) return;
  stepFields(step).forEach(f => setAll(f, ""));
  const bad = stepFields(step).filter(f => !setAll(f, RULES[f]()));
  if (bad.length) { const box = $(`.step[data-step="${step}"] [data-error="${bad[0]}"]`)?.closest(".field"); box?.scrollIntoView({ block: "center" }); box?.querySelector("input,select,button:not(:disabled)")?.focus({ preventScroll: true }); return; }
  track("form_step", { step });
  if (step === 4) {
    // revalidar todo antes del resumen
    for (const n of [1, 2, 3, 4]) if (stepFields(n).some(f => RULES[f]())) { show(n); stepFields(n).forEach(f => setAll(f, RULES[f]())); return; }
    track("form_complete"); show(5); save();
  } else show(step + 1);
});
$("#back").addEventListener("click", () => show(step === 5 ? 1 : step - 1));
$("#send").addEventListener("click", () => track("whatsapp_click", { origin: "form" }));
$("#restart").addEventListener("click", () => { state = blank(); leadSent = false; started = false; $("#planner").reset(); sync(); show(1); });

document.addEventListener("click", e => {
  const d = e.target.closest("[data-date]");
  if (d && !d.disabled) { setDate(d.dataset.date); show(1); }
  if (e.target.closest("[data-corp]")) { state.type = "Cena empresarial"; if (state.guests < 6) state.guests = 10; begin(); sync(); show(1); }
  if (e.target.closest("[data-group]")) { if (!K.isGroup(state.guests)) state.guests = K.GROUP_MIN; begin(); sync(); show(1); }
  if (e.target.closest("[data-plan]")) { e.preventDefault(); if (step === 5) show(5); else $("#reservar").scrollIntoView(); }
});

sync(); show(step, false); if (step === 5) save();
track("page_view");

new IntersectionObserver((es, o) => es.forEach(x => { if (x.isIntersecting) { track("menu_view"); o.disconnect(); } }), { threshold: .2 }).observe($("#menu"));
const rv = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); rv.unobserve(x.target); } }), { rootMargin: "0px 0px -40px" });
document.documentElement.classList.add("js"); $$(".reveal").forEach(e => rv.observe(e));
const hidden = new Set(), io = new IntersectionObserver(es => { es.forEach(x => x.isIntersecting ? hidden.add(x.target) : hidden.delete(x.target)); $("#bar").classList.toggle("off", hidden.size > 0); }, { threshold: .05 });
[$("#hero"), $("#reservar")].forEach(e => io.observe(e));

if (!consentAnswered()) $("#consent").hidden = false;
$$("[data-consent]").forEach(b => b.addEventListener("click", () => { setConsent(b.dataset.consent === "yes"); $("#consent").hidden = true; }));
$("#cookiePrefs").addEventListener("click", () => $("#consent").hidden = false);
