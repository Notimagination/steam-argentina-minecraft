// el ranking de medallas. los datos los manda el server al worker de cloudflare
(function () {
  const URL_WORKER = 'https://fancy-cloud-0585.salomondirt8.workers.dev';
  const CARPETA = 'assets/entrenadores/';
  const $ = id => document.getElementById(id);
  let regiones, jugadores = [], elegido = '', abierto = false;

  function crear(tag, clase, texto) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  }

  // asi se llama el logro de cada uno en el pack
  const logro = (r, t) => r.id + '/defeat_' + (t.rol === 'e4' ? 'elite_' : t.rol === 'champ' ? 'champion_' : '') + t.id.split('_').pop();

  function dibujo(t) {
    const img = crear('img'); img.src = CARPETA + 'medallas/' + t.ic + '.png'; img.alt = '';
    return img;
  }

  function contar(j) {
    const gano = new Set(j.logros);
    const cuenta = { nombre: j.nombre, gano, medallas: 0, e4: 0, campeon: [] };
    regiones.forEach(r => r.lista.forEach(t => {
      if (!gano.has(logro(r, t))) return;
      if (t.rol === 'gym') cuenta.medallas++;
      else if (t.rol === 'e4') cuenta.e4++;
      else cuenta.campeon.push(r.n);
    }));
    return cuenta;
  }

  // primero el q mas campeones tiene, despues medallas y despues alto mando
  const comparar = (a, b) => b.campeon.length - a.campeon.length || b.medallas - a.medallas || b.e4 - a.e4;

  function puestos() {
    let puesto = 0;
    $('rk-puestos').replaceChildren(...jugadores.map((j, i) => {
      if (!i || comparar(jugadores[i - 1], j)) puesto = i + 1; // los empatados comparten puesto
      const b = crear('button'); b.type = 'button';
      b.setAttribute('aria-pressed', String(j.nombre === elegido));
      const cara = crear('img'); cara.src = 'https://mc-heads.net/avatar/' + encodeURIComponent(j.nombre) + '/48'; cara.alt = '';
      const txt = crear('span');
      let resumen = j.medallas + (j.medallas === 1 ? ' medalla' : ' medallas');
      if (j.campeon.length) resumen += ' · Campeón de ' + j.campeon.join(', ');
      txt.append(crear('b', '', j.nombre), crear('small', '', resumen));
      b.append(crear('span', 'puesto-n' + (puesto <= 3 ? ' p' + puesto : ''), String(puesto)), cara, txt);
      b.addEventListener('click', () => { elegido = j.nombre; puestos(); ficha(); });
      const li = crear('li'); li.append(b);
      return li;
    }));
  }

  function ficha() {
    const j = jugadores.find(x => x.nombre === elegido);
    $('rk-ficha').replaceChildren(...regiones.map(r => {
      const gyms = r.lista.filter(t => t.rol === 'gym'), e4 = r.lista.filter(t => t.rol === 'e4'), champ = r.lista.find(t => t.rol === 'champ');
      const van = lista => lista.filter(t => j.gano.has(logro(r, t))).length;
      const caja = crear('div', 'reg'), cab = crear('div', 'reg-cab');
      const si = j.gano.has(logro(r, champ));
      const copa = crear('span', 'campeon ' + (si ? 'si' : 'falta'));
      copa.append(dibujo(champ), crear('span', '', si ? 'Campeón' : 'Campeón pendiente'));
      cab.append(crear('h3', '', r.n), crear('small', '', van(gyms) + ' de ' + gyms.length + ' medallas · Alto Mando ' + van(e4) + ' de ' + e4.length), copa);
      const meds = crear('div', 'meds');
      gyms.forEach(t => {
        const ok = j.gano.has(logro(r, t));
        const m = crear('div', 'med' + (ok ? '' : ' falta'));
        m.title = t.n + (ok ? ' · ganada' : ' · falta');
        m.append(dibujo(t), crear('span', '', t.medalla.replace('Medalla ', '')));
        meds.append(m);
      });
      caja.append(cab, meds);
      return caja;
    }));
  }

  function aviso(texto) {
    $('rk-aviso').textContent = texto;
    $('rk-aviso').hidden = !texto;
    $('rk-puestos').hidden = $('rk-ficha').hidden = !!texto;
  }

  const bajar = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });

  function cargar() {
    Promise.all([bajar(CARPETA + 'datos.json?v=5'), bajar(URL_WORKER + '/medallas')])
      .then(([d, m]) => {
        regiones = d;
        jugadores = (m.jugadores || []).map(contar).sort((a, b) => comparar(a, b) || a.nombre.localeCompare(b.nombre));
        if (!jugadores.length) return aviso('Todavía no llegaron las medallas del server.');
        if (!jugadores.some(j => j.nombre === elegido)) elegido = jugadores[0].nombre;
        aviso('');
        puestos();
        ficha();
      })
      .catch(() => { if (!jugadores.length) aviso('No pude traer el ranking, probá de nuevo en un rato.'); });
  }

  function ver(ranking) {
    abierto = ranking;
    $('ver-ranking').setAttribute('aria-pressed', String(ranking));
    $('ver-combates').setAttribute('aria-pressed', String(!ranking));
    $('ranking').hidden = !ranking;
    $('regiones').hidden = ranking;
    document.querySelector('.entrenadores .dos').hidden = ranking;
    if (ranking) cargar();
  }

  $('ver-ranking').addEventListener('click', () => { history.replaceState(null, '', '#ranking'); ver(true); });
  $('ver-combates').addEventListener('click', () => { history.replaceState(null, '', location.pathname); ver(false); });
  addEventListener('hashchange', () => ver(location.hash === '#ranking'));
  if (location.hash === '#ranking') ver(true);
  // si lo dejan abierto se actualisa solo
  setInterval(() => { if (abierto && !document.hidden) cargar(); }, 60000);
})();
