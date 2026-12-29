// pagina de entrenadores. todo sale de assets/entrenadores/datos.json
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js';

const $ = id => document.getElementById(id);
const CARPETA = 'assets/entrenadores/';
const ORDEN = ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo'];
let regiones = [], region, actual;

function crear(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

const skins = {};
function skin(id) {
  if (!skins[id]) skins[id] = new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = CARPETA + 'skins/' + id + '.png'; });
  return skins[id];
}

// la carita de la lista, recorto la cara de la skin y le pongo el pelo/gorro arriba
function carita(id) {
  const c = crear('canvas'); c.width = c.height = 8;
  c.setAttribute('aria-hidden', 'true');
  skin(id).then(img => { const g = c.getContext('2d'); g.drawImage(img, 8, 8, 8, 8, 0, 0, 8, 8); g.drawImage(img, 40, 8, 8, 8, 0, 0, 8, 8); }).catch(() => {});
  return c;
}

// ---------- el muñeco en 3D ----------
function textura(img) {
  const t = new THREE.Texture(img); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

// armo el muñeco con las cajitas, cada una saca su pedaso de la skin
function muneco(img) {
  const tex = textura(img); const g = new THREE.Group();
  const parte = (w, h, d, u, v, x, y, z, inflar = 0) => {
    const geo = new THREE.BoxGeometry(w + inflar, h + inflar, d + inflar);
    const rects = [[u + d + w, v + d, d, h], [u, v + d, d, h], [u + d, v, w, d], [u + d + w, v, w, d], [u + d, v + d, w, h], [u + 2 * d + w, v + d, w, h]];
    const uv = geo.attributes.uv; rects.forEach(([rx, ry, rw, rh], f) => { [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j], k) => uv.setXY(f * 4 + k, (rx + i * rw) / 64, 1 - (ry + j * rh) / 64)); });
    const sombra = [.7, .7, 1, .6, .95, .8];
    const m = new THREE.Mesh(geo, sombra.map(s => new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(s, s, s), alphaTest: .1, transparent: true })));
    m.position.set(x, y, z); g.add(m);
  };
  // cabeza, cuerpo, brasos y piernas (la segunda capa va un cachito mas grande)
  parte(8, 8, 8, 0, 0, 0, 12, 0); parte(8, 8, 8, 32, 0, 0, 12, 0, 1);
  parte(8, 12, 4, 16, 16, 0, 2, 0); parte(8, 12, 4, 16, 32, 0, 2, 0, .5);
  parte(4, 12, 4, 40, 16, -6, 2, 0); parte(4, 12, 4, 40, 32, -6, 2, 0, .5);
  parte(4, 12, 4, 32, 48, 6, 2, 0); parte(4, 12, 4, 48, 48, 6, 2, 0, .5);
  parte(4, 12, 4, 0, 16, -2, -10, 0); parte(4, 12, 4, 0, 32, -2, -10, 0, .5);
  parte(4, 12, 4, 16, 48, 2, -10, 0); parte(4, 12, 4, 0, 48, 2, -10, 0, .5);
  return g;
}

