// ─────────────────────────────────────────────────────────────────────────
// EL VIDRIO DE LA BARRA DE ABAJO (dic 2026)
//
// Dibuja la barra en un lienzo: el cuerpo, los íconos, los nombres y la gota
// de vidrio que viaja a donde está la persona y agranda lo que tiene debajo.
// Aquí no hay botones: los de verdad (los que se tocan y los que lee el
// lector de pantalla) los pone BarraGota.jsx en los mismos sitios.
//
// El cuerpo blanco también va en el lienzo y no en CSS: hay navegadores de
// Android que oscurecen los colores del CSS pero no los de un lienzo, y así
// los nombres nunca quedan oscuros sobre oscuro.
// ─────────────────────────────────────────────────────────────────────────
export const ALTO = 66;
const MG = 18;
// Íconos de Phosphor (los mismos de la cabecera de cada sección).
const TRAZOS = {"dash":["M224,200h-8V40a8,8,0,0,0-8-8H152a8,8,0,0,0-8,8V80H96a8,8,0,0,0-8,8v40H48a8,8,0,0,0-8,8v64H32a8,8,0,0,0,0,16H224a8,8,0,0,0,0-16ZM160,48h40V200H160ZM104,96h40V200H104ZM56,144H88v56H56Z"],"entreno":["M248,120h-8V88a16,16,0,0,0-16-16H208V64a16,16,0,0,0-16-16H168a16,16,0,0,0-16,16v56H104V64A16,16,0,0,0,88,48H64A16,16,0,0,0,48,64v8H32A16,16,0,0,0,16,88v32H8a8,8,0,0,0,0,16h8v32a16,16,0,0,0,16,16H48v8a16,16,0,0,0,16,16H88a16,16,0,0,0,16-16V136h48v56a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16v-8h16a16,16,0,0,0,16-16V136h8a8,8,0,0,0,0-16ZM32,168V88H48v80Zm56,24H64V64H88V192Zm104,0H168V64h24V175.82c0,.06,0,.12,0,.18s0,.12,0,.18V192Zm32-24H208V88h16Z"],"comida":["M72,88V40a8,8,0,0,1,16,0V88a8,8,0,0,1-16,0ZM216,40V224a8,8,0,0,1-16,0V176H152a8,8,0,0,1-8-8,268.75,268.75,0,0,1,7.22-56.88c9.78-40.49,28.32-67.63,53.63-78.47A8,8,0,0,1,216,40ZM200,53.9c-32.17,24.57-38.47,84.42-39.7,106.1H200ZM119.89,38.69a8,8,0,1,0-15.78,2.63L112,88.63a32,32,0,0,1-64,0l7.88-47.31a8,8,0,1,0-15.78-2.63l-8,48A8.17,8.17,0,0,0,32,88a48.07,48.07,0,0,0,40,47.32V224a8,8,0,0,0,16,0V135.32A48.07,48.07,0,0,0,128,88a8.17,8.17,0,0,0-.11-1.31Z"],"aprende":["M248,124a56.11,56.11,0,0,0-32-50.61V72a48,48,0,0,0-88-26.49A48,48,0,0,0,40,72v1.39a56,56,0,0,0,0,101.2V176a48,48,0,0,0,88,26.49A48,48,0,0,0,216,176v-1.41A56.09,56.09,0,0,0,248,124ZM88,208a32,32,0,0,1-31.81-28.56A55.87,55.87,0,0,0,64,180h8a8,8,0,0,0,0-16H64A40,40,0,0,1,50.67,86.27,8,8,0,0,0,56,78.73V72a32,32,0,0,1,64,0v68.26A47.8,47.8,0,0,0,88,128a8,8,0,0,0,0,16,32,32,0,0,1,0,64Zm104-44h-8a8,8,0,0,0,0,16h8a55.87,55.87,0,0,0,7.81-.56A32,32,0,1,1,168,144a8,8,0,0,0,0-16,47.8,47.8,0,0,0-32,12.26V72a32,32,0,0,1,64,0v6.73a8,8,0,0,0,5.33,7.54A40,40,0,0,1,192,164Zm16-52a8,8,0,0,1-8,8h-4a36,36,0,0,1-36-36V80a8,8,0,0,1,16,0v4a20,20,0,0,0,20,20h4A8,8,0,0,1,208,112ZM60,120H56a8,8,0,0,1,0-16h4A20,20,0,0,0,80,84V80a8,8,0,0,1,16,0v4A36,36,0,0,1,60,120Z"],"dashF":["M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1,0-16h8V136a8,8,0,0,1,8-8H72a8,8,0,0,1,8,8v64H96V88a8,8,0,0,1,8-8h32a8,8,0,0,1,8,8V200h16V40a8,8,0,0,1,8-8h40a8,8,0,0,1,8,8V200h8A8,8,0,0,1,232,208Z"],"entrenoF":["M200,64V192a16,16,0,0,1-16,16H168a16,16,0,0,1-16-16V136H104v56a16,16,0,0,1-16,16H72a16,16,0,0,1-16-16V64A16,16,0,0,1,72,48H88a16,16,0,0,1,16,16v56h48V64a16,16,0,0,1,16-16h16A16,16,0,0,1,200,64ZM36,72H32A16,16,0,0,0,16,88v32H8.27A8.18,8.18,0,0,0,0,127.47,8,8,0,0,0,8,136h8v32a16,16,0,0,0,16,16h4a4,4,0,0,0,4-4V76A4,4,0,0,0,36,72Zm220,55.47a8.18,8.18,0,0,0-8.25-7.47H240V88a16,16,0,0,0-16-16h-4a4,4,0,0,0-4,4V180a4,4,0,0,0,4,4h4a16,16,0,0,0,16-16V136h8A8,8,0,0,0,256,127.47Z"],"comidaF":["M216,40V224a8,8,0,0,1-16,0V176H152a8,8,0,0,1-8-8,268.75,268.75,0,0,1,7.22-56.88c9.78-40.49,28.32-67.63,53.63-78.47A8,8,0,0,1,216,40Zm-96.11-1.31a8,8,0,1,0-15.78,2.63L111.89,88H88V40a8,8,0,0,0-16,0V88H48.11l7.78-46.68a8,8,0,1,0-15.78-2.63l-8,48A8.17,8.17,0,0,0,32,88a48.07,48.07,0,0,0,40,47.32V224a8,8,0,0,0,16,0V135.32A48.07,48.07,0,0,0,128,88a8.17,8.17,0,0,0-.11-1.31Z"],"aprendeF":["M212,76V72a44,44,0,0,0-74.86-31.31,3.93,3.93,0,0,0-1.14,2.8v88.72a4,4,0,0,0,6.2,3.33A47.67,47.67,0,0,1,167.68,128a8.18,8.18,0,0,1,8.31,7.58,8,8,0,0,1-8,8.42,32,32,0,0,0-32,32v33.88a4,4,0,0,0,1.49,3.12,47.92,47.92,0,0,0,74.21-17.16,4,4,0,0,0-4.49-5.56A68.06,68.06,0,0,1,192,192h-7.73a8.18,8.18,0,0,1-8.25-7.47,8,8,0,0,1,8-8.53h8a51.6,51.6,0,0,0,24-5.88v0A52,52,0,0,0,212,76Zm-12,36h-4a36,36,0,0,1-36-36V72a8,8,0,0,1,16,0v4a20,20,0,0,0,20,20h4a8,8,0,0,1,0,16ZM88,28A44.05,44.05,0,0,0,44,72v4a52,52,0,0,0-4,94.12h0A51.6,51.6,0,0,0,64,176h7.73A8.18,8.18,0,0,1,80,183.47,8,8,0,0,1,72,192H64a67.48,67.48,0,0,1-15.21-1.73,4,4,0,0,0-4.5,5.55A47.93,47.93,0,0,0,118.51,213a4,4,0,0,0,1.49-3.12V176a32,32,0,0,0-32-32,8,8,0,0,1-8-8.42A8.18,8.18,0,0,1,88.32,128a47.67,47.67,0,0,1,25.48,7.54,4,4,0,0,0,6.2-3.33V43.49a4,4,0,0,0-1.14-2.81A43.85,43.85,0,0,0,88,28Zm8,48a36,36,0,0,1-36,36H56a8,8,0,0,1,0-16h4A20,20,0,0,0,80,76V72a8,8,0,0,1,16,0Z"],"mas":["M104,40H56A16,16,0,0,0,40,56v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,104,40Zm0,64H56V56h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,64H152V56h48v48Zm-96,32H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm0,64H56V152h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Zm0,64H152V152h48v48Z"],"masF":["M120,56v48a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V56A16,16,0,0,1,56,40h48A16,16,0,0,1,120,56Zm80-16H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm-96,96H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm96,0H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Z"]};
const VS = 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform vec2 R;uniform vec2 C;uniform vec2 B;uniform float g;uniform vec3 k;uniform float z;uniform float Q;uniform float w;uniform float D;uniform sampler2D A;uniform sampler2D F;
float sd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec4 sobre(vec4 a,vec4 b){return a+b*(1.-a.a);}
vec2 zb(vec2 p){return (p-R*.5)/z+R*.5;}
vec2 tx(vec2 p){return (zb(p)-18.)/(R-36.);}
void main(){vec2 p=u*R;float r=min(B.x,B.y);float d=sd(p-C,B,r);
 vec4 fondo=texture2D(A,tx(p));
 float ds=sd(p-C-vec2(0.,5.),B,r);float som=max(.17*g,.11*w)*exp(-max(ds,0.)/mix(4.,7.,g))*step(0.,d);
 vec4 fuera=sobre(fondo,vec4(vec3(0.),som));
 vec2 e=vec2(.6,0.);vec2 n=normalize(vec2(sd(p-C+e.xy,B,r)-sd(p-C-e.xy,B,r),sd(p-C+e.yx,B,r)-sd(p-C-e.yx,B,r))+1e-5);
 float E=mix(Q,Q*1.3,min(1.,abs(n.x)));float t=clamp(1.+d/E,0.,1.);float curva=1.-sqrt(max(0.,1.-t*t));
 vec2 q=C+(p-C)/mix(1.,1.13,g);
 float H=curva*mix(D,D*1.62,min(1.,abs(n.x)))*g;
 vec2 qr=q-n*H*1.16,qg=q-n*H,qb=q-n*H*.84;
 vec4 cr=texture2D(F,tx(qr)),cg=texture2D(F,tx(qg)),cb=texture2D(F,tx(qb));
 float al=max(cg.a,max(cr.a,cb.a)*step(.001,g));
 vec4 tinta=vec4(cr.r+(al-cr.a)*.97,cg.g+(al-cg.a)*.97,cb.b+(al-cb.a)*.97,al);
 if(g<.01)tinta=cg;
 vec4 base=mix(mix(vec4(k,1.)*.15,vec4(vec3(1.),1.)*.94,w),vec4(vec3(1.),1.)*.52,g);
 float ar=smoothstep(-1.4,-.2,d);float luz=.5+.5*dot(n,normalize(vec2(-.45,-.9)));
 vec4 borde=vec4(vec3(1.),1.)*ar*g*(.35+.65*luz);
 vec4 filo=vec4(vec3(0.),1.)*g*smoothstep(-2.6,-1.2,d)*(1.-ar)*.16*(1.2-luz);
 float dentro=smoothstep(-13.,0.,d);vec4 sombra=vec4(vec3(.25,.27,.33)*1.,1.)*g*dentro*dentro*.13*(1.-luz*.7);
 vec4 brillo=vec4(vec3(1.),1.)*g*.55*smoothstep(-9.,-2.,d)*pow(max(0.,dot(n,normalize(vec2(-.3,-1.)))),3.);
 vec4 l=sobre(borde,sobre(filo,sobre(brillo,sobre(tinta,sobre(sombra,base)))));
 float m=smoothstep(.6,-.6,d);
 vec2 bp=zb(p);vec2 bb=R*.5-18.;float pl=sd(bp-R*.5,bb,bb.y);
 vec4 placa=vec4(1.,.995,.985,1.)*mix(.84,.70,clamp((bp.y-18.)/(bb.y*2.),0.,1.))*smoothstep(.6,-.6,pl);
 gl_FragColor=sobre(mix(fuera,l,m),placa);}`;

const mix = (a, b, t) => a + (b - a) * t;
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const uno = (rgb) => rgb.split(',').map(v => v / 255);

let regla = null;
const ancho = (t, px, familia) => {
  try {
    regla = regla || document.createElement('canvas').getContext('2d');
    regla.font = `750 ${px}px ${familia}`;
    return regla.measureText(t).width;
  } catch (e) { return t.length * px * 0.56; }
};

// Los tamaños que caben EN TODAS las secciones, del más cómodo al más justo:
// [letra de las opciones, letra de las cerradas (0 = solo su ícono), aire por
// opción, ancho del ícono abierto, ancho mínimo de una cerrada]. Se elige uno
// solo para toda la barra: los nombres no aparecen en una sección y faltan en otra.
const TALLAS = [
  [13.5, 12, 14, 31, 40], [13.2, 11.6, 11, 31, 40], [13, 11.2, 8, 30, 40], [12.9, 10.9, 6, 29, 39], [12.8, 10.6, 3.5, 28, 38],
  [13, 0, 10, 30, 38], [12.6, 0, 7, 30, 37], [12.2, 0, 5, 28, 36], [11.6, 0, 4, 26, 34], [11, 0, 3, 24, 33], [10.4, 0, 2, 22, 32], [9.6, 0, 1, 20, 30],
];
const medidas = (secciones, k, av, familia, [po, pc, aire, icono, min]) => {
  const an = secciones[k].subs.map(o => ancho(o.nombre, po, familia)), su = an.reduce((a, b) => a + b, 0);
  const mi = secciones.map(q => (pc ? Math.max(min, ancho(q.corto, pc, familia) + 5) : min)), ot = mi.reduce((a, b, i) => a + (i === k ? 0 : b), 0);
  return { an, su, mi, ot, sobra: av - icono - su - an.length * aire - 6 - ot };
};

// Dónde va cada cosa con la sección `k` abierta, en una barra de `W` de ancho.
export function planBarra(secciones, k, W, familia) {
  const pad = 4, av = W - 2 * pad, n = secciones.length, abre = secciones[k].subs.length > 1;
  const conSubs = secciones.map((s, i) => i).filter(i => secciones[i].subs.length > 1);
  const talla = TALLAS.find(t => conSubs.every(i => medidas(secciones, i, av, familia, t).sobra >= 0)) || TALLAS[TALLAS.length - 1];
  if (!abre) {
    const w = av / n;
    return { L: secciones.map((q, i) => ({ x: pad + i * w, w, o: 0 })), O: [], abre, po: 13, pc: 12.5, conNombre: true, icono: talla[3] };
  }
  const [po, pc, , icono] = talla, r = medidas(secciones, k, av, familia, talla), cuantas = r.an.length;
  const mas = n > 1 ? lim(r.sobra / (n - 1 + cuantas * 0.8), 0, 16) : 0, op = av - r.ot - (n - 1) * mas;
  let x = pad;
  const L = secciones.map((q, i) => { const w = i === k ? op : r.mi[i] + mas, l = { x, w, o: i === k ? 1 : 0 }; x += w; return l; });
  const es = (op - 6 - icono - r.su) / cuantas;
  let y = 3 + icono;
  const O = r.an.map(a => { const w = a + es, q = { x: y, w }; y += w; return q; });
  return { L, O, abre, po, pc: pc || 11, conNombre: !!pc, icono };
}

// El motor. `estado()` devuelve { secciones, seccion, sub, plan, familia, quieto }.
export function abrirVidrio({ cuerpo, estado, alPerder }) {
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true'); cv.setAttribute('data-vidrio-barra', '');
  cv.style.cssText = `position:absolute;pointer-events:none;left:-${MG}px;top:-${MG}px;height:${ALTO + 2 * MG}px`;
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const U = {}, T = [];
  try {
    const sh = (t, c) => { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error('vidrio'); return o; };
    const q = gl.createProgram(); gl.attachShader(q, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(q, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(q);
    if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw Error('vidrio');
    gl.useProgram(q);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(q, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['R', 'C', 'B', 'g', 'k', 'z', 'A', 'F', 'Q', 'D', 'w'].forEach(n => { U[n] = gl.getUniformLocation(q, n); });
    gl.uniform1i(U.A, 0); gl.uniform1i(U.F, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const k of [0, 1]) {
      T[k] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, T[k]);
      [['TEXTURE_MIN_FILTER', 'LINEAR'], ['TEXTURE_MAG_FILTER', 'LINEAR'], ['TEXTURE_WRAP_S', 'CLAMP_TO_EDGE'], ['TEXTURE_WRAP_T', 'CLAMP_TO_EDGE']].forEach(([x, y]) => gl.texParameteri(gl.TEXTURE_2D, gl[x], gl[y]));
    }
  } catch (e) { return null; }

  const capas = [0, 1].map(() => document.createElement('canvas')), P2 = {};
  let W = 0, K = 1, raf = 0, ult = 0, vivo = true, moviendo = false, ap = 0, noms = 1, A = null, E = estado(), espera = 0, pedido = null;
  const G = { x: 0, v: 0, m: 0, hw: 40, mw: 40, hh: 29, mh: 29, b: 0, mb: 0, g: 0, gv: 0, pres: false, tin: [0, 0, 0] };
  const letra = (w, p) => `${w} ${p}px ${E.familia}`;
  const icono = (x, id, X, y, t) => { x.save(); x.translate(X - t / 2, y); x.scale(t / 256, t / 256); TRAZOS[id].forEach(d => x.fill(P2[d] || (P2[d] = new Path2D(d)))); x.restore(); };
  const kSec = () => E.secciones.findIndex(q => q.id === E.seccion), kSub = () => Math.max(0, (E.secciones[kSec()].subs || []).findIndex(o => o.id === E.sub));

  const pinta = (x, viva) => {
    const P = E.plan, s = kSec(); x.textAlign = 'center';
    A.forEach((l, i) => {
      const q = E.secciones[i]; if (!q) return;
      const X = l.x + l.w / 2, o = lim(l.o, 0, 1), ce = lim(1 - o * 2.4, 0, 1), ab = lim((o - 0.6) / 0.38, 0, 1), yCerrada = mix(21.5, mix(10.5, 12.5, ap), noms);
      if (o > 0.01) { x.globalAlpha = o; x.fillStyle = `rgba(${q.rgb},${viva ? 0.05 : 0.13})`; x.beginPath(); x.roundRect(l.x + 1, 4, Math.max(1, l.w - 2), ALTO - 8, (ALTO - 8) / 2); x.fill(); }
      if (ce > 0) {
        x.globalAlpha = ce; x.fillStyle = viva ? q.tinta : '#33322E';
        if (!l.o) icono(x, q.id + (viva ? 'F' : ''), X, yCerrada, mix(25, 23, ap));
        if (noms > 0.02) { x.globalAlpha = ce * noms; x.font = letra(viva ? 750 : 620, mix(12.5, P.pc, ap)); x.fillText(q.corto, X, mix(51, 50, ap)); x.globalAlpha = ce; }
        if (q.punto && !viva) [[5.4, '#fff'], [3.9, q.punto]].forEach(([r, c]) => { x.beginPath(); x.arc(X + mix(15, 13, ap), yCerrada + 3.5, r, 0, 7); x.fillStyle = c; x.fill(); });
      }
      if (l.o) {
        // El ícono de la sección abierta no desaparece: pasa a su esquina.
        const fin = Math.min(21, P.icono - 7), t = mix(25, fin, o), X2 = mix(X, l.x + 3.5 + P.icono / 2, o), Y = mix(yCerrada, (ALTO - fin) / 2, o);
        x.globalAlpha = viva ? 1 : 1 - o; x.fillStyle = viva ? q.tinta : '#33322E'; icono(x, q.id + (viva ? 'F' : ''), X2, Y, t);
        if (!viva) { x.globalAlpha = o; x.fillStyle = q.tinta; icono(x, q.id + 'F', X2, Y, t); }
      }
      if (ab > 0 && i === s && P.abre) {
        x.save(); x.beginPath(); x.roundRect(l.x, 0, Math.max(1, l.w), ALTO, 31); x.clip(); x.globalAlpha = ab; x.fillStyle = viva ? q.tinta : '#45433D'; x.font = letra(viva ? 750 : 640, P.po);
        P.O.forEach((p, j) => x.fillText(q.subs[j].nombre, l.x + l.w / 2 - P.L[i].w / 2 + p.x + p.w / 2, ALTO / 2 + P.po * 0.355)); x.restore();
      }
      x.globalAlpha = 1;
    });
  };
  const texturas = () => [0, 1].forEach(k => {
    // Solo la barra, sin el margen: es lo que más pesa en cada cuadro.
    const c = capas[k], w = Math.round(W * K), h = Math.round(ALTO * K); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(K, 0, 0, K, 0, 0); pinta(x, k);
    gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, T[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  });
  const dibuja = () => {
    if (gl.isContextLost() || !cv.width) return;
    const g = lim(G.g, 0, 1.15), e = Math.min(1, Math.abs(G.v) / 1400), z = 1 + 0.012 * Math.min(1, g);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.R, W + 2 * MG, ALTO + 2 * MG); gl.uniform2f(U.C, MG + G.x, MG + ALTO / 2);
    gl.uniform2f(U.B, G.hw + (5 + 7 * e) * g + G.hw * 0.1 * g, mix(G.hh, 34.5, Math.min(1, g)) - 1.6 * e);
    gl.uniform1f(U.g, Math.min(1, g)); gl.uniform1f(U.w, G.b); const fino = lim(G.hw / 38, 0.42, 1); gl.uniform1f(U.Q, 10.5 * fino); gl.uniform1f(U.D, 19 * fino); gl.uniform3f(U.k, ...G.tin); gl.uniform1f(U.z, z);
    if (cuerpo) cuerpo.style.transform = z > 1.0005 ? `scale(${z})` : '';
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const destino = () => {
    const P = E.plan, l = P.L[kSec()]; if (!l) return;
    if (P.abre) { const o = P.O[kSub()]; G.m = l.x + o.x + o.w / 2; G.mw = o.w / 2 - 0.5; G.mh = 22; G.mb = 1; } else { G.m = l.x + l.w / 2; G.mw = l.w / 2 - 2; G.mh = 29; G.mb = 0; }
  };
  const color = () => uno(E.secciones[kSec()].rgb);
  const quedate = () => {
    A = E.plan.L.map(l => ({ ...l, vx: 0, vw: 0, vo: 0 })); ap = E.plan.abre ? 1 : 0; noms = E.plan.conNombre ? 1 : 0; moviendo = false;
    Object.assign(G, { x: G.m, v: 0, g: 0, gv: 0, hw: G.mw, hh: G.mh, b: G.mb, tin: color() });
    if (cv.width && !gl.isContextLost()) { texturas(); dibuja(); }
  };
  const paso = (t) => {
    if (!vivo) return;
    // Si el teléfono se saltó cuadros (estaba armando la pantalla), el viaje
    // sigue donde debería ir: no se detiene ni arranca otra vez.
    const dt = Math.min(0.09, ult ? (t - ult) / 1000 : 0.016), N = Math.max(6, Math.ceil(dt / 0.0045)), h = dt / N; ult = t;
    const lejos = Math.abs(G.m - G.x), q = G.pres || lejos > 6 || Math.abs(G.v) > 130 ? 1 : 0, P = E.plan; let mu = false;
    for (let n = 0; n < N; n++) {
      G.v += ((G.m - G.x) * (G.pres ? 900 : 430) - G.v * (G.pres ? 52 : 31)) * h; G.x += G.v * h;
      G.gv += ((q - G.g) * (q ? 900 : 230) - G.gv * (q ? 52 : 27)) * h; G.g += G.gv * h;
      A.forEach((l, i) => { const d = P.L[i]; [['x', 'vx'], ['w', 'vw'], ['o', 'vo']].forEach(([a, b]) => { l[b] += ((d[a] - l[a]) * 420 - l[b] * 37) * h; l[a] += l[b] * h; }); });
    }
    const f = 1 - Math.exp(-dt * 15), pa = P.abre ? 1 : 0, pn = P.conNombre ? 1 : 0, c = color();
    G.hw = mix(G.hw, G.mw, f); G.hh = mix(G.hh, G.mh, f); G.b = mix(G.b, G.mb, f); ap = mix(ap, pa, f); noms = mix(noms, pn, f);
    A.forEach((l, i) => { const d = P.L[i]; if (Math.abs(d.x - l.x) + Math.abs(d.w - l.w) > 0.06 || Math.abs(d.o - l.o) > 0.004) mu = true; });
    if (Math.abs(ap - pa) > 0.004 || Math.abs(noms - pn) > 0.004) mu = true;
    G.tin = G.tin.map((v, i) => mix(v, c[i], f));
    if (mu || moviendo) texturas(); moviendo = mu; dibuja();
    if (mu || q || Math.abs(G.g) > 0.004 || Math.abs(G.v) > 0.6 || lejos > 0.1 || Math.abs(G.hw - G.mw) > 0.05 || Math.abs(G.b - G.mb) > 0.004 || G.tin.some((v, i) => Math.abs(v - c[i]) > 0.004)) raf = requestAnimationFrame(paso);
    else { raf = 0; quedate(); }
  };
  const anda = () => { if (E.quieto) quedate(); else if (!raf) { ult = 0; raf = requestAnimationFrame(paso); } };
  const alPerderlo = (e) => { e.preventDefault(); if (vivo) alPerder(); };
  cv.addEventListener('webglcontextlost', alPerderlo);

  return {
    lienzo: cv,
    // Se llama tras cada cambio de React. `mueve`: con viaje; si no, a su sitio.
    pon(anchoBarra, mueve) {
      const antes = E, llega = estado();
      // Ya se abrió al soltar el dedo y la pantalla aún no llega: se deja seguir.
      if (pedido && anchoBarra === W && llega.seccion === pedido.seccion && llega.sub === pedido.sub) return;
      if (pedido) { pedido = null; clearTimeout(espera); espera = 0; }
      E = llega;
      const k = Math.min(3, window.devicePixelRatio || 1);
      const talla = anchoBarra !== W || k !== K || !A || A.length !== E.plan.L.length;
      if (talla) { W = anchoBarra; K = k; cv.style.width = `${W + 2 * MG}px`; cv.width = Math.round((W + 2 * MG) * K); cv.height = Math.round((ALTO + 2 * MG) * K); }
      const otro = antes.seccion !== E.seccion || antes.sub !== E.sub;
      if (otro || talla) { clearTimeout(espera); espera = 0; }
      if (!G.pres && !espera) destino();
      if (talla || !mueve) { if (raf) cancelAnimationFrame(raf); raf = 0; quedate(); return; }
      if (otro) anda(); else if (!raf) quedate(); else moviendo = true;
    },
    // El dedo encima: la gota va a él antes de cambiar de pantalla.
    sigue(x) { G.pres = true; G.m = lim(x, 26, W - 26); anda(); },
    // Al soltar: `hacia` es la pantalla pedida ({ seccion, sub, plan }). La
    // barra se abre YA, sin esperar a que el teléfono arme la pantalla (antes
    // el ícono se quedaba quieto ese rato). Si la pantalla nunca llega, vuelve.
    suelta(hacia) {
      G.pres = false; clearTimeout(espera); espera = 0;
      const real = estado(); pedido = hacia ? { seccion: real.seccion, sub: real.sub } : null;
      E = hacia ? { ...real, ...hacia } : real;
      if (hacia) espera = setTimeout(() => { espera = 0; if (!pedido) return; pedido = null; E = estado(); destino(); anda(); }, 1500);
      destino(); anda();
    },
    donde: () => ({ x: G.x, medio: G.hw, quieta: !raf, abre: A ? A.map(l => Math.round(l.o * 100)) : [] }),
    cierra() { vivo = false; cancelAnimationFrame(raf); clearTimeout(espera); cv.removeEventListener('webglcontextlost', alPerderlo); cv.remove(); try { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { /* nada */ } },
  };
}
