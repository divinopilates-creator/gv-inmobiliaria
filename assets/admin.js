(() => {
  const { TIPOS, OPERACIONES, ZONAS, REGIONES, TRABAJOS, esc, foto, fotos, precio } = GV
  const $ = (s, r = document) => r.querySelector(s)
  const db = supabase.createClient(GV_CONFIG.SUPABASE_URL, GV_CONFIG.SUPABASE_KEY)
  const ESTADOS = { nuevo: 'Nuevo', contactado: 'Contactado', visita: 'Visita agendada', negociacion: 'En negociación', cerrado: 'Cerrado', perdido: 'Perdido' }
  const ACTIVIDADES = { llamada: 'Llamada', whatsapp: 'WhatsApp', correo: 'Correo', reunion: 'Reunión', nota: 'Nota' }
  const ORDENES = { visita: 'Orden de visita', mandato: 'Orden de venta o arriendo', trabajo: 'Orden de trabajo' }
  const EST_ORDEN = { visita: { programada: 'Programada', realizada: 'Realizada', cancelada: 'Cancelada' }, mandato: { por_firmar: 'Por firmar', vigente: 'Vigente', terminada: 'Terminada' }, trabajo: { por_iniciar: 'Por iniciar', en_curso: 'En curso', entregada: 'Entregada', anulada: 'Anulada' } }
  const TODOS_EST = { ...EST_ORDEN.visita, ...EST_ORDEN.mandato, ...EST_ORDEN.trabajo }
  const CONSULTAS = { busca: 'Busca propiedad', visita: 'Quiere visitar', publica: 'Quiere publicar', cotiza: 'Cotiza trabajo', otro: 'Otra consulta' }
  const MARCAS = { inmobiliaria: 'Propiedades', home: 'Remodelaciones' }
  const ops = (o, v, vacio) => (vacio != null ? `<option value="">${vacio}</option>` : '') + Object.entries(o).map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('')
  const fecha = f => new Date(f).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
  let reloj
  const avisar = (t, mal) => { const a = $('#av'); a.textContent = t; a.classList.toggle('mal', !!mal); if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); clearTimeout(reloj); reloj = setTimeout(() => a.hidePopover(), mal ? 7000 : 3500) }

  const campo = (t, n, v, x = '') => `<label>${t}<input name="${n}" value="${esc(v)}" ${x}></label>`
  const num = 'type="number" min="0" step="any" inputmode="decimal"', ent = 'type="number" min="0" step="1" inputmode="numeric"'
  const lista = (t, n, o, v, vacio, x = '') => `<label>${t}<select name="${n}" ${x}>${ops(o, v, vacio)}</select></label>`
  const comuna = (v, x = '', extra = '') => `<label>Comuna o zona<select name="zona" ${x}><option value="">Elegir</option>${Object.entries(REGIONES).map(([r, o]) => `<optgroup label="${r}">${ops(o, v, null)}</optgroup>`).join('')}${extra}</select></label>`
  const area = (t, n, v, f = 5) => `<label>${t}<textarea name="${n}" rows="${f}">${esc(v)}</textarea></label>`
  const chk = (t, n, v) => `<label class="chk"><input type="checkbox" name="${n}"${v ? ' checked' : ''}>${t}</label>`
  const mini = p => { const f = fotos(p)[0]; return f ? `<img src="${esc(f)}" alt="" loading="lazy">` : '<div class="sinf"></div>' }

  const SEC = {
    clientes: {
      nombre: 'Clientes', uno: 'cliente', orden: 'created_at', filtro: ['estado', ESTADOS, 'Todos los estados'],
      cab: ['Cliente', 'Consulta', 'Próximo paso', 'Ingreso', 'Estado', ''],
      fila: c => `<td><strong>${esc(c.nombre)}</strong><small>${esc([c.telefono, c.email].filter(Boolean).join(' · '))}${repetido(c) ? ' · Teléfono repetido' : ''}</small></td><td>${CONSULTAS[c.tipo] || ''}<small>${esc((c.propiedad_titulo || c.mensaje || '').slice(0, 90))}</small></td><td>${paso(c)}</td><td>${fecha(c.created_at)}</td><td><select data-estado="${esc(c.id)}" aria-label="Estado de ${esc(c.nombre)}">${ops(ESTADOS, c.estado)}</select></td>`,
      form: c => `<div class="g">${campo('Nombre', 'nombre', c.nombre, 'required maxlength="120"')}${campo('Teléfono', 'telefono', c.telefono, 'type="tel" maxlength="30"')}${campo('Correo', 'email', c.email, 'type="email" maxlength="160"')}${campo('RUT', 'rut', c.rut, 'maxlength="15"')}${campo('Nacionalidad', 'nacionalidad', c.nacionalidad, 'maxlength="40"')}${lista('Estado', 'estado', ESTADOS, c.estado || 'nuevo')}${lista('Tipo de consulta', 'tipo', CONSULTAS, c.tipo || 'busca')}${lista('Servicio', 'marca', MARCAS, c.marca || 'inmobiliaria')}</div>${campo('Domicilio, con comuna', 'direccion', c.direccion, 'maxlength="250"')}<div class="g sig">${campo('Próximo paso', 'proxima_accion', c.proxima_accion, 'maxlength="200" placeholder="Llamar para coordinar visita"')}${campo('Fecha del próximo paso', 'proxima_fecha', c.proxima_fecha, 'type="date"')}</div>${campo('Propiedad que le interesa', 'propiedad_titulo', c.propiedad_titulo, 'maxlength="200"')}${area('Qué necesita', 'mensaje', c.mensaje, 3)}${area('Notas internas', 'notas', c.notas, 4)}${c.telefono ? `<a class="b" style="justify-self:start" target="_blank" rel="noopener" href="https://wa.me/${tel(c.telefono)}">Escribir por WhatsApp</a>` : ''}${c.id ? `<section class="seg"><h2>Órdenes</h2><div id="susOrdenes"></div><div class="fila"><button type="button" class="b" data-orden="visita">Nueva orden de visita</button><button type="button" class="b" data-orden="mandato">Nueva orden de venta o arriendo</button><button type="button" class="b" data-orden="trabajo">Nueva orden de trabajo</button></div><h2>Historial</h2><div class="fila"><select id="actTipo" aria-label="Tipo de contacto">${ops(ACTIVIDADES, 'llamada')}</select><input id="actTexto" aria-label="Qué se conversó" placeholder="Qué se conversó" maxlength="2000"><button type="button" class="b" id="actOk">Registrar</button></div><ol id="historial"></ol></section>` : ''}`,
      exp: [['Fecha', c => c.created_at?.slice(0, 10)], ['Nombre', c => c.nombre], ['Teléfono', c => c.telefono], ['Correo', c => c.email], ['Servicio', c => MARCAS[c.marca]], ['Consulta', c => CONSULTAS[c.tipo]], ['Propiedad', c => c.propiedad_titulo], ['Mensaje', c => c.mensaje], ['Estado', c => ESTADOS[c.estado]], ['Próximo paso', c => c.proxima_accion], ['Fecha próximo paso', c => c.proxima_fecha], ['RUT', c => c.rut], ['Notas', c => c.notas], ['Origen', c => c.origen]]
    },
    ordenes: {
      nombre: 'Órdenes', uno: 'orden', orden: 'created_at', filtro: ['tipo', { visita: 'Órdenes de visita', mandato: 'Órdenes de venta o arriendo', trabajo: 'Órdenes de trabajo' }, 'Todas las órdenes'],
      cab: ['Orden', 'Cliente', 'Propiedad', 'Fecha', 'Estado', ''],
      fila: o => `<td><strong>${nro(o)}</strong><small>${o.tipo === 'mandato' ? 'Orden de ' + o.operacion : ORDENES[o.tipo] + (o.operacion ? ', ' + o.operacion : '')}</small></td><td>${esc(cli(o.cliente_id).nombre)}<small>${esc(cli(o.cliente_id).telefono)}</small></td><td>${esc(o.propiedad_titulo)}</td><td>${o.tipo === 'visita' ? hora(o.fecha) : o.vence ? (o.tipo === 'trabajo' ? 'Entrega ' : 'Vence ') + dia(o.vence) : o.tipo === 'trabajo' ? 'Sin fecha de entrega' : 'Sin vencimiento'}</td><td>${TODOS_EST[o.estado]}<small>${o.documentos?.length ? 'Con documento' : 'Falta documento'}</small></td>`,
      form: o => `<div class="g">${lista('Tipo de orden', 'tipo', ORDENES, o.tipo || 'visita', null, o.id ? 'disabled' : '')}<fieldset data-de="visita mandato">${lista('Operación', 'operacion', OPERACIONES, o.operacion || 'arriendo')}</fieldset></div><label>Cliente<select name="cliente_id" required><option value="">Elegir</option>${[...ref.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)).map(c => `<option value="${esc(c.id)}"${c.id === o.cliente_id ? ' selected' : ''}>${esc([c.nombre, c.telefono].filter(Boolean).join(', '))}</option>`).join('')}</select></label><label>Propiedad publicada<select name="propiedad_id"><option value="">No está en el panel</option>${ref.propiedades.map(p => `<option value="${esc(p.id)}"${String(p.id) === String(o.propiedad_id) ? ' selected' : ''}>${esc(p.titulo)}</option>`).join('')}</select></label>${campo('Dirección de la propiedad o de los trabajos', 'propiedad_titulo', o.propiedad_titulo, 'required maxlength="200"')}
<fieldset data-de="visita"><div class="g">${campo('Día y hora de la visita', 'fecha', local(o.fecha), 'type="datetime-local" required')}${lista('Estado', 'estado', EST_ORDEN.visita, o.estado)}</div><div><strong>Propiedades a visitar</strong><small>Hasta tres, como en tu formato.</small>${[0, 1, 2].map(i => `<div class="it v" data-it><input data-k="codigo" aria-label="Código ${i + 1}" placeholder="Código" value="${esc(o.items?.[i]?.codigo)}"><input data-k="direccion" aria-label="Dirección ${i + 1}" placeholder="Dirección ${i + 1}" value="${esc(o.items?.[i]?.direccion)}"><input data-k="valor" aria-label="Valor ${i + 1}" placeholder="Valor UF/$" value="${esc(o.items?.[i]?.valor)}"></div>`).join('')}</div>${area('Resultado de la visita', 'resultado', o.resultado, 2)}</fieldset>
<fieldset data-de="mandato"><div class="g">${campo('Precio encargado', 'precio', o.precio, num)}${lista('Moneda', 'moneda', { UF: 'UF', CLP: 'Pesos' }, o.moneda || 'UF')}${campo('Comisión (%)', 'comision', o.comision, num + ' max="100"')}${campo('Inicio', 'inicio', o.inicio || (o.id ? '' : hoy()), 'type="date"')}${campo('Duración (meses)', 'plazo_meses', o.plazo_meses ?? 3, 'type="number" min="1" max="60" step="1"')}${campo('Vencimiento', 'vence', o.vence, 'type="date"')}${lista('Estado', 'estado', EST_ORDEN.mandato, o.estado)}</div><small>La comisión es sobre el precio de venta o, en arriendos, sobre un mes de arriendo.</small>${chk('Exclusiva', 'exclusiva', o.exclusiva)}</fieldset>
<fieldset data-de="trabajo"><div><strong>Trabajos aprobados</strong><small>Valores netos en pesos. El IVA se suma solo.</small><div id="filas"></div><button type="button" class="b" id="masFila">Agregar trabajo</button><p id="tot"></p></div><div class="g">${campo('Inicio', 'inicio', o.inicio, 'type="date"')}${campo('Entrega', 'vence', o.vence, 'type="date"')}${lista('Estado', 'estado', EST_ORDEN.trabajo, o.estado)}${campo('Anticipo ($)', 'anticipo', o.anticipo, num)}</div>${campo('Forma de pago', 'forma_pago', o.forma_pago ?? '60% de reserva y 40% al terminar', 'maxlength="300"')}</fieldset>
${area('Notas internas (no salen en el documento)', 'notas', o.notas, 2)}<div><label>Orden firmada<input type="file" accept="application/pdf,image/*" multiple id="docs"></label><small>PDF o foto, hasta 10 MB. Son privados: solo se abren desde este panel.</small><ul id="vDocs"></ul></div>`,
      numeros: ['precio', 'comision', 'plazo_meses', 'anticipo'], si: ['exclusiva'],
      exp: [['Número', o => nro(o)], ['Tipo', o => ORDENES[o.tipo]], ['Operación', o => OPERACIONES[o.operacion]], ['Cliente', o => cli(o.cliente_id).nombre], ['RUT', o => cli(o.cliente_id).rut], ['Teléfono', o => cli(o.cliente_id).telefono], ['Propiedad', o => o.propiedad_titulo], ['Fecha de visita', o => o.fecha && local(o.fecha).replace('T', ' ')], ['Resultado', o => o.resultado], ['Precio o neto', o => o.precio], ['Moneda', o => o.tipo === 'visita' ? '' : o.moneda], ['Total con IVA', o => o.tipo === 'trabajo' ? GVDoc.totales(o).total : ''], ['Anticipo', o => o.anticipo], ['Comisión %', o => o.comision], ['Exclusiva', o => o.tipo === 'mandato' ? (o.exclusiva ? 'Sí' : 'No') : ''], ['Inicio', o => o.inicio], ['Vence', o => o.vence], ['Estado', o => TODOS_EST[o.estado]], ['Documentos', o => o.documentos?.length || 0], ['Notas', o => o.notas]]
    },
    propiedades: {
      nombre: 'Propiedades', uno: 'propiedad', orden: 'created_at', filtro: ['operacion', OPERACIONES, 'Venta y arriendo'], carpeta: 'propiedades',
      cab: ['', 'Propiedad', 'Precio', 'Zona', 'En la web', ''],
      fila: p => `<td>${mini(p)}</td><td><strong>${esc(p.titulo)}</strong><small>${TIPOS[p.tipo] || esc(p.tipo)} en ${(OPERACIONES[p.operacion] || '').toLowerCase()}</small></td><td>${esc(precio(p))}</td><td>${ZONAS[p.zona] || esc(p.zona)}</td><td>${p.activa ? (p.destacada ? 'Destacada' : 'Publicada') : 'Oculta'}</td>`,
      form: p => `${campo('Título', 'titulo', p.titulo, 'required maxlength="200" placeholder="Casa con piscina y jardín"')}<div class="g">${lista('Tipo', 'tipo', TIPOS, p.tipo, 'Elegir', 'required')}${lista('Operación', 'operacion', OPERACIONES, p.operacion, 'Elegir', 'required')}${comuna(p.zona, 'required')}${campo('Precio', 'precio', p.precio, num)}${lista('Moneda', 'moneda', { UF: 'UF', CLP: 'Pesos' }, p.moneda || 'UF')}${campo('Dormitorios', 'dormitorios', p.dormitorios, ent)}${campo('Baños', 'banos', p.banos, ent)}${campo('Superficie útil (m²)', 'superficie_util', p.superficie_util, ent)}${campo('Superficie total (m²)', 'superficie_total', p.superficie_total, ent)}</div>${campo('Dirección (no se muestra en la web)', 'direccion', p.direccion)}${area('Descripción', 'descripcion', p.descripcion)}${bloqueFotos('La primera foto es la principal.')}<div class="g">${chk('Mostrar en la web', 'activa', p.activa !== false)}${chk('Destacar en la portada', 'destacada', p.destacada)}</div>`,
      numeros: ['precio', 'dormitorios', 'banos', 'superficie_util', 'superficie_total'], si: ['activa', 'destacada'],
      exp: [['Título', p => p.titulo], ['Tipo', p => TIPOS[p.tipo]], ['Operación', p => OPERACIONES[p.operacion]], ['Precio', p => p.precio], ['Moneda', p => p.moneda], ['Zona', p => ZONAS[p.zona]], ['Dirección', p => p.direccion], ['Dormitorios', p => p.dormitorios], ['Baños', p => p.banos], ['m² útil', p => p.superficie_util], ['m² total', p => p.superficie_total], ['Publicada', p => p.activa ? 'Sí' : 'No'], ['Destacada', p => p.destacada ? 'Sí' : 'No'], ['Descripción', p => p.descripcion]]
    },
    proyectos: {
      nombre: 'Proyectos', uno: 'proyecto', orden: 'created_at', filtro: ['tipo', TRABAJOS, 'Todos los trabajos'], carpeta: 'proyectos',
      cab: ['', 'Proyecto', 'Zona', 'En la web', ''],
      fila: p => `<td>${mini(p)}</td><td><strong>${esc(p.titulo)}</strong><small>${TRABAJOS[p.tipo] || esc(p.tipo) + ' (no se muestra: ya no es un servicio)'}</small></td><td>${ZONAS[p.zona] || esc(p.zona)}</td><td>${p.activo ? (p.destacado ? 'Destacado' : 'Publicado') : 'Oculto'}</td>`,
      form: p => `${campo('Título', 'titulo', p.titulo, 'required maxlength="200"')}<div class="g">${lista('Trabajo', 'tipo', TRABAJOS[p.tipo] || !p.tipo ? TRABAJOS : { ...TRABAJOS, [p.tipo]: esc(p.tipo) }, p.tipo, 'Elegir', 'required')}${comuna(p.zona, '', ops({ otro: 'Otra' }, p.zona, null))}</div>${area('Descripción', 'descripcion', p.descripcion, 3)}${bloqueFotos('La primera foto muestra el resultado final.')}<label>Foto del antes (opcional)<input type="file" accept="image/*" id="antes"></label><div class="fotos" id="vAntes"></div><div class="g">${chk('Mostrar en la web', 'activo', p.activo !== false)}${chk('Destacar', 'destacado', p.destacado)}</div>`,
      numeros: [], si: ['activo', 'destacado'],
      exp: [['Título', p => p.titulo], ['Trabajo', p => TRABAJOS[p.tipo] || p.tipo], ['Zona', p => ZONAS[p.zona] || p.zona], ['Publicado', p => p.activo ? 'Sí' : 'No'], ['Descripción', p => p.descripcion]]
    }
  }
  const hoy = () => new Date().toLocaleDateString('sv')
  const dia = d => new Date(d + 'T12:00').toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' })
  const hora = f => f ? new Date(f).toLocaleString('es-CL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Sin fecha'
  const local = f => f ? new Date(f).toLocaleString('sv').slice(0, 16).replace(' ', 'T') : ''
  const nro = o => ({ visita: 'OV-', mandato: 'OC-', trabajo: 'OT-' })[o.tipo] + String(o.numero || 0).padStart(4, '0')
  const cli = id => ref.clientes.find(c => c.id === id) || {}
  const tel = t => { const n = t.replace(/\D/g, ''); return n.length === 9 ? '56' + n : n }
  const bloqueFotos = t => `<div><label>Fotos<input type="file" accept="image/*" multiple id="subir"></label><small>${t} Se achican solas antes de subir.</small><div class="fotos" id="vFotos"></div></div>`

  const paso = c => c.proxima_fecha || c.proxima_accion ? `${esc(c.proxima_accion || 'Contactar')}<small class="${c.proxima_fecha && c.proxima_fecha < hoy() ? 'tarde' : ''}">${c.proxima_fecha ? dia(c.proxima_fecha) : 'Sin fecha'}</small>` : '<small>Sin próximo paso</small>'
  const repetido = c => { const t = c.telefono && tel(c.telefono); return t && filas.filter(f => f.telefono && tel(f.telefono) === t).length > 1 }
  const ref = { clientes: [], propiedades: [], ordenes: [] }
  let ajustes = {}, ventana = null
  let vista = 'lista', docs = []
  let sec = 'hoy', filas = [], busca = '', filtro = '', imgs = [], antes = '', subiendo = 0, vuelta = 0

  // ── Entrada ──
  const falla = (f, t) => { const e = $('.err', f); e.textContent = t; e.hidden = !t }
  const mostrar = s => { $('#entrada').hidden = !!s; $('#panel').hidden = !s; if (s) { const h = location.hash.slice(1); abrir(SEC[h] ? h : 'hoy') } }
  $('#fEntrar').onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = $('.o', f); b.disabled = true; falla(f, '')
    const { data, error } = await db.auth.signInWithPassword({ email: f.correo.value.trim(), password: f.clave.value }).catch(x => ({ error: x })); b.disabled = false
    if (error) return falla(f, error.status === 400 ? 'Correo o contraseña incorrectos.' : 'No hay conexión con la base de datos. Intenta en unos minutos.')
    f.reset(); mostrar(data.session)
  }
  $('#olvide').onclick = async () => {
    const f = $('#fEntrar'); if (!f.correo.reportValidity()) return
    const { error } = await db.auth.resetPasswordForEmail(f.correo.value.trim(), { redirectTo: location.origin + '/admin' }).catch(x => ({ error: x }))
    error ? falla(f, 'No pudimos enviar el correo. Intenta en unos minutos.') : avisar('Si el correo está registrado, te llegará un enlace para cambiar la contraseña.')
  }
  $('#fClave').onsubmit = async e => { e.preventDefault(); const { error } = await db.auth.updateUser({ password: e.target.clave.value }); if (error) return falla(e.target, 'No se pudo guardar: ' + error.message); $('#fClave').hidden = true; $('#fEntrar').hidden = false; avisar('Contraseña guardada'); mostrar(true) }
  $('#salir').onclick = async () => { await db.auth.signOut(); filas = []; $('#tabla').innerHTML = ''; mostrar(null) }
  let recupera = /type=recovery/.test(location.hash)
  db.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { recupera = true; $('#entrada').hidden = false; $('#panel').hidden = true; $('#fEntrar').hidden = true; $('#fClave').hidden = false } })
  db.auth.getSession().then(({ data }) => { if (data.session && !recupera) mostrar(data.session) })

  // ── Listas ──
  function pestanas(nuevos) { $('.tabs').innerHTML = `<button role="tab" aria-selected="${sec === 'hoy'}" data-sec="hoy">Hoy</button>` + Object.entries(SEC).map(([k, s]) => `<button role="tab" aria-selected="${k === sec}" data-sec="${k}">${s.nombre}${k === 'clientes' && nuevos ? `<i>${nuevos}</i>` : ''}</button>`).join('') }
  $('.tabs').onclick = e => { const b = e.target.closest('[data-sec]'); if (b) abrir(b.dataset.sec) }
  function abrir(s) {
    sec = s; busca = filtro = ''; filas = []; history.replaceState(null, '', '#' + s); pestanas()
    if (s === 'hoy') return verHoy()
    const S = SEC[s]
    $('#barra').innerHTML = `<h1>${S.nombre}</h1><label>Buscar<input type="search" id="q"></label><label>Filtrar<select id="fil">${ops(S.filtro[1], '', S.filtro[2])}</select></label>${s === 'clientes' ? `<button class="b" id="vista">${vista === 'lista' ? 'Ver embudo' : 'Ver lista'}</button>` : ''}${s === 'ordenes' ? '<button class="b" id="ajustes">Datos de los documentos</button>' : ''}<button class="b" id="exp">Exportar a Excel</button><button class="b o" id="nuevo">Agregar ${S.uno}</button>`
    $('#q').oninput = e => { busca = e.target.value; pintar() }; $('#fil').onchange = e => { filtro = e.target.value; pintar() }
    $('#exp').onclick = exportar; if ($('#ajustes')) $('#ajustes').onclick = verAjustes; $('#nuevo').onclick = () => editar({}); if ($('#vista')) $('#vista').onclick = e => { vista = vista === 'lista' ? 'embudo' : 'lista'; e.target.textContent = vista === 'lista' ? 'Ver embudo' : 'Ver lista'; pintar() }; cargar()
  }
  async function traer(s) { // Supabase entrega hasta 1000 filas por consulta
    const todo = []
    for (let i = 0; ; i += 1000) { const { data, error } = await db.from(s).select('*').order(SEC[s].orden, { ascending: false }).order('id').range(i, i + 999); if (error) throw error; todo.push(...data); if (data.length < 1000) return todo }
  }
  const traerRef = async (...t) => { const r = await Promise.all(t.map(traer)); t.forEach((k, i) => ref[k] = r[i]) }
  const falta = e => ['42P01', 'PGRST205'].includes(e.code) ? 'Falta activar esta sección en la base de datos.' : 'No se pudo cargar. Revisa tu conexión y vuelve a intentar.'

  // ── Hoy: lo que hay que hacer ──
  async function verHoy() {
    const v = ++vuelta; $('#barra').innerHTML = '<h1>Hoy</h1><button class="b" id="nCli">Agregar cliente</button><button class="b o" id="nOrd">Agregar orden</button>'
    $('#nCli').onclick = () => editar({}, 'clientes'); $('#nOrd').onclick = () => editar({}, 'ordenes'); $('#tabla').innerHTML = '<p class="nada">Cargando</p>'
    try { await traerRef('clientes', 'ordenes') } catch (e) { if (v === vuelta) $('#tabla').innerHTML = `<p class="nada">${falta(e)}</p>`; return }
    if (v !== vuelta) return
    const h = hoy(), en = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv') }
    const abiertos = ref.clientes.filter(c => !['cerrado', 'perdido'].includes(c.estado))
    const seg = abiertos.filter(c => c.proxima_fecha && c.proxima_fecha <= h).sort((a, b) => a.proxima_fecha.localeCompare(b.proxima_fecha))
    const nuevos = abiertos.filter(c => c.estado === 'nuevo' && !c.proxima_fecha), sin = abiertos.filter(c => c.estado !== 'nuevo' && !c.proxima_fecha)
    const vis = ref.ordenes.filter(o => o.tipo === 'visita' && o.estado === 'programada' && o.fecha && local(o.fecha).slice(0, 10) <= en(7)).sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
    const ven = ref.ordenes.filter(o => o.tipo === 'mandato' && o.estado === 'vigente' && o.vence && o.vence <= en(30)).sort((a, b) => a.vence.localeCompare(b.vence))
    const tra = ref.ordenes.filter(o => o.tipo === 'trabajo' && ['por_iniciar', 'en_curso'].includes(o.estado)).sort((a, b) => (a.vence || '9').localeCompare(b.vence || '9'))
    // Plazo de la política de privacidad: 24 meses para consultas que no llegaron a una orden.
    const lim = new Date(); lim.setMonth(lim.getMonth() - 24)
    const con = new Set(ref.ordenes.map(o => o.cliente_id)), eli = ref.clientes.filter(c => new Date(c.created_at) < lim && !con.has(c.id))
    const fc = (c, x, b = '') => `<li><div><strong>${esc(c.nombre)}</strong><small>${x}</small></div><div class="fila">${c.telefono ? `<a class="b" target="_blank" rel="noopener" href="https://wa.me/${tel(c.telefono)}">WhatsApp</a>` : ''}${b}<button class="b" data-cli="${esc(c.id)}">Abrir</button></div></li>`
    const fo = (o, x) => `<li><div><strong>${esc(cli(o.cliente_id).nombre)}</strong><small>${x}</small></div><div class="fila"><button class="b" data-ord="${esc(o.id)}">Abrir</button></div></li>`
    const bl = (t, l, n) => `<section><h2>${t}${l.length ? ` <i>${l.length}</i>` : ''}</h2>${l.length ? `<ul>${l.join('')}</ul>` : `<p>${n}</p>`}</section>`
    $('#tabla').innerHTML = `<div class="hoy">${bl('Seguimientos para hoy', seg.map(c => fc(c, `${esc(c.proxima_accion || 'Contactar')}, <span class="${c.proxima_fecha < h ? 'tarde' : ''}">${c.proxima_fecha < h ? 'atrasado desde el ' + dia(c.proxima_fecha) : 'hoy'}</span>`, `<button class="b" data-hecho="${esc(c.id)}">Hecho</button>`)), 'No tienes seguimientos pendientes.')}${bl('Consultas nuevas', nuevos.map(c => fc(c, `${CONSULTAS[c.tipo] || ''}${c.propiedad_titulo || c.mensaje ? ': ' + esc((c.propiedad_titulo || c.mensaje).slice(0, 80)) : ''}`)), 'No hay consultas sin responder.')}${bl('Visitas de los próximos 7 días', vis.map(o => fo(o, `<span class="${new Date(o.fecha) < new Date() ? 'tarde' : ''}">${hora(o.fecha)}</span>, ${esc(o.propiedad_titulo)}`)), 'No hay visitas programadas.')}${bl('Órdenes de venta o arriendo por vencer', ven.map(o => fo(o, `<span class="${o.vence < h ? 'tarde' : ''}">${o.vence < h ? 'Venció' : 'Vence'} ${dia(o.vence)}</span>, ${esc(o.propiedad_titulo)}`)), 'Ninguna vence en los próximos 30 días.')}${bl('Trabajos por entregar', tra.map(o => fo(o, `<span class="${o.vence && o.vence < h ? 'tarde' : ''}">${o.vence ? (o.vence < h ? 'Atrasado desde el ' : 'Entrega ') + dia(o.vence) : 'Sin fecha de entrega'}</span>, ${esc(o.propiedad_titulo)}`)), 'No hay trabajos pendientes.')}${eli.length ? bl('Datos por eliminar', eli.map(c => fc(c, 'Consulta de hace más de 24 meses, sin órdenes')), '') : ''}${bl('Clientes sin próximo paso', sin.map(c => fc(c, ESTADOS[c.estado])), 'Todos los clientes activos tienen próximo paso.')}</div>`
    pestanas(ref.clientes.filter(c => c.estado === 'nuevo').length)
  }
  async function cargar() {
    if (sec === 'hoy') return verHoy()
    const v = ++vuelta, s = sec; $('#tabla').innerHTML = '<p class="nada">Cargando</p>'
    try {
      const [d] = await Promise.all([traer(s), s === 'ordenes' ? traerRef('clientes') : 0]); if (v !== vuelta) return; filas = d; pintar()
      const { count } = s === 'clientes' ? { count: d.filter(c => c.estado === 'nuevo').length } : await db.from('clientes').select('id', { count: 'exact', head: true }).eq('estado', 'nuevo')
      if (v === vuelta) pestanas(count)
    } catch (e) { if (v === vuelta) $('#tabla').innerHTML = `<p class="nada">${falta(e)}</p>` }
  }
  const visibles = () => { const t = busca.trim().toLowerCase(); return filas.filter(f => (!filtro || f[SEC[sec].filtro[0]] === filtro) && (!t || [...Object.values(f), ...(f.cliente_id ? [cli(f.cliente_id).nombre, nro(f)] : [])].some(v => typeof v === 'string' && v.toLowerCase().includes(t)))) }
  function pintar() {
    const l = visibles(), S = SEC[sec]
    if (sec === 'clientes' && vista === 'embudo' && filas.length) return $('#tabla').innerHTML = `<div class="embudo">${Object.entries(ESTADOS).map(([k, t]) => { const x = l.filter(c => c.estado === k); return `<section data-col="${k}"><h2>${t} <i>${x.length}</i></h2>${x.map(c => `<article draggable="true" data-id="${esc(c.id)}"><strong>${esc(c.nombre)}</strong><small>${esc((c.propiedad_titulo || CONSULTAS[c.tipo] || '').slice(0, 60))}</small><div>${paso(c)}</div><select data-estado="${esc(c.id)}" aria-label="Estado de ${esc(c.nombre)}">${ops(ESTADOS, k)}</select><button class="b" data-ed="${esc(c.id)}">Abrir</button></article>`).join('')}</section>` }).join('')}</div>`
    $('#tabla').innerHTML = l.length ? `<table><thead><tr>${S.cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${l.map(f => `<tr class="${f.estado === 'nuevo' ? 'nuevo' : ''}">${S.fila(f)}<td><button class="b" data-ed="${esc(f.id)}" aria-label="Abrir ${esc(f.nombre || f.titulo || nro(f))}">Abrir</button></td></tr>`).join('')}</tbody></table>` : `<p class="nada">${filas.length ? 'Nada coincide con tu búsqueda.' : sec === 'clientes' ? 'Aún no hay clientes. Las consultas de la web aparecerán aquí.' : sec === 'ordenes' ? 'Aún no hay órdenes. Agrega una visita o el encargo de un propietario.' : `Agrega tu primer ${S.uno}`.replace('primer propiedad', 'primera propiedad') + ' para mostrarlo en la web.'.replace('mostrarlo', sec === 'propiedades' ? 'mostrarla' : 'mostrarlo')}</p>`
  }
  $('#tabla').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset
    if (d.ed) editar(filas.find(f => String(f.id) === d.ed)); if (d.cli) editar(cli(d.cli), 'clientes'); if (d.ord) editar(ref.ordenes.find(o => o.id === d.ord), 'ordenes')
    if (d.hecho) {
      const c = cli(d.hecho); b.disabled = true
      const { error } = await db.from('actividades').insert({ cliente_id: c.id, tipo: 'nota', detalle: 'Hecho: ' + (c.proxima_accion || 'Contactar') })
      const r = error ? { error } : await db.from('clientes').update({ proxima_accion: null, proxima_fecha: null, ...(c.estado === 'nuevo' ? { estado: 'contactado' } : {}) }).eq('id', c.id).select()
      if (r.error || !r.data.length) { b.disabled = false; return avisar('No se pudo guardar.', 1) }
      await verHoy(); editar(cli(c.id), 'clientes'); avisar('Registrado. Define el próximo paso.')
    }
  }
  $('#tabla').addEventListener('dragstart', e => { const a = e.target.closest('[data-id]'); if (a) e.dataTransfer.setData('text/plain', a.dataset.id) })
  $('#tabla').addEventListener('dragover', e => { if (e.target.closest('[data-col]')) e.preventDefault() })
  $('#tabla').addEventListener('drop', e => { const col = e.target.closest('[data-col]'); if (!col) return; e.preventDefault(); const c = filas.find(f => f.id === e.dataTransfer.getData('text/plain')); if (c && c.estado !== col.dataset.col) cambiar(c, col.dataset.col) })
  async function cambiar(c, estado) {
    const { data, error } = await db.from('clientes').update({ estado }).eq('id', c.id).select()
    if (error || !data.length) { pintar(); return avisar('No se pudo cambiar el estado.', 1) }
    c.estado = estado; pintar(); pestanas(filas.filter(f => f.estado === 'nuevo').length); avisar('Estado actualizado')
  }
  $('#tabla').onchange = e => { const s = e.target.closest('[data-estado]'); if (s) cambiar(filas.find(f => String(f.id) === s.dataset.estado), s.value) }

  // ── Exportar: CSV que Excel en español abre en columnas ──
  function exportar() {
    const l = visibles(), S = SEC[sec]; if (!l.length) return avisar('No hay filas para exportar.', 1)
    const cel = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t) && !/^\+?[\d\s()-]+$/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"` }
    const csv = '\ufeff' + [S.exp.map(c => cel(c[0])), ...l.map(f => S.exp.map(c => cel(c[1](f))))].map(r => r.join(';')).join('\r\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `gv-${sec}-${new Date().toLocaleDateString('sv')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }

  // ── Agregar y editar ──
  const dlg = $('#dlg')
  async function editar(f, s = sec) {
    const S = SEC[s]
    if (s === 'ordenes') try { await traerRef('clientes', 'propiedades'); const a = await db.from('ajustes').select('*'); if (a.error) throw a.error; ajustes = a.data[0]?.datos || {} } catch (e) { return avisar(falta(e), 1) }
    imgs = Array.isArray(f.imagenes) ? [...f.imagenes] : []; antes = f.imagen_antes || ''; docs = [...(f.documentos || [])]; subiendo = 0
    dlg.innerHTML = `<form><h1>${f.id ? 'Editar' : 'Agregar'} ${S.uno}</h1>${S.form(f)}<div class="pie">${f.id ? '<button type="button" class="b r" id="borrar">Eliminar</button>' : ''}<button type="button" class="b" id="cerrar">Cancelar</button>${s === 'ordenes' ? '<button type="button" class="b" id="conDoc">Guardar y ver documento</button>' : ''}<button class="b o" id="guardar">Guardar</button></div></form>`
    const F = $('form', dlg); verFotos(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0
    if (s === 'ordenes') formOrden(F, f); if (s === 'clientes' && f.id) seguimiento(f)
    $('#cerrar').onclick = () => dlg.close()
    if ($('#subir')) $('#subir').onchange = e => subir(e.target, S.carpeta, u => imgs.push(u))
    if ($('#antes')) $('#antes').onchange = e => subir(e.target, S.carpeta, u => antes = u)
    if ($('#borrar')) $('#borrar').onclick = async () => {
      if (!confirm(`¿Eliminar "${f.nombre || f.titulo || nro(f)}"? No se puede deshacer.`)) return
      const { data, error } = await db.from(s).delete().eq('id', f.id).select(); if (error || !data.length) return avisar(error?.code === '23503' ? 'Este cliente tiene órdenes. Elimina primero las órdenes.' : 'No se pudo eliminar.', 1)
      dlg.close(); avisar('Eliminado'); cargar()
    }
    F.onsubmit = async e => {
      e.preventDefault(); if (subiendo) return avisar('Espera a que terminen de subir los archivos.', 1)
      const d = {}; for (const [k, v] of new FormData(F)) if (typeof v === 'string') d[k] = v.trim() || null
      ;(S.numeros || []).forEach(k => d[k] = d[k] == null ? null : Number(d[k])); (S.si || []).forEach(k => d[k] = F[k].checked)
      if (s === 'ordenes') { d.documentos = docs; if (f.id) d.tipo = f.tipo; if (d.fecha) d.fecha = new Date(d.fecha).toISOString(); d.items = leerItems(F); if ((f.tipo || F.tipo.value) === 'trabajo') { d.operacion = null; d.moneda = 'CLP'; d.precio = GVDoc.totales(d).neto } }
      if (S.carpeta) d.imagenes = imgs
      if (s === 'proyectos' && antes !== (f.imagen_antes || '')) d.imagen_antes = antes || null
      const b = $('#guardar'); b.disabled = true; b.textContent = 'Guardando'
      const { data, error } = await (f.id ? db.from(s).update(d).eq('id', f.id) : db.from(s).insert(d)).select().then(r => r, x => ({ error: x })); b.disabled = false; b.textContent = 'Guardar'
      const w = ventana; ventana = null
      if (error || !data.length) w?.close()
      if (error || !data.length) return avisar('No se pudo guardar. ' + (error?.message || 'Tu usuario no tiene permiso.'), 1)
      if (w) { w.document.write(GVDoc.html(data[0], cli(data[0].cliente_id), ajustes, nro(data[0]))); w.document.close(); w.document.getElementById('imprimir').onclick = () => w.print() }
      dlg.close(); avisar('Guardado'); cargar()
    }
  }
  function formOrden(F, f) {
    const ver = () => F.querySelectorAll('fieldset').forEach(x => { x.hidden = x.disabled = !x.dataset.de.split(' ').includes(F.tipo.value) })
    F.tipo.onchange = ver; ver(); verDocs()
    F.propiedad_id.onchange = () => { const p = ref.propiedades.find(x => String(x.id) === F.propiedad_id.value); if (p) { F.propiedad_titulo.value = p.titulo; F.operacion.value = p.operacion; const [a, b] = F.querySelectorAll('.v')[0].querySelectorAll('[data-k=direccion],[data-k=valor]'); a.value = p.direccion || p.titulo; b.value = precio(p) } }
    const total = () => { const t = GVDoc.totales({ items: leerItems(F, 'trabajo') }), p = n => '$' + GV.miles(n); $('#tot').textContent = `Neto ${p(t.neto)}, IVA ${p(t.iva)}, total ${p(t.total)}` }
    const mas = (i = {}) => { $('#filas').insertAdjacentHTML('beforeend', `<div class="it t" data-it><input data-k="detalle" aria-label="Trabajo" placeholder="Trabajo" value="${esc(i.detalle)}"><input data-k="precio" aria-label="Precio neto" placeholder="Precio neto" ${num} value="${esc(i.precio)}"><input data-k="cantidad" aria-label="Cantidad" ${num} value="${esc(i.cantidad ?? 1)}"><button type="button" class="link" data-menos>Quitar</button></div>`); total() }
    ;(f.tipo === 'trabajo' && f.items?.length ? f.items : [{}]).forEach(mas); $('#masFila').onclick = () => mas(); $('#filas').oninput = total; $('#filas').onclick = e => { if ('menos' in e.target.dataset) { e.target.closest('.it').remove(); total() } }
    const plazo = () => { const x = F.querySelector('[data-de=mandato]'), i = x.querySelector('[name=inicio]').value, m = +x.querySelector('[name=plazo_meses]').value; if (!i || !m) return; const d = new Date(i + 'T12:00'), n = d.getDate(); d.setMonth(d.getMonth() + m); if (d.getDate() !== n) d.setDate(0); x.querySelector('[name=vence]').value = d.toLocaleDateString('sv') }
    F.querySelector('[data-de=mandato]').onchange = e => { if (['inicio', 'plazo_meses'].includes(e.target.name)) plazo() }; if (!f.id) plazo()
    $('#conDoc').onclick = () => { if (subiendo) return avisar('Espera a que terminen de subir los archivos.', 1); if (!F.reportValidity()) return; ventana = open('', '_blank'); if (!ventana) avisar('El navegador bloqueó la ventana del documento. Permite las ventanas emergentes de este sitio.', 1); F.requestSubmit() }
    if (!f.id && f.propiedad_id) F.propiedad_id.onchange()
    $('#docs').onchange = async e => {
      const l = [...e.target.files], B = $('#guardar'); e.target.value = ''; subiendo++; B.disabled = true; B.textContent = 'Subiendo'
      for (const a of l) {
        if (a.size > 10485760) { avisar(`${a.name} pesa más de 10 MB.`, 1); continue }
        const r = `ordenes/${crypto.randomUUID()}/${a.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').slice(-80)}`, { error } = await db.storage.from('documentos').upload(r, a, { contentType: a.type }).catch(x => ({ error: x }))
        if (error) avisar(`No se pudo subir ${a.name}.`, 1); else if (F.isConnected) { docs.push(r); verDocs() }
      }
      if (F.isConnected) { subiendo--; if (!subiendo) { B.disabled = false; B.textContent = 'Guardar' } }
    }
  }
  function verDocs() { $('#vDocs').innerHTML = docs.map((d, i) => `<li><button type="button" class="link" data-doc="${i}">${esc(d.split('/').pop())}</button><button type="button" class="link" data-qdoc="${i}" aria-label="Quitar ${esc(d.split('/').pop())}">Quitar</button></li>`).join('') }
  async function seguimiento(c) {
    const pinta = async () => {
      const [a, o] = await Promise.all([db.from('actividades').select('*').eq('cliente_id', c.id).order('created_at', { ascending: false }), db.from('ordenes').select('*').eq('cliente_id', c.id).order('created_at', { ascending: false })]); if (!$('#historial')) return
      $('#historial').innerHTML = a.error ? '<li>No se pudo cargar el historial.</li>' : a.data.map(x => `<li><small>${hora(x.created_at)}</small><strong>${ACTIVIDADES[x.tipo] || 'Cambio de estado'}</strong> ${x.tipo === 'estado' ? esc(ESTADOS[x.detalle] || x.detalle) : esc(x.detalle)}</li>`).join('') || '<li>Aún no hay contactos registrados.</li>'
      const l = o.data || []; $('#susOrdenes').innerHTML = l.map(x => `<button type="button" class="link" data-ver="${esc(x.id)}">${nro(x)}, ${esc(x.propiedad_titulo)} (${TODOS_EST[x.estado].toLowerCase()})</button>`).join('') || '<p>Sin órdenes.</p>'
      $('#susOrdenes').onclick = e => { const x = l.find(y => y.id === e.target.dataset.ver); if (x) editar(x, 'ordenes') }
    }
    const reg = async () => { const t = $('#actTexto'); if (!t.value.trim()) return t.focus(); $('#actOk').disabled = true; const { error } = await db.from('actividades').insert({ cliente_id: c.id, tipo: $('#actTipo').value, detalle: t.value.trim() }); if (!$('#actOk')) return; $('#actOk').disabled = false; if (error) return avisar('No se pudo registrar.', 1); t.value = ''; pinta() }
    $('#actOk').onclick = reg; $('#actTexto').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); reg() } }
    dlg.querySelectorAll('[data-orden]').forEach(b => b.onclick = () => editar({ tipo: b.dataset.orden, cliente_id: c.id, propiedad_id: b.dataset.orden === 'visita' ? c.propiedad_id : '', propiedad_titulo: b.dataset.orden === 'visita' ? c.propiedad_titulo : '' }, 'ordenes'))
    pinta()
  }
  function verFotos() {
    if ($('#vFotos')) $('#vFotos').innerHTML = imgs.map((u, i) => `<figure><img src="${esc(foto(u))}" alt="Foto ${i + 1}"><div>${i ? `<button type="button" data-pri="${i}">Principal</button>` : ''}<button type="button" data-qui="${i}">Quitar</button></div></figure>`).join('')
    if ($('#vAntes')) $('#vAntes').innerHTML = antes ? `<figure><img src="${esc(foto(antes))}" alt="Antes"><div><button type="button" data-qa>Quitar</button></div></figure>` : ''
  }
  dlg.addEventListener('click', e => { const d = e.target.dataset; if (d.pri) imgs.unshift(...imgs.splice(+d.pri, 1)); else if (d.qui) imgs.splice(+d.qui, 1); else if ('qa' in d) antes = ''; else if (d.qdoc) { docs.splice(+d.qdoc, 1); return verDocs() } else if (d.doc) { const w = open('', '_blank'); return db.storage.from('documentos').createSignedUrl(docs[+d.doc], 300).then(({ data, error }) => { if (error) { w?.close(); avisar('No se pudo abrir el documento.', 1) } else if (w) { w.opener = null; w.location = data.signedUrl } }) } else return; verFotos() })
  // Filas del detalle: propiedades a visitar o trabajos. Las vacías no se guardan.
  function leerItems(F, tipo = F.tipo.value) {
    const c = F.querySelector(tipo === 'trabajo' ? '[data-de=trabajo]' : '[data-de=visita]'); if (tipo === 'mandato') return []
    return [...c.querySelectorAll('[data-it]')].map(r => Object.fromEntries([...r.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.type === 'number' ? Number(i.value) || 0 : i.value.trim()]))).filter(i => i.detalle || i.precio || i.direccion || i.codigo)
  }
  async function verAjustes() {
    const { data, error } = await db.from('ajustes').select('*'); if (error) return avisar(falta(error), 1); const a = data[0]?.datos || {}
    dlg.innerHTML = `<form><h1>Datos de los documentos</h1><div class="g">${campo('Corredor', 'corredor_nombre', a.corredor_nombre)}${campo('RUT del corredor', 'corredor_rut', a.corredor_rut)}</div>${campo('Domicilio del corredor', 'corredor_direccion', a.corredor_direccion)}<div class="g">${campo('Razón social', 'razon_social', a.razon_social)}${campo('RUT de la empresa', 'empresa_rut', a.empresa_rut)}${campo('Banco', 'banco', a.banco)}${campo('Tipo y número de cuenta', 'cuenta', a.cuenta)}</div>${campo('Dirección de la empresa', 'empresa_direccion', a.empresa_direccion)}${campo('Correo que aparece en los documentos', 'correo', a.correo, 'type="email"')}<div class="pie"><button type="button" class="b" id="cerrar">Cancelar</button><button class="b o">Guardar</button></div></form>`
    dlg.showModal(); $('#cerrar').onclick = () => dlg.close()
    $('form', dlg).onsubmit = async e => { e.preventDefault(); const r = await db.from('ajustes').upsert({ id: 1, datos: Object.fromEntries(new FormData(e.target)) }).select(); if (r.error || !r.data.length) return avisar('No se pudo guardar.', 1); dlg.close(); avisar('Guardado') }
  }
  async function achicar(a) {
    const m = await createImageBitmap(a, { imageOrientation: 'from-image' }), k = Math.min(1, 2000 / Math.max(m.width, m.height)), c = document.createElement('canvas')
    c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height)
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('imagen')), 'image/jpeg', .84))
  }
  async function subir(inp, carpeta, listo) {
    const l = [...inp.files], F = inp.form, B = $('#guardar'); inp.value = ''; subiendo++; B.disabled = true; B.textContent = 'Subiendo fotos'
    for (const a of l) {
      try {
        const b = await achicar(a), r = `${carpeta}/${crypto.randomUUID()}.jpg`, { error } = await db.storage.from('imagenes').upload(r, b, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (error) throw error
        if (F.isConnected) { listo(db.storage.from('imagenes').getPublicUrl(r).data.publicUrl); verFotos() }
      } catch { avisar(`No se pudo subir ${a.name}. Usa una foto JPG o PNG.`, 1) }
    }
    if (F.isConnected) { subiendo--; if (!subiendo) { B.disabled = false; B.textContent = 'Guardar' } }
  }
})()
