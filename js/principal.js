// copia la ip sin tener q seleccionarla. si el navegador no deja (pasa si abris el archivo suelto) muestra la ip en el cartel pa q la copien a mano
const ip = 'stalling-riley.tun.ply.gg';
const btnIp = document.getElementById('copy-ip');
const toast = document.getElementById('toast');

function mostrarToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

// cartelitos de los "!". acomoda el cartel si se sale por los costados, y en el celu (sin hover) se abren con un toque
const infos = document.querySelectorAll('.info');

function acomodarTip(info) {
  const tip = info.querySelector('.tip');
  tip.style.setProperty('--shift', '0px');
  const r = tip.getBoundingClientRect();
  const ancho = document.documentElement.clientWidth;
  const caja = document.querySelector('.wrap').getBoundingClientRect(); // el .wrap recorta lo q se salee
  const margen = 10;
  const izq = Math.max(caja.left, 0) + margen;
  const der = Math.min(caja.right, ancho) - margen;
  let shift = 0;
  if (r.left < izq) shift = izq - r.left;
  else if (r.right > der) shift = der - r.right;
  tip.style.setProperty('--shift', shift + 'px');
}

function cerrarInfos() {
  infos.forEach(i => i.classList.remove('open'));
}

infos.forEach(info => {
  const btn = info.querySelector('.info-btn');
  info.addEventListener('mouseenter', () => acomodarTip(info));
  btn.addEventListener('focus', () => acomodarTip(info));
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (window.matchMedia('(hover: hover)').matches) return; // en compu alcanza con el hover
    const abierto = info.classList.contains('open');
    cerrarInfos();
    if (!abierto) {
      acomodarTip(info);
      info.classList.add('open');
    }
  });
});
document.querySelectorAll('.cl').forEach(c => {
  c.addEventListener('mouseenter', () => acomodarTip(c));
  c.querySelector('a, button').addEventListener('focus', () => acomodarTip(c));
});
document.addEventListener('click', cerrarInfos);
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarInfos(); });

// ---- fecha y cantidad de mods del zip (vienen de mods-lista.js) ----
const infoZip = document.getElementById('info-zip');

function formatoPeso(bytes) {
  if (bytes < 1048576) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  return (bytes / 1048576).toFixed(1).replace('.', ',') + ' MB';
}
function pesoZip() {
  return fetch('mods.zip', { method: 'HEAD' }).then(r => {
    const n = parseInt(r.headers.get('content-length'), 10);
    if (r.ok && n) return n;
    const ctrl = new AbortController();
    return fetch('mods.zip', { headers: { Range: 'bytes=0-0' }, signal: ctrl.signal }).then(r2 => {
      const m = (r2.headers.get('content-range') || '').match(/\/(\d+)$/);
      const total = m ? parseInt(m[1], 10) : parseInt(r2.headers.get('content-length'), 10);
      ctrl.abort(); // si el server ignoro el range no quiero bajar todo
      return total;
    });
  });
}
pesoZip().then(bytes => {
  if (!bytes) return;
  document.getElementById('peso-zip').textContent = 'Peso: ' + formatoPeso(bytes);
}).catch(() => {}); // si falla queda el texto de antessi falla queda el texto de antes
if (typeof MODS_FECHA !== 'undefined') {
  const [anio, mes, dia] = MODS_FECHA.split('-'); // ej "2026-12-21"
  infoZip.textContent = MODS_ZIP.length + ' mods · actualizado el ' + dia + '/' + mes + '/' + anio;
  infoZip.hidden = false;
}

// ---- estado del server ----
// le pregunta a la api de mcstatus.io si esta prendido y cuanta gente hay. si falla (sin internet, api caida) no muestra nada
const estado = document.getElementById('estado');
const punto = document.getElementById('punto');
const estadoTxt = document.getElementById('estado-txt');

