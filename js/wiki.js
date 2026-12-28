// la pokedex: grilla con todos, y la ficha de cada uno con ?p=nombre
import { crearVisor, miniatura } from './visor3d.js';

const DEX = 'assets/pokedex/';
const POSES = {
  ground_idle: 'Quieto', battle_idle: 'En combate', ground_walk: 'Caminando', ground_run: 'Corriendo', sleep: 'Durmiendo',
  faint: 'Debilitado', blink: 'Pestañeo', cry: 'Grito', render: 'Posando', recoil: 'Golpeado', portrait: 'Retrato',
  air_idle: 'Volando quieto', air_fly: 'Volando', water_idle: 'En el agua', water_swim: 'Nadando',
  surfacewater_idle: 'Flotando', surfacewater_swim: 'Nadando arriba', physical: 'Ataque físico',
  special: 'Ataque especial', status: 'Ataque de estado'
};
const COLORES = {
  Normal: '#8f9298', Fuego: '#e8663d', Agua: '#4a86e0', Planta: '#5fae45', Eléctrico: '#c9a000', Hielo: '#4fb3bf',
  Lucha: '#c0432f', Veneno: '#9a43a8', Tierra: '#b08040', Volador: '#7d92d6', Psíquico: '#e0567f', Bicho: '#8ba020',
  Roca: '#9c8a4e', Fantasma: '#62529a', Dragón: '#5a4fd0', Siniestro: '#5a4a42', Acero: '#6f8f9f', Hada: '#d877b8'
};
const NOMBRES_STATS = ['Vida', 'Ataque', 'Defensa', 'At. especial', 'Def. especial', 'Velocidad'];
const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

const $ = id => document.getElementById(id);
const crear = (tag, clase, texto) => {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
};

function pares(lista, filas) {
  filas.forEach(([a, b]) => {
    const d = crear('div', 'dato');
    d.append(crear('span', '', a), crear('b', '', b));
    lista.append(d);
  });
}

function llenar(d) {
  const num = String(d.numero).padStart(4, '0');
  $('chips').append(crear('span', 'chip numero', '#' + num), ...d.etiquetas.map(e => crear('span', 'chip', e)));
  $('marca').textContent = '#' + num;
  $('nombre').textContent = d.nombre;
  d.tipos.forEach(t => {
    const s = crear('span', 'tipo-wiki', t);
    s.style.background = COLORES[t];
    $('tipos').append(s);
  });
  $('descripcion').textContent = d.descripcion;
  pares($('medidas'), [['Altura', d.altura.toLocaleString('es') + ' m'], ['Peso', d.peso.toLocaleString('es') + ' kg'], ['Captura', d.captura + ' / 255']]);

  d.evolucion.forEach(([id, nombre, como]) => {
    const paso = crear('div', 'paso');
    if (como) paso.append(crear('span', 'flecha', como + ' →'));
    const a = crear('a', 'eslabon' + (id === d.slug ? ' actual' : ''));
    a.href = '?p=' + id;
    const img = crear('img');
    img.src = 'assets/pokedex/mini/' + id + '.webp';
    img.alt = '';
    img.onerror = () => img.remove();
    a.append(img, nombre);
    paso.append(a);
    $('cadena').append(paso);
  });

  d.stats.forEach((v, i) => {
    const fila = crear('div', 'barra');
    const linea = crear('i');
    linea.style.setProperty('--v', Math.min(v / 160, 1));
    fila.append(crear('span', '', NOMBRES_STATS[i]), crear('b', '', v), linea);
    $('barras').append(fila);
  });
  $('total').textContent = 'Total ' + d.stats.reduce((a, b) => a + b, 0) + (d.ev ? ' · Da ' + d.ev + ' al derrotarlo' : '');

  pares($('lista-datos'), d.datos);
  pares($('lista-aparicion'), d.aparicion);
  if (!d.aparicion.length) $('lista-aparicion').append(crear('p', 'nota', 'No aparece salvaje (se consigue de otra forma).'));
  pares($('lista-drops'), d.drops);
  if (!d.drops.length) $('lista-drops').append(crear('p', 'nota', 'No suelta nada.'));

  const m = d.movimientos;
  const grupos = [['Por nivel', m.nivel.map(([n, x]) => 'Nv. ' + n + ' · ' + x)], ['Por MT', m.mt], ['Por huevo', m.huevo], ['Por tutor', m.tutor]];
  grupos.forEach(([titulo, lista], i) => {
    const caja = crear('details');
    caja.open = i === 0;
    const nubes = crear('div', 'nubes');
    lista.forEach(x => nubes.append(crear('span', 'chip', x)));
    caja.append(crear('summary', '', titulo + ' (' + lista.length + ')'), nubes);
    $('lista-mov').append(caja);
  });
}

// ---------- la grilla ----------
let lista = [], filtroGen = 0, filtroTipo = '', visor = null, pedido = 0, alturaLista = 0;
const sinTilde = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function tarjeta(p) {
  const a = crear('a', 'mon');
  a.href = '?p=' + p.id;
  a.style.setProperty('--tipo', COLORES[p.tipos[0]] || '#888');
  const img = crear('img');
  img.loading = 'lazy';
  img.alt = '';
  img.src = DEX + 'mini/' + p.id + '.webp';
  img.onerror = () => img.replaceWith(crear('i', 'sin-foto', '?'));
  a.append(img, crear('b', '', p.nombre), crear('span', '', '#' + String(p.n).padStart(4, '0')));
  p.texto = sinTilde(p.nombre) + ' ' + p.n;
  p.nodo = a;
  return a;
}

