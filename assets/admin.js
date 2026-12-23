(() => {
  const { TIPOS, OPERACIONES, ZONAS, TRABAJOS, esc, foto, fotos, precio } = GV
  const $ = (s, r = document) => r.querySelector(s)
  const db = supabase.createClient(GV_CONFIG.SUPABASE_URL, GV_CONFIG.SUPABASE_KEY)
  const ESTADOS = { nuevo: 'Nuevo', contactado: 'Contactado', visita: 'Visita agendada', negociacion: 'En negociación', cerrado: 'Cerrado', perdido: 'Perdido' }
  const CONSULTAS = { busca: 'Busca propiedad', visita: 'Quiere visitar', publica: 'Quiere publicar', cotiza: 'Cotiza trabajo', otro: 'Otra consulta' }
  const MARCAS = { inmobiliaria: 'GV Inmobiliaria', home: 'GV Home' }
  const ops = (o, v, vacio) => (vacio != null ? `<option value="">${vacio}</option>` : '') + Object.entries(o).map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('')
  const fecha = f => new Date(f).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
  let reloj
  const avisar = (t, mal) => { const a = $('#av'); a.textContent = t; a.classList.toggle('mal', !!mal); if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); clearTimeout(reloj); reloj = setTimeout(() => a.hidePopover(), mal ? 7000 : 3500) }

  const campo = (t, n, v, x = '') => `<label>${t}<input name="${n}" value="${esc(v)}" ${x}></label>`
  const num = 'type="number" min="0" step="any" inputmode="decimal"', ent = 'type="number" min="0" step="1" inputmode="numeric"'
  const lista = (t, n, o, v, vacio, x = '') => `<label>${t}<select name="${n}" ${x}>${ops(o, v, vacio)}</select></label>`
  const area = (t, n, v, f = 5) => `<label>${t}<textarea name="${n}" rows="${f}">${esc(v)}</textarea></label>`
  const chk = (t, n, v) => `<label class="chk"><input type="checkbox" name="${n}"${v ? ' checked' : ''}>${t}</label>`
  const mini = p => { const f = fotos(p)[0]; return f ? `<img src="${esc(f)}" alt="" loading="lazy">` : '<div class="sinf"></div>' }

  const SEC = {
    clientes: {
      nombre: 'Clientes', uno: 'cliente', orden: 'created_at', filtro: ['estado', ESTADOS, 'Todos los estados'],
      cab: ['Cliente', 'Consulta', 'Fecha', 'Estado', ''],
      fila: c => `<td><strong>${esc(c.nombre)}</strong><small>${esc([c.telefono, c.email].filter(Boolean).join(' · '))}</small></td><td>${CONSULTAS[c.tipo] || ''}<small>${esc((c.propiedad_titulo || c.mensaje || '').slice(0, 90))}</small></td><td>${fecha(c.created_at)}</td><td><select data-estado="${esc(c.id)}" aria-label="Estado de ${esc(c.nombre)}">${ops(ESTADOS, c.estado)}</select></td>`,
      form: c => `<div class="g">${campo('Nombre', 'nombre', c.nombre, 'required maxlength="120"')}${campo('Teléfono', 'telefono', c.telefono, 'type="tel" maxlength="30"')}${campo('Correo', 'email', c.email, 'type="email" maxlength="160"')}${lista('Estado', 'estado', ESTADOS, c.estado || 'nuevo')}${lista('Tipo de consulta', 'tipo', CONSULTAS, c.tipo || 'busca')}${lista('Empresa', 'marca', MARCAS, c.marca || 'inmobiliaria')}</div>${campo('Propiedad que le interesa', 'propiedad_titulo', c.propiedad_titulo, 'maxlength="200"')}${area('Qué necesita', 'mensaje', c.mensaje, 3)}${area('Notas internas', 'notas', c.notas, 4)}${c.telefono ? `<a class="b" style="justify-self:start" target="_blank" rel="noopener" href="https://wa.me/${tel(c.telefono)}">Escribir por WhatsApp</a>` : ''}`,
      exp: [['Fecha', c => c.created_at?.slice(0, 10)], ['Nombre', c => c.nombre], ['Teléfono', c => c.telefono], ['Correo', c => c.email], ['Empresa', c => MARCAS[c.marca]], ['Consulta', c => CONSULTAS[c.tipo]], ['Propiedad', c => c.propiedad_titulo], ['Mensaje', c => c.mensaje], ['Estado', c => ESTADOS[c.estado]], ['Notas', c => c.notas], ['Origen', c => c.origen]]
    },
    propiedades: {
      nombre: 'Propiedades', uno: 'propiedad', orden: 'created_at', filtro: ['operacion', OPERACIONES, 'Venta y arriendo'], carpeta: 'propiedades',
      cab: ['', 'Propiedad', 'Precio', 'Zona', 'En la web', ''],
      fila: p => `<td>${mini(p)}</td><td><strong>${esc(p.titulo)}</strong><small>${TIPOS[p.tipo] || esc(p.tipo)} en ${(OPERACIONES[p.operacion] || '').toLowerCase()}</small></td><td>${esc(precio(p))}</td><td>${ZONAS[p.zona] || esc(p.zona)}</td><td>${p.activa ? (p.destacada ? 'Destacada' : 'Publicada') : 'Oculta'}</td>`,
      form: p => `${campo('Título', 'titulo', p.titulo, 'required maxlength="200" placeholder="Casa con piscina y jardín"')}<div class="g">${lista('Tipo', 'tipo', TIPOS, p.tipo, 'Elegir', 'required')}${lista('Operación', 'operacion', OPERACIONES, p.operacion, 'Elegir', 'required')}${lista('Zona', 'zona', ZONAS, p.zona, 'Elegir', 'required')}${campo('Precio', 'precio', p.precio, num)}${lista('Moneda', 'moneda', { UF: 'UF', CLP: 'Pesos' }, p.moneda || 'UF')}${campo('Dormitorios', 'dormitorios', p.dormitorios, ent)}${campo('Baños', 'banos', p.banos, ent)}${campo('Superficie útil (m²)', 'superficie_util', p.superficie_util, ent)}${campo('Superficie total (m²)', 'superficie_total', p.superficie_total, ent)}</div>${campo('Dirección (no se muestra en la web)', 'direccion', p.direccion)}${area('Descripción', 'descripcion', p.descripcion)}${bloqueFotos('La primera foto es la principal.')}<div class="g">${chk('Mostrar en la web', 'activa', p.activa !== false)}${chk('Destacar en la portada', 'destacada', p.destacada)}</div>`,
      numeros: ['precio', 'dormitorios', 'banos', 'superficie_util', 'superficie_total'], si: ['activa', 'destacada'],
      exp: [['Título', p => p.titulo], ['Tipo', p => TIPOS[p.tipo]], ['Operación', p => OPERACIONES[p.operacion]], ['Precio', p => p.precio], ['Moneda', p => p.moneda], ['Zona', p => ZONAS[p.zona]], ['Dirección', p => p.direccion], ['Dormitorios', p => p.dormitorios], ['Baños', p => p.banos], ['m² útil', p => p.superficie_util], ['m² total', p => p.superficie_total], ['Publicada', p => p.activa ? 'Sí' : 'No'], ['Destacada', p => p.destacada ? 'Sí' : 'No'], ['Descripción', p => p.descripcion]]
    },
    proyectos: {
      nombre: 'Proyectos', uno: 'proyecto', orden: 'created_at', filtro: ['tipo', TRABAJOS, 'Todos los trabajos'], carpeta: 'proyectos',
      cab: ['', 'Proyecto', 'Zona', 'En la web', ''],
      fila: p => `<td>${mini(p)}</td><td><strong>${esc(p.titulo)}</strong><small>${TRABAJOS[p.tipo] || esc(p.tipo) + ' (no se muestra: ya no es un servicio de GV Home)'}</small></td><td>${ZONAS[p.zona] || esc(p.zona)}</td><td>${p.activo ? (p.destacado ? 'Destacado' : 'Publicado') : 'Oculto'}</td>`,
      form: p => `${campo('Título', 'titulo', p.titulo, 'required maxlength="200"')}<div class="g">${lista('Trabajo', 'tipo', TRABAJOS[p.tipo] || !p.tipo ? TRABAJOS : { ...TRABAJOS, [p.tipo]: esc(p.tipo) }, p.tipo, 'Elegir', 'required')}${lista('Zona', 'zona', { ...ZONAS, otro: 'Otra' }, p.zona, 'Elegir')}</div>${area('Descripción', 'descripcion', p.descripcion, 3)}${bloqueFotos('La primera foto muestra el resultado final.')}<label>Foto del antes (opcional)<input type="file" accept="image/*" id="antes"></label><div class="fotos" id="vAntes"></div><div class="g">${chk('Mostrar en la web', 'activo', p.activo !== false)}${chk('Destacar', 'destacado', p.destacado)}</div>`,
      numeros: [], si: ['activo', 'destacado'],
      exp: [['Título', p => p.titulo], ['Trabajo', p => TRABAJOS[p.tipo] || p.tipo], ['Zona', p => ZONAS[p.zona] || p.zona], ['Publicado', p => p.activo ? 'Sí' : 'No'], ['Descripción', p => p.descripcion]]
    }
  }
  const tel = t => { const n = t.replace(/\D/g, ''); return n.length === 9 ? '56' + n : n }
  const bloqueFotos = t => `<div><label>Fotos<input type="file" accept="image/*" multiple id="subir"></label><small>${t} Se achican solas antes de subir.</small><div class="fotos" id="vFotos"></div></div>`

  let sec = 'clientes', filas = [], busca = '', filtro = '', imgs = [], antes = '', subiendo = 0, vuelta = 0

  // ── Entrada ──
  const falla = (f, t) => { const e = $('.err', f); e.textContent = t; e.hidden = !t }
  const mostrar = s => { $('#entrada').hidden = !!s; $('#panel').hidden = !s; if (s) { const h = location.hash.slice(1); abrir(SEC[h] ? h : 'clientes') } }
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
  function pestanas(nuevos) { $('.tabs').innerHTML = Object.entries(SEC).map(([k, s]) => `<button role="tab" aria-selected="${k === sec}" data-sec="${k}">${s.nombre}${k === 'clientes' && nuevos ? `<i>${nuevos}</i>` : ''}</button>`).join('') }
  $('.tabs').onclick = e => { const b = e.target.closest('[data-sec]'); if (b) abrir(b.dataset.sec) }
  function abrir(s) {
    sec = s; busca = filtro = ''; filas = []; history.replaceState(null, '', '#' + s); pestanas()
    const S = SEC[s]
    $('#barra').innerHTML = `<h1>${S.nombre}</h1><label>Buscar<input type="search" id="q"></label><label>Filtrar<select id="fil">${ops(S.filtro[1], '', S.filtro[2])}</select></label><button class="b" id="exp">Exportar a Excel</button><button class="b o" id="nuevo">Agregar ${S.uno}</button>`
    $('#q').oninput = e => { busca = e.target.value; pintar() }; $('#fil').onchange = e => { filtro = e.target.value; pintar() }
    $('#exp').onclick = exportar; $('#nuevo').onclick = () => editar({}); cargar()
  }
  async function traer(s) { // Supabase entrega hasta 1000 filas por consulta
    const todo = []
    for (let i = 0; ; i += 1000) { const { data, error } = await db.from(s).select('*').order(SEC[s].orden, { ascending: false }).order('id').range(i, i + 999); if (error) throw error; todo.push(...data); if (data.length < 1000) return todo }
  }
  async function cargar() {
    const v = ++vuelta, s = sec; $('#tabla').innerHTML = '<p class="nada">Cargando</p>'
    try {
      const d = await traer(s); if (v !== vuelta) return; filas = d; pintar()
      const { count } = s === 'clientes' ? { count: d.filter(c => c.estado === 'nuevo').length } : await db.from('clientes').select('id', { count: 'exact', head: true }).eq('estado', 'nuevo')
      if (v === vuelta) pestanas(count)
    } catch (e) { if (v === vuelta) $('#tabla').innerHTML = `<p class="nada">${['42P01', 'PGRST205'].includes(e.code) ? 'Falta activar esta sección en la base de datos.' : 'No se pudo cargar. Revisa tu conexión y vuelve a intentar.'}</p>` }
  }
  const visibles = () => { const t = busca.trim().toLowerCase(); return filas.filter(f => (!filtro || f[SEC[sec].filtro[0]] === filtro) && (!t || Object.values(f).some(v => typeof v === 'string' && v.toLowerCase().includes(t)))) }
  function pintar() {
    const l = visibles(), S = SEC[sec]
    $('#tabla').innerHTML = l.length ? `<table><thead><tr>${S.cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${l.map(f => `<tr class="${f.estado === 'nuevo' ? 'nuevo' : ''}">${S.fila(f)}<td><button class="b" data-ed="${esc(f.id)}" aria-label="Editar ${esc(f.nombre || f.titulo)}">Editar</button></td></tr>`).join('')}</tbody></table>` : `<p class="nada">${filas.length ? 'Nada coincide con tu búsqueda.' : sec === 'clientes' ? 'Aún no hay clientes. Las consultas de la web aparecerán aquí.' : `Agrega tu primer ${S.uno}`.replace('primer propiedad', 'primera propiedad') + ' para mostrarlo en la web.'.replace('mostrarlo', sec === 'propiedades' ? 'mostrarla' : 'mostrarlo')}</p>`
  }
  $('#tabla').onclick = e => { const b = e.target.closest('[data-ed]'); if (b) editar(filas.find(f => String(f.id) === b.dataset.ed)) }
  $('#tabla').onchange = async e => {
    const s = e.target.closest('[data-estado]'); if (!s) return
    const c = filas.find(f => String(f.id) === s.dataset.estado), { data, error } = await db.from('clientes').update({ estado: s.value }).eq('id', c.id).select()
    if (error || !data.length) { s.value = c.estado; return avisar('No se pudo cambiar el estado.', 1) }
    c.estado = s.value; s.closest('tr').classList.toggle('nuevo', c.estado === 'nuevo'); pestanas(filas.filter(f => f.estado === 'nuevo').length); avisar('Estado actualizado')
  }

  // ── Exportar: CSV que Excel en español abre en columnas ──
  function exportar() {
    const l = visibles(), S = SEC[sec]; if (!l.length) return avisar('No hay filas para exportar.', 1)
    const cel = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t) && !/^\+?[\d\s()-]+$/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"` }
    const csv = '\ufeff' + [S.exp.map(c => cel(c[0])), ...l.map(f => S.exp.map(c => cel(c[1](f))))].map(r => r.join(';')).join('\r\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `gv-${sec}-${new Date().toLocaleDateString('sv')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }

  // ── Agregar y editar ──
  const dlg = $('#dlg')
  function editar(f) {
    const S = SEC[sec], s = sec; imgs = Array.isArray(f.imagenes) ? [...f.imagenes] : []; antes = f.imagen_antes || ''; subiendo = 0
    dlg.innerHTML = `<form><h1>${f.id ? 'Editar' : 'Agregar'} ${S.uno}</h1>${S.form(f)}<div class="pie">${f.id ? '<button type="button" class="b r" id="borrar">Eliminar</button>' : ''}<button type="button" class="b" id="cerrar">Cancelar</button><button class="b o" id="guardar">Guardar</button></div></form>`
    const F = $('form', dlg); verFotos(); dlg.showModal()
    $('#cerrar').onclick = () => dlg.close()
    if ($('#subir')) $('#subir').onchange = e => subir(e.target, S.carpeta, u => imgs.push(u))
    if ($('#antes')) $('#antes').onchange = e => subir(e.target, S.carpeta, u => antes = u)
    if ($('#borrar')) $('#borrar').onclick = async () => {
      if (!confirm(`¿Eliminar "${f.nombre || f.titulo}"? No se puede deshacer.`)) return
      const { data, error } = await db.from(s).delete().eq('id', f.id).select(); if (error || !data.length) return avisar('No se pudo eliminar.', 1)
      dlg.close(); avisar('Eliminado'); cargar()
    }
    F.onsubmit = async e => {
      e.preventDefault(); if (subiendo) return avisar('Espera a que terminen de subir las fotos.', 1)
      const d = {}; for (const [k, v] of new FormData(F)) if (typeof v === 'string') d[k] = v.trim() || null
      ;(S.numeros || []).forEach(k => d[k] = d[k] == null ? null : Number(d[k])); (S.si || []).forEach(k => d[k] = F[k].checked)
      if (S.carpeta) d.imagenes = imgs
      if (s === 'proyectos' && antes !== (f.imagen_antes || '')) d.imagen_antes = antes || null
      const b = $('#guardar'); b.disabled = true; b.textContent = 'Guardando'
      const { data, error } = await (f.id ? db.from(s).update(d).eq('id', f.id) : db.from(s).insert(d)).select().then(r => r, x => ({ error: x })); b.disabled = false; b.textContent = 'Guardar'
      if (error || !data.length) return avisar('No se pudo guardar. ' + (error?.message || 'Tu usuario no tiene permiso.'), 1)
      dlg.close(); avisar('Guardado'); cargar()
    }
  }
  function verFotos() {
    if ($('#vFotos')) $('#vFotos').innerHTML = imgs.map((u, i) => `<figure><img src="${esc(foto(u))}" alt="Foto ${i + 1}"><div>${i ? `<button type="button" data-pri="${i}">Principal</button>` : ''}<button type="button" data-qui="${i}">Quitar</button></div></figure>`).join('')
    if ($('#vAntes')) $('#vAntes').innerHTML = antes ? `<figure><img src="${esc(foto(antes))}" alt="Antes"><div><button type="button" data-qa>Quitar</button></div></figure>` : ''
  }
  dlg.addEventListener('click', e => { const d = e.target.dataset; if (d.pri) imgs.unshift(...imgs.splice(+d.pri, 1)); else if (d.qui) imgs.splice(+d.qui, 1); else if ('qa' in d) antes = ''; else return; verFotos() })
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