function verEstado() {
  const ctrl = new AbortController();
  const corte = setTimeout(() => ctrl.abort(), 6000); // si tarda mas de 6 seg lo dejamos
  fetch('https://api.mcstatus.io/v2/status/java/' + ip, { signal: ctrl.signal })
    .then(r => r.json())
    .then(d => {
      clearTimeout(corte);
      estado.hidden = false;
      if (d.online) {
        const n = d.players ? d.players.online : 0;
        punto.className = 'punto on';
        estadoTxt.textContent = 'Online · ' + n + (n === 1 ? ' jugador' : ' jugadores');
      } else {
        punto.className = 'punto off';
        estadoTxt.textContent = 'El server está apagado ahora';
      }
    })
    .catch(() => { estado.hidden = true; });
}
verEstado();
setInterval(() => { if (!document.hidden) verEstado(); }, 60000); // se actualiza solo cada 1 min

// ---- comprobador de mods ----
// compara los nombres de los .jar de la carpeta q elige el usuario con los del zip (MODS_ZIP)
const dlg = document.getElementById('dlg-verificar');
const inputCarpeta = document.getElementById('input-carpeta');
const cajaResultado = document.getElementById('resultado');
const resumen = document.getElementById('resumen');
const listaMods = document.getElementById('lista-mods');

const iconoSi = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Lo tenés"><circle cx="12" cy="12" r="10"/><polyline points="7.5 12.5 10.5 15.5 16.5 9"/></svg>';
const iconoNo = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Te falta"><circle cx="12" cy="12" r="10"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>';

// nombre del mod sin la version, pa saber si tiene otra version del mismo mod
function baseMod(nombre) {
  const n = nombre.toLowerCase().replace(/\.jar$/, '');
  const m = n.match(/^(.*?)[-_](?=\d)/);
  return m ? m[1] : n;
}

function comparar(archivos) {
  const jars = archivos.map(f => f.name).filter(n => n.toLowerCase().endsWith('.jar'));
  const tengo = new Set(jars.map(n => n.toLowerCase()));

  listaMods.innerHTML = '';
  cajaResultado.hidden = false;
  resumen.className = 'resumen';
  cajaFaltantes.hidden = true;
  msgFaltantes.hidden = true;

  if (jars.length === 0) {
    resumen.textContent = 'No encontré ningún .jar en esa carpeta. Fijate de elegir la carpeta mods.';
    return;
  }

  const faltan = [];
  const estan = [];
  MODS_ZIP.forEach(mod => {
    if (tengo.has(mod.toLowerCase())) estan.push(mod);
    else faltan.push(mod);
  });

  // primero los q faltan, q es lo q importa
  faltan.forEach(mod => agregarItem(mod, false, jars.find(j => baseMod(j) === baseMod(mod))));
  estan.forEach(mod => agregarItem(mod, true));
  faltantesActuales = faltan;
  btnFaltantes.querySelector('.txt').textContent = 'Descargar faltantes (' + faltan.length + ')';
  cajaFaltantes.hidden = faltan.length === 0;
  if (faltan.length) pesoFaltantes(faltan);

  if (faltan.length === 0) {
    resumen.textContent = 'Tenés todos los mods (' + estan.length + ' de ' + MODS_ZIP.length + ')';
    resumen.classList.add('todo-ok');
  } else {
    resumen.textContent = 'Te ' + (faltan.length === 1 ? 'falta 1 mod' : 'faltan ' + faltan.length + ' mods') + ' (tenés ' + estan.length + ' de ' + MODS_ZIP.length + ')';
    resumen.classList.add('faltan');
  }
}

function agregarItem(mod, lo_tiene, otraVersion) {
  const li = document.createElement('li');
  li.className = lo_tiene ? 'si' : 'no';
  li.innerHTML = lo_tiene ? iconoSi : iconoNo;
  const txt = document.createElement('span');
  const nombre = document.createElement('span');
  nombre.className = 'nombre';
  nombre.textContent = mod;
  txt.appendChild(nombre);
  if (otraVersion) {
    const otra = document.createElement('span');
    otra.className = 'otra';
    otra.textContent = 'Tenés otra versión: ' + otraVersion;
    txt.appendChild(otra);
  }
  li.appendChild(txt);
  listaMods.appendChild(li);
}

// ---- bajar solo los mods q faltan (pues chad, no?)----
// saca los .jar q faltan del mods.zip y arma un zip nuevo aca mismo en el navegador
// usa la libreria jszip, se carga de internet recien cuando se aprieta el boton (asi no pesa al abrir la pagina)
const btnFaltantes = document.getElementById('bajar-faltantes');
const cajaFaltantes = document.getElementById('caja-faltantes');
const tipFaltantes = document.getElementById('peso-faltantes');
const msgFaltantes = document.getElementById('msg-faltantes');
let faltantesActuales = [];

