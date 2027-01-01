// The village: a park baked in Blender under three lights (sunset, lamps, day), everyone's villas around it,
// and the sky and light of the real time in India. No state about people lives here.
import * as T from '../vendor/three-kit.js';
import * as VI from './villa.js';
import { GR } from './people.js';
// Everything below that asks "where can I walk, sit or tap" answers for the park, or for the villa while someone is in one.
let inside = false, inScene = null; export const indoors = () => inside;
const { clamp, lerp, smoothstep } = T.MathUtils, V = (x, y, z) => new T.Vector3(x, y, z);
let seed = 42; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
const u = v => ({ value: v });
// shared by every baked surface: how much of each light is on, and how the result is graded
export const U = { t: u(0), w: u(new T.Vector4(1, 1, 0, 0)), ex: u(1.68), lut: u(null), lampw: u(1), amb: u(new T.Color()), sun: u(new T.Color()), sunD: u(V(0, 1, 0)), flick: u(1), neon: u(1), pd: u(null), pk: u(null), pn: u(null), pw: u(V(0, 1, 0)), hz: u(new T.Color()) };

/* layout */
const curve = (pts, n) => new T.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1]))).getSpacedPoints(n);
const INNER = curve([[34, -3.5], [19, -5.6], [12, -6.6], [7.6, -6.7], [4.4, -8.6], [2.4, -12], [-1, -17], [-5, -26], [-7, -40]], 110);
const STREAM = [...curve([[74, 7], [60, 2.5], [47, -.6], [34, -3.5]], 40).slice(0, -1), ...INNER, ...curve([[-7, -40], [-9.5, -53], [-14, -66], [-22, -80]], 40).slice(1)];
const PATHS = [curve([[-1, 13], [-.4, 5], [0, 0], [-1.2, -5], [.4, -8.4], [3, -10], [5.2, -11.3], [5.6, -14.2]], 60), curve([[0, 0], [-3.6, -2.6], [-6.2, -2.4]], 16), curve([[-1.2, -5], [-3, -10], [-6.6, -17], [-9, -30]], 40), curve([[0, 0], [4, -2], [7, -1.6]], 14), curve([[5.2, -11.3], [8, -10.6], [11.2, -9.4]], 16)];
const near = (a, x, z) => { let d = 1e9, k = 0; for (let i = 0; i < a.length; i++) { const e = (a[i].x - x) ** 2 + (a[i].z - z) ** 2; if (e < d) { d = e; k = i; } } return [Math.sqrt(d), k]; };
const streamD = (x, z) => near(STREAM, x, z)[0];
const pathD = (x, z) => Math.min(...PATHS.map(p => near(p, x, z)[0]));
const side = (x, z) => { const k = clamp(near(STREAM, x, z)[1], 1, STREAM.length - 2), a = STREAM[k - 1], b = STREAM[k + 1]; return (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) > 0; };
const BR = { x: 3, z: -10, dx: .87, dz: -.49, h: 2.75 };
// the village ring: a lane round the park, houses on the far side of it, facing in
export const MID = { x: 3, z: -7.5 }; const LANE = 29.5;
const cross = (() => { const a = []; STREAM.forEach((p, i) => { const q = STREAM[i + 1]; if (!q) return; const d = Math.hypot(p.x - MID.x, p.z - MID.z) - LANE, e = Math.hypot(q.x - MID.x, q.z - MID.z) - LANE; if (d * e <= 0) { const l = Math.hypot(q.x - p.x, q.z - p.z) || 1; a.push({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, dx: (q.z - p.z) / l, dz: -(q.x - p.x) / l, h: 2.75, flat: 1 }); } }); return a; })();
const BRS = [BR, ...cross];
const onB = (b, x, z) => [(x - b.x) * b.dx + (z - b.z) * b.dz, -(x - b.x) * b.dz + (z - b.z) * b.dx], onBr = (x, z) => onB(BR, x, z);
export const SLOTS = (() => { const a = []; for (const [n, r, off] of [[14, 37.5, 0], [20, 56, .16]]) { const ring = []; for (let i = 0; i < n; i++) { const k = (i + 1 >> 1) * (i % 2 ? 1 : -1), t = Math.PI - .30 + off + k * Math.PI * 2 / n, x = MID.x + Math.sin(t) * r, z = MID.z + Math.cos(t) * r; if (near(STREAM, x, z)[0] > 10.5) ring.push({ x, z, r: Math.atan2(MID.x - x, MID.z - z) }); } a.push(...ring); } return a; })();
const toS = (s, x, z) => { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.r), n = Math.sin(s.r); return [dx * c - dz * n, dx * n + dz * c]; }, fromS = (s, x, z) => { const c = Math.cos(s.r), n = Math.sin(s.r); return [s.x + x * c + z * n, s.z - x * n + z * c]; };
let HOMES = [];
const GZ = { x: 5.6, z: -18 }, CC = { x: 14.2, z: -11.6, r: -.8 };
const toCC = (x, z) => { const dx = x - CC.x, dz = z - CC.z, c = Math.cos(CC.r), s = Math.sin(CC.r); return [dx * c - dz * s, dx * s + dz * c]; };
const fromCC = (x, z) => { const c = Math.cos(CC.r), s = Math.sin(CC.r); return [CC.x + x * c + z * s, CC.z - x * s + z * c]; };
export function height(x, z) { if (inside) return 0;
  const [a, s] = onBr(x, z); if (Math.abs(a) < BR.h && Math.abs(s) < 1) return .1 + .62 * Math.cos(a / BR.h * Math.PI / 2);
  const g = Math.hypot(x - GZ.x, z - GZ.z); if (g < 3.3) return .56; if (g < 3.8) return .28;
  const [u, w] = toCC(x, z); if (Math.abs(u) < 3.9 && w > 1.6) { if (w < 4) return .5; if (w < 4.5) return .25; }
  for (const b of cross) { const [a, s] = onB(b, x, z); if (Math.abs(a) < 2.9 && Math.abs(s) < 1.7) return .12; }
  for (const s of HOMES) { const [u, w] = toS(s, x, z); if (w > 3.2 && w < 6.45 && Math.abs(u) < 4.3) return .43; if (w >= 6.45 && w < 7.1 && Math.abs(u + 2.95) < 1) return .22; }
  return 0;
}
const SOLID = [[0, 0, 1.55], [-9, -6.4, 1.7], [-7.4, -3.7, .8], [-4.3, -6.9, .3], [4.6, -4.4, .45], [-7.6, 2.4, .8], [-5.1, -3.5, .5], [5.2, 3.1, .75], [-3.4, -4, .5], [4.9, -.9, .55], [-6.6, 4.9, .7], [9.4, -14.6, .3], [-10.5, 1, .8]];
export function fix(p) { if (inside) return VI.fix(p); // keep a walker on solid ground
  { const far = HOMES.length > 11 ? 66 : 47, dx = p.x - MID.x, dz = p.z - MID.z, d = Math.hypot(dx, dz); if (d > far) { p.x = MID.x + dx / d * far; p.z = MID.z + dz / d * far; } }
  for (const [x, z, r] of SOLID) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || .01; if (d < r) { p.x = x + dx / d * r; p.z = z + dz / d * r; } }
  for (const s of HOMES) { const [a, b] = toS(s, p.x, p.z); if (a > -7.7 && a < 4.5 && b > -3.6 && b < 3.5) { const q = [a + 7.7, 4.5 - a, b + 3.6, 3.5 - b], i = q.indexOf(Math.min(...q)), e = i === 0 ? [-7.7, b] : i === 1 ? [4.5, b] : i === 2 ? [a, -3.6] : [a, 3.5], w = fromS(s, e[0], e[1]); p.x = w[0]; p.z = w[1]; } }
  { const c = Math.cos(BEN.r), s = Math.sin(BEN.r), dx = p.x - BEN.x, dz = p.z - BEN.z, u = dx * c - dz * s, w = dx * s + dz * c; if (Math.abs(u) < 3 && w > -2 && w < 1.15) { p.x += (1.15 - w) * s; p.z += (1.15 - w) * c; } }
  { const [u, w] = toCC(p.x, p.z); if (Math.abs(u) < 3.9 && w > -3.6 && w < 1.8) { const q = fromCC(u, 1.8); p.x = q[0]; p.z = q[1]; } }
  for (const b of BRS) { const [a, s] = onB(b, p.x, p.z), w = b.flat ? 1.35 : .68; if (Math.abs(a) < b.h && Math.abs(s) < w + .37) { const k = clamp(s, -w, w) - s; p.x -= k * b.dz; p.z += k * b.dx; return p; } }
  const [d, k] = near(STREAM, p.x, p.z); if (d < 1.75) { const q = STREAM[k], dx = p.x - q.x, dz = p.z - q.z, l = d || .01; p.x = q.x + dx / l * 1.75; p.z = q.z + dz / l * 1.75; }
  return p;
}
export function route(a, b) { if (inside) return VI.route(a, b); // over the nearest bridge when the stream is in the way, and round the fire
  const out = [];
  if (side(a.x, a.z) !== side(b.x, b.z)) { const B = BRS.slice().sort((p, q) => Math.hypot(a.x - p.x, a.z - p.z) + Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0], e = k => ({ x: B.x + B.dx * k * 3.1, z: B.z + B.dz * k * 3.1 }), n = Math.hypot(a.x - e(-1).x, a.z - e(-1).z) < Math.hypot(a.x - e(1).x, a.z - e(1).z) ? -1 : 1; out.push(e(n), e(-n)); }
  out.push(b);
  const f = out[0], dx = f.x - a.x, dz = f.z - a.z, l2 = dx * dx + dz * dz || 1, t = clamp(-(a.x * dx + a.z * dz) / l2, 0, 1), cx = a.x + dx * t, cz = a.z + dz * t;
  if (Math.hypot(cx, cz) < 1.7 && t > 0 && t < 1) { const n = Math.hypot(cx, cz) || 1, s = cx || cz ? 1 : 0; out.unshift({ x: (s ? cx / n : 1) * 2.3, z: cz / n * 2.3 }); }
  return out;
}
const BEN = { x: 9, z: -1.4, r: -1.42 };
const fromB = (x, z) => { const c = Math.cos(BEN.r), s = Math.sin(BEN.r); return [BEN.x + x * c + z * s, BEN.z - x * s + z * c]; };
const PSEATS = [[-3.3, 1.5, '#6b3fa6'], [-1.75, 3.05, '#dc9a1e'], [2.7, 2.6, '#7d5a78'], [-1.35, -2.75, '#a8472e'], [2.0, -2.45, '#b0522c'], [3.5, .3, '#3c7f86']].map(([x, z, c]) => ({ x, z, y: .3, yaw: Math.atan2(-x, -z), kind: 'cross', c }));
for (const [x, z, y] of [[-1.9, .62, .46], [-.6, .62, .46], [.7, .62, .46], [2, .62, .46], [-1.2, -.35, .92], [.1, -.35, .92], [1.4, -.35, .92]]) { const q = fromB(x, z); PSEATS.push({ x: q[0], z: q[1], y, yaw: BEN.r, kind: 'bench' }); }

