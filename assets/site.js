(() => {
  const { CAMPOS, TIPOS, OPERACIONES, ZONAS, ESPECIALIDAD, TRABAJOS, esc, fotos, foto, precio, datos } = GV, C = GV_CONFIG
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches
  const wa = t => `https://wa.me/${C.WHATSAPP}${t ? '?text=' + encodeURIComponent(t) : ''}`
  const pedir = async q => {
    const r = await fetch(`${C.SUPABASE_URL}/rest/v1/${q}`, { headers: { apikey: C.SUPABASE_KEY }, signal: AbortSignal.timeout(9000) })
    if (!r.ok) throw new Error('Base de datos ' + r.status)
    return r.json()
  }
  // Un corte breve de red no debe dejar la página sin propiedades.
  const leer = q => pedir(q).catch(() => new Promise(s => setTimeout(s, 700)).then(() => pedir(q)))
  const conZona = p => { const z = ZONAS[p.zona] || p.zona || ''; return !z || p.titulo.includes(z) ? p.titulo : `${p.titulo}, ${z}` }

  // ── Navegación, pie y WhatsApp ──
  const nav = $('[data-nav]'), aqui = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/'
  const vinculo = (h, t) => `<a href="${h}"${h === aqui || aqui.startsWith(h + '/') ? ' aria-current="page"' : ''}>${t}</a>`
  nav.innerHTML = `<a class="logo" href="/"><img src="/assets/img/logo.png" alt="" width="50" height="50">GV Inversora</a><button type="button" class="menu" aria-expanded="false">Menú</button><nav aria-label="Principal">${vinculo('/propiedades', 'Propiedades')}${vinculo('/remodelaciones', 'Remodelaciones')}<a class="btn" href="${$('[data-tipo="visita"]') || document.body.dataset.marca === 'home' ? '/' : ''}#contacto" data-tipo="publica" data-m="Quiero publicar mi propiedad en ">Publica tu propiedad</a></nav>`
  $('.menu').onclick = e => { const a = nav.classList.toggle('abierto'); e.target.setAttribute('aria-expanded', a); e.target.textContent = a ? 'Cerrar' : 'Menú' }
  nav.addEventListener('click', e => { if (e.target.closest('nav a')) { nav.classList.remove('abierto'); $('.menu').textContent = 'Menú'; $('.menu').setAttribute('aria-expanded', false) } })
  const pie = $('[data-pie]')
  pie.innerHTML = `<span><img src="/assets/img/logo-horizontal.svg" alt="GV Inversora" width="211" height="70" loading="lazy">GV Inversora SpA</span><a href="tel:+${C.WHATSAPP}">${C.TELEFONO}</a>${C.CORREO ? `<a href="mailto:${C.CORREO}">${C.CORREO}</a>` : ''}<a href="/propiedades">Propiedades</a><a href="/remodelaciones">Remodelaciones</a><a href="/privacidad">Privacidad y uso de datos</a>`
  document.body.insertAdjacentHTML('beforeend', `<a class="btn wa" href="${wa('Hola, vengo desde la página web.')}" target="_blank" rel="noopener">WhatsApp</a>`)
  const fija = nav.classList.contains('solida'), crece = $('.crece'), boton = $('.wa')
  const alBajar = () => {
    const bajo = scrollY > innerHeight * (fija ? .15 : .6)
    if (!fija) nav.classList.toggle('solida', bajo)
    const tapa = $$('.crece .btn,.servicios .acc,[data-form],[data-pie]').some(e => { const q = e.getBoundingClientRect(); return q.bottom > innerHeight - 90 && q.top < innerHeight })
    boton.classList.toggle('v', bajo && !tapa)
    if (crece && !quieto) crece.style.setProperty('--k', Math.max(0, Math.min(1, .65 - crece.getBoundingClientRect().top / innerHeight)))
  }
  addEventListener('scroll', alBajar, { passive: true }); addEventListener('resize', alBajar)

  // ── Formularios ──
  $$('[data-form]').forEach(caja => {
    const d = caja.dataset
    caja.innerHTML = `<form class="f"><h2>${esc(d.titulo || 'Te llamamos')}</h2><label>Nombre<input name="nombre" required maxlength="120" autocomplete="name"></label><label>Teléfono<input name="telefono" type="tel" required maxlength="30" autocomplete="tel" inputmode="tel"></label><label>Qué necesitas<textarea name="mensaje" rows="2" maxlength="2000"></textarea></label><label class="trampa" aria-hidden="true">No completar<input name="sitio_web" tabindex="-1" autocomplete="off"></label><p class="error" role="alert" hidden></p><button class="btn">${esc(d.boton || 'Quiero que me contacten')}</button><p class="nota">Usamos tus datos solo para responder esta consulta. <a href="/privacidad"><u>Privacidad</u></a></p></form><p class="directo">¿Prefieres escribir? <a href="${wa()}" target="_blank" rel="noopener">WhatsApp ${C.TELEFONO}</a>${C.CORREO ? ` · <a href="mailto:${C.CORREO}">${C.CORREO}</a>` : ''}</p>`
    const f = $('form', caja), error = $('.error', caja), b = $('.btn', f)
    f.mensaje.value = d.mensaje || ''
    f.onsubmit = async e => {
      e.preventDefault(); error.hidden = true
      if (f.telefono.value.replace(/\D/g, '').length < 8) { error.textContent = 'Revisa el teléfono: faltan números.'; error.hidden = false; return f.telefono.focus() }
      const t = b.textContent; b.disabled = true; b.textContent = 'Enviando'
      const env = { ...Object.fromEntries(new FormData(f)), marca: document.body.dataset.marca, tipo: d.tipo || 'otro', propiedad_id: d.propiedadId, propiedad_titulo: d.propiedad }
      try {
        const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(env), signal: AbortSignal.timeout(15000) })
        if (r.status === 400) { error.textContent = (await r.json()).error; error.hidden = false; return }
        if (!r.ok) throw 0
        caja.innerHTML = `<div class="listo" tabindex="-1"><h2>Gracias, ${esc(env.nombre.trim().split(' ')[0])}</h2><p>Recibimos tu consulta. Te llamaremos al ${esc(env.telefono)}.</p></div>`
        $('.listo', caja).focus()
      } catch {
        error.innerHTML = `No pudimos enviar tu consulta. <a href="${esc(wa(`Hola, soy ${env.nombre}. ${env.mensaje}`))}" target="_blank" rel="noopener"><u>Envíala por WhatsApp</u></a>, ya va escrita.`; error.hidden = false
      } finally { b.disabled = false; b.textContent = t }
    }
  })
  const preparar = a => { const c = $('[data-form]'); if (!c || !$('form', c)) return; if (a.dataset.tipo) c.dataset.tipo = a.dataset.tipo; c.dataset.propiedadId = a.dataset.pid || ''; c.dataset.propiedad = a.dataset.ptitulo || ''; $('textarea', c).value = a.dataset.m }
  document.addEventListener('click', e => { const a = e.target.closest('[data-m]'); if (a && a.getAttribute('href')?.startsWith('#')) preparar(a) })

  // ── Propiedades ──
  const tarjeta = p => {
    const f = fotos(p)
    return `<a class="p" href="/propiedad/${encodeURIComponent(p.id)}" style="view-transition-name:p${String(p.id).replace(/[^\w-]/g, '')}">${f.length ? `<img src="${esc(f[0])}" alt="" loading="lazy">${f[1] ? `<img src="${esc(f[1])}" alt="" loading="lazy">` : ''}` : ''}<small>${OPERACIONES[p.operacion] || ''}</small><div><b>${esc(precio(p))}</b><span>${esc(p.titulo)}</span><span>${esc([ZONAS[p.zona] || p.zona, ...datos(p)].filter(Boolean).join(', '))}</span></div></a>`
  }
  const pintar = (m, html, pares) => {
    const w = () => { m.innerHTML = html; m.classList.toggle('pares', !!pares); m.classList.remove('cargando') }
    if (document.startViewTransition && !quieto && $('a.p', m)) { const t = document.startViewTransition(w); t.ready.catch(() => {}); t.finished.catch(() => {}) } else w()
  }
  const vacio = (t, m, b = 'Avísenme') => `<div class="vacio"><p>${esc(t)}</p><a class="btn" href="#contacto" data-tipo="busca" data-m="${esc(m)}">${b}</a></div>`
  const lista = l => [l.map(tarjeta).join(''), l.length === 2 || l.length === 4]

  const form = $('.buscar'), mos = $('#propiedades .mosaico')
  if (form && mos) {
    const inicio = !!$('.portada'), titulo = $('#propiedades h2'), limpiar = $('[data-limpiar]'), ir = $('.btn', form)
    let P = null, caida = false
    const op = (o, v) => `<option value="">${v}</option>` + Object.entries(o).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')
    form.operacion.innerHTML = op({ venta: 'Comprar', arriendo: 'Arrendar' }, 'Todas'); form.tipo.innerHTML = op(TIPOS, 'Todas'); 
    // Primero la especialidad; después, solo las comunas que hoy tienen algo publicado.
    const zonas = (elegida = form.zona.value) => {
      const mas = [...new Set((P || []).map(p => p.zona))].filter(z => ZONAS[z] && !ESPECIALIDAD[z]).sort((a, b) => ZONAS[a].localeCompare(ZONAS[b], 'es'))
      if (ZONAS[elegida] && !ESPECIALIDAD[elegida] && !mas.includes(elegida)) mas.push(elegida)
      form.zona.innerHTML = op({ ...ESPECIALIDAD, ...Object.fromEntries(mas.map(z => [z, ZONAS[z]])), otra: 'Otra comuna' }, 'Todas'); form.zona.value = elegida
    }
    if (form.dormitorios) form.dormitorios.innerHTML = op({ 1: '1 o más', 2: '2 o más', 3: '3 o más', 4: '4 o más', 5: '5 o más' }, 'Todos')
    const campos = ['operacion', 'tipo', 'zona', 'dormitorios'].filter(k => form[k]), q = new URLSearchParams(location.search)
    zonas(ZONAS[q.get('zona')] || q.get('zona') === 'otra' ? q.get('zona') : '')
    campos.forEach(k => { const v = q.get(k); if (v && [...form[k].options].some(o => o.value === v)) form[k].value = v })
    const ver = () => {
      const v = Object.fromEntries(campos.map(k => [k, form[k].value])), hay = campos.some(k => v[k])
      const u = new URLSearchParams(Object.entries(v).filter(e => e[1])).toString(); history.replaceState(null, '', location.pathname + (u ? '?' + u : '') + location.hash)
      limpiar.hidden = !hay
      const pido = `${(TIPOS[v.tipo] || 'Propiedad').toLowerCase()}${v.operacion ? ' en ' + v.operacion : ''}${ZONAS[v.zona] ? ' en ' + ZONAS[v.zona] : ''}${v.dormitorios ? `, ${v.dormitorios} o más dormitorios` : ''}${v.zona === 'otra' ? ', en la comuna de ' : ''}`
      if (caida) { titulo.textContent = 'Cuéntanos qué buscas'; ir.textContent = 'Que me contacten'; return pintar(mos, vacio('No pudimos cargar las propiedades en este momento. Déjanos tu teléfono y te enviamos las opciones.', hay ? `Busco ${pido}` : 'Busco ', 'Quiero que me contacten')) }
      if (!P) return
      const r = P.filter(p => (!v.operacion || p.operacion === v.operacion) && (!v.tipo || p.tipo === v.tipo) && (!v.zona || (v.zona === 'otra' ? !ESPECIALIDAD[p.zona] : p.zona === v.zona)) && (!v.dormitorios || p.dormitorios >= +v.dormitorios))
      const des = P.filter(p => p.destacada), l = hay || !inicio ? r : (des.length ? des : P).slice(0, 5), n = r.length
      ir.textContent = n ? `Ver ${n} ${n > 1 ? 'propiedades' : 'propiedad'}` : 'Búsquenla por mí'
      titulo.textContent = hay ? (n ? (n > 1 ? `${n} para ti` : 'Una para ti') : 'La buscamos por ti') : inicio ? 'Destacadas' : 'Todas las propiedades'
      l.length ? pintar(mos, ...lista(l)) : pintar(mos, vacio(v.zona === 'otra' ? 'Dinos en qué comuna y la buscamos. Trabajamos en la Región Metropolitana, Coquimbo, Valparaíso y O’Higgins.' : hay ? 'Hoy no la tenemos publicada. Te avisamos apenas entre una así.' : 'Pronto publicaremos nuevas propiedades. Te avisamos apenas entren.', `Avísenme cuando tengan: ${pido}`))
    }
    form.onchange = ver
    form.onsubmit = e => { e.preventDefault(); const v = $('.vacio a', mos); if (v) { preparar(v); $('#contacto').scrollIntoView() } else $('#propiedades').scrollIntoView() }
    limpiar.onclick = () => { campos.forEach(k => form[k].value = ''); ver() }
    leer(`propiedades?activa=eq.true&select=${CAMPOS}&order=destacada.desc.nullslast,created_at.desc`).then(r => { P = r; zonas(); ver(); if (inicio) portada(P.filter(p => p.destacada && fotos(p).length).slice(0, 4)) }).catch(() => { caida = true; ver() })
  }

  // ── Portada: las destacadas; si aún no hay, las fotos del sitio ──
  const port = $('.portada')
  let n = 0, reloj, L = []
  function portada(dest) {
    if (!dest.length) return
    L = dest.map(p => ({ img: fotos(p)[0], alt: p.titulo, info: `<b>${esc(precio(p))}</b><span>${esc(conZona(p))}</span><u>Ver la propiedad</u>`, href: '/propiedad/' + encodeURIComponent(p.id) }))
    montar()
  }
  function montar() {
    $('.laminas').innerHTML = L.map(l => `<div class="lam"><img src="${esc(l.img)}" alt="${esc(l.alt)}"></div>`).join('')
    $('.barras').innerHTML = L.length > 1 ? L.map((l, i) => `<button type="button" aria-label="Foto ${i + 1} de ${L.length}"><i></i></button>`).join('') : ''
    pasar(0)
  }
  function pasar(k) {
    n = (k + L.length) % L.length
    $$('.lam').forEach((e, i) => e.classList.toggle('on', i === n)); $$('.barras button').forEach((e, i) => { e.classList.toggle('on', i === n); e.setAttribute('aria-current', i === n) })
    const a = $('.ahora'), l = L[n]; a.hidden = !l.href; if (l.href) { a.href = l.href; a.innerHTML = l.info }
    clearTimeout(reloj); if (!quieto && L.length > 1 && !port.classList.contains('pausa')) reloj = setTimeout(() => pasar(n + 1), 6000)
  }
  if (port) {
    L = [['terraza', 'Terraza con living y comedor frente al jardín'], ['piscina', 'Piscina rodeada de vegetación'], ['quincho', 'Quincho con barra y parrilla'], ['jardin', 'Jardín amplio con césped']].map(([i, alt]) => ({ img: `/assets/img/${i}.webp`, alt })); montar()
    $('.barras').onclick = e => { const b = e.target.closest('button'); if (b) pasar($$('.barras button').indexOf(b)) }
    port.addEventListener('focusin', () => { clearTimeout(reloj); port.classList.add('pausa') }); port.addEventListener('focusout', () => { port.classList.remove('pausa'); pasar(n) })
    let x0; port.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true }); port.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) pasar(n + (d < 0 ? 1 : -1)) })
  }

  // ── Remodelaciones ──
  const serv = $('.servicios')
  if (serv) {
    const S = [['Pintura', 'terraza', 'Interior y exterior: muros, cielos, rejas y fachadas.'], ['Pisos', 'dormitorio', 'Cambio, instalación y renovación de pisos.'], ['Decks', 'quincho', 'Instalación, reparación y protección de decks.'], ['Cortavistas', 'cortavista', 'Más privacidad en patios, terrazas y balcones.'], ['Puesta a punto', 'living', 'Reparaciones y terminaciones para entregar, vender o arrendar.']]
    serv.insertAdjacentHTML('afterbegin', S.map(([, i]) => `<img src="/assets/img/${i}.webp" alt="" loading="lazy">`).join(''))
    $('ul', serv).innerHTML = S.map(([t]) => `<li><button type="button">${t}</button></li>`).join('')
    const im = $$(':scope>img', serv), bs = $$('li button', serv), cot = $('.btn', serv)
    const ele = i => { im.forEach((e, j) => e.classList.toggle('on', i === j)); bs.forEach((e, j) => e.setAttribute('aria-pressed', i === j)); $('.det', serv).textContent = S[i][2]; cot.textContent = 'Cotizar ' + S[i][0].toLowerCase(); cot.dataset.m = `Quiero cotizar: ${S[i][0].toLowerCase()}` }
    bs.forEach((b, i) => b.onclick = b.onmouseenter = b.onfocus = () => ele(i)); ele(0)
  }
  const tr = $('#trabajos')
  if (tr) leer('proyectos?activo=eq.true&select=*&order=destacado.desc.nullslast,created_at.desc').then(l => {
    l = l.filter(p => TRABAJOS[p.tipo] && fotos(p).length); if (!l.length) return
    $('.trabajos', tr).innerHTML = l.map(p => { const f = fotos(p)[0], a = foto(p.imagen_antes); return `<figure class="trabajo"><img src="${esc(f)}" alt="${esc(p.titulo)}" loading="lazy">${a ? `<div class="antes"><img src="${esc(a)}" alt="Antes" loading="lazy"></div><div class="linea"></div><em class="a">Antes</em><em class="d">Después</em><input type="range" min="0" max="100" value="50" aria-label="Comparar antes y después: ${esc(p.titulo)}">` : ''}<figcaption><b>${esc(p.titulo)}</b>${esc([TRABAJOS[p.tipo], ZONAS[p.zona]].filter(Boolean).join(', '))}</figcaption></figure>` }).join('')
    tr.hidden = false; tr.oninput = e => e.target.closest('.trabajo').style.setProperty('--c', e.target.value + '%')
  }).catch(() => {})

  // ── Ficha ──
  const gal = $('[data-galeria]')
  if (gal && $('.controles', gal)) {
    const pista = $('.pista', gal), im = $$('img', pista), cual = () => { const fin = pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 4; return fin ? im.length - 1 : im.reduce((m, e, i) => Math.abs(e.offsetLeft - pista.scrollLeft) < Math.abs(im[m].offsetLeft - pista.scrollLeft) ? i : m, 0) }
    pista.addEventListener('scroll', () => $('[data-cuenta]', gal).textContent = `${cual() + 1} de ${im.length}`, { passive: true })
    gal.onclick = e => { const b = e.target.closest('[data-ir]'); if (b) { const i = (cual() + +b.dataset.ir + im.length) % im.length; pista.scrollTo({ left: im[i].offsetLeft, behavior: quieto ? 'auto' : 'smooth' }) } }
  }
  const comp = $('[data-compartir]')
  if (comp) comp.onclick = async () => { const d = { title: comp.dataset.compartir, url: location.href.split(/[?#]/)[0] }; if (navigator.share) navigator.share(d).catch(() => {}); else open(`https://wa.me/?text=${encodeURIComponent(d.title + ' ' + d.url)}`, '_blank', 'noopener') }
  const sim = $('[data-similares]')
  if (sim) leer(`propiedades?activa=eq.true&operacion=eq.${encodeURIComponent(sim.dataset.operacion)}&select=${CAMPOS}&order=destacada.desc.nullslast&limit=12`).then(l => { l = l.filter(p => String(p.id) !== sim.dataset.id).sort((a, b) => (b.zona === sim.dataset.zona) - (a.zona === sim.dataset.zona)).slice(0, 2); if (l.length) { pintar($('.mosaico', sim), ...lista(l)); sim.hidden = false } }).catch(() => {})
  alBajar()
})()