// pesos de cada jar. el indice del zip (nombres + tamaños) esta al final del archvo,
// asi q pido solo la cola con Range y lo leo a mano, sin bajar le zip entero
let pesosCache = null;
function leerPesos() {
  if (pesosCache) return pesosCache;
  const ctrl = new AbortController();
  pesosCache = fetch('mods.zip', { headers: { Range: 'bytes=-204800' }, signal: ctrl.signal }).then(r => {
    if (r.status !== 206) { ctrl.abort(); throw new Error('el server no banca range'); }
    return r.arrayBuffer();
  }).then(buf => {
    const v = new DataView(buf);
    let fin = -1; // donde empieza el "end of central directory"
    for (let i = buf.byteLength - 22; i >= 0; i--) {
      if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    }
    if (fin < 0) throw new Error('no encontre el indice');
    const cantidad = v.getUint16(fin + 10, true);
    let pos = fin - v.getUint32(fin + 12, true);
    if (pos < 0 || v.getUint32(pos, true) !== 0x02014b50) throw new Error('el indice no entra');

    const pesos = new Map();
    for (let n = 0; n < cantidad; n++) {
      if (v.getUint32(pos, true) !== 0x02014b50) break;
      const tam = v.getUint32(pos + 24, true);
      const largoNombre = v.getUint16(pos + 28, true);
      const largoExtra = v.getUint16(pos + 30, true);
      const largoCom = v.getUint16(pos + 32, true);
      const ruta = new TextDecoder().decode(new Uint8Array(buf, pos + 46, largoNombre));
      pesos.set(ruta.split('/').pop(), tam);
      pos += 46 + largoNombre + largoExtra + largoCom;
    }
    return pesos;
  });
  return pesosCache;
}

function pesoFaltantes(lista) {
  tipFaltantes.textContent = 'Calculando peso...';
  leerPesos().then(pesos => {
    let total = 0;
    lista.forEach(n => { total += pesos.get(n) || 0; });
    if (!total) throw new Error('no hay pesos');
    tipFaltantes.textContent = 'Peso: ' + formatoPeso(total);
  }).catch(() => { tipFaltantes.textContent = 'Solo los que te faltan'; });
}

function cargarJSZip() {
  if (window.JSZip) return Promise.resolve();
  return new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
    s.onload = ok;
    s.onerror = () => mal(new Error('no cargo jszip'));
    document.head.appendChild(s);
  });
}

function avisoFaltantes(txt) {
  msgFaltantes.textContent = txt;
  msgFaltantes.hidden = false;
}

