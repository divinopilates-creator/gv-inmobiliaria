// Formatos compartidos entre las páginas, el panel y la ficha que se genera en el servidor.
(function (raiz) {
  const TIPOS = { casa: 'Casa', departamento: 'Departamento', local: 'Local comercial', parcela: 'Parcela', temporal: 'Arriendo temporal' }
  const OPERACIONES = { venta: 'Venta', arriendo: 'Arriendo' }
  // ESPECIALIDAD es lo que el sitio destaca. El resto se puede cargar en el panel y solo aparece en el buscador si hay algo publicado ahí.
  const ESPECIALIDAD = { huechuraba: 'Huechuraba', colina: 'Colina', chicureo: 'Chicureo' }
  const clave = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '_')
  const grupo = t => Object.fromEntries(t.split(',').map(c => [clave(c), c]))
  const REGIONES = {
    'Zona norte': ESPECIALIDAD,
    'Región Metropolitana': grupo('Alhué,Buin,Calera de Tango,Cerrillos,Cerro Navia,Conchalí,Curacaví,El Bosque,El Monte,Estación Central,Independencia,Isla de Maipo,La Cisterna,La Florida,La Granja,La Pintana,La Reina,Lampa,Las Condes,Lo Barnechea,Lo Espejo,Lo Prado,Macul,Maipú,María Pinto,Melipilla,Ñuñoa,Padre Hurtado,Paine,Pedro Aguirre Cerda,Peñaflor,Peñalolén,Pirque,Providencia,Pudahuel,Puente Alto,Quilicura,Quinta Normal,Recoleta,Renca,San Bernardo,San Joaquín,San José de Maipo,San Miguel,San Pedro,San Ramón,Santiago,Talagante,Tiltil,Vitacura'),
    'Coquimbo (IV Región)': grupo('Andacollo,Canela,Combarbalá,Coquimbo,Illapel,La Higuera,La Serena,Los Vilos,Monte Patria,Ovalle,Paihuano,Punitaqui,Río Hurtado,Salamanca,Vicuña'),
    'Valparaíso (V Región)': grupo("Algarrobo,Cabildo,Calle Larga,Cartagena,Casablanca,Catemu,Concón,El Quisco,El Tabo,Hijuelas,Isla de Pascua,Juan Fernández,La Calera,La Cruz,La Ligua,Limache,Llaillay,Los Andes,Nogales,Olmué,Panquehue,Papudo,Petorca,Puchuncaví,Putaendo,Quillota,Quilpué,Quintero,Rinconada,San Antonio,San Esteban,San Felipe,Santa María,Santo Domingo,Valparaíso,Villa Alemana,Viña del Mar,Zapallar"),
    'O’Higgins (VI Región)': grupo('Chépica,Chimbarongo,Codegua,Coinco,Coltauco,Doñihue,Graneros,La Estrella,Las Cabras,Litueche,Lolol,Machalí,Malloa,Marchigüe,Mostazal,Nancagua,Navidad,Olivar,Palmilla,Paredones,Peralillo,Peumo,Pichidegua,Pichilemu,Placilla,Pumanque,Quinta de Tilcoco,Rancagua,Rengo,Requínoa,San Fernando,San Vicente,Santa Cruz')
  }
  const ZONAS = Object.assign({}, ...Object.values(REGIONES))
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
  const api = { CAMPOS, TIPOS, OPERACIONES, ZONAS, ESPECIALIDAD, REGIONES, TRABAJOS, esc, foto, fotos, miles, precio, datos }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else raiz.GV = api
})(typeof window !== 'undefined' ? window : globalThis)