/* drawing helpers */
const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
const std = (color, roughness = .85, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o });
const glow = (color, k) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), fog: false });
let scene, cam, ren, comp, bloom, sun, sun2, low = false;
function add(g, m, p = scene, x = 0, y = 0, z = 0) { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; }
const grp = (x, y, z, r = 0, p = scene) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = r; p.add(g); return g; };
const D = new T.Object3D(); const mx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); return D.matrix.clone(); };
const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}`;
const HEAD = '"Patrick Hand","Comic Sans MS",cursive';
let haloT; function halo(x, y, z, s, c, a) { haloT ||= tex(cnv(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#fff6'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); })); const o = new T.Sprite(new T.SpriteMaterial({ map: haloT, color: c, transparent: true, opacity: a, blending: T.AdditiveBlending, toneMapped: false, depthWrite: false, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); return o; }

/* light and colour: every surface is (its paint) x (the light that falls on it), then graded with the same film look as the Blender renders */
export const GRADE = `uniform sampler2D lut;uniform float ex;
vec3 grade(vec3 c){c=(log2(max(c*ex,vec3(1e-6)))+10.)/16.5;c=clamp(c,0.,1.)*31.;float b=floor(c.b),f=c.b-b;vec2 p=vec2((c.r+.5)/1024.,(c.g+.5)/32.);vec3 a=texture2D(lut,p+vec2(b/32.,0.)).rgb,d=texture2D(lut,p+vec2(min(b+1.,31.)/32.,0.)).rgb;a=mix(a,d,f);return a*(a*(a*.305306011+.682171111)+.012522878);}
`;
const LIGHT = `uniform vec4 w;uniform float lampw,flick;vec3 dec(vec3 s){return s*s*8.;}
vec3 mixL(vec3 k,vec3 l,vec3 d){return k*w.x+(d*vec3(1.32,1.24,1.08)+vec3(.155,.155,.155))*w.z+dot(d,vec3(.3,.5,.2))*vec3(.030,.044,.095)*w.w+l*lampw*flick;}
`, LU = { w: U.w, lampw: U.lampw, flick: U.flick, lut: U.lut, ex: U.ex }, OPEN = `uniform vec3 amb,sun,sunD;
`, OU = { amb: U.amb, sun: U.sun, sunD: U.sunD };
const sm = (un, vs, fs, o = {}) => new T.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: fs, toneMapped: false, ...o });
const baked = (a, l, o) => sm({ ...LU, a: u(a), k: u(l[0]), l: u(l[1]), d: u(l[2]) }, 'varying vec2 v;varying vec3 q;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);q=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', LIGHT + GRADE + `uniform sampler2D a,k,l,d;varying vec2 v;varying vec3 q;void main(){vec3 c=texture2D(a,v).rgb*mixL(dec(texture2D(k,v).rgb),dec(texture2D(l,v).rgb),dec(texture2D(d,v).rgb));float o=1.;${o?.edge ? 'vec2 e=min(q.xz-vec2(-17.,-27.),vec2(23.,12.)-q.xz);o=smoothstep(0.,5.,min(e.x,e.y)+(fract(sin(dot(floor(q.xz*3.),vec2(12.9,78.2)))*43758.5)-.5)*.9);' : ''}gl_FragColor=vec4(grade(c),o);}`, { side: T.DoubleSide, transparent: !!o?.edge });
const paper = (t, k = 1) => sm({ map: u(t), lut: U.lut, ex: U.ex, amb: U.amb, sun: U.sun, lampw: U.lampw, k: u(k) }, 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', GRADE + 'uniform sampler2D map;uniform vec3 amb,sun;uniform float lampw,k;varying vec2 v;void main(){vec3 c=texture2D(map,v).rgb*(amb*.8+sun*.22+vec3(1.,.82,.62)*lampw*.45*k);gl_FragColor=vec4(grade(c),1.);}', { side: T.DoubleSide });

const phot = []; export const hot = () => inside ? VI.hot : phot; export const seats = () => inside ? VI.SEATS : PSEATS;
function spot(k, x, y, z, w, h, d, to, r = 0) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ visible: false })); o.position.set(x, y, z); o.rotation.y = r; o.userData.k = k; scene.add(o); phot.push(o); if (to) PGO[k] = { x: to[0], z: to[1], look: [x, z] }; return o; }
const PGO = {}; export const go = k => (inside ? VI.GO : PGO)[k];
const live = { notes: [] };

/* files */
const base = new URL('../park/', import.meta.url); let got = 0, tell = null;
async function bytes(n) { const r = await fetch(new URL(n, base)); if (!r.ok) throw Error(n + ' ' + r.status); const rd = r.body.getReader(), a = []; for (;;) { const { done, value } = await rd.read(); if (done) break; a.push(value); got += value.length; tell?.('Opening the park, ' + (got / 1048576).toFixed(0) + ' MB'); } return new Blob(a); }
const img = b => createImageBitmap(b, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
async function txr(n, o = {}) { const t = new T.Texture(await img(await bytes(n))); t.flipY = false; t.colorSpace = o.srgb ? T.SRGBColorSpace : T.NoColorSpace; if (o.srgb) t.anisotropy = 8; if (o.flat) { t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; } if (o.rep) { t.wrapS = T.RepeatWrapping; } t.needsUpdate = true; return t; }
const glb = async n => { const b = await (await bytes(n)).arrayBuffer(); return new Promise((r, x) => new T.GLTFLoader().parse(b, '', g => { const m = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) { const k = (o.name + '|' + (o.parent?.name || '')).split(/[|_.]/).find(Boolean); const geo = o.geometry; o.userData.k = o.parent?.name && !/^(Scene|AuxScene)?$/.test(o.parent.name) ? o.parent.name : o.name; m[o.userData.k] = o; } }); r(m); }, x)); };
const pixels = (i, n, m = n) => { const c = document.createElement('canvas'); c.width = n; c.height = m; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, n, m); return x.getImageData(0, 0, n, m).data; };

/* plants */
const AREA = 'vec2 gu=(at.xz-vec2(-17.,-27.))/vec2(40.,39.);';
function grass(G, mask, k) {
  const M = pixels(mask.image, 512), ok = (x, z) => { const i = clamp((x + 17) / 40 * 512 | 0, 0, 511), j = clamp((z + 27) / 39 * 512 | 0, 0, 511); return M[(j * 512 + i) * 4] > 128; };
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.36, .5, .12, .36, .5, .12, 0, 1, .42], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const a = []; for (let i = 0, n = 0; i < 260000 * k && n < 62000 * k; i++) { const c = R() < .7, x = c ? rr(-13, 14) : rr(-16.4, 22.4), z = c ? rr(-13, 10.5) : rr(-26.4, 11.4); if (!ok(x, z) || streamD(x, z) < 1.75) continue; n++; a.push(x, z, R() * 6.283, rr(.10, .27) * (R() < .08 ? 1.5 : 1)); }
  g.setAttribute('i', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = a.length / 4;
  const m = sm({ ...LU, t: U.t, a: u(G[0]), k: u(G[1]), l: u(G[2]), d: u(G[3]) }, LIGHT + `attribute vec4 i;uniform float t;uniform sampler2D a,k,l,d;varying vec3 c;void main(){vec3 at=vec3(i.x,0.,i.y);${AREA}float r=fract(i.z*7.3);vec3 L=mixL(dec(texture2D(k,gu).rgb),dec(texture2D(l,gu).rgb),dec(texture2D(d,gu).rgb));float ok=smoothstep(.015,.07,dot(dec(texture2D(d,gu).rgb),vec3(.33)));float h=position.y;vec3 p=vec3(position.x*.016*(.7+r),h*i.w,position.z*i.w*(.5+r*.8));float s=sin(i.z),o=cos(i.z);p.xz=vec2(p.x*o+p.z*s,-p.x*s+p.z*o);p.x+=sin(t*1.5+i.x*.8+i.y*.6)*.05*h*h;p*=ok;vec3 al=mix(texture2D(a,gu).rgb,vec3(.115,.165,.035)*(.7+.7*r),.25+.45*h);c=al*L*mix(.72,1.45,h);gl_Position=projectionMatrix*modelViewMatrix*vec4(at+p,1.);}`, GRADE + 'varying vec3 c;void main(){gl_FragColor=vec4(grade(c),1.);}', { side: T.DoubleSide });
  const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o);
}
function meadow(ga, k) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.36, .5, .12, .36, .5, .12, 0, 1, .42], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const a = []; for (let i = 0; i < 90000 * k && a.length < 56000 * 4 * k; i++) { const t = R() * 6.283, d = Math.sqrt(rr(20 * 20, 47 * 47)), x = MID.x + Math.sin(t) * d, z = MID.z + Math.cos(t) * d; if ((x > -14.5 && x < 20.5 && z > -24.5 && z < 9.5) || Math.abs(d - LANE) < 1.55 || streamD(x, z) < 2 || (Math.abs(x + 1) < 1.3 && z > 8) || SLOTS.some((s, i) => i < 11 && Math.abs(x - s.x) < 13 && Math.abs(z - s.z) < 13 && (([u, w]) => u > -8 && u < 4.9 && w > -3.6 && w < 7 || Math.abs(u + 2.95) < .9 && w > 0)(toS(s, x, z)))) continue; a.push(x, z, R() * 6.283, rr(.12, .34)); }
  g.setAttribute('i', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = a.length / 4;
  const m = sm({ ...LU, ...OU, t: U.t, a: u(ga) }, NOISE + OPEN + `attribute vec4 i;uniform float t;uniform vec3 a;varying vec3 c;void main(){float h=position.y,r=fract(i.z*7.3);vec3 p=vec3(position.x*.022*(.7+r),h*i.w,position.z*i.w*(.5+r*.8));float s=sin(i.z),o=cos(i.z);p.xz=vec2(p.x*o+p.z*s,-p.x*s+p.z*o);p.x+=sin(t*1.5+i.x*.8+i.y*.6)*.05*h*h;float n=fbm(i.xy*.22);p*=smoothstep(.28,.5,n);c=mix(a*.9,vec3(.105,.16,.035)*(.7+.7*r),.3+.45*h)*(amb*.92+sun*max(0.,sunD.y)*.9)*mix(.7,1.45,h);gl_Position=projectionMatrix*modelViewMatrix*vec4(vec3(i.x,-.03,i.y)+p,1.);}`, GRADE + 'varying vec3 c;void main(){gl_FragColor=vec4(grade(c),1.);}', { side: T.DoubleSide });
  const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o);
}
function flora(G, k) { // lavender beds: petals, stems and leaves, lit by what falls on the lawn under them
  const pet = new T.SphereGeometry(1, 9, 6); pet.scale(.034, .008, .062); pet.translate(0, .012, .062); const parts = []; for (let i = 0; i < 5; i++) { const g = pet.clone(); g.rotateX(-.35); g.rotateY(i * Math.PI * .4); parts.push(g); } const fg = T.mergeGeometries(parts), hg = new T.SphereGeometry(.018, 8, 6); hg.translate(0, .015, 0);
  const beds = [[-6.4, -5, 1.4, 60], [-4.9, -5, 1, 34], [-10.6, -2.4, 1.6, 46], [1.6, -14.6, 1.6, 70], [-1.8, -13.6, 1.4, 50], [8.6, -13.6, 1.4, 56], [11.3, 1.8, 1.4, 50], [6.4, -7.9 + 3.4, .9, 24], [-6, 6.4, 1.6, 74], [-9.2, 4.6, 1.7, 54], [6.6, 6.2, 1.6, 74], [9, 4.4, 1.5, 54], [1.2, -20, 1.6, 40], [12, -4, .6, 14], [-12, -9, 1.6, 40]], fl = [], lv = [], sm0 = [], cols = [];
  for (const [x, z, r, n] of beds) for (let i = 0; i < n; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (streamD(px, pz) < 1.8 || pathD(px, pz) < .9) continue; const h = rr(.28, .72), s = rr(1, 1.9); fl.push(mx(px, h, pz, rr(.1, .8), R() * 6, rr(-.3, .3), s)); cols.push(['#b9a0ff', '#d3c0ff', '#f7efff', '#9c7ef0', '#f3c4e4'][(x * 7 + i * R() * 3 | 0) % 5 & 7] || '#d3c0ff'); sm0.push(mx(px, h / 2, pz, 0, 0, 0, 1, h, 1)); for (let j = 0; j < 3 * k + 1; j++) lv.push(mx(px + rr(-.14, .14), 0, pz + rr(-.14, .14), 0, R() * 6.28, 0, rr(.7, 1.3), rr(.35, .8), 1)); }
  const bl = new T.PlaneGeometry(.13, 1, 2, 6), p = bl.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5; p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * (.12 + .86 * y)), y * (1 - .22 * y), y * y * .42 + Math.abs(p.getX(i)) * .4); } bl.computeVertexNormals();
  const m = sm({ ...LU, k: u(G[1]), l: u(G[2]), d: u(G[3]) }, LIGHT + `uniform sampler2D k,l,d;varying vec3 c;void main(){vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);vec3 at=instanceMatrix[3].xyz;${AREA}vec3 n=normalize(mat3(instanceMatrix)*normal);c=instanceColor*mixL(dec(texture2D(k,gu).rgb),dec(texture2D(l,gu).rgb),dec(texture2D(d,gu).rgb))*(.42+.25*abs(n.y)+.15*clamp(q.y*2.,0.,1.));gl_Position=projectionMatrix*viewMatrix*q;}`, GRADE + 'varying vec3 c;void main(){gl_FragColor=vec4(grade(c),1.);}', { side: T.DoubleSide });
  const inst = (g, list, col) => { const o = new T.InstancedMesh(g, m, list.length), c = new T.Color(); list.forEach((q, i) => { o.setMatrixAt(i, q); o.setColorAt(i, c.set(col(i))); }); o.frustumCulled = false; scene.add(o); };
  inst(fg, fl, i => cols[i]); inst(hg, fl, () => '#ffd25a'); inst(new T.CylinderGeometry(.007, .01, 1, 5), sm0, () => '#5a7a38'); inst(bl, lv, () => ['#5d8040', '#4a6d38', '#7a9148', '#3f6236'][R() * 4 | 0]);
}
const CARD = (() => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, -.25, .5, -.5, -.25, .5, .5, -.25, -.5, .5, -.25, 0, 0, .15], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, .5, .5], 2)); g.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]); return g; })();
const CV = `vec3 q=normalize(nn+(vec3(r1,r2,r3)-.5)*1.8);vec3 T=normalize(cross(q,abs(q.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),B=cross(q,T);float A=r1*6.28,ca=cos(A),sa=sin(A);vec2 xy=vec2(position.x*ca-position.y*sa,position.x*sa+position.y*ca);vec3 p=(T*xy.x+B*xy.y+q*position.z)*sz;p.xy+=sin(t*1.1+ce.x*2.+ce.z)*.03*(.5+position.y);`, CF = `uniform sampler2D map;varying vec2 v;varying vec3 c;void main(){vec4 s=texture2D(map,v);if(s.a<.45)discard;gl_FragColor=vec4(grade(s.rgb*c),1.);}`;
function leaves(buf, map) { // every cluster carries the light Blender measured at that spot
  const f = new Float32Array(buf), n = f.length / 16, g = CARD.clone(), put = (k, o, s) => { const a = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) a[i * s + j] = f[i * 16 + o + j]; g.setAttribute(k, new T.InstancedBufferAttribute(a, s)); };
  for (let i = 0; i < n; i++) { const b = i * 16, y = f[b + 1], ny = f[b + 4]; f[b + 1] = f[b + 2]; f[b + 2] = -y; f[b + 4] = f[b + 5]; f[b + 5] = -ny; }
  put('ce', 0, 3); put('nn', 3, 3); put('sz', 6, 1); put('lk', 7, 3); put('ll', 10, 3); put('ld', 13, 3); g.instanceCount = n;
  const m = sm({ ...LU, t: U.t, map: u(map) }, LIGHT + `attribute vec3 ce,nn,lk,ll,ld;attribute float sz;uniform float t;varying vec2 v;varying vec3 c;float h1(float n){return fract(sin(n)*43758.5453);}void main(){v=uv;float id=dot(ce,vec3(12.9,78.2,37.7)),r1=h1(id),r2=h1(id+1.3),r3=h1(id+2.7);${CV}c=mixL(lk,ll,ld)*(.85+.4*r2);gl_Position=projectionMatrix*modelViewMatrix*vec4(ce+p,1.);}`, GRADE + CF, { side: T.DoubleSide });
  const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o);
  // one of the park's trees, copied round the village
  const P = []; for (let i = 0; i < n; i++) { const b = i * 16; if (Math.hypot(f[b] - 20, f[b + 2] + 7.5) < 3 && f[b + 1] > 1.6) P.push([f[b] - 20, f[b + 1], f[b + 2] + 7.5, f[b + 3], f[b + 4], f[b + 5], f[b + 6]]); } return P;
}
function trees(P, map, k) {
  const at = []; let tries = 0; seed = 77; while (at.length < 128 * k && tries++ < 4000) { const a = R() * 6.283, d = rr(24, 92), x = MID.x + Math.sin(a) * d, z = MID.z + Math.cos(a) * d; if (x > -18.5 && x < 24.5 && z > -28.5 && z < 13.5) continue; if (Math.abs(d - LANE) < 2.6 || streamD(x, z) < 3 || at.some(t => Math.hypot(t[0] - x, t[1] - z) < 4.2) || SLOTS.some((s, i) => i < 24 && Math.hypot(s.x - x, s.z - z) < 11) || (Math.abs(x + 1.5) < 3.5 && z > 0) || (Math.abs(x + 9) < 4 && z < -25 && z > -40)) continue; at.push([x, z, rr(.75, 1.35), R() * 6.283]); }
  const g = CARD.clone(), n = P.length * at.length, ce = new Float32Array(n * 3), nn = new Float32Array(n * 3), sz = new Float32Array(n), tc = new Float32Array(n * 3); let i = 0;
  for (const [x, z, s, r] of at) { const c = Math.cos(r), q = Math.sin(r), y = -.2; for (const p of P) { ce.set([x + (p[0] * c + p[2] * q) * s, y + p[1] * s, z + (-p[0] * q + p[2] * c) * s], i * 3); nn.set([p[3] * c + p[5] * q, p[4], -p[3] * q + p[5] * c], i * 3); tc.set([x, y + 4.6 * s, z], i * 3); sz[i++] = p[6] * s * 1.05; } }
  g.setAttribute('ce', new T.InstancedBufferAttribute(ce, 3)); g.setAttribute('nn', new T.InstancedBufferAttribute(nn, 3)); g.setAttribute('sz', new T.InstancedBufferAttribute(sz, 1)); g.setAttribute('tc', new T.InstancedBufferAttribute(tc, 3)); g.instanceCount = n;
  const m = sm({ ...LU, ...OU, t: U.t, map: u(map) }, OPEN + `attribute vec3 ce,nn,tc;attribute float sz;uniform float t;varying vec2 v;varying vec3 c;float h1(float n){return fract(sin(n)*43758.5453);}void main(){v=uv;float id=dot(ce,vec3(12.9,78.2,37.7)),r1=h1(id),r2=h1(id+1.3),r3=h1(id+2.7);${CV}vec3 o=normalize(ce-tc+vec3(0.,.3,0.));float in1=smoothstep(.4,1.8,length(ce-tc));c=(amb*(.30+.38*o.y)+sun*(.10+.55*max(0.,dot(o,sunD))))*mix(.45,1.,in1)*(.8+.5*r2);gl_Position=projectionMatrix*modelViewMatrix*vec4(ce+p,1.);}`, GRADE + CF, { side: T.DoubleSide });
  const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o);
  const tr = new T.CylinderGeometry(.055, .17, 4.2, 9, 5); { const p = tr.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j); p.setX(j, p.getX(j) + Math.sin(y * 1.3) * .10); } } const b = new T.InstancedMesh(tr, openMat('#54392b'), at.length); at.forEach((a, j) => b.setMatrixAt(j, mx(a[0], 1.9 * a[2], a[1], 0, a[3], 0, a[2] * 1.15))); b.frustumCulled = false; scene.add(b);
  // rocks along the stream outside the park
  const rk = new T.IcosahedronGeometry(1, 2), p = rk.attributes.position; for (let j = 0; j < p.count; j++) { const v = V().fromBufferAttribute(p, j), q = 1 + .16 * Math.sin(v.x * 3 + 1) * Math.cos(v.y * 4) + .1 * Math.sin(v.z * 5); p.setXYZ(j, v.x * q, v.y * q * .72, v.z * q); } rk.computeVertexNormals();
  const rl = []; STREAM.forEach((q, j) => { if (!j || j > STREAM.length - 2 || (q.x > -17 && q.x < 23 && q.z > -27 && q.z < 12)) return; const a = STREAM[j - 1], c = STREAM[j + 1], l = Math.hypot(c.x - a.x, c.z - a.z); for (const s of [1, -1]) for (let e = 0; e < 2; e++) { const d = s * rr(1.55, 2.3), x = q.x + (c.z - a.z) / l * d + rr(-.4, .4), z = q.z - (c.x - a.x) / l * d; if (cross.some(w => Math.abs(onB(w, x, z)[1]) < 2.1)) continue; rl.push(mx(x, -.05, z, R(), R() * 6, 0, rr(.16, .55))); } }); const ro = new T.InstancedMesh(rk, openMat('#93867f'), rl.length); rl.forEach((q, j) => ro.setMatrixAt(j, q)); ro.frustumCulled = false; scene.add(ro);
}
// plain surfaces out in the open: sky light from above, sun from its side
const openMat = (c, o = {}) => sm({ ...LU, ...OU, c: u(new T.Color(c)) }, 'varying vec3 n,q;void main(){vec4 p=vec4(position,1.);vec3 m=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;m=mat3(instanceMatrix)*m;\n#endif\np=modelMatrix*p;q=p.xyz;n=normalize(mat3(modelMatrix)*m);gl_Position=projectionMatrix*viewMatrix*p;}', NOISE + OPEN + LIGHT + GRADE + 'uniform vec3 c;varying vec3 n,q;void main(){vec3 N=normalize(n);float k=.72+.5*fbm(q.xz*2.3+q.y*1.7);gl_FragColor=vec4(grade(c*k*(amb*(.62+.38*N.y)+sun*max(0.,dot(N,sunD)))),1.);}', { side: T.DoubleSide, ...o });

/* the land outside the park, the lane and the small bridges */
function land(ga) {
  const n = low ? 150 : 220, g = new T.PlaneGeometry(2, 2, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position, far = v => Math.sign(v) * (Math.abs(v) * 62 + Math.pow(Math.abs(v), 5) * 190);
  for (let i = 0; i < p.count; i++) { const x = MID.x + far(p.getX(i)), z = MID.z + far(p.getZ(i)); p.setX(i, x); p.setZ(i, z); const d = streamD(x, z), r = Math.hypot(x - MID.x, z - MID.z), e = Math.min(x + 17, 23 - x, z + 27, 12 - z); p.setY(i, -.035 - (e > 8 ? 1.2 : 0) - .8 * (1 - smoothstep(d, .7, 2.1)) + Math.max(0, r - 70) * .035); } g.computeVertexNormals();
  const m = sm({ ...LU, ...OU, ...SU, a: u(ga) }, 'varying vec3 q,n;void main(){vec4 p=modelMatrix*vec4(position,1.);q=p.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*p;}', NOISE + SKY + OPEN + LIGHT + GRADE + 'uniform vec3 a;varying vec3 q,n;void main(){vec2 p=q.xz;float b=fbm(p*.22),f=ns(p*6.)*.5+ns(p*17.)*.5,s=fbm(p*.09+7.);vec3 c=a*(.62+.55*b+.34*f)*mix(vec3(1.),vec3(.80,1.06,.72),smoothstep(.40,.8,b));c=mix(c,vec3(.10,.065,.04),smoothstep(-.12,-.5,q.y));vec3 L=amb*.92+sun*max(0.,dot(normalize(n),sunD))*mix(.55,1.05,smoothstep(.38,.6,s));vec3 o=grade(c*L);vec2 dd=p-vec2(3.,-7.5);float r=length(dd);o=mix(o,hz,smoothstep(62.,165.,r));gl_FragColor=vec4(o,1.);}');
  const o = new T.Mesh(g, m); o.renderOrder = -2; scene.add(o);
  const ribbon = (pts, w, y, closed) => { const N = pts.length, a = [], v = [], ix = []; for (let i = 0; i < N; i++) { const q = pts[i], b = pts[closed ? (i + N - 1) % N : Math.max(0, i - 1)], c = pts[closed ? (i + 1) % N : Math.min(N - 1, i + 1)], l = Math.hypot(c.x - b.x, c.z - b.z) || 1, nx = (c.z - b.z) / l * w, nz = -(c.x - b.x) / l * w; a.push(q.x + nx, y, q.z + nz, q.x - nx, y, q.z - nz); v.push(0, i * .4, 1, i * .4); if (i || closed) { const k = i * 2, j = closed && !i ? (N - 1) * 2 : k - 2; ix.push(j, j + 1, k, j + 1, k + 1, k); } } const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(a, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(v, 2)); h.setIndex(ix); const e = new T.Mesh(h, lane); e.renderOrder = -1; e.frustumCulled = false; scene.add(e); return e; };
  const lane = sm({ ...LU, ...OU }, 'varying vec2 v;varying vec3 q;void main(){v=uv;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', NOISE + OPEN + LIGHT + GRADE + `varying vec2 v;varying vec3 q;vec2 cell(vec2 p){vec2 g=floor(p),f=fract(p);float a=9.,b=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=vec2(float(i),float(j));vec2 r=o+.2+.6*vec2(h2(g+o),h2(g+o+31.))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b));}
    void main(){vec2 e=cell(q.xz*1.45);float j=smoothstep(.05,.14,e.y-e.x),n=fbm(q.xz*3.),t=h2(floor(q.xz*1.45));vec3 st=mix(vec3(.15,.125,.108),vec3(.27,.23,.20),n)*(.8+.35*t);vec3 c=mix(vec3(.07,.065,.035),st,j);float o=smoothstep(.5,.40,abs(v.x-.5)+(fbm(q.xz*1.7)-.5)*.16);if(o<.02)discard;gl_FragColor=vec4(grade(c*(amb*.95+sun*max(0.,sunD.y)*.95)),o);}`, { transparent: true, side: T.DoubleSide, depthWrite: false });
  const ring = []; for (let i = 0; i < 260; i++) { const a = i / 260 * Math.PI * 2; ring.push({ x: MID.x + Math.sin(a) * LANE, z: MID.z + Math.cos(a) * LANE }); } ribbon(ring, 1.75, .0, true);
  ribbon(curve([[-.95, 10.4], [-1.2, 15], [-.6, MID.z + LANE]], 24), 1.25, .012); ribbon(curve([[-8.6, -25.6], [-9.2, -30], [-8.8, MID.z - Math.sqrt(LANE ** 2 - 11.8 ** 2)]], 20), 1.15, .012); live.ribbon = ribbon;
  const wood = openMat('#8a5d42'), wd = openMat('#6e4632'); for (const b of cross) { const g2 = grp(b.x, 0, b.z, Math.atan2(-b.dz, b.dx)); for (let i = 0; i < 20; i++) add(new T.BoxGeometry(.27, .07, 3.5), i % 3 ? wood : wd, g2, -2.76 + i * .29, .075, 0); for (const s of [1, -1]) { add(new T.BoxGeometry(5.9, .09, .09), wood, g2, 0, .95, s * 1.72); add(new T.BoxGeometry(5.9, .07, .07), wd, g2, 0, .55, s * 1.72); for (let i = 0; i < 4; i++) add(new T.BoxGeometry(.13, 1.1, .13), wd, g2, -2.7 + i * 1.8, .5, s * 1.72); } }
}
const SKY = 'uniform sampler2D pd,pk,pn;uniform vec3 pw,hz;vec3 skyAt(vec3 n){vec2 v=vec2(.5+atan(n.x,-n.z)/6.2831853,.5-asin(clamp(n.y,-1.,1.))/3.14159265);vec3 c=textureLod(pk,v,0.).rgb*pw.x+textureLod(pd,v,0.).rgb*pw.y+textureLod(pn,v,0.).rgb*pw.z;return c*(c*(c*.305306011+.682171111)+.012522878);}\n', SU = { pd: U.pd, pk: U.pk, pn: U.pn, pw: U.pw, hz: U.hz };
function sky() { const o = new T.Mesh(new T.SphereGeometry(330, 48, 32), sm({ ...SU }, 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition*vec3(1.,.0,1.),1.);}', SKY + 'varying vec3 d;void main(){vec3 n=normalize(d);gl_FragColor=vec4(mix(skyAt(n),hz,smoothstep(.015,-.05,n.y)),1.);}', { side: T.BackSide, depthWrite: false })); o.renderOrder = -3; o.frustumCulled = false; scene.add(o); }
function water() {
  const pos = [], uv = [], ix = []; STREAM.forEach((p, i) => { const a = STREAM[Math.max(0, i - 1)], b = STREAM[Math.min(STREAM.length - 1, i + 1)], n = V(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(1.75); pos.push(p.x + n.x, -.17, p.z + n.z, p.x - n.x, -.17, p.z - n.z); uv.push(0, i * .5, 1, i * .5); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: { t: U.t, ...SU, ...OU, ...LU }, vertexShader: 'varying vec2 u;varying vec3 wp;void main(){u=uv;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
    fragmentShader: NOISE + SKY + OPEN + LIGHT + GRADE + `varying vec2 u;varying vec3 wp;uniform float t;void main(){vec2 p=vec2(u.x*3.5,u.y*1.5+t*.55);float a=fbm(p*1.3+fbm(p)*1.2),b=fbm(p*1.3+vec2(.12,.05)+fbm(p+.1)*1.2);
      float fw=1./(1.+length(cameraPosition-wp)*.09);vec3 n=normalize(vec3((a-b)*5.*fw,1.,(a-.5)*1.1*fw)),v=normalize(cameraPosition-wp);float f=pow(1.-max(0.,dot(n,v)),3.);vec3 r=reflect(-v,n);
      r.y=abs(r.y)+.05;vec3 sk=skyAt(normalize(r));vec3 c=mix(vec3(.012,.05,.055),vec3(.03,.115,.115),a)*(amb*1.1+sun*.5);c=grade(c);c=mix(c,sk,clamp(f*.80+.10,0.,.9));
      c+=sun*.35*pow(max(0.,dot(r,normalize(sunD+vec3(0.,.12,0.)))),90.);float e=smoothstep(.34,.5,abs(u.x-.5));c=mix(c,grade(vec3(.62,.68,.72)*(amb+sun*.4)),smoothstep(.62,.8,a+e*.2)*.22);
      gl_FragColor=vec4(c,1.);}` });
  scene.add(new T.Mesh(g, m));
}

/* villas */
const TINT = ['#7f9c7e', '#c9835f', '#6a8cb4', '#d6ac50', '#9f83b8', '#c2738a', '#569690', '#a89c8c']; let HM = null; const homes = [];
function house(s, i) {
  const g = grp(s.x, 0, s.z, s.r), c = new T.Color(TINT[i % TINT.length]);
  const M = sm({ ...LU, ...OU, a: u(HM.a), k: u(HM.k), l: u(HM.l), ms: u(HM.m), ti: u(c) }, 'varying vec2 v;varying vec3 n;void main(){v=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', OPEN + LIGHT + GRADE + 'uniform sampler2D a,k,l,ms;uniform vec3 ti;varying vec2 v;varying vec3 n;void main(){vec3 al=texture2D(a,v).rgb,o=dec(texture2D(k,v).rgb);al=mix(al,al*ti*4.2,step(.5,texture2D(ms,v).r));vec3 N=normalize(n);float sh=smoothstep(.12,.62,o.g);vec3 L=o*amb*1.15+sun*max(0.,dot(N,sunD))*sh+dec(texture2D(l,v).rgb)*lampw*1.5;gl_FragColor=vec4(grade(al*L),1.);}', { side: T.DoubleSide });
  add(HM.H, M, g); add(HM.W, HM.wm, g); add(HM.B, HM.bm, g);
  const cv = cnv(512, 150, () => { }), t = tex(cv), pl = add(new T.PlaneGeometry(1.42, .415), paper(t, 2.2), g, -2.95, 2.95, 3.325); pl.userData.cv = cv; pl.userData.t = t;
  const gl = halo(...(q => [q[0], 2.2, q[1]])(fromS(s, -2.05, 3.5)), 1.5, '#ffb060', .5), q = fromS(s, -2.95, 8.3), e = fromS(s, -2.95, 7.1), l = Math.hypot(s.x - MID.x, s.z - MID.z), a = [MID.x + (s.x - MID.x) / l * LANE, MID.z + (s.z - MID.z) / l * LANE]; gl.userData.lamp = .5; lampHalos.push(gl);
  live.ribbon(curve([e, q, [lerp(q[0], a[0], .55), lerp(q[1], a[1], .55)], a], 14), .8, .006);
  return { s, g, pl, i };
}
export function setVillas(list, mine) { // list: [{id,n}] in order of checking in
  if (!HM) { live.want = [list, mine]; return; } HOMES = [];
  phot.splice(0, phot.length, ...phot.filter(o => { if (!o.userData.k.startsWith('villa:')) return true; o.removeFromParent(); return false; }));
  list.slice(0, SLOTS.length).forEach((v, i) => { const s = SLOTS[i], h = homes[i] ||= house(s, i); HOMES.push(s); if (h.n !== v.n + (v.id === mine)) { h.n = v.n + (v.id === mine); const x = h.pl.userData.cv.getContext('2d'); x.fillStyle = '#2b1a14'; x.fillRect(0, 0, 512, 150); x.strokeStyle = '#c99a5a'; x.lineWidth = 5; x.strokeRect(9, 9, 494, 132); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe2b4'; x.font = '62px ' + HEAD; x.fillText(v.id === mine ? 'My villa' : v.n + '\u2019s villa', 256, 62, 470); x.font = '34px ' + HEAD; x.fillStyle = '#d9a86a'; x.fillText('No. ' + (i + 1), 256, 116); h.pl.userData.t.needsUpdate = true; } const d = fromS(s, -2.95, 4.4); spot('villa:' + v.id, s.x, 2.6, s.z, 12, 5.6, 8, null, s.r); PGO['villa:' + v.id] = { x: d[0], z: d[1], look: [fromS(s, -2.95, 0)[0], fromS(s, -2.95, 0)[1]] }; });
  signs(list.length);
}
const signL = []; function signs(n) { // the next plots wait for friends
  SLOTS.slice(0, 11).forEach((s, i) => { if (i < n) { if (signL[i]) { signL[i].removeFromParent(); signL[i] = null; } return; } if (signL[i]) return; const g = signL[i] = grp(...(q => [q[0], 0, q[1]])(fromS(s, 0, 5)), s.r), w = openMat('#7a5038'); add(new T.BoxGeometry(.1, 1.5, .1), w, g, -.5, .7, 0); add(new T.BoxGeometry(.1, 1.5, .1), w, g, .5, .7, 0); add(new T.BoxGeometry(1.5, .72, .07), w, g, 0, 1.2, 0); const t = tex(cnv(512, 230, x => { x.fillStyle = '#f5e6cc'; x.fillRect(0, 0, 512, 230); x.textAlign = 'center'; x.fillStyle = '#5b3524'; x.font = '64px ' + HEAD; x.fillText('Villa ' + (i + 1), 256, 92); x.font = '46px ' + HEAD; x.fillText('waiting for a friend', 256, 164, 480); })); add(new T.PlaneGeometry(1.36, .61), paper(t, .5), g, 0, 1.2, .04); });
}

const lampHalos = []; const LAMPS = [[-4.3, -6.9, 3.3], [-2.6, -15.6, 3.2], [1.3, -15.4, 3.2], [11.4, -8.7, 3.5], [-10.4, -14, 3.2], [13.2, 2.6, 3.3], [-12.6, -1, 3.2]];
function props() {
  const fm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { t: U.t }, vertexShader: 'varying vec2 u;void main(){u=uv;vec4 c=modelViewMatrix*vec4(0.,position.y,0.,1.);c.x+=position.x;gl_Position=projectionMatrix*c;}',
    fragmentShader: NOISE + `varying vec2 u;uniform float t;void main(){vec2 p=vec2(u.x*2.-1.,u.y);float n=fbm(vec2(p.x*2.2,p.y*2.1-t*1.9)),m=fbm(vec2(p.x*4.6+9.,p.y*3.6-t*3.));p.x+=(n-.5)*.75*p.y;
      float w=.56*pow(1.-p.y,.72)*(1.-pow(1.-p.y,9.));float d=1.-abs(p.x)/max(w*(.65+m*.75),.001);float a=smoothstep(0.,.42,d)*smoothstep(1.,.45,p.y+n*.34);
      vec3 c=mix(vec3(1.5,.2,.02),vec3(2.6,1.05,.14),smoothstep(.1,.6,d));c=mix(c,vec3(3.4,2.5,1.),smoothstep(.45,.95,d)*(1.-p.y));gl_FragColor=vec4(c*a,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const fg = new T.PlaneGeometry(1.75, 1.95, 1, 1); fg.translate(0, .98, 0); const fl = new T.Mesh(fg, fm); fl.position.y = .28; fl.renderOrder = 4; scene.add(fl);
  live.fire = new T.PointLight('#ff8a3a', 24, 14, 2); live.fire.position.set(0, 1.05, 0); scene.add(live.fire);
  { const h = halo(0, .55, 0, 3.4, '#ff7a24', .42); h.userData.lamp = .42; h.userData.min = .25; lampHalos.push(h); }
  for (const [x, z, y] of LAMPS) { const h = halo(x, y + .22, z, 1.9, '#ffb060', .55); h.userData.lamp = .55; lampHalos.push(h); }
  for (const [x, z, y, i] of [[-4.3, -6.9, 3.3, 5], [11.4, -8.7, 3.5, 5], [GZ.x, GZ.z, 2.9, 12], [...fromCC(.7, .1), 3.2, 14]]) { const l = new T.PointLight('#ffb468', i, 8, 2); l.position.set(x, y - .1, z); scene.add(l); (live.pl ||= []).push([l, i]); }
  // chalkboard, drawing screen, music light
  live.ev = tex(cnv(512, 640, () => { })); { const b = grp(-7.4, 0, -3.7, .42); add(new T.PlaneGeometry(2.0, 2.2), paper(live.ev, 1.5), b, 0, 1.76, .012); } live.wall = tex(cnv(640, 400, (x, w, h) => { x.fillStyle = '#fffaf2'; x.fillRect(0, 0, w, h); })); { const c = grp(CC.x, 0, CC.z, CC.r); const m = new T.MeshBasicMaterial({ map: live.wall, toneMapped: false }); m.color.setScalar(.86); add(new T.PlaneGeometry(2.32, 1.48), m, c, 2.2, 2.25, -.598); }
  { const sp = grp(4.9, 0, -.9, -.9); live.led = add(new T.BoxGeometry(.1, .02, .01), glow('#7affc8', 2), sp, .2, .79, .145); live.led.visible = false; }
  live.bottle = grp(.45, .21, 2.35); const gg = std('#2f8f66', .12, { transparent: true, opacity: .82, emissive: '#0f4a30', emissiveIntensity: .25 }); add(new T.LatheGeometry([[0, -.22], [.06, -.22], [.065, -.2], [.065, .03], [.024, .13], [.022, .23], [.028, .235], [.028, .26], [0, .26]].map(q => new T.Vector2(...q)), 22).rotateX(Math.PI / 2), gg, live.bottle);
  const a = V(-7.6, 3.05, -5.4), z = V(-4.3, 2.75, -6.9); add(new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().lerp(z, .5).add(V(0, -.25, 0)), z]), 24, .008, 5), new T.MeshBasicMaterial({ color: '#0c0809' })); live.notes = []; for (let i = 0; i < 6; i++) { const u = (i + .6) / 6.3, q = a.clone().lerp(z, u); q.y -= u * (1 - u) * 1; const n = grp(q.x, q.y, q.z, .42); const cv = cnv(200, 250, () => { }), t = tex(cv), f = add(new T.PlaneGeometry(.42, .53), paper(t, .55), n, 0, -.28, 0);  n.visible = false; live.notes.push({ g: n, cv, t, f }); }
  spot('events', -7.4, 1.7, -3.7, 2.2, 2.7, .5, [-6.5, -1.7], .42); spot('robot', -5.1, .9, -3.5, .9, 1.8, .9); spot('cat', 4.6, 3.05, -4.4, .6, .8, .6); spot('dog', 5.2, .7, 3.1, 1.1, 1.4, 1.1); spot('radio', 4.9, .55, -.9, .9, 1.1, .8, [4.3, .1]); spot('chai', -3.4, .5, -4, 1, 1.1, 1, [-2.6, -3.3]); spot('fire', -6.6, .5, 4.9, 1.2, 1.2, 1, [-5.4, 4.6]); spot('spin', .45, .2, 2.35, 1, .5, 1, [1.15, 3.2]); spot('notes', -5.95, 2.5, -6.15, 3.4, 1.1, .6, [-5.2, -4.7], .42); spot('keys', GZ.x, 1.2, GZ.z - 1, 1.8, 1.4, 1, [GZ.x, GZ.z - .1]);
  { const c = fromCC(1, .4), t = fromCC(1, 3); spot('board', c[0], 2.2, c[1], 4.4, 2.8, 2, t, CC.r); } PSEATS.forEach((q, i) => spot('seat:' + i, q.x, q.y + .1, q.z, 1.1, .7, 1.1)); [['keys', 2.42], ['sit', 1.95], ['view', 1.48], ['events', 1.01]].forEach(([k, y]) => spot('go:' + k, 4.6, y, -4.32, 1.4, .4, .3));
}

