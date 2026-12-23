// Documentos imprimibles: orden de visita, mandato de venta o arriendo y orden de trabajo.
(() => {
  const { esc, miles } = GV
  const MESES = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce']
  const v = (t, n = 24) => t ? esc(t) : '_'.repeat(n)
  const largo = f => (f ? new Date(f.length === 10 ? f + 'T12:00' : f) : new Date()).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })
  const peso = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-CL', { useGrouping: 'always' })
  const firma = (a, b) => `<div class="firmas">${[a, b].map(x => `<div><i></i>${x}</div>`).join('')}</div>`
  const dato = (t, x) => `<div><dt>${t}</dt><dd>${esc(x) || '&nbsp;'}</dd></div>`

  // Incrustado: la ventana nueva no siempre alcanza a cargar el archivo antes de imprimir.
  const logo = () => { const i = document.querySelector('.top img'), c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(i, 0, 0, 160, 160); return c.toDataURL() }

  let letra = 'data:,'
  fetch('/assets/fonts/montserrat.woff2').then(r => r.blob()).then(b => { const l = new FileReader(); l.onload = () => { letra = l.result }; l.readAsDataURL(b) }).catch(() => {})

  const DOC = {
    visita: (o, c) => {
      const f = o.items?.length ? o.items : [{ direccion: o.propiedad_titulo }]
      return `<dl class="datos">${dato('Fecha de la visita', o.fecha ? new Date(o.fecha).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' }) : '')}${dato('Operación', o.operacion === 'venta' ? 'Venta' : 'Arriendo')}${dato('Nombre completo', c.nombre)}${dato('RUT', c.rut)}${dato('Correo', c.email)}${dato('Teléfono', c.telefono)}</dl>
<h2>Solicito visitar las siguientes propiedades:</h2>
<table><thead><tr><th>N°</th><th>Código</th><th>Dirección</th><th class="n">Valor UF/$</th></tr></thead><tbody>${[0, 1, 2].map(i => `<tr><td>${i + 1}</td><td>${esc(f[i]?.codigo)}</td><td>${esc(f[i]?.direccion)}</td><td class="n">${esc(f[i]?.valor)}</td></tr>`).join('')}</tbody></table>
<p class="legal">De interesarme en una de estas propiedades me obligo a encargar a GV Inmobiliaria, en adelante la Corredora, hacer los trámites pertinentes ante el propietario para adquirirla o arrendarla. Declaro que GV Inmobiliaria es la primera en ofrecerme esta propiedad y cualquier gestión la realizaré por su intermedio, obligándome a pagar una comisión del 2% + IVA al adquirirla y/o una comisión de 50% del valor de un mes de arriendo más IVA, para contratos cuya duración sea inferior a 48 meses. En caso de ser un contrato igual o superior a 48 meses la comisión será de 2% más IVA sobre la totalidad del flujo del contrato, cancelándose ésta al firmarse la Escritura de Compraventa o Contrato de Arriendo. Pagaré a GV Inmobiliaria el doble de la comisión correspondiente, como pena, si directa o indirectamente, procediere a la adquisición o arrendamiento prescindiendo en cualquier forma de la mediación de esta oficina; y/o si se compra o arrienda alguna de las propiedades aquí ofrecidas por un tercero, a quien le proporcione información o el uso de esta orden que es personal e intransferible. Declaro, bajo juramento, que solicito y recibo esta orden para mí, mi cónyuge o para la persona a quien señalo en el encabezamiento de esta orden y contar con su autorización y encargo.</p>
${firma(`<b>Firma cliente</b><br>${v(c.nombre)}<br>RUT: ${v(c.rut, 14)}`, '<b>GV Inmobiliaria</b><br>Agente')}`
    },
    mandato: (o, c, a) => {
      const venta = o.operacion === 'venta', m = o.plazo_meses || 3
      return `<p>Por este mandato, <b>${v(c.nombre?.toUpperCase(), 34)}</b>, ${c.nacionalidad ? 'de nacionalidad ' + esc(c.nacionalidad.toLowerCase()) + ', ' : ''}con cédula nacional de identidad N° ${v(c.rut, 14)}, con domicilio en ${v(c.direccion, 44)}, que en adelante se denominará el “<b>COMITENTE</b>”, da a <b>${v(a.corredor_nombre?.toUpperCase(), 34)}</b>, cédula nacional de identidad N° ${v(a.corredor_rut, 14)}, con domicilio en ${v(a.corredor_direccion, 44)}, que en adelante se denominará el “<b>CORREDOR</b>”, la orden de ${venta ? 'venta' : 'arriendo'} de su propiedad ubicada en <b>${v(o.propiedad_titulo.toUpperCase())}</b>, conforme al siguiente detalle:</p>
${o.precio ? `<p>Precio de ${venta ? 'venta' : 'arriendo mensual'} encargado: <b>${o.moneda === 'CLP' ? '$' : 'UF '}${miles(o.precio)}</b>.</p>` : ''}
<p>El “comitente” declara ser propietario y no tener impedimento legal alguno para ${venta ? 'venderla' : 'arrendarla'}.</p>
<p>El comitente autoriza en este acto al corredor, para que en su nombre y representación realice todos los actos relativos ${venta ? 'a la venta' : 'al arriendo'} del inmueble ya individualizado, ante cualquier persona natural o jurídica interesada en ${venta ? 'comprar' : 'arrendar'} el inmueble, en cualquiera de sus formas.</p>
<p>Este mandato tiene una duración de ${m}${MESES[m] ? ` (${MESES[m]})` : ''} ${m === 1 ? 'mes' : 'meses'}, pero prorrogándose en forma automática y sucesivamente por periodos iguales, si ninguna de las partes pone término por escrito, con 30 (treinta) días de anticipación.</p>
<p>El comitente se obliga a pagar al “corredor” la comisión por ${venta ? 'venta' : 'arriendo'}, la cual es equivalente al ${o.comision == null ? '____' : miles(o.comision)}% ${venta ? 'del total de la venta del inmueble. Esta se pagará una vez recibido el pago por parte del futuro comprador o en acuerdo de partes' : 'del valor de un mes de arriendo. Esta se pagará una vez recibido el pago por parte del futuro arrendatario o en acuerdo de partes'}.</p>
<p>El corredor se compromete a:</p><ol><li>Publicación de la propiedad en distintos medios de comunicación.</li><li>Coordinar y asistir a las visitas con los interesados.</li><li>Negociar un contrato de ${venta ? 'compraventa' : 'arriendo'} que vele por los intereses del “propietario”.</li></ol>
<p>El presente mandato de corretaje <b>${o.exclusiva ? 'es exclusivo' : 'no es exclusivo'}</b>.</p>
<p>Para todos los efectos del presente mandato, las partes fijan domicilio en la ciudad de Santiago.</p>
${firma(`<b>CORREDOR</b><br>${v(a.corredor_nombre)}<br>RUT: ${v(a.corredor_rut, 14)}`, `<b>COMITENTE</b><br>${v(c.nombre)}<br>RUT: ${v(c.rut, 14)}`)}`
    },
    trabajo: (o, c, a) => {
      const t = GVDoc.totales(o)
      return `<div class="dos"><dl class="datos uno"><h2>Empresa</h2>${dato('Razón social', a.razon_social)}${dato('RUT', a.empresa_rut)}${dato('Dirección', a.empresa_direccion)}${dato('Teléfono', GV_CONFIG.TELEFONO)}</dl><dl class="datos uno"><h2>Cliente</h2>${dato('Nombre', c.nombre)}${dato('RUT', c.rut)}${dato('Lugar de los trabajos', o.propiedad_titulo)}${dato('Contacto', [c.telefono, c.email].filter(Boolean).join(' · '))}</dl></div>
${o.inicio || o.vence ? `<p>${o.inicio ? `Inicio: <b>${largo(o.inicio)}</b>` : ''}${o.inicio && o.vence ? '. ' : ''}${o.vence ? `Entrega: <b>${largo(o.vence)}</b>` : ''}.</p>` : ''}
<table><thead><tr><th>Descripción</th><th class="n">Precio neto</th><th class="n">Cantidad</th><th class="n">Total neto</th></tr></thead><tbody>${(o.items || []).map(i => `<tr><td>${esc(i.detalle)}</td><td class="n">${peso(i.precio)}</td><td class="n">${miles(i.cantidad || 0)}</td><td class="n">${peso(i.precio * i.cantidad)}</td></tr>`).join('')}</tbody></table>
<table class="tot"><tr><td>Total neto</td><td class="n">${peso(t.neto)}</td></tr><tr><td>IVA 19%</td><td class="n">${peso(t.iva)}</td></tr><tr class="g"><td>Total</td><td class="n">${peso(t.total)}</td></tr>${o.anticipo ? `<tr><td>Anticipo</td><td class="n">${peso(o.anticipo)}</td></tr><tr><td>Saldo</td><td class="n">${peso(t.total - o.anticipo)}</td></tr>` : ''}</table>
<p>${o.forma_pago ? `Forma de pago: <b>${esc(o.forma_pago)}</b>. ` : ''}Algunos valores pueden cambiar por requisitos extras de obra.</p>
${a.banco || a.cuenta ? `<p>Pago por transferencia: ${esc([a.razon_social, a.empresa_rut && 'RUT ' + a.empresa_rut, a.banco, a.cuenta].filter(Boolean).join(', '))}.</p>` : ''}
${firma(`<b>Cliente, trabajos aprobados</b><br>${v(c.nombre)}<br>RUT: ${v(c.rut, 14)}`, `<b>GV Home</b><br>${v(a.razon_social)}`)}`
    }
  }
  const TIT = { visita: () => 'Orden de visita', mandato: o => `Mandato de ${o.operacion} ${o.exclusiva ? 'con' : 'sin'} exclusividad`, trabajo: () => 'Orden de trabajo' }
  window.GVDoc = {
    totales: o => { const neto = (o.items || []).reduce((s, i) => s + (Number(i.precio) || 0) * (Number(i.cantidad) || 0), 0), iva = Math.round(neto * .19); return { neto, iva, total: neto + iva } },
    html: (o, c, a, numero) => `<!DOCTYPE html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${numero} ${esc(c.nombre)}</title><style>@font-face{font-family:Montserrat;font-weight:100 900;font-display:swap;src:url(${letra}) format('woff2')}
@page{size:A4;margin:15mm 17mm}*{box-sizing:border-box;margin:0}body{font:400 10pt/1.5 Montserrat,Arial,sans-serif;color:#111;background:#e9e6de}
.hoja{background:#fff;max-width:210mm;margin:20px auto;padding:15mm 17mm}.barra{position:sticky;top:0;background:#0b0b0b;padding:12px;text-align:center}.barra button{font:600 16px Montserrat,Arial;min-height:46px;padding:0 24px;border:0;background:#ddb973;cursor:pointer}
header{display:flex;align-items:center;gap:12px;border-bottom:2pt solid #b98f3f;padding-bottom:10px;margin-bottom:18px}header img{width:52px;height:52px;border-radius:50%;background:#0b0b0b;print-color-adjust:exact;-webkit-print-color-adjust:exact}header strong{font-size:14pt;font-weight:600;margin-right:auto}header div{text-align:right}
h1{font-size:15pt;font-weight:600;margin-bottom:16px}h2{font-size:10.5pt;font-weight:600;margin:16px 0 8px}p,ol{margin-bottom:10px;text-align:left}ol{padding-left:24px}
.datos{display:grid;grid-template-columns:1.4fr 1fr;gap:8px 24px;margin-bottom:12px}.uno{grid-template-columns:1fr;gap:5px;align-content:start}.uno h2{margin:0}.dos{display:grid;grid-template-columns:1fr 1fr;gap:28px}dt{font-size:8.5pt;color:#55524b}dd{border-bottom:.6pt solid #999;font-weight:500;overflow-wrap:anywhere}
table{width:100%;border-collapse:collapse;margin-bottom:14px}th{text-align:left;font-weight:600;border-bottom:1.2pt solid #111;padding:6px}td{border-bottom:.6pt solid #bbb;padding:7px 6px;overflow-wrap:anywhere;height:30px}.n{text-align:right;white-space:nowrap}.tot{width:55%;margin-left:auto}.tot td{height:auto;padding:4px 6px}.tot .g td{font-weight:600;font-size:12pt;border-bottom:1.2pt solid #111}tr,.firmas{break-inside:avoid}
.legal{font-size:9.2pt}.firmas{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:26mm;text-align:center}.firmas i{display:block;border-top:.8pt solid #111;margin-bottom:6px}footer{margin-top:22px;font-size:8.5pt;color:#55524b;text-align:center}
@media print{body{background:#fff}.barra{display:none}.hoja{margin:0;padding:0;max-width:none}}@media(max-width:600px){.hoja{padding:20px;margin:0}.dos{grid-template-columns:1fr}.firmas{gap:20px}}
</style></head><body><div class="barra"><button id="imprimir">Imprimir o guardar en PDF</button></div><div class="hoja"><header><img src="${logo()}" alt=""><strong>${o.tipo === 'trabajo' ? 'GV Home' : 'GV Inmobiliaria'}</strong><div>N° ${numero}<br>${largo(o.created_at)}</div></header><h1>${TIT[o.tipo](o)}</h1>${DOC[o.tipo](o, c, a)}<footer>${o.tipo === 'trabajo' ? 'GV Home' : 'GV Inmobiliaria'} · ${GV_CONFIG.TELEFONO}${a.correo ? ' · ' + esc(a.correo) : ''}<br>Usamos estos datos solo para gestionar este encargo, según la política de privacidad publicada en nuestro sitio web.</footer></div></body></html>`
  }
})()
