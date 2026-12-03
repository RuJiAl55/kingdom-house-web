export function metrics(leads, ev = {}) {
  const ok = leads.filter(l => l.status === "Reserva confirmada");
  const sum = (a, f) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const open = leads.filter(l => !["Reserva confirmada","Reserva cancelada","Cliente no convertido"].includes(l.status));
  const dates = {}, camp = {};
  for (const l of leads) {
    dates[l.event_date] = (dates[l.event_date] || 0) + l.guests;
    const name = l.attribution?.utm_campaign || "Sin campaña";
    const c = camp[name] ||= { name, leads: 0, confirmed: 0, revenue: 0 };
    c.leads++; if (l.status === "Reserva confirmada") { c.confirmed++; c.revenue += Number(l.confirmed_amount) || 0; }
  }
  const revenue = sum(ok, l => l.confirmed_amount);
  return {
    visitors: ev.visitors || 0, started: ev.started || 0, completed: ev.completed || 0, whatsapp: ev.whatsapp || 0,
    leads: leads.length, hot: leads.filter(l => l.temperature === "Caliente").length,
    qualified: leads.filter(l => l.score >= 45).length, corporate: leads.filter(l => l.corporate).length,
    confirmed: ok.length, confirmedGuests: sum(ok, l => l.confirmed_guests),
    potential: sum(open, l => l.estimate), revenue,
    conversion: leads.length ? Math.round(ok.length / leads.length * 1000) / 10 : 0,
    average: ok.length ? revenue / ok.length : 0,
    dates: Object.entries(dates).sort((a, b) => b[1] - a[1]).slice(0, 8),
    campaigns: Object.values(camp).sort((a, b) => b.revenue - a.revenue || b.confirmed - a.confirmed || b.leads - a.leads),
  };
}
export function duplicates(leads) {
  const seen = {}, out = new Set();
  for (const l of leads) for (const k of [l.phone, String(l.email || "").toLowerCase()]) {
    if (!k) continue;
    if (seen[k]) { out.add(l.id); out.add(seen[k]); } else seen[k] = l.id;
  }
  return out;
}
export function toCSV(rows) {
  const cols = ["created_at","name","phone","email","type","company","guests","event_date","time_slot","estimate","intent","deadline","score","temperature","size_class","corporate","status","owner","notes","confirmed_guests","confirmed_amount","utm_source","utm_campaign"];
  const cell = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  return "﻿" + [cols.join(","), ...rows.map(r => cols.map(c => cell(c.startsWith("utm_") ? r.attribution?.[c] : r[c])).join(","))].join("\r\n");
}