/* fireworks, sparks, fireflies */
const N = 1600, fw = { p: new Float32Array(N * 3), c: new Float32Array(N * 3), v: new Float32Array(N * 3), l: new Float32Array(N), i: 0, up: [] }, FC = ['#ffc548', '#ff6a4a', '#ff7ec8', '#6affd0', '#fff1dd', '#a88aff'].map(c => new T.Color(c));
function air() {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(fw.p, 3)); g.setAttribute('color', new T.BufferAttribute(fw.c, 3)); fw.g = g; const o = new T.Points(g, new T.PointsMaterial({ size: .5, vertexColors: true, map: haloT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); o.frustumCulled = false; scene.add(o);
  const n = 130, a = new Float32Array(n * 4), z = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const s = i < 60; a.set([R(), R(), R(), s ? 0 : 1], i * 4); z.set(s ? [0, 0, 0] : [rr(-12, 13), rr(.4, 2.6), rr(-14, 6)], i * 3); } const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(z, 3)); h.setAttribute('a', new T.BufferAttribute(a, 4));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: U.t, s: { value: 1 }, ff: U.lampw }, vertexShader: 'attribute vec4 a;uniform float t,s,ff;varying float k;varying vec3 c;void main(){vec3 p=position;if(a.w<.5){float f=fract(t*(.22+a.y*.25)+a.x);p=vec3(sin(a.z*40.+f*5.)*.5*(f+.25),.6+f*3.2,cos(a.x*40.+f*4.)*.5*(f+.25));k=(1.-f)*.9;c=vec3(2.6,.9,.2);}else{p+=vec3(sin(t*.4+a.x*30.),sin(t*.7+a.y*30.)*.35,cos(t*.35+a.z*30.))*.9;k=.35+.65*pow(max(0.,sin(t*1.3+a.x*20.)),2.);c=vec3(1.6,1.1,.35);}vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=s*(a.w<.5?34.:46.)/-q.z;if(a.w>.5)k*=ff;}', fragmentShader: 'varying float k;varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.)*k;gl_FragColor=vec4(c*a,a);}' }); live.pt = m; const q = new T.Points(h, m); q.frustumCulled = false; scene.add(q);
}
export function firework(x, c, boom) { fw.up.push({ x: x * 24, y: 3, z: -34 - Math.random() * 14, top: 13 + Math.random() * 10, c, boom }); }
function part(x, y, z, vx, vy, vz, c, l) { const i = fw.i = (fw.i + 1) % N; fw.p.set([x, y, z], i * 3); fw.v.set([vx, vy, vz], i * 3); fw.l[i] = l; fw.c.set([c.r * 3, c.g * 3, c.b * 3], i * 3); }
function sparks(dt) {
  for (const r of fw.up) { r.y += dt * 13; part(r.x, r.y, r.z, 0, -1, 0, FC[4], .35); if (r.y > r.top) { r.done = 1; r.boom?.(); const n = low ? 90 : 190, ring = Math.random() < .3; for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.28, q = Math.sqrt(1 - u * u), s = ring ? 6.5 : 3 + Math.random() * 4.5; part(r.x, r.y, r.z, Math.cos(a) * q * s, (ring ? u * .3 : u) * s, Math.sin(a) * q * s, FC[i % 5 ? r.c : 4], 1); } } } fw.up = fw.up.filter(r => !r.done);
  for (let i = 0; i < N; i++) { if (fw.l[i] <= 0) { if (fw.p[i * 3 + 1] > -50) fw.p[i * 3 + 1] = -99; continue; } fw.l[i] -= dt * .5; const d = Math.pow(.42, dt); for (let k = 0; k < 3; k++) { fw.v[i * 3 + k] *= d; fw.p[i * 3 + k] += fw.v[i * 3 + k] * dt; } fw.v[i * 3 + 1] -= 2.1 * dt; const f = fw.l[i] < .4 ? Math.pow(.08, dt) : 1; for (let k = 0; k < 3; k++) fw.c[i * 3 + k] *= f; } fw.g.attributes.position.needsUpdate = fw.g.attributes.color.needsUpdate = true;
}

