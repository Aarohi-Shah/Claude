// The villa: a Blender room with its light baked in. Same small interface as the park, so people can walk, sit and tap in it.
import * as T from '../vendor/three-kit.js';
const { clamp } = T.MathUtils, V = (x, y, z) => new T.Vector3(x, y, z);
export const SEATS = [
  { x: .42, z: -.35, y: .43, yaw: 1.57, kind: 'bench' }, { x: .42, z: -1.1, y: .43, yaw: 1.57, kind: 'bench' },
  { x: -2.35, z: 2.42, y: .47, yaw: 3.14, kind: 'bench' }, { x: -1.75, z: 2.42, y: .47, yaw: 3.14, kind: 'bench' }, { x: -1.15, z: 2.42, y: .47, yaw: 3.14, kind: 'bench' },
  { x: -2.7, z: -1.28, y: .49, yaw: .62, kind: 'bench' }, { x: -3.3, z: 1.35, y: .43, yaw: 1.15, kind: 'bench' }, { x: 1.78, z: 1.3, y: .5, yaw: 2.3, kind: 'cross' }, { x: -.3, z: -1.45, y: .59, yaw: 3.14, kind: 'bench' }];
const C = [[1.75, 1.35, .62], [-1.72, -.72, .52], [-2.75, -1.35, .52], [-3.35, 1.35, .46], [-2.05, -2.15, .42], [1.08, -2.72, .36], [3.72, -2.72, .4], [-3.75, -2.55, .4], [-3.72, 2.72, .45], [1.25, 2.25, .4], [-.3, -1.45, .3], [3.95, -2.03, .4]];
const B = [[-.12, -1.95, .92, .35], [-3.05, 2.0, -.45, 3.2], [-2.35, 1.2, -1.05, 1.9], [3.5, -1.65, 4.2, .55], [-4.2, -1.7, -3.55, -.55], [-1.05, -2.85, .35, -1.92], [.55, 2.6, 1.95, 3.2]];
export const height = () => 0;
const blocked = (x, z, m = .2) => Math.abs(x) > 4.2 - m || z > 3.2 - m || z < -2.7 || C.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + m * .3) || B.some(b => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m);
export function fix(p) {
  p.x = clamp(p.x, -3.98, 3.98); p.z = clamp(p.z, -2.68, 2.98);
  for (let k = 0; k < 3; k++) {
    for (const [x, z, r0] of C) { const r = r0 + .08, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || .01; if (d < r) { p.x = x + dx / d * r; p.z = z + dz / d * r; } }
    for (const [a, b, c, d] of B) { const m = .22, q = [p.x - a + m, c + m - p.x, p.z - b + m, d + m - p.z], i = q.indexOf(Math.min(...q)); if (q[i] > 0) { if (i === 0 && a > -4) p.x = a - m; else if (i === 1) p.x = c + m; else if (i === 2) p.z = b - m; else p.z = d + m; } }
    p.x = clamp(p.x, -3.98, 3.98); p.z = clamp(p.z, -2.68, 2.98);
  }
  return p;
}
export function route(a, b) { // a short grid search round the furniture
  const S = .2, W = 41, H = 30, X0 = -4, Z0 = -2.7, id = (x, z) => clamp(Math.round((x - X0) / S), 0, W - 1) + W * clamp(Math.round((z - Z0) / S), 0, H - 1), px = i => X0 + i % W * S, pz = i => Z0 + (i / W | 0) * S;
  const s = id(a.x, a.z), g = id(b.x, b.z), from = new Int32Array(W * H).fill(-1), cost = new Float32Array(W * H).fill(1e9), open = [s]; cost[s] = 0; from[s] = s;
  while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (cost[open[i]] + Math.hypot(px(open[i]) - b.x, pz(open[i]) - b.z) / S < cost[open[k]] + Math.hypot(px(open[k]) - b.x, pz(open[k]) - b.z) / S) k = i; const c = open.splice(k, 1)[0]; if (c === g) break; const cx = c % W, cz = c / W | 0; for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) { const nx = cx + dx, nz = cz + dz; if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = nz * W + nx, w = cost[c] + Math.hypot(dx, dz) + (blocked(px(n), pz(n), .14) ? 60 : 0); if (w < cost[n]) { cost[n] = w; from[n] = c; open.push(n); } } }
  if (from[g] < 0) return [b]; const p = []; for (let c = g; c !== s; c = from[c]) p.unshift({ x: px(c), z: pz(c) }); p.pop(); p.push(b);
  const free = (u, v) => { const n = Math.ceil(Math.hypot(u.x - v.x, u.z - v.z) / .08); for (let i = 1; i < n; i++) if (blocked(u.x + (v.x - u.x) * i / n, u.z + (v.z - u.z) * i / n, .12)) return false; return true; };
  const out = []; let u = a, i = 0; while (i < p.length) { let j = p.length - 1; while (j > i && !free(u, p[j])) j--; out.push(p[j]); u = p[j]; i = j + 1; } return out;
}
export const GO = { door: { x: 3, z: 2.75, look: [3, 3.3] }, board: { x: -.35, z: -1.75, look: [-.35, -2.6] }, radio: { x: 3.35, z: -2.0, look: [4, -2.03] }, notes: { x: -3.3, z: -.35, look: [-4, -1.1] }, clock: { x: 2.7, z: -2.5, look: [2.72, -3.2] } };
export const hot = [];
let scene, neon, tv, dust, ready, fills = [];
// after dark the daylight in the baked room fades, and the bulb and the neon take over
const N = { dim: { value: 0 }, nl: { value: 1 } };
function roomMat(map) { const m = new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.dim = N.dim; s.uniforms.nl = N.nl; s.vertexShader = 'varying vec3 wq;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wq=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = 'varying vec3 wq;uniform float dim,nl;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float lu=dot(outgoingLight,vec3(.3,.55,.15));vec3 b=wq-vec3(-1.5,2.1,1.6),n=wq-vec3(1.95,.95,-2.95);vec3 k=vec3(.13,.13,.20)+vec3(1.35,.88,.46)/(1.+dot(b,b)*.30)+nl*vec3(1.05,.20,.10)/(1.+dot(n,n)*1.1);outgoingLight=mix(outgoingLight,outgoingLight/(1.+lu*1.5)*k*1.25,dim);\n#include <opaque_fragment>`); }; return m; }
export function load(k, small, say) { return ready ||= build(k, small, say).catch(e => { ready = null; throw e; }); }
async function bytes(u, tick) { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); const n = +r.headers.get('content-length') || 0, rd = r.body.getReader(), a = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; a.push(value); got += value.length; tick(value.length); } return new Blob(a); }
async function build(ren, small, say) {
  let got = 0; const tick = n => { got += n; say?.((got / 1048576).toFixed(1) + ' MB'); }, base = new URL('../villa/', import.meta.url), sz = small ? '2k' : '4k';
  const names = ['A', 'FL', 'B1', 'B2'], bl = await Promise.all([bytes(new URL('villa.glb', base), tick), bytes(new URL('tv.webp', base), tick), bytes(new URL('pano.png', base), tick), ...names.map(n => bytes(new URL(n + '-' + sz + '.webp', base), tick))]);
  const img = b => createImageBitmap(b, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), tx = async b => { const t = new T.Texture(await img(b)); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const glb = async b => new Promise(async (r, x) => new T.GLTFLoader().parse(await b.arrayBuffer(), '', r, x)), g = await glb(bl[0]), ga = await glb(await bytes(new URL('shell.glb', base), tick)), tex = await Promise.all([bl[1], ...bl.slice(3)].map(tx));
  scene = new T.Scene(); scene.background = new T.Color(1.25, 1.17, 1.02);
  g.scene.traverse(o => { if (o.name === 'A') o.name = 'skip'; }); g.scene.add(ga.scene);
  g.scene.traverse(o => { if (!o.isMesh) return; const n = (o.name + ' ' + o.parent?.name).split(/[ _]/)[0], i = names.indexOf(n); if (i < 0 && n !== 'T') { o.visible = false; return; } o.material = n === 'T' ? tv = new T.MeshBasicMaterial({ map: tex[0], toneMapped: false }) : roomMat(tex[1 + i]); if (n === 'T') tv.color.setScalar(1.06); o.frustumCulled = false; });
  scene.add(g.scene);
  // neon and bulb: the only things that glow by themselves
  neon = new T.MeshBasicMaterial({ color: new T.Color(3.2, .62, .3), toneMapped: false });
  const add = (a, b) => { const A = V(...a), Q = V(...b), m = new T.Mesh(new T.CapsuleGeometry(.0088, A.distanceTo(Q), 4, 10), neon); m.position.copy(A).lerp(Q, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), Q.sub(A).normalize()); scene.add(m); };
  const F = { Y: [[[0, 1], [.3, .52]], [[.6, 1], [.3, .52]], [[.3, .52], [.3, 0]]], O: 1, U: 1, F: [[[.55, 1], [0, 1]], [[0, 1], [0, 0]], [[0, .52], [.45, .52]]], E: [[[.55, 1], [0, 1]], [[0, 1], [0, 0]], [[0, 0], [.55, 0]], [[0, .52], [.45, .52]]], L: [[[0, 1], [0, 0]], [[0, 0], [.5, 0]]], I: [[[.15, 1], [.15, 0]]], T: [[[0, 1], [.6, 1]], [[.3, 1], [.3, 0]]] };
  [['YOU', 1.62], ['FEEL', 1.55], ['IT', 1.83]].forEach(([w, x0], r) => { let x = x0; for (const c of w) { const P = ([a, b]) => [x + a * .165, 1.12 - r * .25 + b * .17, -3.15]; if (F[c] === 1) { const pts = []; for (let i = 0; i <= 24; i++) { const u = c === 'O' ? i / 24 * 6.2832 : 3.1416 + i / 24 * 3.1416; pts.push(c === 'O' ? [.31 + .29 * Math.cos(u), .5 + .5 * Math.sin(u)] : [.3 + .3 * Math.cos(u), .3 + .3 * Math.sin(u)]); } if (c === 'U') { pts.unshift([0, 1]); pts.push([.6, 1]); } scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...P(p))), false, 'centripetal'), 70, .0088, 10), neon)); } else for (const [a, b] of F[c]) add(P(a), P(b)); x += c === 'I' ? .075 : .142; } });
  const bulb = new T.Mesh(new T.SphereGeometry(.055, 20, 14), new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.9, 1.25), toneMapped: false })); bulb.position.set(-1.5, 2.33, 1.6); scene.add(bulb);
  // the same room, seen from the middle, lights the people
  const pi = await img(bl[2]), pc = document.createElement('canvas'); pc.width = pi.width; pc.height = pi.height; const px = pc.getContext('2d', { willReadFrequently: true }); px.drawImage(pi, 0, 0); const d = px.getImageData(0, 0, pc.width, pc.height).data, f = new Float32Array(d.length); for (let i = 0; i < d.length; i += 4) { const y = pc.height - 1 - (i / 4 / pc.width | 0), j = (y * pc.width + (i / 4) % pc.width) * 4; for (let c = 0; c < 3; c++) f[j + c] = (d[i + c] / 255) ** 2 * 8; f[j + 3] = 1; }
  const pt = new T.DataTexture(f, pc.width, pc.height, T.RGBAFormat, T.FloatType); pt.mapping = T.EquirectangularReflectionMapping; pt.minFilter = pt.magFilter = T.LinearFilter; pt.needsUpdate = true; const pm = new T.PMREMGenerator(ren); scene.environment = pm.fromEquirectangular(pt).texture; scene.environmentIntensity = .72; pt.dispose(); pm.dispose();
  const sun = new T.DirectionalLight('#ffd9b0', 1.6); sun.position.set(-2.6, 4.3, -5); scene.add(sun); const fl = new T.DirectionalLight('#ffeedd', .5); fl.position.set(2, 3, 5); scene.add(fl); const bl2 = new T.PointLight('#ffb870', 0, 9, 1.6); bl2.position.set(-1.5, 2.1, 1.6); scene.add(bl2); fills = [sun, fl, bl2];
  // dust drifting in the window light
  const n = 160, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([-1.6 + Math.random() * 3.4, .1 + Math.random() * 2.7, -2.5 + Math.random() * 3.4], i * 3); const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(p, 3)); dust = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, s: { value: 1 } }, vertexShader: 'uniform float t,s;varying float k;void main(){vec3 p=position;float h=fract(sin(dot(position.xy,vec2(12.9,78.2)))*43758.5);p+=vec3(sin(t*.13+h*40.),sin(t*.1+h*70.),cos(t*.11+h*55.))*.22;k=.25+.75*pow(max(0.,sin(t*.5+h*60.)),2.);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=s*(2.+h*3.5)*2.4/-q.z;}', fragmentShader: 'varying float k;void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(vec3(1.,.86,.62)*a*k*.42,a);}' }); const pts = new T.Points(dg, dust); pts.frustumCulled = false; scene.add(pts);
  const spot = (k, x, y, z, w, h, e) => { const o = new T.Mesh(new T.BoxGeometry(w, h, e), new T.MeshBasicMaterial({ visible: false })); o.position.set(x, y, z); o.userData.k = k; scene.add(o); o.updateMatrixWorld(); hot.push(o); };
  spot('door', 3, 1.1, 3.17, 1.1, 2.3, .16); spot('board', -.35, 1, -2.35, 1.2, .5, .8); spot('radio', 4.02, .2, -2.03, .25, .45, .65); spot('notes', -3.92, 1, -1.12, .5, 2, .95); spot('neon', 1.85, .95, -3.15, .75, .85, .12); spot('clock', 2.72, 1.02, -3.15, .4, .4, .12); SEATS.forEach((s, i) => spot('seat:' + i, s.x, s.y, s.z, .7, .5, .7));
  return scene;
}
export function tick(t, h, lit, dim = 0, night = 0) { if (!dust) return; N.dim.value = dim; N.nl.value = lit ? 1 : .05; fills[0].intensity = 1.6 * (1 - dim); fills[1].intensity = .5 - .35 * dim; fills[2].intensity = 9 * dim; scene.environmentIntensity = .72 - .50 * dim; scene.background.setRGB(1.25, 1.17, 1.02).lerp(new T.Color(.42, .19, .30), dim).lerp(new T.Color(.012, .018, .055), night); dust.uniforms.t.value = t; dust.uniforms.s.value = h / 760; const f = lit ? (Math.sin(t * 1.7) * Math.sin(t * 7.3) > .94 ? .72 : 1) : .12; neon.color.setRGB(3.2 * f, .62 * f, .3 * f); }
const TALL = [[-4.2, -1.65, -3.6, -.6, 2.35], [-3.2, 2.1, -.4, 3.2, .95], [-3.15, -1.8, -2.3, -1, 1.15], [3.6, -1.35, 4.2, .4, 1.35], [-1, -2.8, .3, -1.95, 1.1], [1.2, .8, 2.3, 1.9, .8], [3.4, -3.2, 4.2, -2.35, 1.35], [-4.2, -3.1, -3.4, -2.2, 1.35]];
export function camera(p, tgt) { // stay inside the walls and under the slope
  p.x = clamp(p.x, -4.02, 4.02); p.z = clamp(p.z, -2.75, 3.02); p.y = clamp(p.y, .35, 3.3); const top = p.z < -1.35 ? 1.35 + (p.z + 3.2) * 1.19 : 3.4; p.y = Math.min(p.y, top - .16);
  const L = p.distanceTo(tgt), hit = q => TALL.some(b => q.x > b[0] - .2 && q.x < b[2] + .2 && q.z > b[1] - .2 && q.z < b[3] + .2 && q.y < b[4] + .15), q = V(0, 0, 0); // never look through a cupboard
  for (let d = .5; d <= L; d += .1) { q.copy(tgt).lerp(p, d / L); if (hit(q)) { p.copy(tgt).lerp(p, Math.max(.45, d - .15) / L); break; } }
}
