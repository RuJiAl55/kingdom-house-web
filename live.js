// Lee carta y ajustes publicados desde Supabase. Si falla, la web sigue con la carta estática.
(() => {
  const SB = window.SB, H = { apikey: SB.key, Authorization: "Bearer " + SB.key };
  const get = p => fetch(SB.url + "/rest/v1/" + p, { headers: H }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const limit = (p, ms = 5000) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error("timeout")), ms))]);
  window.MENU_READY = (async () => {
    try {
      const [cats, items, sets] = await limit(Promise.all([get("categories?select=*&order=sort"), get("menu_items?select=*&order=sort"), get("settings?select=*")]));
      sets.forEach(s => { if (s.key === "whatsapp" && s.value) window.KH.whatsapp = String(s.value).replace(/\D/g, ""); });
      document.querySelectorAll("a[data-wa]").forEach(a => a.href = `https://wa.me/${KH.whatsapp}?text=${encodeURIComponent(a.dataset.wa)}`);
      const M = window.MENU;
      if (!M || !items.length) return;
      const base = new Map(M.cats.map(c => [c.id, c]));
      M.cats = cats.filter(c => !c.hidden).map(c => ({ style: "card", iva: false, ...(base.get(c.id) || {}), id: c.id, name: c.name, note: c.note }));
      const bi = new Map(M.items.map(i => [i.id, i]));
      M.items = items.filter(i => !i.hidden && M.cats.some(c => c.id === i.cat)).map(i => ({ ...(bi.get(i.id) || {}), id: i.id, cat: i.cat, name: i.name, desc: i.descr || "", price: i.price == null ? null : Number(i.price), img: i.img || null, opts: i.opts || null, available: i.available !== false }));
      M.live = true;
    } catch (e) { /* carta estática */ }
  })();
})();