/* shared things shown in the world */
export function setNotes(a, paper) { live.notes.forEach((n, i) => { const v = a[i]; n.g.visible = !!v; if (!v) return; const x = n.cv.getContext('2d'); x.fillStyle = paper[v.c]; x.fillRect(0, 0, 200, 250); x.fillStyle = '#2b1f3d'; x.font = '26px ' + HEAD; x.fillText(('For ' + (v.to || 'everyone')).slice(0, 16), 14, 40, 172); x.font = '21px ' + HEAD; let l = '', y = 74; for (const w of v.x.replace(/\s+/g, ' ').split(' ')) { if (x.measureText(l + w).width > 170) { x.fillText(l, 14, y, 172); l = ''; y += 25; if (y > 215) break; } l += w + ' '; } if (y <= 215) x.fillText(l, 14, y, 172); x.fillText('from ' + v.f, 14, 238, 172); n.t.needsUpdate = true; }); }
export function setWall(c) { const x = live.wall.image.getContext('2d'); x.fillStyle = '#fffaf2'; x.fillRect(0, 0, 640, 400); x.drawImage(c, 0, 0); live.wall.needsUpdate = true; }
export function setEvents(a) { const x = live.ev.image.getContext('2d'), col = ['#ffb45a', '#ff7ea8', '#6ae0a0', '#c79aff']; x.fillStyle = '#1b2024'; x.fillRect(0, 0, 512, 640); x.globalAlpha = .05; x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) x.fillRect((i * 97) % 512, (i * 211) % 640, 130, 9); x.globalAlpha = 1; x.textAlign = 'center'; x.fillStyle = '#d9b8ff'; x.font = '54px ' + HEAD; x.fillText('UPCOMING EVENTS', 256, 92, 440); x.fillRect(46, 112, 420, 4); x.textAlign = 'left'; a.slice(0, 4).forEach((s, i) => { x.fillStyle = col[i]; x.font = '58px ' + HEAD; if (s) x.fillText('\u2022 ' + s.toUpperCase(), 44, 214 + i * 112, 430); }); live.ev.needsUpdate = true; }
export const setBottle = a => { live.bottle.rotation.y = a; };
export const setRadio = on => { if (live.led) live.led.visible = on; };

