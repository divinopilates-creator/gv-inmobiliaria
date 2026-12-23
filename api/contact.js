// Guarda en la tabla `clientes` las consultas que llegan desde los formularios.
const { SUPABASE_URL, SUPABASE_KEY } = require('../assets/config.js')

const MARCAS = ['inmobiliaria', 'home']
const TIPOS = ['busca', 'visita', 'publica', 'cotiza', 'otro']
const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '') || null

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Método no permitido' })
  }
  let b = req.body
  if (typeof b === 'string') { try { b = JSON.parse(b) } catch { b = null } }
  b = b && typeof b === 'object' ? b : {}

  // Campo oculto: solo lo completan los robots.
  if (b.sitio_web) return res.status(200).json({ ok: true })

  const nombre = texto(b.nombre, 120)
  const telefono = texto(b.telefono, 30)
  const email = texto(b.email, 160)
  if (!nombre || !telefono || telefono.replace(/\D/g, '').length < 8) {
    return res.status(400).json({ error: 'Necesitamos tu nombre y un teléfono válido.' })
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Revisa el correo.' })
  }

  const fila = {
    nombre, telefono, email,
    marca: MARCAS.includes(b.marca) ? b.marca : 'inmobiliaria',
    tipo: TIPOS.includes(b.tipo) ? b.tipo : 'otro',
    mensaje: texto(b.mensaje, 2000),
    propiedad_id: texto(b.propiedad_id, 60),
    propiedad_titulo: texto(b.propiedad_titulo, 200),
    origen: 'web'
  }
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/clientes`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(fila),
      signal: AbortSignal.timeout(8000)
    })
    if (!r.ok) throw new Error(`Supabase ${r.status}`)
    return res.status(200).json({ ok: true })
  } catch (e) {
    console.error('No se guardó la consulta:', e.message)
    return res.status(502).json({ error: 'No pudimos guardar tu consulta.' })
  }
}
