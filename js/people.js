// Characters: a woman and a man sculpted in Blender, each with the same number of looks to choose from.
// The meshes are in people/female.glb and people/male.glb; this file dresses, colours and moves them.
import * as T from '../vendor/three-kit.js';
export const GR = { lut: { value: null }, ex: { value: 1 }, on: { value: 0 } }; // the park's film look; off inside a villa
export const BODY = ['Woman', 'Man'];
export const SKIN = ['#f6cdb0', '#e3ab84', '#c98a5e', '#a56a42', '#7c4a2e', '#55301f'];
export const STYLE = [['Long waves', 'Space buns', 'Top bun', 'Curls', 'Bob', 'Ponytail'], ['Swept', 'Messy', 'Curls', 'Medium waves', 'Short crop', 'Man bun']];
export const HAIR = ['#16100f', '#3a2117', '#74401f', '#c89038', '#a07ad8', '#e0609a', '#2f9f86', '#cfc8d6'];
export const TOP = ['#25242a', '#e9dec9', '#f0cf62', '#ea9db0', '#22808c', '#a08263', '#66805a', '#7a55b4'];
export const OUTFIT = ['Open hoodie', 'Shirt', 'Striped shirt', 'Chunky knit', 'Cardigan', 'T-shirt'];
export const BOTTOM = [['Washed jeans', 'Dark jeans', 'Grey cargos', 'Olive cargos', 'Black trousers', 'Skirt'], ['Washed jeans', 'Dark jeans', 'Grey cargos', 'Olive cargos', 'Black trousers', 'Shorts']];
export const FACE = [['Bare', 'Round glasses', 'Square glasses', 'Freckles', 'Lipstick', 'Lipstick, glasses'], ['Bare', 'Round glasses', 'Square glasses', 'Freckles', 'Beard', 'Beard, glasses']];
export const EXTRA = ['Nothing', 'Hoops', 'Headphones', 'Star clip', 'Cat ears', 'Wings'];
// one entry per choice; an entry made of two lists depends on the body
export const LOOKS = [BODY, SKIN, STYLE, HAIR, TOP, OUTFIT, BOTTOM, FACE, EXTRA];
// whole outfits to start from, four for each body
export const READY = [[['Yellow shirt', [0, 1, 2, 1, 2, 1, 1, 0, 0]], ['Cream knit', [0, 2, 0, 0, 1, 3, 1, 0, 1]], ['Space buns', [0, 0, 1, 0, 1, 3, 0, 1, 0]], ['Curls and teal', [0, 3, 3, 1, 4, 5, 2, 3, 1]]], [['Pink stripes', [1, 1, 1, 1, 3, 2, 0, 0, 0]], ['Black hoodie', [1, 0, 1, 2, 0, 0, 2, 0, 0]], ['Camel cardigan', [1, 0, 0, 0, 5, 4, 4, 2, 0]], ['Overshirt', [1, 1, 3, 1, 5, 1, 3, 4, 0]]]];
export const choices = (i, body) => Array.isArray(LOOKS[i][0]) ? LOOKS[i][body] : LOOKS[i];

/* characters made from the reference pictures: one textured mesh each, on the same skeleton */
export const CAST = [['yellow', 'Yellow shirt', 0]];
const clib = {}, cwait = {};
export function readyCast(i) {
  const k = CAST[i][0], u = e => new URL(`../cast/${k}.${e}?v=3`, import.meta.url);
  return cwait[k] ||= Promise.all([fetch(u('glb')).then(r => { if (!r.ok) throw new Error('cast ' + r.status); return r.arrayBuffer(); }), fetch(u('webp')).then(r => { if (!r.ok) throw new Error('cast ' + r.status); return r.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha: 'none' }))]).then(([b, im]) => {
    const n = new DataView(b).getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))).extras, t = new T.Texture(im); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
    return clib[k] = { J, geo: unpack(b, 28 + n, J.parts.all), t };
  }).catch(e => { cwait[k] = null; throw e; });
}

