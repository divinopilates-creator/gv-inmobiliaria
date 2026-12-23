// Ficha de cada propiedad. Se genera en el servidor para que WhatsApp y Google vean foto, precio y título.
const { SUPABASE_URL, SUPABASE_KEY } = require('../assets/config.js')
const F = require('../assets/formato.js')
const { esc } = F

function pagina({ titulo, descripcion, imagen, url, cuerpo, datos, indexar = true }) {
  return `<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title><meta name="description" content="${esc(descripcion)}">${indexar ? '' : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:locale" content="es_CL"><meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(descripcion)}"><meta property="og:image" content="${esc(imagen)}"><meta property="og:url" content="${esc(url)}"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${esc(url)}"><link rel="icon" href="/assets/img/favicon.png">
<link rel="stylesheet" href="/assets/site.css">${datos ? `<script type="application/ld+json">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>` : ''}</head><body data-marca="inmobiliaria">
<header data-nav class="solida"></header><main>${cuerpo}</main><footer data-pie></footer>
<script src="/assets/config.js"></script><script src="/assets/formato.js"></script><script src="/assets/site.js"></script></body></html>`
}

function aviso(titulo, texto) {
  return `<section class="aviso"><h1>${titulo}</h1><p>${texto}</p><a class="btn" href="/propiedades">Ver propiedades</a></section><section class="contacto" id="contacto"><div class="foto"><img src="/assets/img/jardin.webp" alt=""></div><div data-form data-tipo="busca"></div></section>`
}

module.exports = async function handler(req, res) {
  const id = String(req.query.id || '')
  const host = req.headers['x-forwarded-host'] || req.headers.host || ''
  const base = /^[\w.:-]+$/.test(host) ? `https://${host}` : ''
  const url = `${base}/propiedad/${encodeURIComponent(id)}`
  const generica = `${base}/assets/img/compartir.jpg`
  res.setHeader('Content-Type', 'text/html; charset=utf-8')

  const noEsta = () => res.status(404).send(pagina({
    titulo: 'Propiedad no disponible | GV Inversora', descripcion: 'Esta propiedad ya no está publicada.', imagen: generica, url, indexar: false,
    cuerpo: aviso('Esta propiedad ya no está publicada', 'Cuéntanos qué buscas y te avisamos cuando tengamos una parecida.')
  }))
  if (!/^[0-9a-zA-Z-]{1,60}$/.test(id)) return noEsta()

  let p
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/propiedades?id=eq.${encodeURIComponent(id)}&activa=eq.true&select=${F.CAMPOS}`, {
      headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout(8000)
    })
    if (r.status === 400) return noEsta() // el id no tiene el formato de la tabla
    if (!r.ok) throw new Error(`Supabase ${r.status}`)
    p = (await r.json())[0]
  } catch (e) {
    console.error('Ficha no disponible:', e.message)
    res.setHeader('Retry-After', '300')
    return res.status(503).send(pagina({
      titulo: 'GV Inversora', descripcion: 'Propiedades en venta y arriendo.', imagen: generica, url, indexar: false,
      cuerpo: aviso('No pudimos cargar esta propiedad', 'Escríbenos y te enviamos la información directamente.')
    }))
  }
  if (!p) return noEsta()

  const fotos = F.fotos(p)
  const zona = F.ZONAS[p.zona] || p.zona || ''
  const lugar = `${F.TIPOS[p.tipo] || 'Propiedad'} en ${(F.OPERACIONES[p.operacion] || '').toLowerCase()}${zona ? ', ' + zona : ''}`
  const datos = F.datos(p)
  const filas = [
    ['Dormitorios', p.dormitorios], ['Baños', p.banos],
    ['Superficie útil', p.superficie_util && F.miles(p.superficie_util) + ' m²'],
    ['Superficie total', p.superficie_total && F.miles(p.superficie_total) + ' m²']
  ].filter(f => f[1])
  const cuerpo = `<section class="galeria" data-galeria aria-label="Fotos de la propiedad"><div class="pista" tabindex="0">${(fotos.length ? fotos : ['/assets/img/jardin.webp']).map((f, i) => `<img src="${esc(f)}" alt="${fotos.length ? `${esc(p.titulo)}, foto ${i + 1}` : ''}"${i ? ' loading="lazy"' : ''}>`).join('')}</div>${fotos.length > 1 ? `<div class="controles"><button type="button" data-ir="-1" aria-label="Foto anterior">←</button><span data-cuenta>1 de ${fotos.length}</span><button type="button" data-ir="1" aria-label="Foto siguiente">→</button></div>` : ''}</section>
<section class="ficha"><div><p class="lugar">${esc(lugar)}</p><h1>${esc(p.titulo)}</h1><p class="precio">${esc(F.precio(p))}</p>
${filas.length ? `<dl>${filas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
${p.descripcion ? `<p class="texto">${esc(p.descripcion)}</p>` : ''}
<button type="button" class="enlace" data-compartir="${esc(p.titulo)}">Compartir esta propiedad</button></div>
<aside id="contacto" class="tarjeta"><div data-form data-tipo="visita" data-titulo="Agenda tu visita" data-boton="Quiero visitarla" data-propiedad-id="${esc(p.id)}" data-propiedad="${esc(p.titulo)}" data-mensaje="${esc(`Quiero visitar: ${p.titulo}${zona && !p.titulo.includes(zona) ? ', ' + zona : ''}`)}"></div></aside></section>
<section data-similares data-zona="${esc(p.zona)}" data-operacion="${esc(p.operacion)}" data-id="${esc(p.id)}" hidden><div class="cab"><h2>También te puede gustar</h2></div><div class="mosaico"></div></section>`

  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600')
  return res.status(200).send(pagina({
    titulo: `${p.titulo} | GV Inversora`, descripcion: [F.precio(p), lugar, ...datos].join(' · '),
    imagen: (fotos[0] || '').startsWith('https') ? fotos[0] : generica, url, cuerpo,
    datos: {
      '@context': 'https://schema.org', '@type': 'RealEstateListing', name: p.titulo, url, description: p.descripcion || undefined, datePosted: p.created_at?.slice(0, 10),
      image: fotos.map(f => f.startsWith('/') ? base + f : f),
      offers: p.precio ? { '@type': 'Offer', price: p.precio, priceCurrency: p.moneda === 'CLP' ? 'CLP' : 'CLF', businessFunction: `http://purl.org/goodrelations/v1#${p.operacion === 'venta' ? 'Sell' : 'LeaseOut'}`, seller: { '@id': `${base}/#empresa` } } : undefined,
      about: { '@type': { casa: 'House', departamento: 'Apartment' }[p.tipo] || 'Place', numberOfBedrooms: p.dormitorios || undefined, numberOfBathroomsTotal: p.banos || undefined, floorSize: p.superficie_util ? { '@type': 'QuantitativeValue', value: p.superficie_util, unitCode: 'MTK' } : undefined, address: { '@type': 'PostalAddress', addressLocality: zona, addressCountry: 'CL' } }
    }
  }))
}