/* the real hour: where the sun stands over Pune right now decides the light */
let forced = null; export const force = h => { forced = h; lastSky = 0; }; let lastSky = 0, LJ = null, ENVS = null, HZ = null, pm = null, envT = null; export const clock = { night: 0, day: 0, name: '' };
function sunAt(now) { const d = new Date(now), st = Date.UTC(d.getUTCFullYear(), 0, 0), n = (now - st) / 864e5, B = (n - 81) * 2 * Math.PI / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), h = forced ?? ((d.getUTCHours() + d.getUTCMinutes() / 60 + 5.5) % 24), sol = h - 5.5 + 73.86 / 15 + eot / 60, H = (sol - 12) * Math.PI / 12, la = 18.52 * Math.PI / 180, de = -.4091 * Math.cos(2 * Math.PI * (n + 10) / 365); return [Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H)) * 180 / Math.PI, h]; }
function daylight() {
  const now = Date.now(); if (now - lastSky < 60000 || !LJ) return; lastSky = now; const [e, h] = sunAt(now), day = smoothstep(e, 5, 17), night = 1 - smoothstep(e, -9, -1), dusk = Math.max(0, 1 - day - night), lamps = 1 - smoothstep(e, 2, 10);
  U.w.value.set(dusk, lamps, day, night); U.pw.value.set(dusk, day, night); U.lampw.value = lamps; U.ex.value = 2 ** (day * .4 + dusk * .8 + night * 1.9); U.neon.value = .45 + .55 * lamps;
  const A = U.amb.value.setRGB(0, 0, 0), S = U.sun.value.setRGB(0, 0, 0), ad = (c, v, k) => { c.r += v[0] * k; c.g += v[1] * k; c.b += v[2] * k; }; ad(A, LJ.day, day * 1.35); ad(A, LJ.dusk, dusk * 1.15); ad(A, LJ.night, night * 1.1); ad(S, [1.72, 1.54, 1.22], day); ad(S, [1.15, .60, .32], dusk); ad(S, [.02, .024, .033], night);
  U.hz.value.setRGB(...[0, 1, 2].map(c => HZ[0][c] * dusk + HZ[1][c] * day + HZ[2][c] * night));
  U.sunD.value.set(0, 0, 0).addScaledVector(V(-.35, .78, -.52), day).addScaledVector(V(-.34, .34, -1), dusk).addScaledVector(V(.42, .58, -.68), night).normalize(); sun.position.copy(U.sunD.value).multiplyScalar(40); const m = Math.max(S.r, S.g, S.b, .001); sun.color.setRGB(S.r / m, S.g / m, S.b / m); sun.intensity = m * Math.PI * (dusk > .5 ? .75 : .9); live.pl?.forEach(([l, i]) => { l.intensity = i * lamps; }); lampHalos.forEach(s => { s.material.opacity = Math.max(s.userData.min || 0, s.userData.lamp * lamps); });
  const f = envT.image.data, k = [dusk, day, night * 1.15, lamps]; for (let i = 0; i < f.length; i += 4) for (let c = 0; c < 3; c++) { let v = 0; for (let j = 0; j < 4; j++) if (k[j]) v += (ENVS[j][i + c] / 255) ** 2 * 8 * k[j]; f[i + c] = v; } envT.needsUpdate = true; const o = live.env; live.env = pm.fromEquirectangular(envT); scene.environment = live.env.texture; o?.dispose(); GR.ex.value = U.ex.value;
  clock.night = night; clock.day = day; clock.h = h; clock.name = e > 17 ? 'day' : night > .6 ? 'night' : h < 12 ? 'sunrise' : 'sunset';
}