/* load one body: its bones, and every piece of hair and clothing */
const lib = [null, null], wait = [null, null];
export function ready(g) {
  return wait[g] ||= fetch(new URL(`../people/${g ? 'male' : 'female'}.glb`, import.meta.url)).then(r => { if (!r.ok) throw new Error('people ' + r.status); return r.arrayBuffer(); }).then(b => {
    const n = new DataView(b).getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))).extras, o = 28 + n, parts = {};
    lib[g] = { J, get(k) { const p = J.parts[k]; if (!p) return null; return parts[k] ||= unpack(b, o, p); } }; return lib[g];
  }).catch(e => { wait[g] = null; throw e; });
}
function unpack(b, o, p) {
  const g = new T.BufferGeometry(), q = new Uint16Array(b.slice(o + p.p, o + p.p + p.n * 6)), P = new Float32Array(p.n * 3), t = new Uint16Array(b.slice(o + p.uv, o + p.uv + p.n * 4)), U = new Float32Array(p.n * 2);
  for (let i = 0; i < P.length; i++) P[i] = p.lo[i % 3] + q[i] / 65535 * p.sc[i % 3]; for (let i = 0; i < U.length; i++) U[i] = p.ul[i % 2] + t[i] / 65535 * p.us[i % 2];
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b.slice(o + p.nr, o + p.nr + p.n * 3)), 3, true));
  if (p.c !== undefined) g.setAttribute('color', new T.BufferAttribute(new Uint8Array(b.slice(o + p.c, o + p.c + p.n * 4)), 4, true)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(b.slice(o + p.j, o + p.j + p.n * 4)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(b.slice(o + p.w, o + p.w + p.n * 4)), 4, true));
  g.setIndex(new T.BufferAttribute(p.n < 65536 ? new Uint16Array(b.slice(o + p.ix, o + p.ix + p.i * 2)) : new Uint32Array(b.slice(o + p.ix, o + p.ix + p.i * 4)), 1));
  if (p.m) { g.morphTargetsRelative = true; g.morphAttributes.position = ['blink', 'smile', 'open', 'brow'].map(k => { const d = new Int16Array(b.slice(o + p.m[k], o + p.m[k] + p.n * 6)), f = new Float32Array(d.length); for (let i = 0; i < f.length; i++) f[i] = d[i] / 32767 * .06; return new T.BufferAttribute(f, 3); }); }
  g.computeBoundingSphere(); return g;
}

