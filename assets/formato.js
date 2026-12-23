// Formatos compartidos entre las páginas, el panel y la ficha que se genera en el servidor.
(function (raiz) {
  const TIPOS = { casa: 'Casa', departamento: 'Departamento', local: 'Local comercial', parcela: 'Parcela', temporal: 'Arriendo temporal' }
  const OPERACIONES = { venta: 'Venta', arriendo: 'Arriendo' }
  const ZONAS = { huechuraba: 'Huechuraba', colina: 'Colina', chicureo: 'Chicureo', vina_del_mar: 'Viña del Mar' }
  const TRABAJOS = { pintura: 'Pintura', pisos: 'Pisos', deck: 'Deck', cortavista: 'Cortavista', puesta_a_punto: 'Puesta a punto', remodelacion: 'Remodelación' }
  // Lo que se pide para la web: la dirección queda solo en el panel.
  const CAMPOS = 'id,titulo,tipo,operacion,precio,moneda,superficie_total,superficie_util,dormitorios,banos,zona,descripcion,imagenes,destacada,activa,created_at'
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const foto = u => /^https:\/\//.test(u || '') || /^\/assets\//.test(u || '') ? u : ''
  const fotos = p => (Array.isArray(p.imagenes) ? p.imagenes : []).map(foto).filter(Boolean)
  const miles = n => Number(n).toLocaleString('es-CL', { maximumFractionDigits: 2, useGrouping: 'always' })
  function precio(p) {
    if (!p.precio) return 'Precio a consultar'
    const base = p.moneda === 'CLP' ? '$' + miles(p.precio) : 'UF ' + miles(p.precio)
    return p.operacion === 'arriendo' && p.tipo !== 'temporal' ? base + ' al mes' : base
  }
  function datos(p) {
    return [
      p.dormitorios && `${p.dormitorios} ${p.dormitorios === 1 ? 'dormitorio' : 'dormitorios'}`,
      p.banos && `${p.banos} ${p.banos === 1 ? 'baño' : 'baños'}`,
      (p.superficie_util || p.superficie_total) && `${miles(p.superficie_util || p.superficie_total)} m²`
    ].filter(Boolean)
  }
  const api = { CAMPOS, TIPOS, OPERACIONES, ZONAS, TRABAJOS, esc, foto, fotos, miles, precio, datos }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else raiz.GV = api
})(typeof window !== 'undefined' ? window : globalThis)