/* camera */
export const view = { yaw: 0, pitch: .235, dist: 10.6, tgt: V(0, 1.25, 1), sx: 0, sy: 0 }; const cur = { ...view, tgt: view.tgt.clone() };
export const key = { on: 0 }; let keyL;
let lit = true; export const neonOn = v => { lit = v; };
export async function toVilla(say) { inScene = await VI.load(ren, low, say); inside = true; GR.on.value = 0; live.rp.scene = inScene; bloom.threshold = 1; bloom.strength = .28; keyL.removeFromParent(); return inScene; }
export function toPark() { inside = false; GR.on.value = 1; live.rp.scene = scene; bloom.threshold = 1; bloom.strength = .30; scene.add(keyL); return scene; }
export const warm = () => VI.load(ren, low).catch(() => {});
export function snap() { Object.assign(cur, view, { tgt: view.tgt.clone() }); }
const ray = new T.Raycaster(), P2 = new T.Vector2(), flat = new T.Plane(V(0, 1, 0), 0);
export function pick(px, py, w, h) { P2.set(px / w * 2 - 1, 1 - py / h * 2); ray.setFromCamera(P2, cam); const a = ray.intersectObjects(hot(), false)[0], g = ray.ray.intersectPlane(flat, V()); return { k: a?.object.userData.k, g: g && g.distanceTo(cam.position) < 130 ? g : null, sky: !inside && ray.ray.direction.y > .08, x: P2.x }; }
const tmp = V(); export function screen(x, y, z, w, h) { tmp.set(x, y, z).project(cam); return tmp.z > 1 ? null : [(tmp.x + 1) / 2 * w, (1 - tmp.y) / 2 * h, cam.position.distanceTo(V(x, y, z))]; }
export const camYaw = () => cur.yaw, camDist = () => cam.position.distanceTo(cur.tgt);