function filtrar() {
  const q = sinTilde($('buscar').value.trim().replace(/^#0*/, ''));
  let n = 0;
  lista.forEach(p => {
    const va = (!filtroGen || p.gen === filtroGen) && (!filtroTipo || p.tipos.includes(filtroTipo)) &&
      (!q || (/^\d+$/.test(q) ? p.n === Number(q) : p.texto.includes(q)));
    p.nodo.hidden = !va;
    if (va) n++;
  });
  $('cuantos').textContent = n === lista.length ? n + ' pokemones' : n + ' de ' + lista.length;
}

function botonera(caja, opciones, elegir) {
  opciones.forEach(([valor, nombre], i) => {
    const b = crear('button', 'chip', nombre);
    b.type = 'button';
    b.setAttribute('aria-pressed', i === 0);
    if (COLORES[valor]) b.style.setProperty('--tipo', COLORES[valor]);
    b.addEventListener('click', () => {
      caja.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b));
      elegir(valor);
      filtrar();
    });
    caja.append(b);
  });
}

async function cargarLista() {
  lista = await (await fetch(DEX + 'lista.json')).json();
  $('grilla').replaceChildren(...lista.map(tarjeta));
  const gens = [...new Set(lista.map(p => p.gen))].sort((a, b) => a - b);
  botonera($('filtro-gen'), [[0, 'Todas'], ...gens.map(g => [g, 'Gen ' + ROMANOS[g]])], v => filtroGen = v);
  botonera($('filtro-tipo'), [['', 'Todos los tipos'], ...Object.keys(COLORES).map(t => [t, t])], v => filtroTipo = v);
  $('buscar').addEventListener('input', filtrar);
  filtrar();
}

// ---------- la ficha ----------
async function abrirFicha(id) {
  const mio = ++pedido;
  const d = await (await fetch(DEX + 'p/' + encodeURIComponent(id) + '.json')).json();
  if (mio !== pedido) return;
  $('vista-ficha').replaceChildren($('plantilla').content.cloneNode(true));
  llenar(d);
  document.title = d.nombre + ' — Pokédex';
  const ficha = document.querySelector('.ficha');
  const [a, b] = [COLORES[d.tipos[0]], COLORES[d.tipos[1] || d.tipos[0]]];
  ficha.style.setProperty('--a', a);
  ficha.style.setProperty('--b', b);
  document.querySelectorAll('.pestanas button').forEach(x =>
    x.addEventListener('click', () => $(x.dataset.ir).scrollIntoView({ behavior: 'smooth' })));

  if (!d.modelo) { $('cargando').textContent = 'Todavía no tiene modelo en Cobblemon.'; return; }
  const aviso = $('cargando');
  try {
    const nuevo = await crearVisor($('visor3d'), d, DEX + 't/');
    if (mio !== pedido) return nuevo.cerrar();
    visor = nuevo;
  } catch {
    aviso.textContent = 'No se pudo cargar el modelo 3D.';
    return;
  }
  aviso.remove();
  const menu = $('pose');
  visor.poses.forEach(p => menu.add(new Option(POSES[p] || p.replace(/_/g, ' '), p)));
  menu.value = visor.inicial;
  menu.disabled = !visor.poses.length;
  menu.addEventListener('change', () => visor.poner(menu.value));
  $('shiny').disabled = !d.shiny;
  $('shiny').addEventListener('change', e => visor.shiny(e.target.checked));
}

// ---------- cambiar de vista ----------
function mostrar() {
  const id = new URLSearchParams(location.search).get('p');
  if (visor) { visor.cerrar(); visor = null; }
  pedido++;
  $('vista-lista').hidden = !!id;
  $('vista-ficha').hidden = !id;
  $('volver').querySelector('.txt').textContent = id ? 'Volver a la Pokédex' : 'Volver al inicio';
  // casita pa el inicio, flecha pa volver a la grilla
  $('volver').querySelector('.ico svg').innerHTML = id
    ? '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>'
    : '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>';
  $('volver').href = id ? 'pokedex.html' : 'index.html';
  if (id) {
    window.scrollTo(0, 0);
    abrirFicha(id).catch(() => { $('vista-ficha').textContent = 'No encontré ese pokemon.'; });
  } else {
    $('vista-ficha').replaceChildren();
    document.title = 'Steam Argentina — Pokédex';
    window.scrollTo(0, alturaLista); // vuelve a donde estabas
  }
}

// los links internos cambian de vista sin recargar la pagina
document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const url = new URL(a.href);
  if (url.origin !== location.origin || !/pokedex\.html$/.test(url.pathname)) return;
  e.preventDefault();
  if (!$('vista-lista').hidden) alturaLista = window.scrollY;
  history.pushState(null, '', url.search || url.pathname);
  mostrar();
});
window.addEventListener('popstate', mostrar);

if (new URLSearchParams(location.search).has('foto')) {
  window.miniatura = miniatura; // lo usa tools/miniaturas.py
} else {
  cargarLista()
    .catch(() => { $('cuantos').textContent = 'La Pokédex todavía no está armada.'; })
    .finally(mostrar);
}
