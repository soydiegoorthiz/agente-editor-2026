/* Reel píxel: lee guion.json y lo pinta. Todo depende solo de t (segundos). La explicación de cada pieza está en reel/guion.md */
(function () {
  'use strict'
  const P = window.PX, { W, H, cl, mez, fase, sal, az, ruido, lienzo } = P
  const { CO, TI, suave, atras, lat, FF, mide, pal, linea, bloques, etiqueta, carta, cubre, corchetes, ola } = window.B
  const EX = window.EX, IMG = EX.IMG, carga = (n, u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[n] = i; ok() }; i.onerror = () => no(new Error('No encuentro la imagen ' + u)); i.src = u })
  const deg = c => !c || c === 'coral' || c === 'acento' ? CO : c === 'tinta' ? TI : c === 'blanco' ? '#FFFFFF' : Array.isArray(c) ? c : P.degradado(c)
  let G = null, PLATO = { recorte: false, limpio: false, color: '#EEEAE6', cabeza_y: 560, cabeza_x: 540, fotogramas: 0 }, VIDEO = false
  // ---------- colocar: tamaño y altura automáticos
  const fin = p => p.hasta == null ? 1e9 : p.hasta
  function coloca () {
    const cy = PLATO.cabeza_y
    for (const p of G.piezas) if (p.tipo === 'gigante') { const w = mide(p.texto, 100, 800, '', -0.045); const z = Math.max(0.6, ...[0.15, 0.3, 0.45, 0.6].filter(x => p.t + x < fin(p) + 0.05).map(x => cam(p.t + x).z)); p.px = p.px || Math.min(390 / Math.max(0.85, z), 100 * (p.ancho || 915) / z / w); if (p.y == null) p.y = p.casa ? cy - 146 : PLATO.recorte ? cy + 34 : cy - 40; p.x = p.x || 540 }
    for (const p of G.piezas) if (p.tipo === 'linea') {
      p.px = p.px || 108; const es = p.px * 0.24; let w = p.palabras.reduce((a, q) => a + mide(q[0], p.px, q[2] ? 800 : 600) + es, -es); const zl = Math.max(0.6, cam(p.palabras[0][1] + 0.5).z); if (w > 960 / zl) p.px *= 960 / zl / w
      if (p.y == null) { const ia = p.palabras[0][1], so = q => Math.min(fin(p), fin(q), 1e8) - Math.max(ia, q.t), g = G.piezas.filter(q => q.tipo === 'gigante' && !!q.casa === !!p.casa && q.t < fin(p) && fin(q) > ia).sort((x, y) => so(y) - so(x))[0], cuelga = /[gjpqy]/.test(p.palabras.map(q => q[0]).join('')) ? p.px * 0.21 : 0; p.y = g ? g.y - g.px * (/[ÁÉÍÓÚ]/.test(g.texto) ? 0.95 : 0.727) - 16 - cuelga : cy - 160; if (p.fila) p.y -= p.fila * p.px * 1.02 - cuelga + (cuelga ? 0 : p.px * 0.12) }   // siempre pegada a la palabra grande
      p.x = p.x || 540
    }
  }
  // ---------- cámara
  function cam (t) {
    const L = G.camara; let v = null
    for (const p of L) {
      if (v && t < p.t) break; const dt = Math.max(0, t - p.t), q = { x: p.x == null ? 540 : p.x, y: p.y == null ? 905 : p.y, z: (p.z || 0.93) * (1 + (p.gz || 0) * dt) }; if (p.gx) q.x += p.gx * suave((t - p.gx0) / (p.gx1 - p.gx0))
      if (!v) { v = q; continue } const e = p.suave ? suave(fase(t, p.t, p.d || 0.5)) : lat(fase(t, p.t, p.d || 0.5)); v = { x: mez(v.x, q.x, e), y: mez(v.y, q.y, e), z: Math.exp(mez(Math.log(v.z), Math.log(q.z), e)) }
    }
    if (G.entrada !== false && t < 1) { const e = 1 - (P.zoom(t * 0.93) - 1) / 1.03; v = { x: v.x, y: mez(PLATO.cabeza_y + 150, v.y, e), z: Math.exp(mez(Math.log(2.05), Math.log(v.z), e)) } }
    { const LI = VIDEO && !PLATO.limpio && v.x < 1400; let k = LI ? 1 : 0; if (!LI) for (const a of AUR) { const f = a.t + (a.dur || 0.9); k = Math.max(k, a.vuelve != null ? (t < a.vuelve - 0.2 ? 0 : t < a.vuelve + 0.1 ? suave(fase(t, a.vuelve - 0.2, 0.3)) : 1 - suave(fase(t, f - 0.1, 0.6))) : 1 - suave(fase(t, f - 0.1, 0.6))) } const z = Math.max(v.z, 1.03); if (k > 0) v = { z: mez(v.z, z, k), x: mez(v.x, Math.max(20 + 540 / z, Math.min(1060 - 540 / z, v.x)), k), y: mez(v.y, Math.max(10 + 960 / z, Math.min(1910 - 960 / z, v.y)), k) } }   // mientras se ve la toma real, sin enseñar sus bordes
    let sx = 0, sy = 0; for (const g of G.piezas) if (g.tipo === 'gigante' && (g.entrada || 'golpe') !== 'mosaico') { const d = t - g.t - 0.06; if (d > 0 && d < 0.4) { const k = (g.golpe == null ? 10 : g.golpe) * Math.pow(1 - d / 0.4, 2); sx += k * Math.sin(d * 92 + g.t); sy += k * Math.cos(d * 77 + g.t) } }
    return { x: v.x + 2 * Math.sin(t * 0.8), y: v.y + 1.6 * Math.sin(t * 1.3), z: v.z, sx, sy }
  }
  let AUR = []
  const uAura = t => { for (const a of AUR) { const d = a.dur || 0.9; if (a.vuelve == null) { if (t < a.t + d) return fase(t, a.t, d) } else if (t >= a.vuelve && t < a.t + d) return t < a.vuelve + 0.36 ? 1 - fase(t, a.vuelve, 0.36) : fase(t, a.t, d) } return 1 }
  const pon = (c, k) => { c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2 + k.sx, H / 2 + k.sy); c.scale(k.z, k.z); c.translate(-k.x, -k.y) }
  const pant = (k, x, y) => [W / 2 + (x - k.x) * k.z, H / 2 + (y - k.y) * k.z]
  // ---------- fondos de color (ola de cuadros detrás de la persona)
  function fondo (c, t, k) {
    const F = [{ t: -9, color: '#FFFFFF' }].concat(G.fondos || []); let i = 0; F.forEach((f, j) => { if (t >= f.t) i = j }); const f = F[i], u = i ? fase(t, f.t, f.dur || 0.7) : 1, [ox, oy] = pant(k, 540, PLATO.cabeza_y + 80)
    const base = q => { c.fillStyle = q.color; c.fillRect(0, 0, W, H); if (q.color !== '#FFFFFF') { const g = c.createRadialGradient(ox, oy + 120, 60, ox, oy + 120, 1250); const o = q.oscuro; g.addColorStop(0, o ? 'rgba(255,150,105,.34)' : 'rgba(255,255,255,.42)'); g.addColorStop(0.45, o ? 'rgba(160,60,30,.14)' : 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.32)'); c.fillStyle = g; c.fillRect(0, 0, W, H) } }
    c.setTransform(1, 0, 0, 1, 0, 0); base(u >= 1 ? f : F[i - 1]); if (u < 1) ola(c, u, f.color, { ox, oy, rampa: f.rampa ? deg(f.rampa) : /^#fff/i.test(f.color) || f.oscuro ? CO : ['#FFFFFF', '#FFF1E8', '#FFFFFF', f.color, '#FFFFFF'], sem: i + 2 }); return f
  }
  // ---------- la persona se deshace en cuadros y vuelve
  const tmp = lienzo(W, H), mini = lienzo(90, 160)
  function deshace (c, O, u, ida) {
    const x = tmp.getContext('2d', { willReadFrequently: true }), m = mini.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, W, H); x.drawImage(O, 0, 0, W, H); m.clearRect(0, 0, 90, 160); m.drawImage(O, 0, 0, 90, 160); const d = m.getImageData(0, 0, 90, 160).data, F = []
    for (let j = 0; j < 160; j++) for (let i = 0; i < 90; i++) {
      const p = (j * 90 + i) * 4, a = d[p + 3]; if (a < 6) continue; const ny = j / 160, nx = i / 90, campo = ida ? mez(ny, 1 - nx, 0.45) : mez(1 - ny, nx, 0.3), r = az(i, j, 4), k = (u * 1.75 - (campo * 0.72 + r * 0.16 + (ruido(i / 9, j / 9, 6) - 0.5) * 0.3)) / 0.62; if (k <= 0) continue
      x.clearRect(i * 12, j * 12, 12, 12); if (k >= 1) continue; const dx = ida ? mez(120, 520, r) : (r - 0.5) * 300, dy = -mez(200, 900, az(i, j, 9)), e = Math.pow(k, 1.9); F.push([i * 12 + 6 + dx * e, j * 12 + 6 + dy * e, 12 * mez(1.02, 0.35, k), d[p], d[p + 1], d[p + 2], a / 255, k, r])
    }
    c.drawImage(tmp, 0, 0)
    for (const [X, Y, z, R, g, b, a, k, r] of F) { const q = P.rgb(CO[1 + Math.min(2, Math.floor(r * 3))]), s = suave((k - 0.12) / 0.5) * 0.85; c.globalAlpha = a * (1 - suave((k - 0.62) / 0.38)); c.fillStyle = 'rgb(' + (mez(R, q[0], s) | 0) + ',' + (mez(g, q[1], s) | 0) + ',' + (mez(b, q[2], s) | 0) + ')'; c.fillRect(X - z / 2, Y - z / 2, z, z) } c.globalAlpha = 1
  }
  const uDes = t => { for (const p of G.piezas) if (p.tipo === 'deshacer') { if (t >= p.t && t < p.vuelve) return 0.7 * Math.pow(fase(t, p.t, p.vuelve - p.t), 1.15); if (t >= p.vuelve && t < p.vuelve + 0.75) return 0.7 * (1 - suave(fase(t, p.vuelve, 0.72))) } return 0 }
  // ---------- piezas
  const PIE = {
    gigante (c, t, p) {
      if (p.explosion) { const w = mide(p.texto, p.px, 800, '', -0.045); P.explosion(c, { x: p.x - w / 2 - 20, y: p.y - p.px * 0.76, w: w + 40, h: p.px * 0.76 }, { t: t - p.t, celda: 13, color: deg(p.color), dur: 0.95, alcance: 380, semilla: p.semilla || 3 }) }
      if (p.chispas) bloques(c, p.x - 460, p.y - p.px * 0.74, 920, p.px * 0.74, t - p.t - 0.05, { n: 40, cel: 16, sem: Math.round(p.t * 10), al: 190 })
      if (p.corchetes) { const w = mide(p.texto, p.px, 800, '', -0.045); corchetes(c, p.x - w / 2 - 30, p.y - p.px * 0.8, w + 60, p.px * 0.9, t, { t0: p.t + 0.12, t1: Math.min(fin(p), p.t + 1.2) }) }
      EX.X.antes(c, t, p); const o = { t0: p.t, t1: fin(p), px: p.px, col: p.color === 'noche' ? NOCHE : deg(p.color), ent: p.entrada || 'golpe', sale: p.salida || 'rompe', tr: -0.045, fija: 0.5 / p.texto.length, glow: p.brillo === false ? 0 : undefined, inc: p.inc, sombra: p.casa ? 1.6 : undefined, ds: p.ds }
      const tb = p.temblor && t > p.t && t < p.t + 1 ? Math.sin(t * 70) * 5 * (1 - (t - p.t)) : 0
      c.save(); if (!EX.X.palabra(c, t, p, o.col, o)) pal(c, p.texto, p.x + tb, p.y, t, o); c.restore(); EX.X.despues(c, t, p)
    },
    linea (c, t, p) { linea(c, p.palabras.map(q => ({ s: q[0], t: q[1], peso: q[2] ? 800 : 600, col: q[2] === 'color' ? CO[2] : undefined })).map(q => { if (!q.col) delete q.col; return q }), p.x, p.y, t, { px: p.px, t1: fin(p), ent: p.entrada || 'sube', sale: p.salida || 'arriba', ds: 0.2, col: p.color ? (Array.isArray(deg(p.color)) ? deg(p.color)[2] : deg(p.color)) : VIDEO && !PLATO.limpio ? '#FFFFFF' : TI, sombra: VIDEO && !PLATO.limpio ? 2.4 : 0.5 }) },
    etiqueta (c, t, p) { etiqueta(c, p.texto, p.x == null ? 770 : p.x, p.y == null ? PLATO.cabeza_y + 460 : p.y, t, { t0: p.t, t1: fin(p), px: p.px || 112, ang: p.ang == null ? -0.1 : p.ang, col: deg(p.color) }) },
    ...Object.fromEntries(Object.keys(EX.E).map(n => [n, (c, t, p) => EX.E[n](c, t, p, { cam, G, cabeza_y: PLATO.cabeza_y, cabeza_x: PLATO.cabeza_x })])),
    prompt (c, t, p) {
      if (t < p.t) return; const k = P.muelle(fase(t, p.t, 0.7)), q = suave(fase(t, fin(p), 0.35)); if (q >= 1) return; const px = p.px || 80, w = 1000, TX = p.palabras.map(x => x[0]); let L = [''], LI = [[]]; c.save(); c.font = FF(px, 600); c.letterSpacing = -px * 0.03 + 'px'
      TX.forEach((s, i) => { const n = L.length - 1; if (L[n] && c.measureText(L[n] + ' ' + s).width > w - 110) { L.push(s); LI.push([i]) } else { L[n] += (L[n] ? ' ' : '') + s; LI[n].push(i) } })
      const h = 170 + L.length * px * 1.05 + 70; c.translate(p.x || 540, p.y == null ? 190 : p.y); const z = mez(0.3, 1, k) * (1 + 0.5 * q); c.scale(z, z); c.globalAlpha = cl((t - p.t) * 7) * (1 - q); c.shadowColor = 'rgba(90,40,20,.30)'; c.shadowBlur = 70; c.shadowOffsetY = 34; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 54); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = TI; c.font = FF(52, 800); { const I = IMG[p.logo || 'skill:claude.png']; c.imageSmoothingQuality = 'high'; if (I) c.drawImage(I, -w / 2 + 40, -h / 2 + 34, 84, 84) } c.strokeStyle = P.rgba(CO[2], 0.35); c.lineWidth = 4; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 54); c.stroke(); c.font = FF(56, 800); c.fillStyle = TI; c.fillText(p.titulo || 'Claude', -w / 2 + 142, -h / 2 + 96)
      c.font = FF(px, 600); c.fillStyle = '#2A2422'; let cx = -w / 2 + 52, cy = -h / 2 + 190; LI.forEach((I, n) => { let x = -w / 2 + 52; const y = -h / 2 + 190 + n * px * 1.05; I.forEach(i => { const [s, a, f] = p.palabras[i], v = t < a ? 0 : Math.min(s.length, Math.ceil((t - a) / 0.3 * s.length)); if (v) { c.fillStyle = f ? CO[2] : '#2A2422'; c.font = FF(px, f ? 800 : 600); c.fillText(s.slice(0, v), x, y); cx = x + c.measureText(s.slice(0, v)).width; cy = y } c.font = FF(px, f ? 800 : 600); x += c.measureText(s + ' ').width }) }); if (t % 0.6 < 0.36) { c.fillStyle = CO[2]; c.fillRect(cx + 8, cy - px * 0.8, 7, px) }
      const b = p.enviar ? 1 - 0.22 * Math.sin(cl((t - p.enviar) / 0.2) * Math.PI) : 1; c.translate(w / 2 - 84, h / 2 - 72); c.scale(b, b); c.fillStyle = p.enviar && t > p.enviar - 0.4 ? CO[2] : '#E4DDD8'; c.beginPath(); c.arc(0, 0, 48, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 20); c.lineTo(0, -20); c.moveTo(-17, -4); c.lineTo(0, -20); c.lineTo(17, -4); c.stroke(); c.restore()
    },
    escena () {},
    deshacer () {}
  }
  const DELANTE = ['etiqueta', 'comentario', 'mensaje'], NOCHE = ['#FFE9DC', '#FFC9AC', '#FF8A5C', '#E0542B', '#FFF3EA']
  // ---------- un cuadro
  const capP = lienzo(W, H), som = lienzo(90, 160), sub = lienzo(W, H)
  function cuadro (c, t, A) {
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; const k = cam(t), up = uDes(t), fuera = k.x > 1500
    if (VIDEO && !PLATO.limpio) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = PLATO.color; c.fillRect(0, 0, W, H); pon(c, k); if (A.p && !fuera) { c.drawImage(A.p, 0, 0, W, H) } } else {
      fondo(c, t, k); const z = capP.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = 1; z.fillStyle = PLATO.color; z.fillRect(0, 0, W, H); if (A.p && !fuera) { pon(z, k); z.globalAlpha = 1 - suave(up / 0.25); z.imageSmoothingQuality = 'high'; z.drawImage(A.p, 0, 0, W, H) }
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(capP, 0, 0); c.globalCompositeOperation = 'source-over'
    }
    pon(c, k); for (const [i, f] of (G.fondos || []).entries()) if (f.decor) { const sig = G.fondos[i + 1], a = suave(fase(t, f.t + 0.12, 0.4)) * (sig ? 1 - suave(fase(t, sig.t - 0.03, 0.5)) : 1); if (a > 0) { if (f.decor === 'caos') EX.caos(c, t, a * 0.62, PLATO.cabeza_y); else if (f.decor === 'rayos') EX.rayos(c, t - f.t, a, PLATO.cabeza_y) } } c.globalAlpha = 1
    const orden = G.piezas.filter(p => !DELANTE.includes(p.tipo) && p.capa !== 'delante')
    for (const p of orden) if (p.tipo === 'abanico' || p.tipo === 'logo') { c.save(); PIE[p.tipo](c, t, p); c.restore() }
    for (const p of orden) if (p.tipo === 'gigante' && !p.casa) { c.save(); PIE.gigante(c, t, p); c.restore() }
    for (const p of orden) if (!['gigante', 'abanico', 'logo'].includes(p.tipo) && !p.casa) { c.save(); PIE[p.tipo](c, t, p); c.restore() }
    if (A.o && !fuera) {
      const s = som.getContext('2d'); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, 90, 160); s.drawImage(A.o, 0, 0, 90, 160); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#280c04'; s.fillRect(0, 0, 90, 160); c.globalAlpha = 0.2 * (1 - cl(up * 4)); c.imageSmoothingQuality = 'high'; c.drawImage(som, 10, 14, W, H); c.globalAlpha = 1
      if (up > 0.002) deshace(c, A.o, up, G.piezas.some(p => p.tipo === 'deshacer' && t < p.vuelve && t >= p.t)); else c.drawImage(A.o, 0, 0, W, H)
    }
    for (const p of G.piezas) if (DELANTE.includes(p.tipo) || p.capa === 'delante') { c.save(); PIE[p.tipo](c, t, p); c.restore() }
  }
  // ---------- aura: de tu vídeo real al plató
  const capA = lienzo(W, H), capC = lienzo(W, H)
  function casa (t, A) { const x = capC.getContext('2d'), k = cam(t); pon(x, k); x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; x.drawImage(A.h, -240, -300, 1560, 2460); x.setTransform(1, 0, 0, 1, 0, 0); const g = x.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, 'rgba(20,10,4,.50)'); g.addColorStop(1, 'rgba(20,10,4,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 900); textos(x, t); return capC }
  const capX = lienzo(W, H), capY = lienzo(W, H)
  function total (c, t, A) {
    const u = A.h ? uAura(t) : 1
    if (u < 1) { if (u <= 0.001) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(casa(t, A), 0, 0); return } cuadro(capA.getContext('2d'), t, A); const k = cam(t), M = window.B.matizAura(x => { x.translate(W / 2, H / 2); x.scale(k.z, k.z); x.translate(-k.x, -k.y); x.drawImage(A.o || A.p, 0, 0, W, H) }); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; window.B.aura(c, casa(t, A), capA, M, suave(u), { t }); return }
    for (const p of G.piezas) if (p.tipo === 'escena' && t >= p.t && t < fin(p) + 0.56) {   // el resultado, a pantalla completa: entra y sale con una ola de cuadros
      const e = EX.escena(p, Math.max(0.02, t - p.t - 0.12)), y = e.getContext('2d'), v = fase(t, fin(p), 0.56), en = fase(t, p.t, 0.7); if (p.palabras) linea(y, p.palabras.map(q => ({ s: q[0], t: q[1], peso: q[2] ? 800 : 600 })), W / 2, 270, t, { px: 100, ent: 'sube' })
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; if (en >= 1 && v <= 0) { c.drawImage(e, 0, 0); return }
      cuadro(capX.getContext('2d'), t, A); const D = P.degradado(p.color || '#9A5526'); if (en < 1) P.celdas(c, capX, e, en, { celda: 14, modo: 'barrido', color: D, vivo: true, semilla: 5 }); else P.celdas(c, e, capX, v, { celda: 14, modo: 'barrido', color: CO, vivo: true, semilla: 9 }); return
    }
    cuadro(c, t, A)
  }
  function textos (c, t) { pon(c, cam(t)); c.globalAlpha = 1; for (const p of G.piezas) { const ini = p.palabras ? p.palabras[0][1] : p.t, prim = AUR.find(a => a.vuelve == null); if (p.tipo === 'linea' && (p.casa || (prim && ini < prim.t + 0.6))) { c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 22; linea(c, p.palabras.map(q => ({ s: q[0], t: q[1], peso: q[2] ? 800 : 600, col: '#FFF8F1' })), p.x, p.y, t, { px: p.px, t1: fin(p), ent: p.entrada || 'sube', sale: 'arriba', ds: 0.2 }); c.restore() } else if (p.tipo === 'gigante' && p.casa) { c.save(); pal(c, p.texto, p.x, p.y, t, { t0: p.t, t1: fin(p), px: p.px, col: ['#FFFFFF', '#FFFFFF', '#FFE9DA', '#F6B893', '#FFFFFF'], sombra: 1.6, ent: p.entrada || 'golpe' }); c.restore() } } }
  // ---------- desenfoque de movimiento: varias pasadas cuando la cámara corre o entra una palabra grande
  function pasadas (t) { if (t < 0.02 || uAura(t) < 1 || G.piezas.some(p => p.tipo === 'escena' && t >= p.t && t < fin(p) + 0.56)) return 1; const a = cam(t), b = cam(t + 1 / 60); let d = 0; for (const [x, y] of [[0, 0], [1080, 1920], [540, 700]]) { const A = pant(a, x, y), B = pant(b, x, y); d = Math.max(d, Math.hypot(A[0] - B[0], A[1] - B[1])) } if (Math.abs(a.x - b.x) > 400) return 14; let n = d > 7 ? Math.min(14, Math.ceil(d / 6)) : 1; for (const g of G.piezas) if (g.tipo === 'gigante' && t >= g.t && t < g.t + 0.2) n = Math.max(n, 5); return n }
  function dibuja (t, A) { const x = document.getElementById('c').getContext('2d', { willReadFrequently: true }), n = pasadas(t); if (n === 1) return total(x, t, A); const s = sub.getContext('2d'); for (let i = 0; i < n; i++) { total(s, Math.max(0, t + (i / n - 0.5) * 0.62 / 60), A); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1 / (i + 1); x.drawImage(sub, 0, 0) } x.globalAlpha = 1 }
  const bm = async u => { const r = await fetch(u); if (!r.ok) throw new Error('Falta ' + u); return createImageBitmap(await r.blob()) }
  window.fotograma = async (n, q = 0.96) => { const k = String(n).padStart(5, '0'), A = {}; if (VIDEO) { A.p = await bm('/proyecto/trabajo/f/p/' + k + '.jpg'); if (uAura(n / 60) < 1) A.h = await bm('/proyecto/trabajo/f/h/' + k + '.jpg').catch(() => null); if (PLATO.recorte) A.o = await bm('/proyecto/trabajo/f/o/' + k + '.webp') } dibuja(n / 60, A); if (A.p) A.p.close(); if (A.h) A.h.close(); if (A.o) A.o.close(); return document.getElementById('c').toDataURL('image/jpeg', q) }
  // compara el guion con el reel de referencia: qué recursos usa y en qué segundos solo hay texto
  function nivel () {
    const L = G.piezas, hay = f => L.some(f), FO = (G.fondos || []), R = [['aura (toma real → plató)', AUR.length > 0 || !VIDEO || !PLATO.casa], ['logo', hay(p => p.tipo === 'logo')], ['abanico de vídeos o imágenes', hay(p => p.tipo === 'abanico')], ['análisis fotograma a fotograma', hay(p => p.tipo === 'analisis')], ['escena a pantalla completa', hay(p => p.tipo === 'escena')], ['ventana de prompt', hay(p => p.tipo === 'prompt')], ['tarjetas o ficha', L.filter(p => p.tipo === 'tarjeta').length >= 2], ['etiqueta inclinada', hay(p => p.tipo === 'etiqueta')], ['te deshaces en píxeles', hay(p => p.tipo === 'deshacer')], ['3 o más colores de fondo', new Set(FO.map(f => f.color)).size >= 3], ['fondo con vida (caos o rayos)', FO.some(f => f.decor)], ['4 o más palabras con extra', L.filter(p => p.tipo === 'gigante' && (p.tachado || p.regla || p.barras || p.arcoiris || p.cicla || p.colores || p.vuela || p.curva || p.estira || p.corchetes || p.temblor)).length >= 4], ['cierre con comentario y mensaje', hay(p => p.tipo === 'comentario') && hay(p => p.tipo === 'mensaje')], ['6 o más planos de cámara', G.camara.length >= 6]]
    const n = R.filter(x => x[1]).length, A = []; if (window.DUR < 20) return A; A.push('Nivel visual: ' + n + ' de ' + R.length + (n < 11 ? ' · el reel de referencia llega a 14; con menos de 11 queda básico. Falta: ' + R.filter(x => !x[1]).map(x => x[0]).join(', ') : ''))
    const M = L.filter(p => !['linea', 'gigante'].includes(p.tipo) || (p.tipo === 'gigante' && (p.explosion || p.tachado || p.regla || p.barras || p.arcoiris || p.cicla || p.colores || p.vuela || p.curva || p.estira))).map(p => [p.t, Math.min(window.DUR, Math.max(p.t + 0.6, p.vuelve || fin(p)))]).concat(FO.map(f => [f.t, f.t + 0.7]), AUR.map(a => [a.vuelve != null ? a.vuelve : 0, a.t + 0.9])).sort((a, b) => a[0] - b[0]); let f = 0; for (const [a, b] of M.concat([[window.DUR, window.DUR]])) { if (a - f > 2.6) A.push('solo texto de ' + f.toFixed(1) + ' a ' + a.toFixed(1) + ' s: mete una imagen, un fondo o un extra'); f = Math.max(f, b) }
    const g = L.filter(p => p.tipo === 'gigante').sort((a, b) => a.t - b.t); for (let i = 2; i < g.length; i++) if (new Set([0, 1, 2].map(k => g[i - k].entrada || 'golpe')).size === 1) A.push('tres palabras seguidas entran igual (' + (g[i].entrada || 'golpe') + ') hacia el segundo ' + g[i].t)
    return A
  }
  window.listo = (async () => {
    G = await (await fetch('/proyecto/' + (new URLSearchParams(location.search).get('guion') || 'guion.json'))).json(); const r = await fetch('/proyecto/trabajo/plato.json'); if (r.ok) { PLATO = Object.assign(PLATO, await r.json()); VIDEO = true }
    if (G.color) { const D = deg(G.color).slice(); D.forEach((x, i) => { CO[i] = x }) }
    AUR = VIDEO && PLATO.casa ? [].concat(G.aura || []) : []
    G.camara = (G.camara && G.camara.length ? G.camara : [{ t: 0 }])
    for (const p of G.piezas) if (p.tipo === 'analisis') { if (p.hasta == null) p.hasta = p.t + 1.9; G.camara = G.camara.filter(q => q.t < p.t || q.t > p.hasta - 0.1); G.camara.push({ t: p.t, d: 0.6, x: 2560, y: 900, z: 1, gx: 2300, gx0: p.t + 0.45, gx1: p.hasta + 0.02 }); if (!G.camara.some(q => q.t >= p.hasta - 0.1 && q.t < p.hasta + 0.3)) G.camara.push({ t: p.hasta, d: 0.62, x: 540, y: PLATO.cabeza_y + 255, z: 1.04, gz: 0.03 }) }
    G.camara.sort((a, b) => a.t - b.t); if (G.camara[0].t > 0) G.camara.unshift({ t: 0 })
    for (const p of G.piezas) if (!PIE[p.tipo]) throw new Error('No existe la pieza «' + p.tipo + '». Hay: ' + Object.keys(PIE).join(', '))
    if (!PLATO.recorte && G.piezas.some(p => p.tipo === 'deshacer')) throw new Error('«deshacer» necesita el recorte (4-plato.py sin --sin-recorte)')
    if (G.aura && [].concat(G.aura).length && VIDEO && !PLATO.casa) throw new Error('«aura» necesita 4-plato.py con --casa <segundos>')
    if (VIDEO && !PLATO.limpio && (G.fondos || []).length) throw new Error('Los fondos de color necesitan un vídeo con fondo claro y limpio')
    await Promise.all(['500 80px "Inter Display"', '600 80px "Inter Display"', '800 80px "Inter Display"', '80px "Tesela Pixel"'].map(f => document.fonts.load(f, 'ÁÉáéñ¿PX')))
    await Promise.all([...new Set(G.piezas.flatMap(EX.pide))].map(n => carga(n, n.startsWith('skill:') ? '/reel/recursos/' + n.slice(6) : '/proyecto/' + n))); coloca(); if (!window.SIN_VIDEO) window.DUR = G.dur || (VIDEO ? PLATO.fotogramas / 60 : 5)
    const ex = G.piezas.filter(p => p.explosion).length; return { dur: window.DUR, fotogramas: VIDEO ? Math.min(PLATO.fotogramas, Math.round(window.DUR * 60)) : Math.round(window.DUR * 60), avisos: (ex > 3 ? ['hay ' + ex + ' explosiones y el máximo es 3'] : []).concat(nivel()) }
  })()
})()
