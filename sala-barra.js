/* Cocteles y licores del menú vigente (páginas 14, 16 y 17 del PDF) */
(function(){
  var M = window.MENU;
  M.cats.push({id:"cocteles",name:"Cocteles"},{id:"cervezas",name:"Cervezas"},{id:"vinos",name:"Vinos y sangrías"},{id:"licores",name:"Licores"});
  var n = 0;
  function add(cat,name,price,opts){ M.items.push({id:"x"+(++n),cat:cat,name:name,price:price,opts:opts||null}); }
  function sab(a){ return a.map(function(l){return {l:l};}); }
  ["Moscow Mule","Medias de Seda","Tropical Kingdom","Paloma"].forEach(function(x){add("cocteles",x,8.75);});
  ["Ice Kingdom","Piña Shake Gold","Monkingdom"].forEach(function(x){add("cocteles",x,12.9);});
  add("cocteles","Mojito",6.5,sab(["Clásico","Frutos rojos","Maracuyá"]));
  add("cocteles","Daiquirí",6.5,sab(["Clásico","Frutos rojos","Maracuyá"]));
  ["Cuba Libre","Tequila Sunrise","Screw Driver","Amaretto Naranja","Caipirinha"].forEach(function(x){add("cocteles",x,6.5);});
  add("cocteles","Margarita",7.5,sab(["Clásica","Frutos rojos","Maracuyá"]));
  add("cocteles","Gin Tonic",7.5,sab(["Frutos rojos","Pepino","Limón"]));
  add("cocteles","Whisky Sour",7.5); add("cocteles","Pisco Sour",7.5);
  [["Club Premium",3.9],["Pilsener",3.9],["Corona",4.9],["Heineken",4.9],["Stella Artois",4.9],["Artesanal Rubia 330 ml",5.5],["Artesanal Negra 330 ml",5.5],["Artesanal Roja 330 ml",5.5]].forEach(function(x){add("cervezas",x[0],x[1]);});
  add("cervezas","Michelada",5.5,sab(["Clásica","Frutos rojos","Maracuyá"])); add("cervezas","Michelada Kingdom Supreme",8.5);
  [["Copa de sangría",5.5],["1/2 jarra de sangría",13.5],["Jarra de sangría",21.9],["Copa de vino hervido",6.25],["Jarra de vino hervido",23.9],["Copa de champagne",3.25],["Botella de champagne",20.9],["Copa de vino de la casa",4.5],["Vino de la casa",20.9],["Casillero del Diablo",44.9],["1865",78.9],["Gato Negro",25.75],["Gato Negro Tinto Dulce",20.9],["Benjamín Malbec",35.9],["Blue Nun 24K Gold",37.5]].forEach(function(x){add("vinos",x[0],x[1]);});
  [["Ballantines",5.9,50],["Something Special",6.5,55],["Johnnie Walker Red",6.5,55],["Johnnie Walker Black",9.5,90],["Old Parr",9.5,90],["Buchanan's",9.5,90],["Jack Daniel's",9.5,90],["Grant's",5.9,50],["Monkey Shoulder",9.5,90],["Aguardiente Antioqueño",5.5,48],["Tequila Charro",6.5,52],["José Cuervo",9.5,85],["Gran Malo",9.5,75],["Ron Bacardí",5.5,48],["Gin W",5.5,48],["Gin Bombay",8.5,70],["Gin Hendrick's",9.5,75],["Baileys",6.5,58],["Amarula",5.5,52],["Jägermeister",6.5,80]].forEach(function(x){add("licores",x[0],null,[{l:"Vaso",p:x[1]},{l:"Botella",p:x[2]}]);});
})();
