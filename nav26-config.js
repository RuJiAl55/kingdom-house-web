// ARCHIVO CENTRAL DE CONFIGURACIÓN. Todo lo editable de la campaña está aquí.
// Con Supabase conectado, "campaign" puede editarse desde el panel (/admin/) y prevalece sobre este archivo.
// Estas claves son PÚBLICAS. Nunca coloque aquí la service_role key ni el token de Conversions API.
export const SITE = {
  supabaseUrl: globalThis.SB?.url || "",   // tomado de config.js del sitio
  supabaseAnonKey: globalThis.SB?.key || "",
  metaPixelId: "",
  ga4Id: "",            // G-XXXXXXX
  gtmId: "",            // GTM-XXXXXXX
  capiEndpoint: "",     // "/api/capi" cuando configure las variables en Vercel
  // Número tomado del enlace oficial https://wa.link/29rxqv (redirige a este número).
  whatsappNumber: "593987427586",
  whatsappShortLink: "https://wa.link/29rxqv",
  address: "Av. Llira Ñan y Av. Amaru Ñan, frente a la Plataforma Gubernamental del Sur, Quitumbe, Quito, Ecuador",
  mapQuery: "Kingdom House Restaurante, Av. Llira Ñan y Amaru Ñan, Quitumbe, Quito",
  privacyContact: "",   // correo para solicitudes de datos personales (pendiente)
  legalName: "Kingdom House Restaurante Premium",
  socials: [],          // [{label:"Instagram", url:"https://..."}] solo enlaces reales
};

export const CAMPAIGN = {
  year: 2026,
  price: 30,
  depositPct: 50,   // anticipo para reservar, sobre el total
  // Bono por reservar antes del 15 de diciembre. Se oculta solo después de "until" (hora de Quito).
  bonus: { until: "2026-12-14", deadline: "15 de diciembre", gift: "brindis de cortesía y un arreglo frutal en su mesa" },
  // Horas que puede elegir el cliente, cada media hora: [primera, última].
  tableHours: 3,
  slots: ["11h00", "23h30"],
  specialSlots: ["11h00", "23h30"],
  showTime: "20h30",
  specialDates: ["2026-12-18", "2026-12-19", "2026-12-24", "2026-12-25"],
  specialHours: "18h00 a 00h00",
  // foto: ruta como "nav26-artista-milton.jpg". Vacío = tarjeta sin fotografía.
  artists: [
    { date: "2026-12-11", name: "Milton Lara", genre: "Vallenato", foto: "nav26-flyer-11.jpg" },
    { date: "2026-12-18", name: "Juan José", genre: "Tributo a Juan Gabriel", foto: "nav26-flyer-18.jpg" },
    { date: "2026-12-19", name: "Patrick Valencia", genre: "Tributo a Romeo Santos y Aventura", foto: "nav26-flyer-19.jpg" },
    { date: "2026-12-24", name: "Santiago Gallegos", genre: "Tributo a Leo Dan", foto: "nav26-flyer-24.jpg" },
    { date: "2026-12-25", name: "Artista sorpresa", genre: "Una sorpresa de Navidad", foto: "nav26-flyer-25.jpg" },
  ],
  // Solo información real. {"2026-12-24": "Sin disponibilidad"} o "Últimos espacios".
  availability: {},
  // Fotografía real del plato fuerte (3 porciones de cordon bleu, picaña en rodajas, guarniciones y dos salsas).
  menuPhoto: "",
  reviews: [],          // [{texto, autor, fuente}] únicamente reseñas verificadas
  videos: [
    { src: "nav26-reel.mp4", poster: "nav26-poster-reel.jpg", title: "Navidad en Kingdom House" },
    { src: "nav26-brilla.mp4", poster: "nav26-poster-brilla.jpg", title: "Kingdom House brilla" },
    { src: "nav26-promo.mp4", poster: "nav26-poster-promo.jpg", title: "Nuestra Navidad", wide: true },
    { src: "nav26-envivo.mp4", poster: "nav26-poster-envivo.jpg", title: "Noches con música en vivo", wide: true },
    { src: "nav26-artistas.mp4", poster: "nav26-poster-artistas.jpg", title: "Artistas en celebraciones anteriores", wide: true },
  ],
  gallery: [
    ["show-chispas", "Banda en vivo con luces en nuestro escenario"], ["brindis", "Un brindis de grupo en Kingdom House"],
    ["mesa-navidena", "Mesa navideña con arreglo frutal"], ["evento-salon", "Celebración en nuestro salón"],
    ["grupo-arbol", "Un grupo junto al árbol de Navidad"], ["salon-montado", "Salón montado para un evento"],
    ["mesa-reservada", "Mesa reservada y decorada"], ["salon-mesas", "Mesas listas para celebrar"],
    ["letrero", "Nuestro letrero en el salón"], ["pareja-parrilla", "Una pareja compartiendo la parrilla"],
    ["pareja", "Una velada en pareja"], ["show-navidad", "Show navideño"],
  ],
};
