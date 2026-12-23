// Genera las guías de remodelaciones. Para cambiar un precio o una respuesta: editar aquí y correr
//   node herramientas/guias.js
// PRECIO_GV: escribir el valor propio (texto) para que sea la primera respuesta de la página. Vacío = no se muestra.
const fs = require('fs'), path = require('path')
const SITIO = 'https://gv-inmobiliaria-r5xj.vercel.app'
const ACTUALIZADO = '2026-12-23', FECHA = 'diciembre de 2026'
const PRECIO_GV = { pintura: '', pisos: '', decks: '', cortavistas: '', 'puesta-a-punto': '' }

const GUIAS = [
  { id: 'pintura', nombre: 'Pintura', foto: 'terraza', cotiza: 'pintura',
    titulo: '¿Cuánto cuesta pintar una casa en Santiago?', enlace: '¿Cuánto cuesta pintar una casa en Huechuraba, Chicureo o Santiago?',
    respuesta: 'Como referencia, pintar cuesta entre $5.900 y $11.800 por metro cuadrado pintado, con materiales, mano de obra e IVA. El valor más bajo corresponde a látex a dos manos y el más alto a pintura texturada para exterior. Si los muros necesitan reparación, el valor sube.',
    tabla: [['Látex, dos manos', '$5.900 a $7.800'], ['Pintura texturada exterior (martelina)', '$10.200 a $11.800']],
    fuente: 'Valores por m² pintado, con materiales, mano de obra, gastos generales e IVA. Fuente: CalculaObra a partir de las tablas 2026 del Ministerio de Vivienda para obras con subsidio. Un trabajo particular pequeño puede costar más.',
    preguntas: [
      ['¿Cuánto cuesta pintar una casa en Huechuraba, Colina o Chicureo?', 'El valor por metro cuadrado se mueve en el mismo rango de referencia, entre $5.900 y $11.800. La comuna por sí sola no fija el precio. En Huechuraba, Colina, Chicureo y el resto de Santiago se calcula por los metros que se van a pintar y el estado de los muros. Una casa de dos pisos con fachada amplia cuesta más que una de un piso porque suma superficie y andamios.'],
      ['¿Cómo calculo los metros cuadrados que hay que pintar?', 'Suma el largo de todos los muros, multiplícalo por la altura y descuenta puertas y ventanas. Un dormitorio de 3 por 4 metros con 2,4 metros de altura tiene unos 34 m² de muro; sin puerta ni ventana quedan cerca de 30 m². Si también se pinta el cielo, agrega 12 m². La superficie que se pinta casi siempre es mayor que los metros construidos de la casa.'],
      ['¿Qué hace subir el precio?', ['Grietas, hongos, humedad o pintura suelta que hay que reparar antes.', 'Altura: fachadas de dos pisos o cajas de escala.', 'Pasar de un color oscuro a uno claro, que puede pedir más manos.', 'Pintar con la casa habitada y amoblada.', 'Sumar puertas, marcos, rejas y cielos.']],
      ['¿Qué debe decir un presupuesto de pintura?', ['Los metros cuadrados y las superficies incluidas.', 'La preparación: lijado, reparación de grietas y sellador.', 'La marca, el tipo de pintura y el número de manos.', 'Quién protege muebles y pisos, y quién retira los residuos.', 'El plazo, la forma de pago y si el valor incluye IVA.']],
      ['¿Uso látex o esmalte al agua?', 'El látex funciona bien en living, dormitorios y cielos. El esmalte al agua resiste mejor el lavado, por eso conviene en cocina, baños y pasillos. Afuera hay que usar un producto para exterior, hecho para el sol y la lluvia.'],
      ['¿Conviene pintar antes de vender o arrendar?', 'Conviene cuando hay manchas, colores muy personales o muros gastados, porque es lo primero que se nota en las fotos y en la visita. Un color claro y neutro hace que los espacios se vean más luminosos.']
    ] },
  { id: 'pisos', nombre: 'Pisos', foto: 'dormitorio', cotiza: 'cambio de piso',
    titulo: '¿Cuánto cuesta cambiar el piso de una casa?', enlace: '¿Cuánto cuesta cambiar el piso de una casa o departamento?',
    respuesta: 'Como referencia, el piso flotante instalado cuesta entre $16.600 y $49.800 por metro cuadrado, con materiales, mano de obra e IVA. El valor depende sobre todo del espesor y la calidad del piso, y sube si hay que retirar el anterior o nivelar la base.',
    tabla: [['Piso flotante de 6 mm, instalado', '$16.600 a $32.500'], ['Piso flotante de 8 mm, instalado', '$29.600 a $49.800']],
    fuente: 'Valores por m², con materiales, mano de obra, gastos generales e IVA. Fuente: CalculaObra a partir de las tablas 2026 del Ministerio de Vivienda para obras con subsidio. Un trabajo particular pequeño puede costar más.',
    preguntas: [
      ['¿Qué hace variar el precio?', ['El tipo de piso y su espesor.', 'Retirar el piso anterior y llevarse los escombros.', 'Nivelar la base si está dispareja.', 'Guardapolvos, junquillos y cubrejuntas.', 'Rebajar puertas y mover muebles.']],
      ['¿Es mejor el piso flotante o el vinílico SPC?', 'El vinílico SPC resiste mejor el agua, por eso se usa en cocinas y zonas de mucho paso. El piso flotante laminado es una alternativa cálida para living y dormitorios, pero el agua estancada lo puede hinchar. En ambos casos la base tiene que estar seca y pareja.'],
      ['¿Se puede instalar sobre el piso que ya tengo?', 'Muchas veces sí, por ejemplo sobre cerámica firme, seca y nivelada. No conviene si hay humedad, piezas sueltas o alfombra. También hay que revisar la altura final, porque las puertas pueden rozar.'],
      ['¿Cuánto material tengo que comprar?', 'Multiplica el largo por el ancho de cada espacio, súmalos y agrega cerca de un 10 % para cortes. Para 40 m² necesitas unos 44 m², que se redondean a cajas completas.'],
      ['¿Qué reviso antes de cambiar el piso en un departamento?', 'Revisa el reglamento del edificio: puede fijar horarios de trabajo y exigencias de ruido. Una manta acústica bajo el piso ayuda a reducir el sonido de las pisadas hacia el vecino de abajo.']
    ] },
  { id: 'decks', nombre: 'Decks', foto: 'quincho', cotiza: 'un deck',
    titulo: '¿Cuánto cuesta un deck por metro cuadrado?', enlace: '¿Cuánto cuesta un deck por metro cuadrado?',
    respuesta: 'Como referencia, las tablas para un deck de WPC cuestan entre $27.990 y $41.489 por metro cuadrado en tiendas chilenas. Es solo el material: la estructura, las fijaciones y la instalación se suman aparte.',
    tabla: [['Tablas de deck WPC, solo material', '$27.990 a $41.489']],
    fuente: `Fuente: precios publicados por Chile Deck y Piso Deck, ${FECHA}. No incluye estructura ni instalación.`,
    preguntas: [
      ['¿Qué se suma al precio de las tablas?', ['La estructura que sostiene el deck.', 'La preparación y nivelación del terreno o la losa.', 'Clips, tornillos y terminaciones de borde.', 'La instalación.', 'Retirar el deck anterior, si existe.']],
      ['¿Es mejor un deck de madera o de WPC?', 'La madera tiene un aspecto natural y se puede lijar y renovar, pero pide protector cada cierto tiempo. El WPC mezcla fibra de madera y plástico: no necesita barniz y se limpia con agua y jabón neutro, aunque las tablas cuestan más al comienzo que un pino impregnado.'],
      ['¿Cuántas tablas necesito?', 'Divide los metros cuadrados por lo que cubre cada tabla y agrega un 10 % para cortes. Para una terraza de 15 m² con tablas que cubren 0,31 m², son 54 tablas.'],
      ['¿Cómo se mantiene un deck de madera?', 'Se limpia, se lija donde esté áspero y se aplica un protector para exterior. El sol, la lluvia y el agua de la piscina lo gastan más rápido, así que conviene revisarlo todos los años, antes del verano.'],
      ['¿Reparo mi deck o lo cambio?', 'Se puede reparar si la estructura está firme y solo hay tablas sueltas, resecas o manchadas. Conviene cambiarlo si la estructura está podrida, se hunde al pisar o tiene muchas tablas quebradas.']
    ] },
  { id: 'cortavistas', nombre: 'Cortavistas', foto: 'cortavista', cotiza: 'un cortavista',
    titulo: '¿Cuánto cuesta instalar un cortavista?', enlace: '¿Cuánto cuesta un cortavista para patio, terraza o balcón?',
    respuesta: 'Como referencia, el material de un cortavista de WPC cuesta entre $34.148 y $46.847 por metro cuadrado. La estructura y la instalación se suman aparte y dependen del largo, la altura y dónde se fija.',
    tabla: [['WPC extruido, solo material', '$34.148'], ['WPC coextruido, solo material', '$46.847']],
    fuente: `Fuente: precios publicados por Piso Deck, ${FECHA}. No incluye estructura ni instalación.`,
    preguntas: [
      ['¿Qué material conviene?', 'La madera da calidez y pide protector cada cierto tiempo. El WPC no necesita barniz. Las celosías y los paneles con separación dejan pasar aire y luz, y ofrecen menos resistencia al viento que un panel cerrado.'],
      ['¿Qué hace variar el precio?', ['El largo y la altura.', 'El material y la separación entre tablas.', 'Fijarlo a un muro, a una losa o al suelo con pilares.', 'Reforzarlo si queda expuesto al viento.', 'Retirar el cierre anterior.']],
      ['¿Puedo instalar un cortavista en el balcón de un departamento?', 'Depende del reglamento de tu edificio, porque puede cambiar la fachada. Pide la autorización a la administración antes de comprar el material.'],
      ['¿Y en una casa en condominio?', 'Revisa el reglamento del condominio antes de partir: puede definir altura, color y material. Si el cortavista va en el deslinde, conversa también con tu vecino.'],
      ['¿Qué medidas necesito para cotizar?', 'Largo, altura y una foto del lugar donde iría. Con eso se puede orientar el material; las fijaciones se definen al ver el muro o el suelo.']
    ] },
  { id: 'puesta-a-punto', nombre: 'Puesta a punto', foto: 'living', cotiza: 'una puesta a punto',
    titulo: '¿Cómo dejo mi casa lista para vender, arrendar o entregar?', enlace: '¿Qué arreglo antes de vender, arrendar o entregar mi propiedad?',
    respuesta: 'Una puesta a punto reúne en un solo trabajo los arreglos que una propiedad necesita antes de venderla, arrendarla o entregarla: pintura, pisos, reparaciones menores y terminaciones. Se parte por lo que más se nota en las fotos y en la visita.',
    fuente: 'Valores por metro cuadrado: CalculaObra a partir de las tablas 2026 del Ministerio de Vivienda para obras con subsidio. Un trabajo particular pequeño puede costar más.',
    preguntas: [
      ['¿Cuánto cuesta una puesta a punto?', 'No tiene un precio fijo, porque depende de los arreglos que necesite cada propiedad. Se cotiza por partidas, así puedes ver cuánto cuesta cada una y decidir cuáles hacer. Como referencia por metro cuadrado, el látex a dos manos cuesta entre $5.900 y $7.800, y el piso flotante de 8 mm instalado, entre $29.600 y $49.800, con materiales, mano de obra e IVA.'],
      ['¿Qué conviene revisar primero?', ['Muros con manchas, hoyos o humedad.', 'Pisos rayados, sueltos o hinchados.', 'Llaves que gotean y sellos de baño y cocina.', 'Puertas, ventanas y chapas que no cierran bien.', 'Enchufes, interruptores y luces.', 'Terraza, rejas y jardín.']],
      ['¿Qué arreglos ayudan más antes de vender o arrendar?', 'Los que cambian la primera impresión: muros limpios y de color claro, pisos parejos, buena luz y nada que gotee o no cierre. Una remodelación grande antes de vender no siempre se recupera en el precio.'],
      ['¿Cómo entrego un departamento arrendado?', 'Compara el estado actual con el acta o las fotos de cuando lo recibiste, y revisa lo que dice tu contrato. Haz una lista de lo que hay que reparar, guarda fotos del antes y el después, y firma un acta al entregar las llaves.'],
      ['¿Me ayudan también a publicarla?', 'Sí. GV Inversora también trabaja con venta y arriendo de propiedades, así que podemos dejarla lista y publicarla después.']
    ] }
]

