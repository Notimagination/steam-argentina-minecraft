// visor 3d de los modelos de Cobblemon (formato Bedrock), con sus animaciones
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js';

const GRADO = Math.PI / 180;

// ---------- formulas de las animaciones (molang), los angulos van en grados ----------
const mate = {
  sin: a => Math.sin(a * GRADO),
  cos: a => Math.cos(a * GRADO),
  clamp: (v, min, max) => Math.min(max, Math.max(min, v)),
  abs: Math.abs,
  floor: Math.floor,
  round: Math.round,
  sqrt: Math.sqrt,
  mod: (a, b) => a % b,
  lerp: (a, b, u) => a + (b - a) * u,
  pow: Math.pow,
  min: Math.min,
  max: Math.max
};

function compilar(valor) {
  if (typeof valor === 'number') return () => valor;
  const js = String(valor).toLowerCase()
    .replace(/math\./g, 'm.')
    .replace(/\b(q|query)\.anim_time\b/g, 't')
    .replace(/;\s*$/, '');
  // solo numeros, operadores y las funciones de arriba. lo q no conozca vale 0
  if (!/^(?:m\.(?:sin|cos|clamp|abs|pow|min|max|floor|round|sqrt|mod|lerp)|t|[\d.+\-*/(), ])+$/.test(js)) return () => 0;
  try {
    const f = new Function('m', 't', 'return ' + js);
    return t => f(mate, t) || 0;
  } catch { return () => 0; }
}

const vector = v => (Array.isArray(v) ? v : [v, v, v]).map(compilar);

// un canal (rotacion, posicion o escala) puede ser fijo o tener cuadros clave
function canal(dato) {
  if (typeof dato !== 'object' || Array.isArray(dato)) {
    const f = vector(dato);
    return t => f.map(g => g(t));
  }
  const claves = Object.keys(dato).map(k => {
    const c = dato[k];
    const fijo = Array.isArray(c) || typeof c !== 'object';
    const despues = vector(fijo ? c : (c.post ?? c.pre));
    const antes = fijo || c.pre === undefined ? despues : vector(c.pre);
    return { en: parseFloat(k), antes, despues, suave: !fijo && c.lerp_mode === 'catmullrom' };
  }).sort((a, b) => a.en - b.en);

  return t => {
    const n = claves.length;
    if (t <= claves[0].en) return claves[0].antes.map(g => g(t));
    if (t >= claves[n - 1].en) return claves[n - 1].despues.map(g => g(t));
    let i = 0;
    while (claves[i + 1].en < t) i++;
    const a = claves[i], b = claves[i + 1];
    const u = (t - a.en) / (b.en - a.en);
    const p1 = a.despues.map(g => g(t)), p2 = b.antes.map(g => g(t));
    if (!a.suave && !b.suave) return p1.map((v, j) => v + (p2[j] - v) * u);
    const p0 = claves[Math.max(i - 1, 0)].despues.map(g => g(t));
    const p3 = claves[Math.min(i + 2, n - 1)].antes.map(g => g(t));
    return p1.map((v, j) => 0.5 * (2 * v + (p2[j] - p0[j]) * u +
      (2 * p0[j] - 5 * v + 4 * p2[j] - p3[j]) * u * u +
      (3 * v - p0[j] - 3 * p2[j] + p3[j]) * u * u * u));
  };
}

function preparar(animacion) {
  const huesos = {};
  for (const [nombre, c] of Object.entries(animacion.bones || {})) {
    huesos[nombre] = {};
    for (const tipo of ['rotation', 'position', 'scale']) {
      if (c[tipo] !== undefined) huesos[nombre][tipo] = canal(c[tipo]);
    }
  }
  return { huesos, repite: animacion.loop === true, dura: animacion.animation_length || 0 };
}