/* cloth, skin and hair */
let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mats = new Map(), texs = new Map(), GAIN = 1.3; // vertex colours are stored divided by 1.3
function mat(color, rough = .8, k = '', o = {}) {
  const key = color + rough + k; if (mats.has(key)) return mats.get(key);
  const c = new T.Color(color).multiplyScalar(GAIN), skin = k.startsWith('skin'), m = new T.MeshStandardMaterial({ roughness: rough, vertexColors: true, ...o }); m.color.copy(c);
  m.onBeforeCompile = s => { s.uniforms.lut = GR.lut; s.uniforms.ex = GR.ex; s.uniforms.gon = GR.on; s.fragmentShader = `uniform sampler2D lut;uniform float ex,gon;
vec3 grade(vec3 c){c=(log2(max(c*ex,vec3(1e-6)))+10.)/16.5;c=clamp(c,0.,1.)*31.;float b=floor(c.b),f=c.b-b;vec2 p=vec2((c.r+.5)/1024.,(c.g+.5)/32.);vec3 a=texture2D(lut,p+vec2(b/32.,0.)).rgb,d=texture2D(lut,p+vec2(min(b+1.,31.)/32.,0.)).rgb;a=mix(a,d,f);return a*(a*(a*.305306011+.682171111)+.012522878);}
` + s.fragmentShader.replace('#include <opaque_fragment>', `float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=rim*reflectedLight.indirectDiffuse*${skin ? '1.2' : '.9'};${skin ? 'outgoingLight+=diffuseColor.rgb*reflectedLight.indirectDiffuse*vec3(.30,.07,.03);' : ''}if(gon>.5)outgoingLight=grade(outgoingLight);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'p' + skin; mats.set(key, m); return m;
}
function tx(k, w, h, f, rep) { if (texs.has(k)) return texs.get(k); const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(...rep); if (!/bump/.test(k)) t.colorSpace = T.SRGBColorSpace; texs.set(k, t); return t; }
const knit = () => tx('bump-knit', 64, 64, x => { x.fillStyle = '#555'; x.fillRect(0, 0, 64, 64); x.lineCap = 'round'; for (let i = -1; i < 3; i++) for (let j = -1; j < 5; j++) for (const s of [1, -1]) { x.strokeStyle = '#111'; x.lineWidth = 13; x.beginPath(); x.moveTo(16 + i * 32 + s * 12, j * 16); x.lineTo(16 + i * 32 + s * 3, j * 16 + 14); x.stroke(); x.strokeStyle = '#eee'; x.lineWidth = 8; x.stroke(); } }, [3, 3]);
const rib = () => tx('bump-rib', 64, 8, x => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#000'); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 8); }, [11, 1]);
const weave = () => tx('bump-weave', 64, 64, x => { for (let i = 0; i < 4096; i++) { const v = 90 + R() * 130 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i % 64, i / 64 | 0, 1, 1); } }, [2.4, 2.4]);
const stripes = c => tx('stripe' + c, 64, 8, x => { const a = new T.Color(c).lerp(new T.Color('#fff'), .62); x.fillStyle = '#' + a.getHexString(); x.fillRect(0, 0, 64, 8); x.fillStyle = c; x.fillRect(0, 0, 20, 8); x.fillRect(32, 0, 20, 8); }, [4, 1]);
const denim = () => tx('denim', 128, 256, x => { x.fillStyle = '#c9cdd1'; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 9000; i++) { x.globalAlpha = .17; x.fillStyle = i % 2 ? '#fff' : '#5a6470'; x.fillRect(R() * 128, R() * 256, 1, 2 + R() * 4); } }, [1, .5]);
const plaid = () => tx('plaid', 64, 64, x => { x.fillStyle = '#9a7ab8'; x.fillRect(0, 0, 64, 64); x.globalAlpha = .5; x.fillStyle = '#2b1f3d'; x.fillRect(0, 8, 64, 16); x.fillRect(8, 0, 16, 64); x.fillStyle = '#f0e2fa'; x.fillRect(0, 44, 64, 4); x.fillRect(44, 0, 4, 64); }, [1.3, 1.3]);
const streak = () => tx('streak', 128, 32, x => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 128, 32); for (let i = 0; i < 150; i++) { const v = R() < .5 ? 255 : 120 + R() * 60 | 0; x.globalAlpha = .18 + R() * .4; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * 128, 0, .8 + R() * 1.8, 32); } }, [2, 1]);
const strand = () => tx('bump-hair', 64, 16, x => { for (let i = 0; i < 64; i++) { const v = 80 + R() * 160 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 16); } }, [3, 1]);
const eyeT = c => tx('eye' + c, 512, 512, x => {
  const g0 = x.createRadialGradient(256, 256, 120, 256, 256, 256); g0.addColorStop(0, '#fffdfb'); g0.addColorStop(1, '#dccfcd'); x.fillStyle = g0; x.fillRect(0, 0, 512, 512); x.translate(256, 256); x.fillStyle = '#1b0f0c'; x.beginPath(); x.arc(0, 0, 192, 0, 7); x.fill();
  const g = x.createRadialGradient(0, 96, 10, 0, 0, 184); g.addColorStop(0, '#d9974f'); g.addColorStop(.42, c); g.addColorStop(.8, c); g.addColorStop(1, '#1b0f0c'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 180, 0, 7); x.fill();
  x.globalAlpha = .18; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.28; x.strokeStyle = i % 2 ? '#1b0f0c' : '#ffd9a0'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(Math.cos(a) * 92, Math.sin(a) * 92); x.lineTo(Math.cos(a) * 168, Math.sin(a) * 168); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = '#070405'; x.beginPath(); x.arc(0, 0, 108, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(56, -66, 36, 0, 7); x.fill(); x.globalAlpha = .6; x.beginPath(); x.arc(-58, 66, 15, 0, 7); x.fill(); x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0); const sh = x.createLinearGradient(0, 40, 0, 230); sh.addColorStop(0, '#2a1512e0'); sh.addColorStop(.5, '#3a201c66'); sh.addColorStop(1, '#3a201c00'); x.fillStyle = sh; x.fillRect(0, 0, 512, 230);
});
const IR = ['#3a1a0c', '#48240f', '#553012', '#3e4a22'];

/* dressing */
const PAR = { pelvis: null, spine_01: 'pelvis', spine_02: 'spine_01', spine_03: 'spine_02', neck_01: 'spine_03', head: 'neck_01' };
for (const s of 'lr') { Object.assign(PAR, { ['clavicle_' + s]: 'spine_03', ['upperarm_' + s]: 'clavicle_' + s, ['lowerarm_' + s]: 'upperarm_' + s, ['hand_' + s]: 'lowerarm_' + s, ['thigh_' + s]: 'pelvis', ['calf_' + s]: 'thigh_' + s, ['foot_' + s]: 'calf_' + s, ['ball_' + s]: 'foot_' + s }); for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (const i of [1, 2, 3]) PAR[`${f}_0${i}_${s}`] = i > 1 ? `${f}_0${i - 1}_${s}` : 'hand_' + s; }
const V3 = a => new T.Vector3(a[0], a[1], a[2]), DOWN = new T.Vector3(0, -1, 0);
function rig(L) {
  const B = L.J.bones, names = Object.keys(B), bone = {}, H = b => V3(B[b]), list = names.map(n => { const o = new T.Bone(); o.name = n; bone[n] = o; return o; }), top = new T.Group();
  for (const n of names) { const p = bone[PAR[n]]; if (p) { p.add(bone[n]); bone[n].position.copy(H(n)).sub(H(PAR[n])); } else { top.add(bone[n]); bone[n].position.copy(H(n)); } }
  const inv = names.map(n => { const h = H(n); return new T.Matrix4().makeTranslation(-h.x, -h.y, -h.z); }), al = {};
  for (const s of 'lr') for (const [a, b] of [['upperarm_', 'lowerarm_'], ['lowerarm_', 'hand_'], ['thigh_', 'calf_'], ['calf_', 'foot_']]) al[a + s] = new T.Quaternion().setFromUnitVectors(H(b + s).sub(H(a + s)).normalize(), DOWN);
  for (const s of 'lr') { // relaxed fingers: curl towards the thumb side of the palm
    const ax = H('pinky_01_' + s).sub(H('index_01_' + s)).normalize(), th = H('thumb_03_' + s), k = H('middle_01_' + s), tip = H('middle_03_' + s).sub(k), d = sg => tip.clone().applyAxisAngle(ax, sg * .8).add(k).distanceTo(th), sg = d(1) < d(-1) ? 1 : -1;
    ['index', 'middle', 'ring', 'pinky'].forEach((f, i) => { for (const j of [1, 2, 3]) bone[`${f}_0${j}_${s}`].quaternion.setFromAxisAngle(ax, sg * (.16 + i * .05 + j * .05)); });
  }
  return { bone, top, al, sk: new T.Skeleton(list, inv), H };
}
function fill(root, l, L) {
  const [g, skin, style, hair, top, kind, bot, face, extra] = l, { bone, top: rt, al, sk, H } = rig(L), body = new T.Group(); root.add(body); body.add(rt);
  const inf = [0, 0, 0, 0], J = { root, body, bone, al, inf, hipY: H('thigh_l').y, q: {} };
  const put = (k, m, o = {}) => { const geo = L.get(k); if (!geo) return null; if (k.startsWith('bot') && !geo.userData.in) { geo.userData.in = 1; const q = geo.attributes.position, c = H('pelvis'); for (let i = 0; i < q.count; i++) { const t = Math.min(1, Math.max(0, (q.getY(i) - J.hipY + .05) / .07)); if (t) { q.setX(i, q.getX(i) * (1 - .13 * t)); q.setZ(i, c.z + (q.getZ(i) - c.z) * (1 - .13 * t)); } } q.needsUpdate = true; } const s = new T.SkinnedMesh(geo, m); if (geo.morphAttributes.position) s.morphTargetInfluences = inf; s.bind(sk, new T.Matrix4()); s.frustumCulled = false; s.castShadow = o.cast !== false; s.receiveShadow = o.recv !== false; if (o.order) s.renderOrder = o.order; body.add(s); return s; };
  const SK = SKIN[skin], HC = HAIR[hair], C = TOP[top], D = { side: T.DoubleSide }, dark = new T.Color(HC).lerp(new T.Color('#1a0f0c'), hair > 3 ? .55 : .25), lips = face > 3 && !g;
  put('head', mat(SK, .5, 'skin' + (lips ? 'L' : ''), {})); put('arms', mat(SK, .52, 'skin')); if (bot === 5) put('legs', mat(SK, .55, 'skin'));
  if (lips) { const h = body.children.at(-2), m = h.material; if (!m.userData.l) { m.userData.l = 1; const p = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { p(s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float lp=1.-smoothstep(.675,.75,vColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.035,.06),lp*.85);'); }; m.customProgramCacheKey = () => 'plip'; } }
  for (const e of ['eyeL', 'eyeR']) put(e, mat('#ffffff', .12, 'eye' + hair % 4, { map: eyeT(IR[hair % 4]), emissive: '#ffffff', emissiveMap: eyeT(IR[hair % 4]), emissiveIntensity: .10, envMapIntensity: .7 }), { cast: false, recv: false });
  put('teethupper', mat('#ffffff', .25, 'tooth')); put('teethlower', mat('#ffffff', .25, 'tooth')); put('tonguetongue', mat('#c85a5a', .5, 'tongue'));
  put('browA', mat('#' + dark.getHexString(), .8, 'brow')); put('lash', mat('#120c0c', .8, 'lash'), { cast: false });
  put('hair' + (style + g * 6), mat(HC, .36, 'hair', { map: streak(), bumpMap: strand(), bumpScale: 1.2, ...D }));
  const cloth = (c, k = 'cloth', t = weave(), s = .6, o = {}) => mat(c, .92, k, { bumpMap: t, bumpScale: s, ...D, ...o }), T_ = kind === 2 ? cloth('#ffffff', 'str' + C, weave(), .5, { map: stripes(C) }) : kind === 3 ? cloth(C, 'knit', knit(), 5) : cloth(C), cm = new T.Color(C).lerp(new T.Color('#fff4e6'), .5);
  put('top' + kind, T_); if (kind === 0) { put('inner', cloth(top === 1 ? '#8b8a90' : '#f1ece6', 'tee')); put('top0m', mat('#b9b4bd', .35, 'zip', { metalness: .6 })); } else if (kind === 3) put('top3m', cloth(C, 'rib', rib(), 4)); else if (kind === 4) { put('rib', cloth('#ece6de', 'rib', rib(), 3.5)); put('top4m', mat('#5b3320', .4, 'btn')); } else if (kind !== 5) put(`top${kind}m`, mat('#' + cm.getHexString(), .4, 'btn'));
  const jean = c => mat(c, .9, 'jean', { map: denim(), bumpMap: weave(), bumpScale: .6, ...D }); put('bot' + [0, 0, 1, 1, 2, 5][bot], bot === 0 ? jean('#7d828b') : bot === 1 ? jean('#26385f') : bot === 2 ? jean('#6b6d73') : bot === 3 ? cloth('#5f6244') : bot === 4 ? cloth('#26232a') : g ? cloth('#b9a27c') : cloth('#ffffff', 'plaid', weave(), .5, { map: plaid() }));
  put('shoes', mat('#f3eee8', .6, 'shoe'));
  const fr = mat('#1d1719', .3, 'frame'); if (face === 1 || face === 5) put('glassR', fr); if (face === 2) put('glassS', fr); if (face === 3) put('freckles', mat('#' + new T.Color(SK).multiply(new T.Color('#b06a48')).getHexString(), .6, 'frk'), { cast: false });
  if (face > 3 && g) { put('beard', mat('#' + dark.getHexString(), .9, 'bd', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), { cast: false, order: 1 });  }
  if (extra > 0 && extra < 5) put('x' + extra, [null, mat('#f0b94a', .22, 'gold', { metalness: .85 }), mat('#f2eef4', .35, 'phones'), mat('#ffcf45', .3, 'star', { emissive: '#ffb020', emissiveIntensity: .35 }), mat('#f2a3bd', .8, 'ears', D)][extra]);
  const hang = (b, o) => { bone[b].add(o); return o; };
  if (extra === 5) J.wings = ['L', 'R'].map((s, i) => { const geo = L.get('wing' + s), h = H('spine_03'), pv = new T.Group(), px = (i ? -1 : 1) * .035; pv.position.set(px, .05, -.09 - h.z); const m = new T.Mesh(geo, mat('#fbf3ff', .55, 'wing', { ...D, emissive: '#c9b2ff', emissiveIntensity: .12 })); m.position.set(-h.x - px, -h.y - .05, -h.z - pv.position.z); pv.add(m); hang('spine_03', pv); return pv; });
  const cup = J.cup = new T.Group(), c1 = new T.Mesh(new T.CylinderGeometry(.034, .026, .07, 20), new T.MeshStandardMaterial({ color: '#f0e3cf', roughness: .35 })), c2 = new T.Mesh(new T.CylinderGeometry(.031, .031, .004, 20), new T.MeshStandardMaterial({ color: '#a8622f', roughness: .25 })); c2.position.y = .032; cup.add(c1, c2); hang('hand_r', cup); cup.position.copy(H('middle_01_r').lerp(H('thumb_03_r'), .5)).sub(H('hand_r')); cup.visible = false;
  root.userData.J = J;
}
const LUTG = `uniform sampler2D lut;uniform float ex,gon;
vec3 grade(vec3 c){c=(log2(max(c*ex,vec3(1e-6)))+10.)/16.5;c=clamp(c,0.,1.)*31.;float b=floor(c.b),f=c.b-b;vec2 p=vec2((c.r+.5)/1024.,(c.g+.5)/32.);vec3 a=texture2D(lut,p+vec2(b/32.,0.)).rgb,d=texture2D(lut,p+vec2(min(b+1.,31.)/32.,0.)).rgb;a=mix(a,d,f);return a*(a*(a*.305306011+.682171111)+.012522878);}
`;
function fillCast(root, L) {
  const { bone, top: rt, al, sk, H } = rig(L), body = new T.Group(); root.add(body); body.add(rt); const inf = [0, 0, 0, 0], J = { root, body, bone, al, inf, hipY: H('thigh_l').y, q: {} }, fc = { value: new T.Vector3() }, V4 = a => new T.Vector4(...a), [e0, e1] = L.J.eye, mo = L.J.mouth;
  const m = new T.MeshStandardMaterial({ map: L.t, roughness: .72, side: T.DoubleSide }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { lut: GR.lut, ex: GR.ex, gon: GR.on, fc, e0: { value: V4(e0) }, e1: { value: V4(e1) }, mo: { value: new T.Vector3(...mo) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bp;varying float bn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nbp=position;bn=normal.z;');
    // the face is painted, so lids and lips are drawn over it: fc = blink, open mouth
    s.fragmentShader = LUTG + 'varying vec3 bp;varying float bn;uniform vec3 fc,mo;uniform vec4 e0,e1;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
if(bn>.0&&fc.x>.02)for(int i=0;i<2;i++){vec4 e=i==0?e0:e1;vec2 d=(bp.xy-e.xy)/e.zw;float r=length(d);if(r<1.18){vec3 sk=textureLod(map,vMapUv,0.).rgb;vec3 lid=vec3(.82,.47,.32);float ly=mix(1.25,-.55-.25*(1.-d.x*d.x),fc.x),k=smoothstep(ly-.05,ly+.05,d.y)*smoothstep(1.16,.98,r);diffuseColor.rgb=mix(diffuseColor.rgb,lid,k);float ln=smoothstep(.17,.06,abs(d.y-ly))*smoothstep(1.1,.95,r)*smoothstep(.05,.3,fc.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.014,.012),ln);}}
if(bn>.0&&fc.y>.04){vec2 d=(bp.xy-mo.xy+vec2(0.,mo.z*.20*fc.y))/vec2(mo.z*(.66+.06*fc.y),mo.z*(.10+.50*fc.y));d.y-=.42*d.x*d.x-.10;float r=length(d),k=smoothstep(1.08,.98,r)*smoothstep(.08,.3,fc.y);vec3 c=vec3(.17,.020,.024);c=mix(c,vec3(.60,.16,.15),smoothstep(-.18,-.40,d.y));c=mix(c,vec3(.86,.80,.74),smoothstep(.34,.44,d.y)*smoothstep(.35,.6,fc.y));c=mix(c,vec3(.68,.20,.17),smoothstep(.76,.84,r));diffuseColor.rgb=mix(diffuseColor.rgb,c,k);}`)
      .replace('#include <opaque_fragment>', `float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=rim*reflectedLight.indirectDiffuse*.3;if(gon>.5)outgoingLight=grade(outgoingLight);{vec3 al=max(diffuseColor.rgb,vec3(.004));outgoingLight=al*pow(clamp(outgoingLight/al,.02,2.2),vec3(.5))*1.04;}\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'cast'; const s = new T.SkinnedMesh(L.geo, m); s.bind(sk, new T.Matrix4()); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; body.add(s); J.fc = fc.value; J.mat = m; J.cast = 1;
  const cup = J.cup = new T.Group(), c1 = new T.Mesh(new T.CylinderGeometry(.034, .026, .07, 20), new T.MeshStandardMaterial({ color: '#f0e3cf', roughness: .35 })), c2 = new T.Mesh(new T.CylinderGeometry(.031, .031, .004, 20), new T.MeshStandardMaterial({ color: '#a8622f', roughness: .25 })); c2.position.y = .032; cup.add(c1, c2); bone.hand_r.add(cup); cup.position.copy(H('middle_01_r').lerp(H('thumb_03_r'), .5)).sub(H('hand_r')); cup.visible = false; root.userData.J = J;
}
export function makePerson(l) {
  if (l[9] > 0 && CAST[l[9] - 1]) { const root = new T.Group(), i = l[9] - 1, L = clib[CAST[i][0]]; if (L) fillCast(root, L); else readyCast(i).then(L => { if (!root.userData.off) fillCast(root, L); }).catch(e => console.error(e)); return root; }
  const root = new T.Group(), g = l[0] ? 1 : 0; l = l.slice();
  if (lib[g]) fill(root, l, lib[g]); else ready(g).then(L => { if (!root.userData.off) fill(root, l, L); }).catch(e => console.error(e));
  return root;
}

/* movement: limbs are posed as if they hung straight down, then mapped on to the sculpted rest pose */
const E1 = new T.Euler(), E2 = new T.Euler(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion(), Q4 = new T.Quaternion();
export const EMOTES = { wave: ['Wave', 2.8], namaste: ['Namaste', 2.6], clap: ['Clap', 4], cheer: ['Cheer', 3.2], laugh: ['Laugh', 3.6], love: ['Send love', 2.6], dance: ['Dance', 9], bhangra: ['Bhangra', 9], spin: ['Twirl', 2.4], jump: ['Jump', 2.6], think: ['Hmm', 4], facepalm: ['Facepalm', 3], shy: ['Shy', 3.4], cry: ['Cry', 4], sleep: ['Sleepy', 6], dab: ['Dab', 2.2] };
export function pose(root, p, t, dt, seatY = 0) {
  const J = root.userData.J; if (!J) return; const B = J.bone, f = Math.min(1, dt * 11), s = t / 1000, w = p.mv && !p.sit, ph = s * 9.5, sw = Math.sin(ph), off = (root.id * 1.7) % 6, e = p.em, sit = !!p.sit, hy0 = J.hipY;
  let by = 0, bx = .02, bz = 0, hy = 0, hx = Math.sin(s * .9 + off) * .03, hr = Math.sin(s * .55 + off) * .16, hz = Math.sin(s * .43 + off) * .05, smile = .5, open = 0, brow = .15, shut = 0, slow = f;
  // legs: x, y, kneeX, kneeZ; arms: x, z, elbowX, elbowZ
  const L = [[0, .05, 0, 0], [0, -.05, 0, 0]], A = [[.06, .17, -.22, 0], [.06, -.17, -.22, 0]], both = (x, z, ex, ez = 0) => { A[0] = [x, z, ex, ez]; A[1] = [x, -z, ex, -ez]; };
  if (w) { L[0] = [sw * .6, 0, Math.max(0, -Math.cos(ph)) * .95, 0]; L[1] = [-sw * .6, 0, Math.max(0, Math.cos(ph)) * .95, 0]; A[0] = [-sw * .5, .15, -.55, 0]; A[1] = [sw * .5, -.15, -.55, 0]; by = Math.abs(Math.cos(ph)) * .026 - .01; bx = .07; hr = 0; }
  if (p.sit === 'cross') { L[0] = [-1.42, .78, .12, -2.05]; L[1] = [-1.42, -.78, .12, 2.05]; both(-.5, .2, -.66); by = seatY + .11 - hy0; bx = .08; }
  if (p.sit === 'bench') { L[0] = [-1.5, .1, 1.45, 0]; L[1] = [-1.5, -.1, 1.45, 0]; both(-.5, .14, -.6); by = seatY + .11 - hy0; }
  if (p.chai) A[1] = [-.72, -.10, -1.35, 0];
  if (e) {
    smile = 1; open = .5;
    if (e === 'wave') { A[1] = [-.2, -2.2 + Math.sin(s * 11) * .12, -.3, -.3 + Math.sin(s * 11) * .35]; hz = -.1; }
    if (e === 'namaste') { both(-.62, .42, -1.72, -.62); bx = .16 + .12 * Math.sin(Math.min(1, (s * .8) % 2) * 3.14); hx = .22; open = 0; shut = .75; hr = 0; }
    if (e === 'clap') { const c = Math.abs(Math.sin(s * 9)); both(-.95, .14 + c * .22, -.95, -.42 + c * .42); open = .8; }
    if (e === 'cheer') { const c = Math.sin(s * 10); both(-.15, 2.55 + c * .14, -.35); by += sit ? 0 : Math.abs(c) * .07; open = 1; hx = -.18; }
    if (e === 'laugh') { const c = Math.sin(s * 17); both(-.55, .18, -1.45, -.55); bx = .2 + c * .035; hx = -.28 + c * .05; open = 1; shut = .9; brow = .6; }
    if (e === 'love') { both(-.78, .62 + Math.sin(s * 5) * .05, -1.85, -.75); open = .2; hz = Math.sin(s * 4) * .12; }
    if (e === 'dance') { const b = Math.sin(s * 8), c = Math.sin(s * 4); if (!sit) { by = Math.abs(b) * .05 - .03; hy = c * .4; L[0] = [-.15 - b * .16, 0, .3 + b * .25, 0]; L[1] = [-.15 + b * .16, 0, .3 - b * .25, 0]; } bz = c * .13; A[0] = [-.9 + b * .4, .5 + c * .4, -1.3, 0]; A[1] = [-.9 - b * .4, -.5 + c * .4, -1.3, 0]; hx = b * .1; }
    if (e === 'bhangra') { const b = Math.sin(s * 9), c = Math.floor(s * 1.43) % 2 ? 1 : -1, k = Math.abs(b); A[0] = [-.1, 2.35 + b * .22, -.5, .3]; A[1] = [-.1, -2.35 + b * .22, -.5, -.3]; bz = b * .07; if (!sit) { by = k * .12 - .03; L[c > 0 ? 0 : 1] = [-.85 * k, c * .25, 1.05 * k, 0]; } open = .9; }
    if (e === 'spin') { if (!sit) { hy = (s * 7) % (Math.PI * 2); J.q.spin = 1; } both(-.1, 1.35, -.25); by += sit ? 0 : .02; }
    if (e === 'jump' && !sit) { const h = Math.abs(Math.sin(s * 4.6)); by = h * .5; L[0][2] = L[1][2] = (1 - h) * .5; L[0][0] = L[1][0] = -(1 - h) * .28; both(0, 2.5, -.2); open = 1; slow = 1; }
    if (e === 'think') { A[1] = [-.85, -.12, -2.05, .35]; A[0] = [-.55, .1, -1.35, -.75]; hz = .16; hr = .22; hx = -.06; smile = 0; open = 0; brow = .9; }
    if (e === 'facepalm') { A[1] = [-1.2, -.05, -2.1, .62]; hx = .34; hr = .05; bx = .1; smile = .1; open = 0; shut = 1; }
    if (e === 'shy') { both(-.95, .3, -2.15, -.55); hx = .2; hz = Math.sin(s * 2.4) * .14; hy = Math.sin(s * 2.4) * .18; open = 0; shut = .45; }
    if (e === 'cry') { const c = Math.sin(s * 14); both(-1.05, .28, -2.15, -.45 + c * .06); hx = .24 + c * .02; bx = .12 + c * .012; smile = 0; open = .45; shut = .85; brow = 1; }
    if (e === 'sleep') { A[1] = [-.95, -.42, -2.0, .55]; A[0] = [-.85, .42, -2.0, -.75]; hz = .38; hx = .08 + Math.sin(s * 1.5) * .03; smile = .15; open = .12 + .1 * Math.sin(s * 1.5); shut = 1; }
    if (e === 'dab') { A[0] = [-1.0, 1.0, -2.15, -.5]; A[1] = [-.15, -2.0, 0, 0]; hx = .42; hr = .55; bz = -.12; open = 0; }
  }
  if (p.talk) open = Math.max(open, .25 + .5 * Math.abs(Math.sin(s * 11) * Math.sin(s * 6.3))); if (p.face) { smile = .6; }
  const S = J.q, to = (k, v, r = f) => S[k] = S[k] === undefined ? v : S[k] + (v - S[k]) * r;
  B.pelvis.position.y = (J.py ??= B.pelvis.position.y) + to('by', by, slow); if (e === 'spin') S.hy = hy; else { if (S.spin) { S.hy = 0; S.spin = 0; } to('hy', hy); } B.pelvis.rotation.y = S.hy;
  to('bx', bx + Math.sin(s * 1.6 + off) * .012); to('bz', bz); for (const k of ['spine_01', 'spine_02', 'spine_03']) B[k].rotation.set(S.bx / 3, 0, S.bz / 3);
  to('hx', hx - bx * .6); to('hr', hr, f * .5); to('hz', hz); B.neck_01.rotation.set(S.hx * .4, S.hr * .4, S.hz * .4); B.head.rotation.set(S.hx * .6, S.hr * .6, S.hz * .6);
  'lr'.split('').forEach((sd, i) => {
    const a = A[i].map((v, j) => to('a' + i + j, v)), l = L[i].map((v, j) => to('l' + i + j, v));
    Q1.setFromEuler(E1.set(a[0], 0, a[1])); Q3.copy(Q1).multiply(J.al['upperarm_' + sd]); B['upperarm_' + sd].quaternion.copy(Q3); Q2.copy(Q1).multiply(Q4.setFromEuler(E2.set(a[2], 0, a[3], 'XZY'))).multiply(J.al['lowerarm_' + sd]); B['lowerarm_' + sd].quaternion.copy(Q3.invert()).multiply(Q2);
    Q1.setFromEuler(E1.set(l[0], l[1], sit ? 0 : (i ? -1 : 1) * .055, 'YXZ')); Q3.copy(Q1).multiply(J.al['thigh_' + sd]); B['thigh_' + sd].quaternion.copy(Q3); Q2.copy(Q1).multiply(Q4.setFromEuler(E2.set(l[2], 0, l[3]))).multiply(J.al['calf_' + sd]); B['calf_' + sd].quaternion.copy(Q3.invert()).multiply(Q2);
    { const k = to('ft' + i, p.sit === 'cross' ? 1 : 0); if (B['foot_' + sd]) { const sx = Math.sign(B['thigh_' + sd].position.x) || 1; Q4.setFromEuler(E2.set(.1, sx * .55, -sx * 1.45, 'YXZ')); E2.order = 'XYZ'; B['foot_' + sd].quaternion.set(0, 0, 0, 1).slerp(Q2.invert().multiply(Q4), k); } }
  });
  E1.order = 'XYZ';
  const bl = (s * .29 + off) % 1 < .035 ? 1 : shut; J.inf[0] += (bl * 1.28 - J.inf[0]) * Math.min(1, dt * 26); J.inf[1] = to('sm', smile, f * .7); J.inf[2] = to('op', open, Math.min(1, dt * 18)); J.inf[3] = to('br', brow, f * .7);
  if (J.fc) { J.fc.x = Math.min(1, J.inf[0]); { const o = Math.min(1, Math.max(0, (J.inf[2] - .3) / .5)); J.fc.y = o * o * (3 - 2 * o); } }
  J.cup.visible = !!p.chai && !e; if (J.cup.visible) { B.hand_r.updateWorldMatrix(true, false); B.hand_r.getWorldQuaternion(Q1).invert(); J.cup.quaternion.copy(Q1); } if (J.wings) J.wings.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * (.10 + Math.sin(s * 2.4) * .24); });
}