const e = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const texto = r => Array.isArray(r) ? r.join(' ') : r
const html = r => Array.isArray(r) ? `<ul>${r.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : `<p>${e(r)}</p>`
const dir = path.join(__dirname, '..', 'remodelaciones')

for (const g of GUIAS) {
  const url = `${SITIO}/remodelaciones/${g.id}`, gv = PRECIO_GV[g.id]
  const resp = gv ? `${gv} ${g.respuesta}` : g.respuesta
  const desc = resp.length > 155 ? resp.slice(0, resp.lastIndexOf(' ', 152)).replace(/[,.:;]$/, '') + '…' : resp
  const datos = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'FAQPage', '@id': url + '#preguntas', url, inLanguage: 'es-CL', dateModified: ACTUALIZADO, mainEntity: [[g.titulo, resp], ...g.preguntas].map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: texto(r) } })) },
    { '@type': 'Service', name: g.nombre, serviceType: g.nombre, url, provider: { '@id': SITIO + '/#empresa' }, areaServed: ['Huechuraba', 'Colina', 'Chicureo', 'Región Metropolitana de Santiago'] },
    { '@type': 'BreadcrumbList', itemListElement: [['Inicio', '/'], ['Remodelaciones', '/remodelaciones'], [g.nombre, '/remodelaciones/' + g.id]].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITIO + p })) }
  ] }
  fs.writeFileSync(path.join(dir, g.id + '.html'), `<!DOCTYPE html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(g.titulo)} | GV Inversora</title>
