// Lógica pura (sin DOM). La base de datos repite precio y puntuación en el servidor (supabase/schema.sql).
export const TYPES = ["Cena familiar","Cena en pareja","Celebración con amigos","Cena empresarial","Evento institucional","Celebración de fin de año","Otro tipo de evento"];
export const CORPORATE = ["Cena empresarial","Evento institucional"];
export function halfHours([from, to]) {
  const min = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const out = [];
  for (let m = min(from); m <= min(to); m += 30) out.push(String(Math.floor(m / 60)).padStart(2, "0") + "h" + String(m % 60).padStart(2, "0"));
  return out;
}
export const PRIORITIES = ["Compartir con mi familia","Disfrutar de una excelente gastronomía","Música en vivo","Ambiente elegante","Celebrar con mi equipo de trabajo","Facilidad de organización","Una experiencia especial para mis invitados"];
export const EXTRAS = ["Vinos y espumantes","Cócteles especiales","Bebidas premium","Organización de evento empresarial","Espacios para grupos","Ninguno por el momento"];
export const INTENTS = {"Estoy listo para reservar":40,"Deseo confirmar disponibilidad antes de reservar":30,"Necesito una cotización para mi empresa":25,"Necesito coordinar con mi familia o grupo":15,"Estoy comparando alternativas":5};
export const DEADLINES = {"Hoy":30,"Dentro de las próximas 48 horas":20,"Durante esta semana":10,"Todavía no tengo una fecha definida":0};
export const STATUSES = ["Nuevo lead","Pendiente de contacto","Contactado","Cotización enviada","Pendiente de confirmación","Pendiente de anticipo","Reserva confirmada","Reserva cancelada","Cliente no convertido"];

export const money = n => "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const total = (guests, price) => Math.max(0, Math.floor(Number(guests) || 0)) * price;

export function normalizePhone(v) {
  const raw = String(v || "").trim();
  const d = raw.replace(/\D/g, "");
  if (/^09\d{8}$/.test(d)) return "593" + d.slice(1);
  if (/^5939\d{8}$/.test(d)) return d;
  if (raw.startsWith("+") && !d.startsWith("593") && d.length >= 8 && d.length <= 15) return d;
  return null;
}
export const validEmail = v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(v || "").trim());
export const validGuests = v => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 500;

export const isCorporate = d => CORPORATE.includes(d.type) || d.intent === "Necesito una cotización para mi empresa" || !!d.company;

