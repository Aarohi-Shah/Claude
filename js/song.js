// Songs: one friend's device plays a file, and sends it to everyone in the hangout as small sound packets, like a tiny radio.
// Nothing is stored. Packets are Opus, about 64 kbit/s, 20 ms each, grouped so that a few messages a second are enough.
const LEAD = 3, WAIT = 2.4, FR = .02, MAX = 3800;
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const canSend = () => typeof AudioEncoder !== 'undefined', canHear = () => typeof AudioDecoder !== 'undefined';
export function radio({ context, output, emit, onEnd, onTrouble }) {
  let dj = null, ear = null;
  const api = {
    get mine() { return !!dj; }, get id() { return dj?.id || ear?.id || 0; }, get at() { const a = context(); return dj && a ? Math.max(0, a.currentTime - dj.t0) : 0; }, get length() { return dj?.buf.duration || 0; },
    async play(file, id) {
      const raw = await file.arrayBuffer(), buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(raw); if (buf.duration > 900) throw new Error('long'); api.stop();
      const a = context(), src = a.createBufferSource(); src.buffer = buf; src.connect(output()); const d = dj = { id, buf, src, t0: a.currentTime + WAIT, next: 0, out: [], size: 0, first: 0, n: 0 }; src.start(d.t0); src.onended = () => { if (dj === d) { api.stop(); onEnd?.(); } };
      const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
      d.enc = new AudioEncoder({ error: () => { if (dj === d) { api.stop(); onTrouble?.(); } }, output: c => { const u = new Uint8Array(c.byteLength); c.copyTo(u); if ((d.size + u.length + 2) * 4 / 3 > MAX) flush(d); if (!d.out.length) d.first = d.n; d.out.push(u); d.size += u.length + 2; d.n++; } });
      d.enc.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 64000 });
      const flush = q => { if (!q.out.length) return; const u = new Uint8Array(q.size); let o = 0; for (const p of q.out) { u[o++] = p.length >> 8; u[o++] = p.length & 255; u.set(p, o); o += p.length; } emit({ s: q.id, q: q.first, a: +(a.currentTime - q.t0).toFixed(3), d: b64(u) }); q.out = []; q.size = 0; }; d.flush = () => flush(d);
      const pump = () => { if (dj !== d) return; const want = Math.min(buf.length, Math.ceil((a.currentTime - d.t0 + LEAD) * 48000)), step = 4800; while (d.next + step <= want || (want === buf.length && d.next < want)) { const n = Math.min(step, buf.length - d.next), f = new Float32Array(n * 2); f.set(L.subarray(d.next, d.next + n)); f.set(R.subarray(d.next, d.next + n), n); const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(d.next / 48000 * 1e6), data: f }); d.enc.encode(ad); ad.close(); d.next += n; } };
      pump(); d.iv = setInterval(pump, 200);
    },
    stop() { if (dj) { const d = dj; dj = null; clearInterval(d.iv); try { d.src.onended = null; d.src.stop(); } catch { } try { d.enc.close(); } catch { } } if (ear) { const e = ear; ear = null; try { e.dec.close(); } catch { } e.live.forEach(s => { try { s.stop(); } catch { } }); } },
    hear(m) { // a packet from someone else
      const a = context(); if (!a || a.state !== 'running' || !canHear() || !m || typeof m.d !== 'string' || m.d.length > 4200 || !Number.isFinite(m.s) || !Number.isInteger(m.q) || m.q < 0 || !Number.isFinite(m.a)) return;
      if (dj) { if (m.s <= dj.id) return; api.stop(); onEnd?.(true); }
      if (!ear || ear.id !== m.s) { if (ear && m.s < ear.id) return; api.stop(); const e = ear = { id: m.s, base: null, live: new Set(), q: [], last: -1 }; e.dec = new AudioDecoder({ error: () => { if (ear === e) { ear = null; onTrouble?.(); } }, output: d => { const n = d.numberOfFrames, b = a.createBuffer(2, n, d.sampleRate); for (let c = 0; c < 2; c++) d.copyTo(b.getChannelData(c), { planeIndex: Math.min(c, d.numberOfChannels - 1), format: 'f32-planar' }); const t = e.base + d.timestamp / 1e6; d.close(); if (ear !== e || t < a.currentTime) return; const s = a.createBufferSource(); s.buffer = b; s.connect(output()); s.start(t); e.live.add(s); s.onended = () => e.live.delete(s); } }); e.dec.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2 }); }
      const e = ear, base = a.currentTime - m.a + .06; if (e.base === null || Math.abs(base - e.base) > .6) e.base = base; if (m.q <= e.last) return; e.last = m.q; e.heard = Date.now();
      let u; try { u = un64(m.d); } catch { return; } for (let o = 0, i = 0; o + 2 <= u.length; i++) { const n = u[o] << 8 | u[o + 1]; o += 2; if (!n || o + n > u.length) break; try { e.dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round((m.q + i) * FR * 1e6), duration: 20000, data: u.subarray(o, o + n) })); } catch { return; } o += n; }
    },
    get quiet() { return ear && Date.now() - ear.heard > 6000; }
  };
  return api;
}
