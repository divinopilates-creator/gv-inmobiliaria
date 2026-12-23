// Lo llama Vercel una vez al día (ver "crons" en vercel.json). El plan gratuito de
// Supabase pausa la base si pasa una semana con poco uso; estas consultas la mantienen activa.
const URL_BASE = 'https://zmdaauzdocsssirlqmsk.supabase.co/rest/v1/'
const CLAVE = 'sb_publishable_UPOOvw7vSCaoBBF3FBCmuA_tuaZUZeN'
const CONSULTAS = ['propiedades?select=id&activa=is.true', 'proyectos?select=id&activo=is.true', 'propiedades?select=id,titulo&destacada=is.true', 'propiedades?select=id&operacion=eq.venta', 'propiedades?select=id&operacion=eq.arriendo']

module.exports = async (req, res) => {
  let bien = 0
  for (const q of CONSULTAS) {
    try { if ((await fetch(URL_BASE + q, { headers: { apikey: CLAVE }, signal: AbortSignal.timeout(8000) })).ok) bien++ } catch (e) { console.error('Pulso:', e.message) }
  }
  res.setHeader('Cache-Control', 's-maxage=3600')
  res.status(bien ? 200 : 502).json({ consultas: CONSULTAS.length, bien })
}
