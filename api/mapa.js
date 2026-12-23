// /sitemap.xml y /llms.txt: se arman al pedirlos, así cada propiedad publicada entra sola y sale al ocultarla.
const { SUPABASE_URL, SUPABASE_KEY, TELEFONO, CORREO } = require('../assets/config.js')
const F = require('../assets/formato.js')
const { actualizado, guias } = require('./_guias.json')

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host || ''
  const base = /^[\w.:-]+$/.test(host) ? `https://${host}` : ''
  let l = [], bien = true
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/propiedades?activa=eq.true&select=${F.CAMPOS}&order=destacada.desc.nullslast,created_at.desc`, { headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout(8000) })
    if (!r.ok) throw new Error(`Supabase ${r.status}`)
    l = await r.json()
  } catch (e) { bien = false; console.error('Mapa sin propiedades:', e.message) }
  res.setHeader('Cache-Control', bien ? 'public, s-maxage=600, stale-while-revalidate=3600' : 'no-store')
  const ficha = p => `${base}/propiedad/${encodeURIComponent(p.id)}`

  if (req.query.f === 'txt') {
    const linea = t => String(t).replace(/[\r\n\[\]]+/g, ' ')
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    return res.status(200).send(`# GV Inversora

> Corretaje de propiedades y remodelaciones en Chile, con especialidad en la zona norte de Santiago: Huechuraba, Colina y Chicureo.

## Qué hacemos
- Venta y arriendo de casas, departamentos, parcelas y locales
- Pintura interior y exterior
- Cambio, instalación y renovación de pisos
- Instalación, reparación y protección de decks
- Cortavistas para patios, terrazas y balcones
- Puesta a punto para vender, arrendar o entregar una propiedad

## Dónde trabajamos
Especialidad en Huechuraba, Colina y Chicureo. También recibimos propiedades en el resto de la Región Metropolitana y en las regiones de Coquimbo, Valparaíso y O’Higgins.

## Contacto
- Teléfono y WhatsApp: ${TELEFONO}${CORREO ? `\n- Correo: ${CORREO}` : ''}
- Oficina: Apoquindo 6410, oficina 605, Las Condes, Santiago
- Razón social: GV Inversora SpA

## Propiedades publicadas
${l.length ? l.map(p => `- [${linea(p.titulo)}](${ficha(p)}): ${linea([F.precio(p), `${F.TIPOS[p.tipo] || 'Propiedad'} en ${(F.OPERACIONES[p.operacion] || '').toLowerCase()}`, F.ZONAS[p.zona] || p.zona, ...F.datos(p)].filter(Boolean).join(', '))}`).join('\n') : `- [Ver propiedades](${base}/propiedades)`}

## Precios y preguntas frecuentes de remodelación
${guias.map(g => `- [${g.titulo}](${base}/remodelaciones/${g.id}): ${g.respuesta}`).join('\n')}
`)
  }

  const urls = [['/'], ['/propiedades'], ['/remodelaciones', actualizado], ...guias.map(g => ['/remodelaciones/' + g.id, actualizado]), ['/privacidad']].map(([p, d]) => [base + p, d]).concat(l.map(p => [ficha(p)]))
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `<url><loc>${F.esc(u)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`)
}