export function timesFor(date, c) {
  return [...halfHours(c.specialDates.includes(date) ? c.specialSlots : c.slots), "Horario flexible"];
}
// Horas posibles para servir el menú: desde la hora de reserva y dentro del tiempo de mesa, hasta el cierre.
export function menuTimes(time, c) {
  if (!/^\d{2}h\d{2}$/.test(time || "")) return [];
  const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const end = Math.min(start + c.tableHours * 60 - 30, 23 * 60 + 30);
  const fmt = m => String(Math.floor(m / 60)).padStart(2, "0") + "h" + String(m % 60).padStart(2, "0");
  return halfHours([time, fmt(end)]);
}
export function score(d) {
  let s = (INTENTS[d.intent] || 0) + (DEADLINES[d.deadline] || 0);
  if (String(d.name || "").trim().length >= 3 && normalizePhone(d.phone) && validEmail(d.email)) s += 15;
  if (d.date && d.time && d.time !== "Horario flexible") s += 15;
  return s;
}
export const temperature = s => s >= 75 ? "Caliente" : s >= 45 ? "Templado" : "Frío";
export function sizeClass(n) {
  n = Number(n);
  if (n === 2) return "Pareja";
  if (n <= 5) return "Grupo pequeño";
  if (n <= 15) return "Grupo mediano";
  if (n <= 30) return "Grupo grande";
  return "Evento de alto valor";
}
export function longDate(iso) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-EC", { weekday:"long", day:"numeric", month:"long", year:"numeric", timeZone:"UTC" }).format(new Date(iso + "T12:00:00Z"));
}
export function ctaLabel(d) {
  if (isCorporate(d)) return "SOLICITAR MI COTIZACIÓN EMPRESARIAL";
  if (d.intent === "Estoy listo para reservar") return "SOLICITAR MI RESERVACIÓN POR WHATSAPP";
  return "CONSULTAR DISPONIBILIDAD POR WHATSAPP";
}
export const bonusActive = (c, today) => !!c.bonus && today <= c.bonus.until;
export const todayEC = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });
export const deposit = (guests, c) => total(guests, c.price) * c.depositPct / 100;
// Menú a elección para grupos de GROUP_MIN personas o más (carta "Menú Navideño").
export const GROUP_MIN = 10;
export const MENU = [
  { key: "m_entrada", title: "Entrada", pick: 1, options: [
    ["Burrito Sabanero de Belén", "Pollo, queso fundido y cebolla caramelizada, con salsa de pimiento rojo asado y un toque de fréjol."],
    ["Ceviche de Camarón: Brisa de Navidad", "Camarones con vibrantes notas de limón y naranja que despiertan el paladar."],
    ["Delicia Limeña de los Reyes", "Suave puré con un toque de limón y delicado pescado al vapor."],
    ["Bruschettas de Gala Navideña", "Pan crujiente, cremosos quesos y un fresco toque de tomate y cebolla encurtidos."]] },
  { key: "m_proteinas", title: "Platos principales", pick: 2, options: [
    ["Medallón de Pavo del Banquete Real", "Pavo al horno de sabor delicado y presentación elegante para celebrar la Navidad."],
    ["Medallón de Picaña: El Oro de Melchor", "El sabor de la picaña en un medallón digno de tu banquete navideño."],
    ["Chuleta del Festín de Nochebuena", "Dorada a la plancha y perfumada con finas hierbas."],
    ["Cordon Bleu: Tesoro de Navidad", "Pollo crujiente con un delicioso corazón de jamón y queso."],
    ["Filete de Pernil: Tradición del Reino", "Un filete de pernil para disfrutar el sabor de la tradición en tu banquete navideño."]] },
  { key: "m_guarniciones", title: "Guarniciones", pick: 2, options: [
    ["Arroz a la Coca-Cola: Tradición de Nochebuena", "Arroz con cabello de ángel y ese toque dulce que sabe a Navidad."],
    ["Morito de la Fiesta Navideña", "Arroz amarillo con tiernos granos de choclo para acompañar el festín."],
    ["Papa al Horno: Regalo de Navidad", "Cremosa por dentro, con tentador queso gratinado y tocino."],
    ["Papitas Baby de la Mesa Real", "Salteadas en mantequilla y finas hierbas, deliciosas en cada bocado."],
    ["Arroz Confeti de Navidad", "Arroz coloreado con albahaca y pimientos que alegran la mesa."]] },
  { key: "m_salsas", title: "Salsas", pick: 2, options: [
    ["Rubí de los Reyes", "Reducción de vino tinto"], ["Nevada de Nochebuena", "Crema de champiñones"],
    ["Glaseado de naranja y panela", ""], ["Estrella de Belén", "Mantequilla de ajo y limón"], ["Barbeque", ""]] },
  { key: "m_ensalada", title: "Ensalada", pick: 1, options: [
    ["Espirales de Fiesta Navideña", "Pasta, queso, jamón y pimientos en una deliciosa combinación festiva."],
    ["Coleslaw: Copos de Nochebuena", "Col y zanahoria crujientes con un cremoso toque dulce."],
    ["Ensalada Kingdom", "Nuestra tradicional ensalada de la casa: fresca, colorida y llena de sabor."],
    ["Jardín Púrpura de Navidad", "Col morada y zanahoria con un cremoso toque de finas hierbas."]] },
  { key: "m_postre", title: "Dulces de Navidad", pick: 1, options: [
    ["Pristiños: Encantos de Navidad", "Bocados dorados bañados en miel de panela. Dulce tradición navideña."],
    ["Tiramisú: Dulce Noche de Paz", "Un delicado postre de queso crema para endulzar tu celebración."],
    ["Mousse: Suspiro de Navidad", "Maracuyá o mora sobre base de galleta: un dulce encanto frutal."],
    ["Mosaico de Luces Navideñas", "Coloridas gelatinas abrazadas por la dulzura de la leche condensada."]] },
];
export const isGroup = guests => Number(guests) >= GROUP_MIN;
export const chosen = (d, g) => [].concat(d[g.key] || []).filter(Boolean);
export const menuRows = d => isGroup(d.guests)
  ? [["Menú", "Armado a su elección (grupo)"], ...MENU.map(g => [g.title, chosen(d, g).join(" + ")])]
  : [["Menú", "Menú de la casa: ceviche de camarón, cordon bleu y picaña, guarniciones, dos salsas y tiramisú"]];

export function summaryRows(d, c) {
  const corp = isCorporate(d);
  return [
    ["Nombre", d.name], ["WhatsApp", d.phone], ["Correo", d.email], ["Tipo de celebración", d.type],
    ...(corp ? [["Empresa", d.company], ["Cargo", d.role], ["Correo corporativo", d.corpEmail], ["Colaboradores estimados", d.staff],
      ["¿Requiere factura?", d.invoice], ["¿Decide la reserva?", d.decider], ["¿Requiere propuesta formal?", d.proposal]] : []),
    ["Fecha", longDate(d.date)], ["Hora de reserva", d.time], ["Hora de entrega del menú", d.menuTime], ["Número de asistentes", d.guests],
    ...menuRows(d),
    ["Menú navideño", money(c.price) + " por persona"], ["Inversión estimada", money(total(d.guests, c.price))],
    [`Anticipo para reservar (${c.depositPct}%)`, money(deposit(d.guests, c))],
    ["Bono por reservar antes del " + (c.bonus?.deadline || ""), bonusActive(c, todayEC()) ? c.bonus.gift : ""],
    ["Lo más importante", (d.priorities || []).join(", ")], ["Servicios adicionales de interés", (d.extras || []).join(", ")],
    ["Solicitudes especiales", d.requests], ["Requerimientos del evento", d.requirements],
    ["Ciudad o sector", d.city], ["Cómo nos conoció", d.source], ["Comentarios", d.comments],
    ["Intención de reserva", d.intent], ["Plazo estimado de confirmación", d.deadline],
  ].filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "");
}
export function whatsappMessage(d, c) {
  const head = isCorporate(d) ? "🎄 SOLICITUD DE COTIZACIÓN NAVIDEÑA " : "🎄 SOLICITUD DE RESERVACIÓN NAVIDEÑA ";
  return [head + c.year, "KINGDOM HOUSE RESTAURANTE PREMIUM", "",
    ...summaryRows(d, c).map(([k, v]) => `${k}: ${v}`), "",
    "Deseo confirmar la disponibilidad y conocer el proceso para formalizar mi reservación."].join("\n");
}
export const whatsappUrl = (num, msg) => num ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}` : "";
