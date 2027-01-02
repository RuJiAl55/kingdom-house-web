/* Servicio en vivo: pedidos y reservas desde la base de datos, solo con sesión iniciada. ES5 para televisores. */
var K = (function(){
  var URL="https://nlyxmjhvzcaepkymqfus.supabase.co", CLAVE="sb_publishable_jx5OL5tBJxBWsh_KdDSbsA_hcYFSFQj", SES="kh_sala_sesion";
  var BARRA={bebidas:1,cocteles:1,cervezas:1,vinos:1,licores:1};
  var MESAS=[], i;
  for(i=1;i<=17;i++) MESAS.push({id:"I"+i,zona:"Zona interna",num:i});
  for(i=1;i<=4;i++)  MESAS.push({id:"E"+i,zona:"Zona externa",num:i});
  var cache={comandas:[],reservas:[]}, desfase=0, ultimo="", oyentes=[], reloj=null;

  function sesion(){ try{ return JSON.parse(localStorage.getItem(SES)); }catch(e){ return null; } }
  function pedir(ruta,cuerpo,token,listo){
    var x=new XMLHttpRequest();
    x.open("POST",URL+ruta); x.timeout=12000;
    x.setRequestHeader("apikey",CLAVE); x.setRequestHeader("Content-Type","application/json");
    if(token) x.setRequestHeader("Authorization","Bearer "+token);
    x.onload=function(){ var d=null; try{ d=JSON.parse(x.responseText); }catch(e){} listo(x.status,d); };
    x.onerror=x.ontimeout=function(){ listo(0,null); };
    x.send(JSON.stringify(cuerpo||{}));
  }
  function guardarSesion(d){ localStorage.setItem(SES,JSON.stringify({a:d.access_token,r:d.refresh_token,vence:Date.now()+(d.expires_in-60)*1000})); }
  function conToken(listo){
    var s=sesion(); if(!s) return entrar();
    if(Date.now()<s.vence) return listo(s.a);
    pedir("/auth/v1/token?grant_type=refresh_token",{refresh_token:s.r},null,function(st,d){
      if(st===200){ guardarSesion(d); listo(d.access_token); }
      else if(st===400||st===401){ localStorage.removeItem(SES); entrar(); }
      else listo(null);
    });
  }
  function rpc(fn,args,listo){
    conToken(function(t){
      if(!t) return listo(false,null);
      pedir("/rest/v1/rpc/"+fn,args,t,function(st,d){
        if(st===401){ var s=sesion(); if(s){ s.vence=0; localStorage.setItem(SES,JSON.stringify(s)); } }
        listo(st>=200&&st<300,d);
      });
    });
  }
  function aviso(texto){
    var a=document.getElementById("kh-estado");
    if(!a){ a=document.createElement("div"); a.id="kh-estado"; a.style.cssText="position:fixed;right:8px;top:2px;z-index:8;font-size:11px;color:#9fd8a8;pointer-events:none"; document.body.appendChild(a); }
    a.textContent=texto; a.style.color=texto.indexOf("●")===0?"#9fd8a8":"#ff9d8f";
  }
  function entrar(){
    if(document.getElementById("kh-entrar")) return;
    var f=document.createElement("form"); f.id="kh-entrar";
    f.style.cssText="position:fixed;top:0;left:0;right:0;bottom:0;z-index:9;background:#0b0907;overflow:auto;padding:40px 20px;text-align:center";
    f.innerHTML='<div style="max-width:340px;margin:auto"><div class="logo"></div><h1>KINGDOM APP</h1><p style="margin:10px 0">Ingrese con su nombre y contraseña</p>'+
      '<input id="kh-correo" type="text" placeholder="Nombre" autocapitalize="none" autocorrect="off" autocomplete="username" required style="width:100%;padding:12px;margin:6px 0;background:#17130e;border:1px solid #4a3d22;border-radius:10px;color:#f4ecdc">'+
      '<input id="kh-clave" type="password" placeholder="Contraseña" autocomplete="current-password" required style="width:100%;padding:12px;margin:6px 0;background:#17130e;border:1px solid #4a3d22;border-radius:10px;color:#f4ecdc">'+
      '<button class="oro" type="submit" style="width:100%">Ingresar</button><p id="kh-error" style="color:#ff9d8f;margin-top:10px"></p></div>';
    f.onsubmit=function(e){
      e.preventDefault();
      var err=document.getElementById("kh-error"); err.textContent="Ingresando…";
      /* Un nombre sin @ es una cuenta del equipo; con @ es la cuenta del administrador. */
      var quien=document.getElementById("kh-correo").value.trim().toLowerCase(), correo=quien.indexOf("@")>=0?quien:quien+"@kingdomhousepremium.com";
      pedir("/auth/v1/token?grant_type=password",{email:correo,password:document.getElementById("kh-clave").value},null,function(st,d){
        if(st!==200){ err.textContent=st===0?"Sin internet. Intente otra vez.":"Nombre o contraseña incorrectos."; return; }
        guardarSesion(d); localStorage.setItem("kh_sala_usuario",quien);
        rpc("kh_s_estado",{},function(ok){
          if(!ok){ localStorage.removeItem(SES); err.textContent="Esta cuenta no tiene permiso para el servicio."; return; }
          f.parentNode.removeChild(f); refrescar();
        });
      });
    };
    document.body.appendChild(f);
  }
  function refrescar(){
    clearTimeout(reloj);
    if(!sesion()) return entrar();
    rpc("kh_s_estado",{},function(ok,d){
      if(ok&&d){
        aviso("● En vivo");
        desfase=d.ahora-Date.now(); cache=d;
        var firma=JSON.stringify([d.comandas,d.reservas]);
        if(firma!==ultimo){ ultimo=firma; for(var n=0;n<oyentes.length;n++) oyentes[n](); }
      } else aviso("Sin conexión, reintentando…");
      clearTimeout(reloj); reloj=setTimeout(refrescar,2000);
    });
  }
  function accion(fn,args,listo){
    rpc(fn,args,function(ok){ if(!ok) aviso("No se guardó. Revise el internet."); if(listo) listo(ok); refrescar(); });
  }
  setTimeout(refrescar,0);
  return {
    MESAS:MESAS, MESEROS:["Ender","Mapper","Mateo"], COCINA:["Margarita","Jenny","Rosemary"],
    area:function(cat){ return BARRA[cat]?"barra":"cocina"; },
    leer:function(){ return cache; },
    ahora:function(){ return Date.now()+desfase; },
    alCambiar:function(f){ oyentes.push(f); },
    ref:function(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,10); },
    /* ref se repite en los reintentos: así un pedido no entra dos veces. */
    enviar:function(ref,mesa,mesero,items,listo){ accion("kh_s_pedir",{p_ref:ref,p_mesa:mesa,p_mesero:mesero,p_items:items},listo); },
    marcar:function(cid,idx,estado,quien){
      cache.comandas.forEach(function(c){ if(c.id!==cid||!c.items[idx]) return; var it=c.items[idx];
        accion("kh_s_marcar",{p_item:it.id,p_estado:estado,p_quien:quien||""}); });
    },
    cerrarMesa:function(mesa){ accion("kh_s_cerrar",{p_mesa:mesa}); },
    /* Nombre del mesero que inició sesión, si la cuenta es de un mesero. */
    usuario:function(){ var u=localStorage.getItem("kh_sala_usuario")||""; var m=["Ender","Mapper","Mateo"].filter(function(n){return n.toLowerCase()===u;})[0]; return sesion()&&m?m:null; },
    salir:function(){ localStorage.removeItem("kh_sala_usuario"); sessionStorage.removeItem("kh_mesero"); localStorage.removeItem(SES); location.reload(); },
    esc:function(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); },
    plata:function(n){ return "$"+Number(n).toFixed(2); },
    nombreMesa:function(id){ return (id.charAt(0)==="E"?"Externa ":"Mesa ")+id.slice(1); }
  };
})();
