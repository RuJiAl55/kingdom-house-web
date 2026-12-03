// Configuración editable (en el panel vendrá de la base de datos)
window.KH = { whatsapp: "593987427586", tz: "America/Guayaquil" };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Cabecera
const hdr = $("header.top");
const onScroll = () => hdr.classList.toggle("solid", scrollY > 40);
onScroll(); addEventListener("scroll", onScroll, { passive: true });
$(".burger")?.addEventListener("click", () => $("nav.links").classList.toggle("open"));
$$("nav.links a").forEach(a => a.addEventListener("click", () => $("nav.links").classList.remove("open")));

// Aparición suave
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
$$(".reveal").forEach(el => io.observe(el));

// Medición sin datos personales (solo nombre del evento)
function track(name, extra = {}) {
  const params = new URLSearchParams(location.search);
  const payload = { name, page: location.pathname, utm_source: params.get("utm_source"), utm_campaign: params.get("utm_campaign"), ...extra };
  (window.dataLayer = window.dataLayer || []).push(payload);
}
$$("[data-track]").forEach(el => el.addEventListener("click", () => track(el.dataset.track)));

// WhatsApp
const waUrl = txt => `https://wa.me/${KH.whatsapp}?text=${encodeURIComponent(txt)}`;
function fmtDate(v) {
  if (!v) return "[fecha]";
  const [y, m, d] = v.split("-").map(Number);
  return new Intl.DateTimeFormat("es-EC", { dateStyle: "full", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}
function buildMessage(f) {
  const t = f.dataset.type;
  const g = n => (f.elements[n]?.value || "").trim();
  const evento = f.dataset.evento ? ` por el evento «${f.dataset.evento}»` : "";
  if (t === "mesa") return `Buenas tardes. Quisiera consultar disponibilidad en Kingdom House para el ${fmtDate(g("fecha"))} a las ${g("hora") || "[hora]"}, para ${g("personas") || "[personas]"} personas. Mi nombre es ${g("nombre") || "[nombre]"}. Gracias.`;
  const extra = g("comentario") ? ` Comentario: ${g("comentario")}.` : "";
  return `Buenas tardes. Quisiera consultar${evento} por un evento de tipo «${g("tipo") || f.dataset.tipo || "celebración"}» en Kingdom House, con fecha tentativa ${fmtDate(g("fecha"))} y aproximadamente ${g("personas") || "[invitados]"} invitados.${extra} Mi nombre es ${g("nombre") || "[nombre]"}. Gracias.`;
}
$$("form.wa").forEach(f => {
  f.addEventListener("submit", e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const msg = buildMessage(f);
    track(f.dataset.type === "mesa" ? "wa_reserva_mesa" : "wa_consulta_evento");
    const w = window.open(waUrl(msg), "_blank", "noopener");
    const fb = $(".fallback", f);
    if (!w && fb) { $("textarea", fb).value = msg; fb.classList.add("show"); }
    else if (fb) { setTimeout(() => { $("textarea", fb).value = msg; fb.classList.add("show"); }, 1800); }
  });
  $(".copy", f)?.addEventListener("click", async ev => {
    const ta = $(".fallback textarea", f);
    try { await navigator.clipboard.writeText(ta.value); ev.target.textContent = "Mensaje copiado"; } catch { ta.select(); }
  });
});
// Accesos directos sin formulario
$$("a[data-wa]").forEach(a => { a.href = waUrl(a.dataset.wa); a.target = "_blank"; a.rel = "noopener"; });

// Pestañas de formulario (inicio)
$$(".tabs button").forEach(b => b.addEventListener("click", () => {
  $$(".tabs button").forEach(x => x.classList.toggle("on", x === b));
  $$("form.wa").forEach(f => f.hidden = f.dataset.type !== b.dataset.t);
}));
// Fecha mínima: hoy en Ecuador
const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: KH.tz }).format(new Date());
$$('input[type=date]').forEach(i => i.min = hoy);

// Filtros de carta
$$(".chips button").forEach(b => b.addEventListener("click", () => {
  $$(".chips button").forEach(x => x.classList.toggle("on", x === b));
  $$("[data-cat]").forEach(c => c.hidden = b.dataset.f !== "todo" && c.dataset.cat !== b.dataset.f);
  track("carta_filtro", { cat: b.dataset.f });
}));
if (location.pathname.includes("carta")) track("vista_carta");
