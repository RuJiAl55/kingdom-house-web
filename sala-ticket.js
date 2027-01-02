/* Texto de los tickets. 48 columnas = papel 80 mm, 32 = papel 58 mm (ancho por confirmar con una impresión real). */
var T=(function(){
  var IMPRESORAS=[
    {id:"cocina",nombre:"Cocina (3nStar)",col:48,area:"cocina"},
    {id:"barra",nombre:"Barra (3nStar)",col:48,area:"barra"},
    {id:"pos",nombre:"POS V3",col:32,area:null}
  ];
  function partir(s,col){ var out=[],l=""; String(s).split(" ").forEach(function(p){ while(p.length>col){ if(l){out.push(l);l="";} out.push(p.slice(0,col)); p=p.slice(col); } if((l+" "+p).trim().length>col){out.push(l);l=p;} else l=(l+" "+p).trim(); }); if(l) out.push(l); return out; }
  function lado(a,b,col){ var f=partir(a,col-b.length-1), u=f.pop()||""; f.push(u+new Array(col-u.length-b.length+1).join(" ")+b); return f; }
  /* La impresora de un área imprime comanda (solo lo suyo, sin precios); el POS imprime la precuenta. */
  function armar(imp,mesa,mesero,items){
    var col=imp.col, raya=new Array(col+1).join("-"), total=0;
    var L=["KINGDOM HOUSE", imp.area?"COMANDA "+imp.area.toUpperCase():"PRECUENTA", K.nombreMesa(mesa)+" · "+mesero, new Date().toLocaleString("es-EC"), raya];
    var usados=items.filter(function(i){return i.estado!=="anulado"&&(!imp.area||i.area===imp.area);});
    if(!usados.length) return null;
    usados.forEach(function(i){
      if(imp.area){ L=L.concat(partir(i.cant+" x "+i.nombre,col)); if(i.nota) L=L.concat(partir("  * "+i.nota,col)); }
      else { total+=i.cant*i.precio; L=L.concat(lado(i.cant+" x "+i.nombre,K.plata(i.cant*i.precio),col)); }
    });
    if(!imp.area){ L.push(raya); L=L.concat(lado("TOTAL",K.plata(total),col)); L.push("No es comprobante de venta"); }
    return L.join("\n");
  }
  return {IMPRESORAS:IMPRESORAS,armar:armar};
})();

/* Impresión: solo funciona dentro de la app Android (window.KHPrinter). La IP se guarda en cada equipo. */
T.ip=function(id,v){ if(v!==undefined) localStorage.setItem("kh_ip_"+id,v.trim()); var g=localStorage.getItem("kh_ip_"+id); return g||""; };
T.imprimir=function(imp,texto){
  if(imp.id==="pos"){ if(!texto||!window.KHPrinter||!window.KHPrinter.imprimirPos) return false; window.KHPrinter.imprimirPos(texto); return true; }
  var ip=T.ip(imp.id);
  if(!texto||!window.KHPrinter||!ip) return false;
  window.KHPrinter.imprimir(ip,texto); return true;
};
T.enPos=function(v){ if(v!==undefined) localStorage.setItem("kh_pos_comandas",v?"1":""); return localStorage.getItem("kh_pos_comandas")==="1"; };
T.comandas=function(mesa,mesero,items){
  if(T.enPos()) ["cocina","barra"].forEach(function(a){ T.imprimir({id:"pos"},T.armar({col:32,area:a},mesa,mesero,items)); });
  T.IMPRESORAS.forEach(function(p){ if(p.area) T.imprimir(p,T.armar(p,mesa,mesero,items)); });
};
