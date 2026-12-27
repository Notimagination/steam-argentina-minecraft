// la ficha de la wiki. por ahora solo esta bulbasaur, de prueba
import { crearVisor } from './visor3d.js';

const CARPETA = 'assets/wiki/bulbasaur/';
const POSES = {
  ground_idle: 'Quieto', battle_idle: 'En combate', ground_walk: 'Caminando', sleep: 'Durmiendo',
  faint: 'Debilitado', blink: 'Pestañeo', cry: 'Grito', render: 'Posando', recoil: 'Golpeado'
};
const COLORES = { Planta: '#5fae45', Veneno: '#9a43a8' };
const NOMBRES_STATS = ['Vida', 'Ataque', 'Defensa', 'At. especial', 'Def. especial', 'Velocidad'];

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

  d.evolucion.forEach(([nombre, como]) => {
    if (como) $('cadena').append(crear('span', 'flecha', como + ' →'));
    $('cadena').append(crear('span', 'eslabon' + (nombre === d.nombre ? ' actual' : ''), nombre));
  });

  d.stats.forEach((v, i) => {
    const fila = crear('div', 'barra');
    const linea = crear('i');
    linea.style.setProperty('--v', Math.min(v / 160, 1));
    fila.append(crear('span', '', NOMBRES_STATS[i]), crear('b', '', v), linea);
    $('barras').append(fila);
  });
  $('total').textContent = 'Total ' + d.stats.reduce((a, b) => a + b, 0) + ' · Da ' + d.ev + ' al derrotarlo';

  pares($('lista-datos'), d.datos);
  pares($('lista-aparicion'), d.aparicion);
  pares($('lista-drops'), d.drops);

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

fetch(CARPETA + 'datos.json').then(r => r.json()).then(llenar);

crearVisor($('visor3d'), CARPETA).then(visor => {
  const menu = $('pose');
  visor.poses.forEach(p => menu.add(new Option(POSES[p] || p, p)));
  menu.value = 'ground_idle';
  menu.disabled = false;
  menu.addEventListener('change', () => visor.poner(menu.value));
  $('shiny').disabled = false;
  $('shiny').addEventListener('change', e => visor.shiny(e.target.checked));
  $('cargando').remove();
}).catch(() => { $('cargando').textContent = 'No se pudo cargar el modelo 3D.'; });