let dibujante, escena, camara, pivote, giro = 0;
function preparar3d() {
  const lienzo = $('muneco');
  try { dibujante = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true }); }
  catch (e) { lienzo.closest('.muneco').hidden = true; return; } // si no hay webgl lo escondo y listo
  dibujante.setPixelRatio(Math.min(devicePixelRatio, 2));
  dibujante.setSize(170, 260, false);
  escena = new THREE.Scene(); pivote = new THREE.Group(); escena.add(pivote);
  camara = new THREE.OrthographicCamera(-18 * 170 / 260, 18 * 170 / 260, 18, -18, 1, 200);
  camara.position.set(0, 14, 50); camara.lookAt(0, 0, 0);

  let desde = null;
  lienzo.addEventListener('pointerdown', e => { desde = e.clientX; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener('pointermove', e => { if (desde === null) return; giro += (e.clientX - desde) * .015; desde = e.clientX; pintar(); });
  lienzo.addEventListener('pointerup', () => { desde = null; });
  lienzo.addEventListener('pointercancel', () => { desde = null; });
  lienzo.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') giro -= .3; else if (e.key === 'ArrowRight') giro += .3; else return; e.preventDefault(); pintar(); });
}

function pintar() {
  if (!dibujante) return;
  pivote.rotation.y = giro;
  dibujante.render(escena, camara);
}

function cambiarMuneco(t) {
  if (!dibujante) return;
  giro = -.45;
  $('muneco').setAttribute('aria-label', t.n + ' en 3D');
  pivote.clear(); pintar();
  skin(t.skins[0]).then(img => {
    if (actual !== t) return; // ya tocaron otro mientras cargaba
    pivote.clear(); pivote.add(muneco(img)); pintar();
  }).catch(() => {});
}

// ---------- el gimnasio q gira ----------
let cuadro = 0;
function girarGim(pasos) {
  cuadro = ((cuadro + pasos) % 12 + 12) % 12;
  $('gim').style.backgroundPosition = (cuadro % 4) * 100 / 3 + '% ' + Math.floor(cuadro / 4) * 50 + '%';
}

function prepararGim() {
  const v = $('gim');
  let desde = null;
  v.addEventListener('pointerdown', e => { desde = e.clientX; v.setPointerCapture(e.pointerId); });
  v.addEventListener('pointermove', e => {
    if (desde === null) return;
    const pasos = Math.trunc((e.clientX - desde) / 30);
    if (pasos) { girarGim(-pasos); desde += pasos * 30; }
  });
  v.addEventListener('pointerup', () => { desde = null; });
  v.addEventListener('pointercancel', () => { desde = null; });
  v.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') girarGim(1); else if (e.key === 'ArrowRight') girarGim(-1); else return; e.preventDefault(); });
  $('izq').addEventListener('click', () => girarGim(1));
  $('der').addEventListener('click', () => girarGim(-1));
}

// ---------- la info ----------
function info(t) {
  const caja = $('datos');
  const gyms = region.lista.filter(x => x.rol === 'gym'), e4 = region.lista.filter(x => x.rol === 'e4');
  let puesto = (t.n === 'Camilla' ? 'Campeona de ' : 'Campeón de ') + region.n;
  if (t.rol === 'gym') puesto = ORDEN[gyms.indexOf(t)] + ' gimnasio · tipo ' + t.tipo;
  if (t.rol === 'e4') puesto = 'Alto Mando (' + (e4.indexOf(t) + 1) + ' de ' + e4.length + ') · tipo ' + t.tipo;

  const dl = crear('dl');
  const fila = (nombre, valor) => {
    if (!valor) return;
    const d = crear('div'); d.append(crear('dt', '', nombre), crear('dd', '', valor)); dl.append(d);
  };
  fila('Medalla', t.medalla);
  fila('Aparece en', t.rol === 'gym' ? t.bioma : 'La Liga de ' + region.n);
  fila('Objeto para el mapa', t.objeto);
  fila('Se fabrica con', t.receta);
  fila('Antes ganale a', t.antes);
  fila('Usa en combate', t.bolsa);
  if (t.doble) fila('Ojo', 'Combate doble (2 contra 2)');

  const comando = '/locate structure cobbleverse:' + t.g;
  const linea = crear('div', 'comando');
  const copiar = crear('button', '', 'Copiar'); copiar.type = 'button';
  copiar.addEventListener('click', () => {
    navigator.clipboard.writeText(comando).then(() => { copiar.textContent = '¡Copiado!'; }, () => { copiar.textContent = 'No se pudo'; });
    setTimeout(() => { copiar.textContent = 'Copiar'; }, 1500);
  });
  linea.append(crear('span', '', comando), copiar);

  caja.replaceChildren(crear('h2', '', t.n), crear('p', 'puesto', puesto), dl);
  if (t.objeto) caja.append(crear('p', 'nota', 'Con ese objeto y un mapa vacío, el aldeano Guía de mapas te da el mapa.'));
  caja.append(linea, crear('p', 'nota', 'El comando solo anda si sos op.'));
}

// ---------- el equipo (tapado pa no spoilear) ----------
function carta(p, i) {
  const c = crear('article', 'caja pk tapado');
  const dentro = crear('div', 'pk-dentro');
  if (p.img) {
    const img = crear('img'); img.src = 'assets/pokedex/mini/' + p.id + '.webp'; img.alt = ''; img.loading = 'lazy';
    dentro.append(img);
  } else dentro.append(crear('div', 'sinfoto', '?'));

  const tipos = crear('div', 'tipos');
  p.t.forEach(x => tipos.append(crear('span', '', x)));
  if (p.f) tipos.append(crear('span', 'extra', p.f));
  if (p.s) tipos.append(crear('span', 'extra', 'Shiny'));

  const movs = crear('ul');
  p.m.forEach(x => movs.append(crear('li', '', x)));

  dentro.append(crear('h4', '', p.n), crear('p', 'nivel', 'Nv. ' + p.nv), tipos,
    crear('p', 'que', 'Habilidad: ' + p.h), crear('p', 'que', 'Objeto: ' + (p.o || '—')), movs);

  const tapa = crear('button', 'tapa'); tapa.type = 'button';
  tapa.setAttribute('aria-label', 'Ver el pokémon ' + (i + 1));
  tapa.append(crear('b', '', '?'), crear('span', '', 'Tocá para ver'));
  tapa.addEventListener('click', e => { e.stopPropagation(); destapar(c, true); });
  // si lo tocas de nuevo se vuelve a tapar
  c.addEventListener('click', () => { if (!c.classList.contains('tapado')) destapar(c, false); });

  c.append(dentro, tapa);
  destapar(c, false);
  return c;
}

function destapar(c, ver) {
  c.classList.toggle('tapado', !ver);
  c.firstChild.setAttribute('aria-hidden', String(!ver));
  botonTodo();
}

function botonTodo() {
  const quedan = $('equipo').querySelector('.tapado');
  $('todo').textContent = quedan ? 'Ver todo el equipo' : 'Tapar todo';
}

// ---------- elegir ----------
function elegir(t, mover) {
  actual = t;
  $('lista').querySelectorAll('button').forEach(b => {
    const si = b.dataset.id === t.id;
    b.setAttribute('aria-pressed', String(si));
    // corro la lista sola, sin mover toda la pagina
    if (si) {
      const l = $('lista'), lr = l.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (br.left < lr.left || br.right > lr.right) l.scrollLeft += br.left - lr.left - 40;
      if (br.top < lr.top || br.bottom > lr.bottom) l.scrollTop += br.top - lr.top - 40;
    }
  });
  info(t);
  cambiarMuneco(t);
  cuadro = 0; girarGim(0);
  $('gim').style.backgroundImage = 'url(' + CARPETA + 'gimnasios/' + t.g + '.webp)';
  const donde = t.rol === 'gym' ? 'El gimnasio de ' + t.n : 'La Liga de ' + region.n;
  $('gim').setAttribute('aria-label', donde);
  $('gim-nombre').textContent = donde + ' · arrastrá para girar';
  $('cuantos').textContent = 'Su equipo (' + t.e.length + ')';
  $('equipo').replaceChildren(...t.e.map(carta));
  botonTodo();
  if (mover) history.replaceState(null, '', '#' + t.id);
}

function verRegion(r, t, mover) {
  region = r;
  $('regiones').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === r.id)));
  const partes = [];
  [['gym', 'Gimnasios'], ['e4', 'Alto Mando'], ['champ', 'Campeón']].forEach(([rol, titulo]) => {
    partes.push(crear('h2', '', titulo));
    r.lista.filter(x => x.rol === rol).forEach(x => {
      const b = crear('button'); b.type = 'button'; b.dataset.id = x.id;
      const txt = crear('span');
      txt.append(crear('b', '', x.n), crear('small', '', x.tipo + ' · hasta nv. ' + x.nv));
      b.append(carita(x.skins[0]), txt);
      b.addEventListener('click', () => elegir(x, true));
      partes.push(b);
    });
  });
  $('lista').replaceChildren(...partes);
  $('lista').scrollTop = $('lista').scrollLeft = 0;
  elegir(t || r.lista[0], mover);
}

// si entran con un link tipo entrenadores.html#kanto_misty
function desdeElLink() {
  const id = location.hash.slice(1);
  for (const r of regiones) {
    const t = r.lista.find(x => x.id === id);
    if (t) return verRegion(r, t);
  }
  verRegion(regiones[0]);
}

fetch(CARPETA + 'datos.json?v=3')
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(d => {
    regiones = d;
    preparar3d();
    prepararGim();
    d.forEach(r => {
      const b = crear('button', '', r.n); b.type = 'button'; b.dataset.id = r.id;
      b.addEventListener('click', () => verRegion(r, null, true));
      $('regiones').append(b);
    });
    $('todo').addEventListener('click', () => {
      const ver = !!$('equipo').querySelector('.tapado');
      $('equipo').querySelectorAll('.pk').forEach(c => destapar(c, ver));
    });
    addEventListener('hashchange', desdeElLink);
    desdeElLink();
  })
  .catch(() => { $('datos').replaceChildren(crear('p', 'ayuda', 'No pude cargar los entrenadores, probá recargar la página.')); });