// ---------- el modelo ----------
function cubo(c, hueso, anchoTex, altoTex, material) {
  const [w, h, d] = c.size;
  const inflar = c.inflate ?? hueso.inflate ?? 0;
  const geo = new THREE.BoxGeometry(w + inflar * 2, h + inflar * 2, d + inflar * 2);
  const W = Math.floor(w), H = Math.floor(h), D = Math.floor(d);
  let caras; // en el orden de three: +x, -x, arriba, abajo, atras, frente
  if (Array.isArray(c.uv) || !c.uv) {
    const [u, v] = c.uv || [0, 0];
    caras = [
      [u, v + D, u + D, v + D + H],
      [u + D + W, v + D, u + D * 2 + W, v + D + H],
      [u + D + W, v + D, u + D, v],
      [u + D + W * 2, v, u + D + W, v + D],
      [u + D * 2 + W, v + D, u + D * 2 + W * 2, v + D + H],
      [u + D, v + D, u + D + W, v + D + H]
    ];
    if (c.mirror ?? hueso.mirror) {
      [caras[0], caras[1]] = [caras[1], caras[0]];
      caras.forEach(f => { [f[0], f[2]] = [f[2], f[0]]; });
    }
  } else {
    caras = ['east', 'west', 'up', 'down', 'south', 'north'].map((lado, i) => {
      const f = c.uv[lado];
      if (!f) return [0, 0, 0, 0];
      const [u, v] = f.uv, [du, dv] = f.uv_size || [0, 0];
      return i === 2 || i === 3 ? [u + du, v + dv, u, v] : [u, v, u + du, v + dv];
    });
  }
  const uv = geo.attributes.uv;
  caras.forEach(([u1, v1, u2, v2], i) => {
    [[u1, v1], [u2, v1], [u1, v2], [u2, v2]].forEach(([x, y], j) => uv.setXY(i * 4 + j, x / anchoTex, 1 - y / altoTex));
  });
  return new THREE.Mesh(geo, material);
}

// bedrock tiene la x al reves q three, por eso los signos
function armar(modelo, material) {
  const g = modelo['minecraft:geometry'][0];
  const { texture_width: tw, texture_height: th } = g.description;
  const raiz = new THREE.Group();
  const huesos = {};
  const pivote = p => new THREE.Vector3(-p[0], p[1], p[2]);
  const girar = (obj, r) => obj.rotation.set(-r[0] * GRADO, -r[1] * GRADO, r[2] * GRADO, 'ZYX');

  for (const b of g.bones) {
    const grupo = new THREE.Group();
    huesos[b.name] = { grupo, pivote: pivote(b.pivot || [0, 0, 0]), giro: b.rotation || [0, 0, 0], padre: b.parent };
  }
  for (const b of g.bones) {
    const h = huesos[b.name];
    const padre = huesos[h.padre];
    h.base = h.pivote.clone().sub(padre ? padre.pivote : new THREE.Vector3());
    h.grupo.position.copy(h.base);
    girar(h.grupo, h.giro);
    (padre ? padre.grupo : raiz).add(h.grupo);

    for (const c of b.cubes || []) {
      const malla = cubo(c, b, tw, th, material);
      const centro = new THREE.Vector3(-(c.origin[0] + c.size[0] / 2), c.origin[1] + c.size[1] / 2, c.origin[2] + c.size[2] / 2);
      if (c.rotation) {
        const eje = new THREE.Group();
        const p = pivote(c.pivot || [0, 0, 0]);
        eje.position.copy(p).sub(h.pivote);
        girar(eje, c.rotation);
        malla.position.copy(centro).sub(p);
        eje.add(malla);
        h.grupo.add(eje);
      } else {
        malla.position.copy(centro).sub(h.pivote);
        h.grupo.add(malla);
      }
    }
  }
  return { raiz, huesos };
}

// ---------- la escena ----------
const QUIETAS = ['ground_idle', 'air_idle', 'water_idle', 'surfacewater_idle', 'render'];

