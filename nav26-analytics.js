// Nada se carga ni se mide sin consentimiento. Nunca se envían datos personales a plataformas publicitarias.
import { SITE } from "./nav26-config.js";
import { dbReady, rpc } from "./nav26-data.js";
const get = (s, k) => { try { return s.getItem(k); } catch { return null; } };
const put = (s, k, v) => { try { s.setItem(k, v); } catch {} };
export const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
const session = get(sessionStorage, "kh_sid") || uuid(); put(sessionStorage, "kh_sid", session);

const q = new URLSearchParams(location.search);
const found = {};
["utm_source","utm_medium","utm_campaign","utm_content","utm_term","fbclid","gclid"].forEach(k => { if (q.get(k)) found[k] = q.get(k).slice(0, 200); });
let saved = {}; try { saved = JSON.parse(get(sessionStorage, "kh_attr") || "{}"); } catch {}
export const attribution = { ...saved, ...found };
if (!attribution.referrer && document.referrer) attribution.referrer = document.referrer.split("?")[0].slice(0, 200);
put(sessionStorage, "kh_attr", JSON.stringify(attribution));

export const consent = () => get(localStorage, "kh_consent") === "yes";
const queue = [];
let loaded = false;
const script = src => { const s = document.createElement("script"); s.async = true; s.src = src; document.head.append(s); };
function load() {
  if (loaded) return; loaded = true;
  window.dataLayer = window.dataLayer || [];
  if (SITE.gtmId) { dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" }); script("https://www.googletagmanager.com/gtm.js?id=" + SITE.gtmId); }
  if (SITE.ga4Id) { window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", SITE.ga4Id); script("https://www.googletagmanager.com/gtag/js?id=" + SITE.ga4Id); }
  if (SITE.metaPixelId) {
    const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    f.queue = []; f.loaded = true; f.version = "2.0"; script("https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", SITE.metaPixelId); fbq("track", "PageView");
  }
}
const STANDARD = { lead: "Lead", whatsapp_click: "Contact" };
function send({ name, params, id }) {
  window.dataLayer?.push({ event: "kh_" + name, ...params, event_id: id });
  if (SITE.ga4Id) window.gtag?.("event", name === "lead" ? "generate_lead" : name, params);
  if (SITE.metaPixelId) window.fbq?.(STANDARD[name] ? "track" : "trackCustom", STANDARD[name] || name, params, { eventID: id });
  if (dbReady()) rpc("kh_track_event", { p_session: session, p_name: name, p_attr: attribution }).catch(() => {});
  if (SITE.capiEndpoint && STANDARD[name]) {
    const cookie = n => document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]+)"))?.[1];
    fetch(SITE.capiEndpoint, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_name: STANDARD[name], event_id: id, url: location.origin + location.pathname, fbp: cookie("_fbp"), fbc: cookie("_fbc") }) }).catch(() => {});
  }
}
export function track(name, params = {}, id = uuid()) {
  const e = { name, params, id };
  if (consent()) send(e); else queue.push(e);
}
export function setConsent(yes) {
  put(localStorage, "kh_consent", yes ? "yes" : "no");
  if (yes) { load(); queue.splice(0).forEach(send); } else queue.length = 0;
}
export const consentAnswered = () => get(localStorage, "kh_consent") !== null;
if (consent()) load();
