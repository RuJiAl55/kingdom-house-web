/* Comandas compartidas entre mesero y cocina. ES5 para que funcione en televisores.
   Con ?demo en la dirección trabaja solo en este equipo (localStorage), sin tocar la base de datos. */
(function () {
  var SB = window.SB, demo = /[?&]demo/.test(location.search) || !SB || !SB.url, KEY = "kh_cocina_demo";

  function leer() { try { return JSON.parse(localStorage.getItem(KEY)) || { sig: 1, comandas: [] }; } catch (e) { return { sig: 1, comandas: [] }; } }
  function guardar(d) { localStorage.setItem(KEY, JSON.stringify(d)); }

  var local = {
    kh_cocina_pedir: function (a) {
      var d = leer(), c = { id: d.sig++, mesa: a.p_mesa, nota: a.p_nota || "", creada: Date.now(), platos: [] };
      a.p_items.forEach(function (i) { for (var n = 0; n < i.cant; n++) c.platos.push({ id: d.sig++, plato: i.plato, listo: null, servido: null }); });
      d.comandas.push(c); guardar(d); return c.id;
    },
    kh_cocina_estado: function () {
      return { ahora: Date.now(), comandas: leer().comandas.filter(function (c) { return c.platos.some(function (p) { return !p.servido; }); }) };
    },
    kh_cocina_marcar: function (a) {
      var d = leer();
      d.comandas.forEach(function (c) {
        c.platos.forEach(function (p) {
          if (a.p_ids.indexOf(p.id) < 0) return;
          if (a.p_estado === "listo") p.listo = p.listo || Date.now();
          else if (a.p_estado === "pendiente") { p.listo = null; p.servido = null; }
          else { p.listo = p.listo || Date.now(); p.servido = Date.now(); }
        });
      });
      guardar(d);
    }
  };

  function llamar(fn, args, ok, mal) {
    if (demo) { setTimeout(function () { var r = local[fn](args); if (ok) ok(r); }, 0); return; }
    var x = new XMLHttpRequest();
    x.open("POST", SB.url + "/rest/v1/rpc/" + fn, true);
    x.setRequestHeader("apikey", SB.key);
    x.setRequestHeader("Authorization", "Bearer " + SB.key);
    x.setRequestHeader("Content-Type", "application/json");
    x.timeout = 8000;
    x.onload = function () { if (x.status >= 200 && x.status < 300) { if (ok) ok(x.responseText ? JSON.parse(x.responseText) : null); } else if (mal) mal(x.status); };
    x.onerror = x.ontimeout = function () { if (mal) mal(0); };
    x.send(JSON.stringify(args));
  }

  var audio = null;
  window.COMANDAS = {
    demo: demo,
    llamar: llamar,
    esc: function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); },
    reloj: function (ms) { var s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60); s %= 60; return m + ":" + (s < 10 ? "0" : "") + s; },
    activarSonido: function () { var A = window.AudioContext || window.webkitAudioContext; if (A) { audio = audio || new A(); if (audio.resume) audio.resume(); } this.sonar(2); },
    sonar: function (veces) {
      if (!audio) return;
      for (var i = 0; i < veces; i++) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.28;
        o.frequency.value = 880; g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.23);
      }
    }
  };
})();