btnFaltantes.addEventListener('click', async () => {
  btnFaltantes.disabled = true;
  avisoFaltantes('Armando el zip, esperá un toque...');
  try {
    await cargarJSZip();
    const resp = await fetch('mods.zip');
    if (!resp.ok) throw new Error('no baja el mods.zip');
    const origen = await JSZip.loadAsync(await resp.arrayBuffer());

    const buscados = new Set(faltantesActuales);
    const nuevo = new JSZip();
    let cantidad = 0;
    origen.forEach((ruta, archivo) => {
      if (archivo.dir || !buscados.has(ruta.split('/').pop())) return;
      nuevo.file(ruta, archivo.async('uint8array')); // misma ruta q en el zip original (mods/loquesea.jar)
      cantidad++;
    });
    if (cantidad === 0) throw new Error('no encontre los mods en el zip');

    // los jar ya vienen comprimidos, asi q no los comprimo de nuevo
    const blob = await nuevo.generateAsync({ type: 'blob', compression: 'STORE' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mods-faltantes.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    avisoFaltantes('Listo, se bajó mods-faltantes.zip con ' + cantidad + (cantidad === 1 ? ' mod' : ' mods') + '. Descomprimilo y copiá los .jar a tu carpeta mods.');
  } catch (err) {
    avisoFaltantes('No pude armar el zip. Si abriste la página desde el archivo suelto no anda, probá desde la web. Si sigue igual, bajá el zip completo.');
  }
  btnFaltantes.disabled = false;
});

document.getElementById('abrir-verificar').addEventListener('click', () => {
  cajaResultado.hidden = true;
  dlg.showModal();
});
document.getElementById('cerrar-verificar').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // click afuera cierra
document.getElementById('elegir-carpeta').addEventListener('click', () => inputCarpeta.click());
inputCarpeta.addEventListener('change', () => {
  comparar(Array.from(inputCarpeta.files));
  inputCarpeta.value = ''; // asi se puede volver a elegir la misma carpeta
});

// ---- changelog ----
// lee MODS_CAMBIOS (lo arma el .bat o el action de github cada vez q cambia el zip)
const dlgCl = document.getElementById('dlg-changelog');
const listaCl = document.getElementById('cl-lista');

const svgCl = (dibujo, label) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="' + label + '"><circle cx="12" cy="12" r="10"/>' + dibujo + '</svg>';
const iconoMas = svgCl('<line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>', 'Agregado');
const iconoMenos = svgCl('<line x1="8" y1="12" x2="16" y2="12"/>', 'Eliminado');
const iconoAct = svgCl('<line x1="8" y1="12" x2="16" y2="12"/><polyline points="12.5 8.5 16 12 12.5 15.5"/>', 'Actualizado');

function fechaLinda(f) {
  const p = f.split('-');
  return p[2] + '/' + p[1] + '/' + p[0];
}

// items: nombres de mods, o {antes, ahora} si es un mod actualizado
function grupoCl(titulo, items, clase, icono) {
  const caja = document.createElement('div');
  caja.className = 'cl-grupo';
  const h = document.createElement('h4');
  h.textContent = titulo;
  caja.appendChild(h);

  const ul = document.createElement('ul');
  ul.className = 'lista-mods';
  items.forEach(it => {
    const li = document.createElement('li');
    li.className = clase;
    li.innerHTML = icono;
    const txt = document.createElement('span');
    const nombre = document.createElement('span');
    nombre.className = 'nombre';
    nombre.textContent = typeof it === 'string' ? it : it.ahora;
    txt.appendChild(nombre);
    if (typeof it !== 'string') {
      const antes = document.createElement('span');
      antes.className = 'otra';
      antes.textContent = 'Antes: ' + it.antes;
      txt.appendChild(antes);
    }
    li.appendChild(txt);
    ul.appendChild(li);
  });
  caja.appendChild(ul);
  return caja;
}

function armarChangelog() {
  listaCl.innerHTML = '';
  const cambios = (typeof MODS_CAMBIOS !== 'undefined') ? MODS_CAMBIOS : [];

  if (cambios.length === 0) {
    const vacio = document.createElement('p');
    vacio.className = 'cl-vacio';
    vacio.textContent = 'Todavía no hay cambios registrados. Van a aparecer acá cuando se suba un zip nuevo.';
    listaCl.appendChild(vacio);
    return;
  }

  cambios.forEach(c => {
    const dia = document.createElement('div');
    dia.className = 'cl-dia';
    const f = document.createElement('p');
    f.className = 'cl-fecha';
    f.textContent = fechaLinda(c.fecha);
    dia.appendChild(f);

    if ((c.agregados || []).length) dia.appendChild(grupoCl('Agregados', c.agregados, 'si', iconoMas));
    if ((c.eliminados || []).length) dia.appendChild(grupoCl('Eliminados', c.eliminados, 'no', iconoMenos));
    if ((c.actualizados || []).length) dia.appendChild(grupoCl('Actualizados', c.actualizados, 'up', iconoAct));
    listaCl.appendChild(dia);
  });
}

document.getElementById('abrir-changelog').addEventListener('click', () => {
  armarChangelog();
  listaCl.scrollTop = 0;
  dlgCl.showModal();
});
document.getElementById('cerrar-changelog').addEventListener('click', () => dlgCl.close());
dlgCl.addEventListener('click', e => { if (e.target === dlgCl) dlgCl.close(); });

btnIp.addEventListener('click', () => {
  if (!navigator.clipboard) {
    mostrarToast('IP: ' + ip);
    return;
  }
  navigator.clipboard.writeText(ip)
    .then(() => mostrarToast('¡IP copiada al portapapeles!'))
    .catch(() => mostrarToast('IP: ' + ip));
});
