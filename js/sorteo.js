// seccion de sorteos
(function () {

  const SORTEO_URL = 'https://fancy-cloud-0585.salomondirt8.workers.dev';

  const seccion = document.getElementById('sorteo');
  if (!SORTEO_URL) return;
  seccion.hidden = false;
  if (location.hash === '#sorteo') seccion.scrollIntoView();

  const $ = id => document.getElementById(id);
  const sinTilde = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const nombreItem = id => id.split(':').pop().replace(/_/g, ' ');

  // burbuja de un requisito: imagen y cantidad, el nombre sale en el tooltip
  function requisito(id, n) {
    const chip = crear('span', 'tag');
    const { corto, nombre } = datosItem(id);
    const icono = crear('img');
    icono.src = 'assets/items/' + corto + '.png';
    icono.alt = nombre;
    chip.dataset.nombre = nombre;
    chip.tabIndex = 0; // en el celu se ve tocando
    chip.append(icono, crear('span', '', '× ' + n));
    // si no hay imagen se escribe el nombre, sin tooltip
    icono.onerror = () => {
      delete chip.dataset.nombre;
      chip.removeAttribute('tabindex');
      icono.replaceWith(nombre);
    };
    return chip;
  }

  function crear(tag, clase, texto) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  }

  // tarjeta de un objeto, con la cantidad
  const PIEDRAS = { fire: 'Fuego', leaf: 'Hoja', water: 'Agua', thunder: 'Trueno', moon: 'Lunar', sun: 'Solar', dawn: 'Alba', dusk: 'Noche', shiny: 'Día', ice: 'Hielo' };
  function datosItem(id) {
    const corto = id.split(':')[1];
    const mayus = t => t.replace(/\b\w/g, l => l.toUpperCase());
    let nombre = mayus(nombreItem(id)), tipo = '';
    if (corto.endsWith('_ball')) tipo = 'Pokébola';
    if (corto.startsWith('exp_candy_')) { nombre = 'Caramelo Exp. ' + corto.slice(10).toUpperCase(); tipo = 'Caramelo'; }
    if (corto === 'rare_candy') { nombre = 'Caramelo Raro'; tipo = 'Caramelo'; }
    if (corto.endsWith('_stone') && PIEDRAS[corto.slice(0, -6)]) { nombre = 'Piedra ' + PIEDRAS[corto.slice(0, -6)]; tipo = 'Piedra evolutiva'; }
    return { corto, nombre, tipo };
  }

  function cartaItem(id, cantidad) {
    const { corto, nombre, tipo } = datosItem(id);
    const c = crear('article', 'carta carta-item');
    const img = crear('img', 'carta-img');
    img.src = 'assets/items/' + corto + '.png';
    img.alt = nombre;
    img.onerror = () => img.remove();
    c.append(crear('span', 'cantidad', 'x' + cantidad), img, crear('h3', '', nombre));
    if (tipo) {
      const tipos = crear('div', 'tipos');
      tipos.append(crear('span', 'tipo', tipo));
      c.append(tipos);
    }
    return c;
  }

  // tarjeta de un pokemon
  // brillitos de las cartas shiny: x %, y px, tamaño px, color, demora s
  const DESTELLOS = [
    [12, 58, 16, '#ffe9a8', 0], [86, 46, 11, '#ffffff', .5], [78, 112, 18, '#d9c8ff', 1.1],
    [18, 138, 10, '#bfe8ff', 1.6], [90, 172, 13, '#ffd1ea', .3], [8, 196, 12, '#ffffff', 2],
    [31, 36, 8, '#ffd1ea', 1.3], [66, 182, 9, '#ffe9a8', 1.8], [50, 78, 7, '#ffffff', .8],
    [93, 250, 8, '#bfe8ff', 1.4], [7, 270, 9, '#ffe9a8', .9]
  ];
  let demora = 0;
  function brillar(c) {
    c.classList.add('carta-shiny');
    // cada carta arranca en otro momento, pa q no titilen todas juntas
    const corrido = (demora++ % 3) * .7;
    c.style.setProperty('--espera', corrido + 's');
    c.append(crear('span', 'sello-shiny', 'Shiny'));
    DESTELLOS.forEach(([x, y, t, color, d]) => {
      const e = crear('i', 'destello');
      e.setAttribute('aria-hidden', 'true');
      e.style.cssText = `left:${x}%;top:${y}px;--t:${t}px;--c:${color};--d:${d + corrido}s`;
      c.append(e);
    });
  }

  // panel de stats q aparece al pasar el mouse (o tocando, en el celu)
  const NOMBRES_STATS = ['Vida', 'Ataque', 'Defensa', 'At. esp.', 'Def. esp.', 'Velocidad'];
  const STAT_MAX = 160; // con este valor la barra queda llena
  function panelStats(stats) {
    const panel = crear('div', 'stats');
    panel.append(crear('b', 'stats-titulo', 'Stats base'));
    stats.forEach((v, i) => {
      const fila = crear('div', 'stat');
      const barra = crear('i');
      barra.style.setProperty('--v', Math.min(v / STAT_MAX, 1));
      fila.append(crear('span', '', NOMBRES_STATS[i]), crear('strong', '', v), barra);
      panel.append(fila);
    });
    panel.append(crear('small', '', 'Total ' + stats.reduce((a, b) => a + b, 0)));
    return panel;
  }

  // cartelito de "ya lo tenes". estado: 'no', 'si' (sin shiny) o 'shiny'
  function cartelTengo(estado) {
    const e = crear('span', 'tengo ' + (estado === 'no' ? 't0' : 't1'));
    if (estado === 'si') e.append('Ya lo tenés (no ', crear('span', 'sello-shiny', 'Shiny'), ')');
    else e.textContent = estado === 'no' ? 'No lo tenés' : 'Ya lo tenés';
    return e;
  }

  function carta(id, alElegir, estado) {
    const p = POKEMONES.find(x => x.id === id) || { id, nombre: id, tipos: [], texto: '' };
    const c = crear('article', 'carta');
    const img = crear('img', 'carta-img');
    img.src = 'assets/sorteo/' + p.id + '.webp';
    img.alt = p.nombre;
    const tipos = crear('div', 'tipos');
    p.tipos.forEach(t => {
      const chip = crear('span', 'tipo');
      const icono = crear('img');
      icono.src = 'assets/sorteo/tipos/' + sinTilde(t) + '.png';
      icono.alt = '';
      icono.onerror = () => icono.remove(); // todavia faltan algunos iconos
      chip.append(icono, t);
      tipos.append(chip);
    });
    c.append(img, crear('h3', '', p.nombre), tipos, crear('p', '', p.texto));
    if (estado) {
      c.classList.add('con-tengo');
      c.append(cartelTengo(estado));
    }
    if (alElegir) {
      const b = crear('button', 'btn elegir');
      b.type = 'button';
      const txt = crear('span', 'txt', 'Elegir');
      const ico = crear('span', 'ico');
      ico.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12.5 10 17.5 19 7"/></svg>';
      b.append(txt, ico);
      // dos toques, pa q nadie elija sin querer
      b.addEventListener('click', () => {
        if (b.dataset.seguro) return alElegir(p);
        document.querySelectorAll('.elegir').forEach(o => { delete o.dataset.seguro; o.querySelector('.txt').textContent = 'Elegir'; });
        b.dataset.seguro = '1';
        txt.textContent = '¿Seguro?';
        ico.style.display = 'none';
        txt.style.transform = 'none';
        txt.style.opacity = '1';
        b.addEventListener('blur', () => { delete b.dataset.seguro; txt.textContent = 'Elegir'; ico.style.display = txt.style.transform = txt.style.opacity = ''; }, { once: true });
      });
      c.append(b);
    }
    brillar(c);
    if (p.stats) {
      c.append(panelStats(p.stats));
      c.classList.toggle('con-boton', !!alElegir);
      c.tabIndex = 0; // en el celu un toque le da foco y tocar afuera lo saca
    }
    return c;
  }

  function api(ruta, datos) {
    return fetch(SORTEO_URL + ruta, datos ? { method: 'POST', body: JSON.stringify(datos) } : {})
      .then(async r => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Algo salió mal');
        return d;
      });
  }

  // ---- sorteo activo ----
  let fin = 0;
  let firma = '';

  function reloj() {
    if (!fin) return;
    const s = Math.floor((fin - Date.now()) / 1000);
    if (s <= 0) { $('sorteo-reloj').textContent = 'Cerrado, se sortea en cuanto el server esté prendido'; return; }
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    $('sorteo-reloj').textContent = 'Faltan ' + (d ? d + 'd ' : '') + h + 'h ' + m + 'm ' + (s % 60) + 's';
  }

  // una fila del historial: imagen, quien, q se llevo y cuando
  function filaGanador(g) {
    const li = crear('li');
    const img = crear('img');
    img.alt = '';
    img.onerror = () => img.style.visibility = 'hidden';
    let premio;
    if (g.item) {
      const d = datosItem(g.item);
      img.src = 'assets/items/' + d.corto + '.png';
      img.className = 'pixel';
      premio = g.cantidad + ' × ' + d.nombre;
    } else if (g.pokemon) {
      const p = POKEMONES.find(x => x.id === g.pokemon);
      img.src = 'assets/sorteo/' + g.pokemon + '.webp';
      premio = (p ? p.nombre : g.pokemon) + ' shiny';
    } else {
      premio = 'Pokemon shiny, todavía sin elegir';
    }
    const texto = crear('div');
    texto.append(crear('b', '', g.nombre), crear('span', '', premio));
    // si todavia no eligio no hay imagen q mostrar
    li.append(img.src ? img : crear('i', 'incognita', '?'), texto, crear('time', '', g.fecha));
    return li;
  }

  // los q ya estan anotados: la cabecita de cada uno y el nombre en el tooltip
  function mostrarNombres(nombres) {
    let caja = $('sorteo-nombres');
    if (!caja) {
      caja = crear('div');
      caja.id = 'sorteo-nombres';
      $('sorteo-activo').append(caja);
    }
    caja.hidden = !nombres.length;
    caja.replaceChildren(crear('b', '', 'Ya se anotaron:'), ...nombres.map(n => {
      const chip = crear('span', 'anotado');
      const cara = crear('img');
      cara.src = 'https://mc-heads.net/avatar/' + encodeURIComponent(n) + '/48';
      cara.alt = n;
      chip.dataset.nombre = n;
      chip.tabIndex = 0; // en el celu se ve tocando
      // si el servicio no anda se escribe el nombre, sin tooltip
      cara.onerror = () => {
        delete chip.dataset.nombre;
        chip.removeAttribute('tabindex');
        cara.replaceWith(n);
      };
      chip.append(cara);
      return chip;
    }));
  }

  function cargar() {
    api('/sorteo').then(d => {
      const nueva = JSON.stringify(d);
      if (nueva === firma) return;
      firma = nueva;
      const s = d.sorteo;
      $('sorteo-activo').hidden = !s;
      $('sorteo-nada').hidden = !!s;
      // si el ultimo se cancelo, se explica por q
      $('sorteo-nada').textContent = d.aviso || 'Ahora no hay ningún sorteo activo.';
      // mientras no haya historial queda la linea del ultimo ganador
      const historial = d.historial || [];
      $('sorteo-ganador').hidden = !d.ganador || historial.length > 0;
      $('sorteo-ganador').textContent = d.ganador ? 'Último ganador: ' + d.ganador : '';
      $('sorteo-historial').hidden = !historial.length;
      $('sorteo-lista').replaceChildren(...historial.map(filaGanador));
      $('sorteo-estado').hidden = !!s && !d.ganador && !historial.length;
      fin = s ? s.fin : 0;
      if (!s) return;

      $('sorteo-premio').textContent = s.opciones ? 'Un pokemon a elección' : 'Objeto utilizable';
      $('sorteo-anotados').textContent = s.anotados + (s.anotados === 1 ? ' anotado' : ' anotados') +
        (s.minimo ? ' (mínimo ' + s.minimo + ')' : '');
      $('sorteo-activo').classList.toggle('solo', !s.opciones);
      $('sorteo-costo').replaceChildren(crear('b', '', 'Requisitos:'), ...Object.entries(s.costo).map(([id, n]) => requisito(id, n)));
      $('sorteo-cartas').replaceChildren(...(s.opciones ? s.opciones.map(id => carta(id)) : [cartaItem(s.item, s.cantidad)]));
      mostrarNombres(s.nombres || []);
      reloj();
    }).catch(() => {
      firma = '';
      $('sorteo-activo').hidden = true;
      $('sorteo-estado').hidden = false;
      $('sorteo-nada').hidden = false;
      $('sorteo-nada').textContent = 'No se pudo cargar el sorteo, probá en un rato.';
    });
  }

  // ---- el ganador pone su codigo ----
  const aviso = $('codigo-aviso');

  function mostrarPremio(d, codigo) {
    const cartas = $('premio-cartas');
    if (d.elegido) {
      aviso.textContent = '¡Listo, ' + d.nombre + '! Te llega cuando estés en el server.';
      cartas.replaceChildren(carta(d.elegido));
      return;
    }
    aviso.textContent = '¡Ganaste, ' + d.nombre + '! Elegí uno, después no se puede cambiar.';
    cartas.replaceChildren(...d.opciones.map(id => carta(id, p => {
      api('/elegir', { codigo, pokemon: p.id })
        .then(r => mostrarPremio(r, codigo))
        .catch(e => { aviso.textContent = e.message; });
    }, d.tiene && d.tiene[id])));
  }

  $('codigo-form').addEventListener('submit', e => {
    e.preventDefault();
    const codigo = $('codigo').value.trim().toUpperCase();
    if (!codigo) return;
    aviso.textContent = 'Buscando...';
    $('premio-cartas').replaceChildren();
    api('/ganador', { codigo })
      .then(d => mostrarPremio(d, codigo))
      .catch(err => { aviso.textContent = err.message; });
  });

  cargar();
  setInterval(reloj, 1000);
  setInterval(() => { if (!document.hidden) cargar(); }, 30000);
})();
