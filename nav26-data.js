import { SITE, CAMPAIGN } from "./nav26-config.js";
export const dbReady = () => !!(SITE.supabaseUrl && SITE.supabaseAnonKey);
export async function rpc(fn, body, token) {
  const r = await fetch(`${SITE.supabaseUrl}/rest/v1/rpc/${fn}`, {
    method: "POST", keepalive: true,
    headers: { apikey: SITE.supabaseAnonKey, Authorization: `Bearer ${token || SITE.supabaseAnonKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || "Error " + r.status);
  return r.status === 204 ? null : r.json();
}
export async function loadCampaign() {
  if (!dbReady()) return CAMPAIGN;
  try { return { ...CAMPAIGN, ...(await rpc("kh_public_content")) }; } catch { return CAMPAIGN; }
}