let W = 0, H = 0, dpr = 1, slow = 0, cnt = 0, level = 0, tries = 2;
function quality() { const z = level > 1 ? 1024 : 2048; if (sun.shadow.mapSize.x > z) { sun.shadow.mapSize.setScalar(z); sun.shadow.map?.dispose(); sun.shadow.map = null; } apply(); }
export const setLevel = n => { level = n; tries = 0; quality(); cnt = -1e9; };
function apply() { dpr = Math.min(devicePixelRatio || 1, [2, 1.5, 1.25, 1][level] * (low && level < 1 ? .75 : 1)); ren.setPixelRatio(dpr); ren.setSize(W, H, false); comp.setPixelRatio(dpr); comp.setSize(W, H); live.pt.uniforms.s.value = H * dpr / 760; }
export function resize(w, h) { W = w; H = h; cam.aspect = w / h; cam.fov = w / h < .8 ? 64 : inside ? 54 : 47; cam.updateProjectionMatrix(); apply(); }
export async function init(canvas, say) {
  const small = Math.min(innerWidth, innerHeight) < 560 || matchMedia('(pointer:coarse)').matches; low = small; tell = say; const z = small ? '-2k.webp' : '-4k.webp';
  ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); ren.toneMapping = T.NoToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; scene = new T.Scene(); cam = new T.PerspectiveCamera(40, 1, .1, 700); say('Opening the park');
  const LT = ['dusk', 'lamps', 'day'], S4 = ['G', 'P1'], sets = ['G', 'P1', 'P2', 'D'];
  const [pk, gl, ho, lut, lj, lf, lm, mk, room, ...rest] = await Promise.all([glb('park.glb'), glb('glow.glb'), glb('house.glb'), txr('lut.png', { flat: 1 }), bytes('light.json').then(b => b.text()).then(JSON.parse), bytes('leaves.bin').then(b => b.arrayBuffer()), txr('leaf.png', { srgb: 1 }), txr('mask.png', { flat: 1 }), txr('room.webp', { srgb: 1 }), ...['dusk', 'day', 'night'].map(k => txr('sky_' + k + z + '?v=2', { flat: 1, rep: 1 })), ...['dusk', 'day', 'night', 'lamps'].map(k => bytes('env_' + k + '.png').then(img)), ...sets.flatMap(k => [txr(k + (S4.includes(k) ? z : '-2k.webp'), { srgb: 1 }), ...LT.map(l => txr(k + '_' + l + z, {}))])]);
  tell = null; say('Lighting the lamps'); U.lut.value = GR.lut.value = lut; GR.on.value = 1; LJ = lj; [U.pk.value, U.pd.value, U.pn.value] = rest; HZ = rest.slice(0, 3).map(x => { const d = pixels(x.image, 64, 64), o = [0, 0, 0]; for (let j = 30; j < 33; j++) for (let i = 0; i < 64; i++) for (let c = 0; c < 3; c++) o[c] += (d[(j * 64 + i) * 4 + c] / 255) ** 2.2 / 192; return o; }); ENVS = rest.slice(3, 7).map(i => pixels(i, 256, 128)); const TX = {}; sets.forEach((k, i) => TX[k] = rest.slice(7 + i * 4, 11 + i * 4));
  envT = new T.DataTexture(new Float32Array(256 * 128 * 4).fill(1), 256, 128, T.RGBAFormat, T.FloatType); envT.mapping = T.EquirectangularReflectionMapping; envT.minFilter = envT.magFilter = T.LinearFilter; envT.flipY = true; pm = new T.PMREMGenerator(ren);
  sky(); const edge = (() => { const d = pixels(TX.G[0].image, 40, 39); let s = [0, 0, 0], n = 0; for (let j = 0; j < 39; j++) for (let i = 0; i < 40; i++) if (i < 2 || j < 2 || i > 37 || j > 36) { for (let c = 0; c < 3; c++) s[c] += (d[(j * 40 + i) * 4 + c] / 255) ** 2.2; n++; } return new T.Color(s[0] / n, s[1] / n, s[2] / n); })(); live.edge = edge; land(edge);
  const MT = {}; for (const k of sets) MT[k] = baked(TX[k][0], TX[k].slice(1), k === 'G' ? { edge: 1 } : 0); const on = { G: 'G', P1: 'P1', S: 'P1', P2: 'P2', T: 'P2', DB: 'D', DOG: 'D', CAT: 'D', BOT: 'D' };
  const own = (o, x, y, zz) => { const g = grp(x, y, zz), h = new T.Group(); g.add(h); o.position.sub(V(x, y, zz)); h.add(o); return h; }; // turn about a point of its own
  for (const [n, o] of Object.entries(pk)) { const k = on[n]; if (!k) continue; o.material = MT[k]; o.frustumCulled = false; const m = o.matrixWorld.clone(); o.removeFromParent(); m.decompose(o.position, o.quaternion, o.scale); if (n === 'DOG') live.dog = own(o, 5.2, .9, 3.1); else if (n === 'CAT') live.cat = own(o, 4.6, 2.64, -4.4); else if (n === 'BOT') live.bot = own(o, -5.1, 0, -3.5); else scene.add(o); if (n === 'G') o.renderOrder = -1; if (n === 'S') { const g = o.geometry, P = g.attributes.position, ix = g.index.array, v = V(), out = []; o.updateMatrix(); const far = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) if (v.fromBufferAttribute(P, i).applyMatrix4(o.matrix).z > 11.9) far[i] = 1; for (let i = 0; i < ix.length; i += 3) if (!far[ix[i]] && !far[ix[i + 1]] && !far[ix[i + 2]]) out.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(out); } }
  live.glow = {}; for (const [n, o] of Object.entries(gl)) { const gk = n.replace(/^e/, ''), k = { E: 3.4, BU: 3.2, BOTE: 2.2, NP: 2.1, NO: 2.1, NV: 2.3, NG: 1.9 }[gk] || 2, m = new T.MeshBasicMaterial({ vertexColors: !!o.geometry.attributes.color, toneMapped: false }); m.color.setScalar(k); o.material = m; live.glow[gk] = [m, k]; o.frustumCulled = false; const w = o.matrixWorld.clone(); o.removeFromParent(); w.decompose(o.position, o.quaternion, o.scale); if (gk === 'BOTE' && live.bot) { o.position.sub(V(-5.1, 0, -3.5)); live.bot.add(o); } else scene.add(o); }
  water(); grass(TX.G, mk, small ? .45 : 1); flora(TX.G, small ? .5 : 1); meadow(edge, small ? .4 : 1); const P = leaves(lf, lm); trees(P, lm, small ? .6 : 1);
  { const geo = o => { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); return g; }; const un = g => { for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; if (a && !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(k, new T.BufferAttribute(f, a.itemSize)); } } return g; }; const q = o => { const m = o.matrixWorld; un(o.geometry); return geo(o); };
    HM = { H: q(ho.H), W: q(ho.W), B: q(ho.B), a: await txr('H-2k.webp', { srgb: 1 }), k: await txr('H_sky.webp'), l: await txr('H_lamps.webp'), m: await txr('H-m.png', { flat: 1 }), bm: new T.MeshBasicMaterial({ toneMapped: false, color: new T.Color(3, 1.75, .75) }), wm: sm({ ...SU, lampw: U.lampw, map: u(room) }, 'varying vec2 v;varying vec3 n,q;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);q=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}', SKY + 'uniform sampler2D map;uniform float lampw;varying vec2 v;varying vec3 n,q;void main(){vec3 e=normalize(cameraPosition-q),N=normalize(n);if(dot(N,e)<0.)N=-N;vec3 c=texture2D(map,v).rgb*mix(vec3(.16),vec3(1.5,1.18,.82),lampw);float f=.12+.88*pow(1.-max(0.,dot(N,e)),4.);vec3 r=reflect(-e,N);r.y=abs(r.y)+.08;gl_FragColor=vec4(mix(c,skyAt(normalize(r)),f*mix(.85,.4,lampw)),1.);}', { side: T.DoubleSide }) }; }
  sun = new T.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 90 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 3; scene.add(sun, sun.target); keyL = new T.PointLight('#ffe6d4', 0, 9, 1.2); scene.add(keyL);
  live.sh = add(new T.PlaneGeometry(24, 24).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .3, toneMapped: false }), scene, 0, .075, 0); live.sh.receiveShadow = true;
  halo(0, -50, 0, 1, '#fff', 0); props(); air(); scene.environmentIntensity = 1;
  comp = new T.EffectComposer(ren, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: small ? 2 : 4 })); comp.addPass(live.rp = new T.RenderPass(scene, cam)); bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .30, .55, 1.0); comp.addPass(bloom); comp.addPass(new T.OutputPass()); setEvents(['', '', '', '']); daylight(); if (live.want) setVillas(...live.want); else signs(0); return scene;
}
export function render(dt, t, calm) {
  U.t.value = calm ? t * .25 : t; const f = 1 - Math.pow(.0025, dt); for (const k of ['yaw', 'pitch', 'dist', 'sx', 'sy']) cur[k] += (view[k] - cur[k]) * f; cur.tgt.lerp(view.tgt, f);
  const c = Math.cos(cur.pitch) * cur.dist; cam.position.set(cur.tgt.x + Math.sin(cur.yaw) * c, Math.max(.5, cur.tgt.y + Math.sin(cur.pitch) * cur.dist), cur.tgt.z + Math.cos(cur.yaw) * c); if (inside) VI.camera(cam.position, cur.tgt); else if (cur.dist < 30) { const q = V(), h = HOMES.filter(s => Math.hypot(s.x - cur.tgt.x, s.z - cur.tgt.z) < 26), bad = p => h.some(s => { const [a, b] = toS(s, p.x, p.z); return a > -7.9 && a < 4.9 && b > -3.9 && b < 3.9 && p.y < 5.8 - Math.max(0, Math.abs(a)) * .55; }); if (h.length) for (let i = 2; i <= 20; i++) { q.copy(cur.tgt).lerp(cam.position, i / 20); if (bad(q)) { cam.position.copy(cur.tgt).lerp(q, (i - 1) / i); break; } } } cam.lookAt(cur.tgt); keyL.intensity += (key.on * 8 - keyL.intensity) * f; keyL.position.copy(cam.position).add(V(-1.2, 1.1, .2)); if (Math.abs(cur.sx) + Math.abs(cur.sy) > .5) cam.setViewOffset(W, H, cur.sx, cur.sy, W, H); else if (cam.view) cam.clearViewOffset();
  daylight(); const fl = calm ? 1 : .88 + .08 * Math.sin(t * 11) + .06 * Math.sin(t * 17.3 + 1); live.fire.intensity = 24 * fl; live.fire.position.x = Math.sin(t * 7) * .05; U.flick.value = .93 + fl * .07; if (live.bot) { live.bot.position.y = .03 + Math.sin(t * 1.8) * .03; live.bot.rotation.y = Math.sin(t * .5) * .3; } if (live.dog) { live.dog.rotation.z = Math.sin(t * .8) * .06; live.dog.rotation.y = Math.sin(t * .37) * .22; } if (live.cat) live.cat.rotation.y = Math.sin(t * .3) * .25;
  for (const k in live.glow) { const [m, v] = live.glow[k]; m.color.setScalar(v * (k === 'BOTE' ? 1 : k === 'E' || k === 'BU' ? .25 + .75 * U.lampw.value : U.neon.value) * (k === 'NP' && !calm && Math.sin(t * 2.1) * Math.sin(t * 5.7) > .93 ? .4 : 1)); } live.notes.forEach((n, i) => { n.g.rotation.z = calm ? 0 : Math.sin(t * 1.4 + i) * .07; });
  sun.target.position.copy(cur.tgt).setY(0); sun.position.copy(U.sunD.value).multiplyScalar(40).add(sun.target.position); live.sh.position.set(cur.tgt.x, .075, cur.tgt.z); live.sh.material.opacity = .42 * U.w.value.z + .18 * U.w.value.x + .1 * U.w.value.w; sparks(dt);
  if (inside) VI.tick(t, H * dpr, lit, 1 - smoothstep(clock.day, .0, .6), clock.night); bloom.enabled = level < 3; comp.render(dt); // the last pass also sets the brightness, so it always runs
  if (dt < .099 && ++cnt > 90) { slow = slow ? slow * .97 + dt * .03 : dt; if (cnt > 260 && document.hasFocus()) { const was = level; if (slow > .036 && level < 3) { level++; } else if (slow < .0185 && level > 0 && cnt > 900 && tries > 0) { level--; tries--; } if (was !== level) { cnt = 0; slow = 0; quality(); } } }
}