<meta name="description" content="${e(desc)}">
<meta property="og:type" content="article">
<meta property="og:locale" content="es_CL">
<meta property="og:title" content="${e(g.titulo)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITIO}/assets/img/compartir.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="stylesheet" href="/assets/site.css">
<script type="application/ld+json">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>
</head>
<body data-marca="home">
<header data-nav></header>
<main>
<section class="corta guia-foto"><img src="/assets/img/${g.foto}.webp" alt="" fetchpriority="high"><h1>${e(g.titulo)}</h1></section>
<article class="guia">
${gv ? `<p class="resumen">${e(gv)}</p>\n<p>${e(g.respuesta)}</p>` : `<p class="resumen">${e(g.respuesta)}</p>`}
${g.tabla ? `<table><thead><tr><th>Trabajo</th><th>Referencia por m²</th></tr></thead><tbody>${g.tabla.map(([a, b]) => `<tr><td>${e(a)}</td><td>${e(b)}</td></tr>`).join('')}</tbody></table>\n<p class="fuente">${e(g.fuente)}</p>` : ''}
<p><a class="btn" href="#contacto">Cotizar ${e(g.cotiza)}</a></p>
${g.preguntas.map(([q, r]) => `<h2>${e(q)}</h2>\n${html(r)}`).join('\n')}
<p class="nota">Actualizado en ${FECHA}. ${g.tabla ? '' : e(g.fuente) + ' '}Los valores son referencias por metro cuadrado, no una cotización de GV Inversora.</p>
<h2>Más respuestas</h2>
<ul class="guias">${GUIAS.filter(o => o !== g).map(o => `<li><a href="/remodelaciones/${o.id}">${e(o.enlace)}</a></li>`).join('')}</ul>
</article>
<section class="contacto" id="contacto"><div class="foto"><img src="/assets/img/${g.foto}.webp" alt="" loading="lazy"></div><div data-form data-tipo="cotiza" data-titulo="Cotiza tu proyecto" data-mensaje="Quiero cotizar ${e(g.cotiza)} en "></div></section>
</main>
<footer data-pie></footer>
<script src="/assets/config.js"></script>
<script src="/assets/formato.js"></script>
<script src="/assets/site.js"></script>
</body>
</html>
`)
}

// Lista de guías dentro de la página de remodelaciones y datos para el mapa del sitio.
const rem = path.join(__dirname, '..', 'remodelaciones.html')
const bloque = `<!--guias--><section class="guia" id="preguntas"><h2>Precios y preguntas frecuentes</h2><ul class="guias">${GUIAS.map(o => `<li><a href="/remodelaciones/${o.id}">${e(o.enlace)}</a></li>`).join('')}</ul></section><!--/guias-->`
fs.writeFileSync(rem, fs.readFileSync(rem, 'utf8').replace(/<!--guias-->[\s\S]*<!--\/guias-->/, () => bloque))
fs.writeFileSync(path.join(__dirname, '..', 'api', '_guias.json'), JSON.stringify({ actualizado: ACTUALIZADO, guias: GUIAS.map(g => ({ id: g.id, titulo: g.titulo, respuesta: PRECIO_GV[g.id] ? `${PRECIO_GV[g.id]} ${g.respuesta}` : g.respuesta })) }, null, 1) + '\n')
