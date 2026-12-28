// pagina de objetos. saco todo de assets/objetos/objetos.json
(function () {
  const $ = id => document.getElementById(id);
  let datos, porId, categoria = '', elegido = '';

  function crear(tag, clase, texto) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  }

  // recorto el icono q toca
  function icono(i) {
    const e = crear('span', 'ic');
    e.style.setProperty('--x', i % datos.columnas);
    e.style.setProperty('--y', Math.floor(i / datos.columnas));
    return e;
  }

  // pa q busque igual aunqe no pongan los asentos
  const limpio = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  function lista() {
    const q = limpio($('buscar').value.trim());
    let total = 0;
    const partes = [];
    datos.categorias.forEach(([clave, titulo]) => {
      if (categoria && categoria !== clave) return;
      const xs = datos.objetos.filter(o => o.c === clave && (!q || limpio(o.n + ' ' + (o.en || '') + ' ' + o.id).includes(q)));
      if (!xs.length) return;
      total += xs.length;
      const grilla = crear('div', 'grilla-ob');
      xs.forEach(o => {
        const b = crear('button', 'ob');
        b.type = 'button';
        b.dataset.id = o.id;
        b.setAttribute('aria-pressed', o.id === elegido);
        b.append(icono(o.i), o.n);
        grilla.append(b);
      });
      partes.push(crear('h2', '', titulo), grilla);
    });
    $('lista').replaceChildren(...partes);
    $('cuantos').textContent = total ? total + (total === 1 ? ' objeto' : ' objetos') : 'No encontré nada con ese nombre.';
  }

  function categorias() {
    const botones = [['', 'Todos'], ...datos.categorias].map(([clave, titulo]) => {
      const b = crear('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', clave === categoria);
      const n = clave ? datos.objetos.filter(o => o.c === clave).length : datos.objetos.length;
      b.append(titulo, crear('i', '', String(n)));
      b.onclick = () => {
        categoria = clave;
        [...$('categorias').children].forEach(x => x.setAttribute('aria-pressed', x === b));
        lista();
        window.scrollTo({ top: 0 });
      };
      return b;
    });
    $('categorias').replaceChildren(...botones);
  }

  // cartelito con el nombre, igual q el de los requisitos. va suelto en la
  // pagina pa q la ficha no lo corte
  const globo = crear('div', 'globo');
  globo.setAttribute('aria-hidden', 'true');
  document.body.append(globo);

  function ponerNombre(e, nombre) {
    e.dataset.nombre = nombre;
    e.setAttribute('aria-label', nombre);
  }

  function mostrarGlobo(e) {
    globo.textContent = e.dataset.nombre;
    const r = e.getBoundingClientRect();
    const mitad = globo.offsetWidth / 2;
    // q no se salga de la pantalla por los costados
    const x = Math.min(Math.max(r.left + r.width / 2, mitad + 8), document.documentElement.clientWidth - mitad - 8);
    globo.style.left = x + 'px';
    globo.style.top = (r.top - 8) + 'px';
    globo.classList.add('ver');
  }

  const esconderGlobo = () => globo.classList.remove('ver');

  // un cuadradito de la reseta. si es de cobblemon lo podes tocar
  function hueco(clave) {
    const ing = clave && datos.ingredientes[clave];
    if (!ing) return crear('span', 'hueco');
    const va = ing.o && porId[ing.o];
    const e = crear(va ? 'button' : 'span', 'hueco');
    ponerNombre(e, ing.n + (ing.v ? ' (o parecido)' : ''));
    if (ing.i < 0) e.textContent = ing.n;
    else e.append(icono(ing.i));
    if (va) { e.type = 'button'; e.onclick = () => mostrar(ing.o); }
    return e;
  }

  const TITULOS = { mesa: 'En la mesa de crafteo', libre: 'En la mesa, en cualquier orden', horno: 'En el horno', 'alto horno': 'En el alto horno', ahumador: 'En el ahumador', fogata: 'En la fogata', cortapiedras: 'En el cortapiedras', 'herrería': 'En la mesa de herrería' };

  function receta(o, r) {
    const caja = crear('div');
    const fila = crear('div', 'receta');
    let entrada;
    if (r.t === 'mesa' || r.t === 'libre') {
      entrada = crear('div', 'mesa');
      entrada.append(...r.g.map(hueco));
    } else {
      entrada = crear('div', 'receta');
      entrada.append(...r.g.map(hueco));
    }
    const sale = crear('span', 'hueco');
    sale.append(icono(o.i));
    fila.append(entrada, crear('span', '', '→'), sale, crear('b', '', r.c > 1 ? '×' + r.c : ''));

    // lo pongo tmb escrito pq en el celu no hay tooltip
    const cuenta = new Map();
    r.g.filter(Boolean).forEach(k => cuenta.set(k, (cuenta.get(k) || 0) + 1));
    const usa = crear('ul', 'usa');
    cuenta.forEach((n, k) => {
      const ing = datos.ingredientes[k];
      usa.append(crear('li', '', n + ' × ' + ing.n + (ing.v ? ' (o parecido)' : '')));
    });
    caja.append(crear('h4', '', TITULOS[r.t] || 'Receta'), fila, usa);
    return caja;
  }

  function cerrar() {
    esconderGlobo();
    $('ficha').classList.remove('abierta');
  }

  function mostrar(id) {
    const o = porId[id];
    if (!o) return;
    elegido = id;
    esconderGlobo();
    document.querySelectorAll('.ob').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));

    const x = crear('button', 'cerrar', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Cerrar');
    x.onclick = cerrar;

    const grande = icono(o.i);
    grande.style.setProperty('--t', '96px');

    const partes = [x, grande, crear('h3', '', o.n)];
    if (o.d) partes.push(crear('p', 'desc', o.d));
    if (o.r) partes.push(...o.r.map(r => receta(o, r)));
    else partes.push(crear('p', 'desc', 'Este objeto no tiene receta: no se puede fabricar.'));

    // en q otras cosas se ocupa
    const sirve = datos.objetos.filter(p => (p.r || []).some(r => r.g.includes('cobblemon:' + id)));
    if (sirve.length) {
      const usos = crear('div', 'usos');
      sirve.forEach(p => {
        const boton = crear('button', 'hueco');
        boton.type = 'button';
        ponerNombre(boton, p.n);
        boton.append(icono(p.i));
        boton.onclick = () => mostrar(p.id);
        usos.append(boton);
      });
      partes.push(crear('h4', '', 'Sirve para fabricar'), usos);
    }

    const fila = crear('div', 'id');
    const copiar = crear('button', '', 'Copiar');
    copiar.type = 'button';
    copiar.onclick = () => navigator.clipboard.writeText('cobblemon:' + id)
      .then(() => { copiar.textContent = 'Copiado'; })
      .catch(() => { copiar.textContent = 'No se pudo'; });
    fila.append(crear('span', '', 'cobblemon:' + id), copiar);
    partes.push(fila);

    $('ficha').replaceChildren(...partes);
    $('ficha').classList.add('abierta');
    $('ficha').scrollTop = 0;
    history.replaceState(null, '', '#' + id);
  }

  fetch('assets/objetos/objetos.json')
    .then(r => { if (!r.ok) throw new Error(); return r.json(); })
    .then(d => {
      datos = d;
      porId = Object.fromEntries(d.objetos.map(o => [o.id, o]));
      document.documentElement.style.setProperty('--col', d.columnas);
      document.documentElement.style.setProperty('--fil', d.filas);
      categorias();
      lista();
      $('buscar').addEventListener('input', lista);
      // con el mouse o con el teclado, aparece el nombre
      const ficha = $('ficha');
      ficha.addEventListener('pointerover', e => {
        const c = e.target.closest('[data-nombre]');
        if (c && e.pointerType === 'mouse') mostrarGlobo(c);
      });
      ficha.addEventListener('pointerout', esconderGlobo);
      ficha.addEventListener('focusin', e => { if (e.target.matches('[data-nombre]:focus-visible')) mostrarGlobo(e.target); });
      ficha.addEventListener('focusout', esconderGlobo);
      window.addEventListener('scroll', esconderGlobo, true);
      $('lista').addEventListener('click', e => {
        const b = e.target.closest('.ob');
        if (b) mostrar(b.dataset.id);
      });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
      if (location.hash) mostrar(location.hash.slice(1));
    })
    .catch(() => { $('cuantos').textContent = 'No pude cargar los objetos. Probá recargar la página.'; });
})();
