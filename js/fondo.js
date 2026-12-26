// fondo animado: bloques de cristal flotando. lo usan index.html y guia.html
(function () {
  const canvas = document.getElementById('fondo');
  const gl = canvas.getContext('webgl');
  if (!gl) return; // sin webgl queda el degradado del css

  const vertice = 'attribute vec2 pos; void main() { gl_Position = vec4(pos, 0.0, 1.0); }';

  const pixel = `
    precision highp float;
    uniform float tiempo;
    uniform vec2 tam;
    uniform vec2 mouse;
    uniform float sinBloques; // 1 cuando hay imagenes

    mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

    float caja(vec3 p, float lado) {
      vec3 q = abs(p) - vec3(lado);
      return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.04;
    }

    // un bloque en su lugar, girando y subiendo/bajando
    float bloque(vec3 p, vec3 lugar, float lado, float fase) {
      p -= lugar;
      p.y -= sin(tiempo * 0.6 + fase) * 0.18;
      p.xz *= rot(tiempo * 0.25 + fase);
      p.xy *= rot(tiempo * 0.18 + fase * 2.0);
      return caja(p, lado * clamp(tam.x / tam.y + 0.15, 0.6, 1.0));
    }

    float escena(vec3 p) {
      float ancho = clamp(tam.x / tam.y, 0.55, 2.2); // en el celu se juntan al medio
      vec3 k = vec3(ancho, 1.0, 1.0);
      float d = bloque(p, vec3(-1.45, -0.55, 0.3) * k, 0.36, 0.0);
      d = min(d, bloque(p, vec3( 1.55,  0.85, -0.2) * k, 0.33, 1.7));
      d = min(d, bloque(p, vec3( 0.95, -0.95, 0.0) * k, 0.22, 3.1));
      d = min(d, bloque(p, vec3(-0.85,  1.05, -0.8) * k, 0.18, 4.4));
      d = min(d, bloque(p, vec3(-0.35, -1.25, 0.2) * k, 0.12, 5.2));
      d = min(d, bloque(p, vec3( 1.85, -0.25, -1.0) * k, 0.16, 2.3));
      return d;
    }

    vec3 normal(vec3 p) {
      vec2 e = vec2(0.002, 0.0);
      return normalize(vec3(
        escena(p + e.xyy) - escena(p - e.xyy),
        escena(p + e.yxy) - escena(p - e.yxy),
        escena(p + e.yyx) - escena(p - e.yyx)));
    }

    vec3 cielo(vec2 uv) {
      vec3 c = vec3(0.012, 0.018, 0.035);
      c += vec3(0.10, 0.24, 0.42) * exp(-3.0 * length(uv - vec2(sin(tiempo * 0.1) * 0.5, -0.8)));
      c += vec3(0.16, 0.10, 0.30) * exp(-2.5 * length(uv - vec2(0.9, 0.3 + cos(tiempo * 0.08) * 0.2)));
      return c;
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * tam) / tam.y * 2.0;
      vec2 m = mouse - 0.5;
      vec3 ojo = vec3(m * 1.4, 4.0);
      vec3 dir = normalize(vec3(uv, 0.0) - ojo);

      float t = 0.0;
      bool toco = false;
      for (int i = 0; i < 64; i++) {
        if (sinBloques > 0.5) break;
        float d = escena(ojo + dir * t);
        if (d < 0.002) { toco = true; break; }
        t += d * 0.9;
        if (t > 9.0) break;
      }

      vec3 color = cielo(uv);
      if (toco) {
        vec3 p = ojo + dir * t;
        vec3 n = normal(p);
        vec3 r = reflect(dir, n);
        float borde = pow(1.0 - max(dot(-dir, n), 0.0), 2.0);
        float luz = max(dot(n, normalize(vec3(0.6, 0.8, 0.5))), 0.0);

        vec3 celeste = vec3(0.45, 0.68, 0.87);
        vec3 sol = vec3(0.96, 0.71, 0.05);
        vec3 base = mix(vec3(0.10, 0.08, 0.20), celeste, smoothstep(-0.4, 0.9, r.y));
        base = mix(base, sol, smoothstep(0.5, 1.0, r.x) * 0.7);

        color = base * (0.35 + 0.75 * luz);
        color += vec3(pow(max(dot(r, normalize(vec3(0.3, 0.6, 0.7))), 0.0), 24.0)) * 0.8;
        color += borde * (0.5 + 0.5 * cos(6.283 * (borde + vec3(0.0, 0.33, 0.67)) + tiempo)) * 0.9;
      }

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function shader(tipo, codigo) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vertice));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, pixel));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(prog, 'pos');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

  const uTiempo = gl.getUniformLocation(prog, 'tiempo');
  const uTam = gl.getUniformLocation(prog, 'tam');
  const uMouse = gl.getUniformLocation(prog, 'mouse');

  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = { x: 0.5, y: 0.5, hx: 0.5, hy: 0.5 };
  const inicio = Date.now();

  const uSin = gl.getUniformLocation(prog, 'sinBloques');

  // imagenes q flotan. x e y son el lugar en % de la pantalla, tam el tamaño
  // si un archivo no esta no pasa nada, y si no hay ninguno quedan los bloques
  const flotantes = [
    { archivo: 'assets/flota1.png', x: 14, y: 68, tam: 26 },
    { archivo: 'assets/flota2.png', x: 86, y: 24, tam: 24 },
    { archivo: 'assets/flota3.png', x: 76, y: 80, tam: 18 },
    { archivo: 'assets/flota4.png', x: 20, y: 18, tam: 15 },
    { archivo: 'assets/flota5.png', x: 40, y: 88, tam: 11 },
    { archivo: 'assets/flota6.png', x: 94, y: 56, tam: 12 }
  ];
  const capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100vh;overflow:hidden;z-index:-1;pointer-events:none';
  canvas.after(capa);

  flotantes.forEach((f, i) => {
    const img = new Image();
    img.alt = '';
    img.onload = () => {
      const lado = 'clamp(48px, ' + f.tam + 'vmin, 280px)';
      img.style.cssText = 'position:absolute;object-fit:contain;filter:drop-shadow(0 0 24px rgba(116,172,223,.55))';
      img.style.width = img.style.height = lado;
      img.style.left = 'calc(' + f.x + '% - ' + lado + ' / 2)';
      img.style.top = 'calc(' + f.y + '% - ' + lado + ' / 2)';
      capa.appendChild(img);
      f.img = img;
      f.fase = i * 1.7;
      gl.uniform1f(uSin, 1);
      if (quieto) dibujar();
    };
    img.src = f.archivo;
  });

  function mover(t) {
    flotantes.forEach(f => {
      if (!f.img || quieto) return;
      const x = (mouse.x - 0.5) * -f.tam * 3; // las mas grandes se mueven mas
      const y = (mouse.y - 0.5) * f.tam * 2 + Math.sin(t * 0.6 + f.fase) * 14;
      const giro = Math.sin(t * 0.4 + f.fase) * 6;
      f.img.style.transform = 'translate(' + x + 'px, ' + y + 'px) rotate(' + giro + 'deg)';
    });
  }

  function ajustar() {
    // se dibuja un poco mas chico que la pantalla pa q no sufra la compu
    const escala = window.innerWidth < 700 ? 0.6 : 0.8;
    canvas.width = Math.round(canvas.clientWidth * escala);
    canvas.height = Math.round(canvas.clientHeight * escala);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (quieto) dibujar();
  }

  function dibujar() {
    mouse.x += (mouse.hx - mouse.x) * 0.05;
    mouse.y += (mouse.hy - mouse.y) * 0.05;
    const t = (Date.now() - inicio) / 1000;
    mover(t);
    gl.uniform1f(uTiempo, t);
    gl.uniform2f(uTam, canvas.width, canvas.height);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function animar() {
    dibujar();
    requestAnimationFrame(animar);
  }

  // al bajar se apaga un poco el fondo parar q se lea el texto
  window.addEventListener('scroll', () => {
    canvas.style.opacity = capa.style.opacity = Math.max(0.4, 1 - window.scrollY / window.innerHeight * 0.6);
  });
  window.addEventListener('resize', ajustar);
  window.addEventListener('mousemove', e => {
    mouse.hx = e.clientX / window.innerWidth;
    mouse.hy = 1 - e.clientY / window.innerHeight;
  });
  ajustar();
  if (!quieto) animar();
})();

// el brishito de los botones sigue al mouse
document.querySelectorAll('.btn, .launcher, .guia-btn').forEach(b => {
  b.addEventListener('mousemove', e => {
    const r = b.getBoundingClientRect();
    b.style.setProperty('--x', (e.clientX - r.left) + 'px');
    b.style.setProperty('--y', (e.clientY - r.top) + 'px');
  });
});