function textura(url) {
  return new THREE.TextureLoader().loadAsync(url).then(t => {
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

function nuevaEscena(render, datos, mapa) {
  const animaciones = {};
  for (const [nombre, a] of Object.entries(datos.animaciones || {})) animaciones[nombre] = preparar(a);
  const quieta = QUIETAS.find(p => animaciones[p]);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(28, 1, 0.5, 5000);
  escena.add(new THREE.AmbientLight(0xffffff, 2.1));
  const sol = new THREE.DirectionalLight(0xffffff, 1.3);
  sol.position.set(-20, 40, -30);
  escena.add(sol);

  const material = new THREE.MeshLambertMaterial({ map: mapa, alphaTest: 0.5 });
  const { raiz, huesos } = armar(datos.modelo, material);
  const plato = new THREE.Group(); // lo q gira con el mouse
  plato.add(raiz);
  escena.add(plato);

  function aplicar(anim, t) {
    for (const [nombre, c] of Object.entries(anim.huesos)) {
      const h = huesos[nombre];
      if (!h) continue;
      if (c.rotation) {
        const [x, y, z] = c.rotation(t);
        h.grupo.rotation.x -= x * GRADO;
        h.grupo.rotation.y -= y * GRADO;
        h.grupo.rotation.z += z * GRADO;
      }
      if (c.position) {
        const [x, y, z] = c.position(t);
        h.grupo.position.x -= x;
        h.grupo.position.y += y;
        h.grupo.position.z += z;
      }
      if (c.scale) h.grupo.scale.set(...c.scale(t));
    }
  }

  function acomodar() {
    for (const h of Object.values(huesos)) {
      h.grupo.position.copy(h.base);
      h.grupo.rotation.set(-h.giro[0] * GRADO, -h.giro[1] * GRADO, h.giro[2] * GRADO, 'ZYX');
      h.grupo.scale.set(1, 1, 1);
    }
  }

  // encuadre segun el tamaño del bicho en su pose quieta
  if (quieta) aplicar(animaciones[quieta], 0);
  const medida = new THREE.Box3().setFromObject(raiz);
  const centro = medida.getCenter(new THREE.Vector3());
  const radio = medida.getSize(new THREE.Vector3()).length() / 2 || 10;
  raiz.position.set(-centro.x, 0, -centro.z);
  function encuadrar(margen) {
    const lejos = radio * margen / Math.sin(14 * GRADO);
    camara.position.set(0, centro.y + lejos * 0.22, -lejos);
    camara.lookAt(0, centro.y, 0);
  }

  return { escena, camara, plato, material, animaciones, quieta, aplicar, acomodar, encuadrar };
}

function soltar(e) {
  e.escena.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  e.material.map.dispose();
  e.material.dispose();
}

export async function crearVisor(caja, datos, carpeta) {
  const normal = await textura(carpeta + datos.slug + '.png');
  const shiny = datos.shiny ? await textura(carpeta + datos.slug + '_shiny.png') : normal;

  const render = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  caja.append(render.domElement);
  const e = nuevaEscena(render, datos, normal);
  e.encuadrar(1.15);
  const { animaciones, quieta, aplicar } = e;

  function medir() {
    const lado = caja.clientWidth;
    render.setSize(lado, lado, false);
  }
  const vigia = new ResizeObserver(medir);
  vigia.observe(caja);
  medir();

  // girar arrastrando
  let angulo = 0.6, desde = null;
  caja.onpointerdown = ev => { desde = ev.clientX; caja.setPointerCapture(ev.pointerId); };
  caja.onpointermove = ev => { if (desde !== null) { angulo += (ev.clientX - desde) * 0.012; desde = ev.clientX; } };
  caja.onpointerup = caja.onpointercancel = () => { desde = null; };

  let pose = quieta, inicio = performance.now() / 1000, vivo = 0;
  const UNA_VEZ = ['cry', 'recoil', 'blink']; // gestos q van encima de la pose quieta

  function cuadro() {
    vivo = requestAnimationFrame(cuadro);
    const t = performance.now() / 1000 - inicio;
    e.acomodar();

    const a = animaciones[pose];
    if (!a) {
      // sin animaciones se muestra tal cual
    } else if (UNA_VEZ.includes(pose)) {
      if (quieta) aplicar(animaciones[quieta], t);
      const ciclo = t % (a.dura + 1); // se repite con un segundo de pausa
      if (ciclo <= a.dura) aplicar(a, ciclo);
    } else if (pose === 'faint') {
      aplicar(a, Math.min(t % (a.dura + 2), a.dura));
    } else {
      aplicar(a, a.dura ? t % a.dura : t);
      // pestañea solo cada tanto
      const b = animaciones.blink;
      if (b && (pose === quieta || pose === 'battle_idle') && t % 4 < b.dura) aplicar(b, t % 4);
    }

    e.plato.rotation.y = angulo;
    render.render(e.escena, e.camara);
  }
  cuadro();

  return {
    poses: Object.keys(animaciones),
    inicial: quieta,
    poner(nueva) { pose = nueva; inicio = performance.now() / 1000; },
    shiny(si) { e.material.map = si ? shiny : normal; e.material.needsUpdate = true; },
    cerrar() {
      cancelAnimationFrame(vivo);
      vigia.disconnect();
      soltar(e);
      render.dispose();
      render.forceContextLoss();
      render.domElement.remove();
    }
  };
}

// foto quieta pa la grilla. se usa al armar la pokedex, con un solo render pa todas
let fotografo;
export async function miniatura(datos, carpeta) {
  if (!fotografo) {
    fotografo = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    fotografo.setSize(192, 192, false);
  }
  const e = nuevaEscena(fotografo, datos, await textura(carpeta + datos.slug + '.png'));
  e.encuadrar(0.92);
  e.plato.rotation.y = 0.6;
  fotografo.render(e.escena, e.camara);
  const foto = fotografo.domElement.toDataURL('image/webp', 0.9);
  soltar(e);
  return foto;
}
