/* Reel píxel · composición. t = segundos del montaje (cut.mp4). */
(function () {
  'use strict'
  const P = window.PX, { W, H, cl, mez, fase, sal, az, ruido, lienzo } = P
  const { CO, TI, suave, atras, lat, FF, mide, pal, linea, bloques, etiqueta, carta, cubre, corchetes, ola } = window.B
  const DUR = 2689 / 60, FPS = 60, NEG = '#120F14', BL = ['#FFFFFF', '#FFFFFF', '#FFF1E8', '#FFD9C6', '#FFFFFF'], NOCHE = ['#FFE9DC', '#FFC9AC', '#FF8A5C', '#E0542B', '#FFF3EA']
  const IMG = {}, carga = (n, u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[n] = i; ok() }; i.onerror = () => no(new Error('falta ' + u)); i.src = u })
  // ---------- cámara: cada plano entra en d segundos y luego deriva despacio (gz por segundo; gx px por segundo)
  const PL = [
    { t: -9, d: 0.01, x: 590, y: 890, z: 1.2 }, { t: -0.15, d: 1.0, x: 588, y: 932, z: 1.045 }, { t: 1.12, d: 0.6, x: 540, y: 905, z: 0.93, gz: 0.012 },
    { t: 3.28, d: 0.5, x: 540, y: 792, z: 1.1, gz: 0.02 }, { t: 5.8, d: 0.42, x: 588, y: 930, z: 1.045 }, { t: 6.74, d: 0.75, x: 540, y: 905, z: 0.72, gz: 0.02 },
    { t: 7.38, d: 0.5, x: 540, y: 815, z: 1.02, gz: 0.03 }, { t: 8.86, d: 0.5, x: 540, y: 850, z: 0.84, gz: -0.02 },
    { t: 10.95, d: 0.42, x: 540, y: 840, z: 1.0, gz: 0.035 }, { t: 12.8, d: 0.5, x: 540, y: 880, z: 0.9, gz: 0.012 },
    { t: 15.25, d: 0.5, x: 540, y: 800, z: 1.06, gz: 0.015 }, { t: 17.4, d: 0.6, x: 2560, y: 900, z: 1.0, gx: 2300, gx0: 17.85, gx1: 19.3 },
    { t: 19.28, d: 0.62, x: 540, y: 815, z: 1.04, gz: 0.03 }, { t: 20.95, d: 0.55, x: 540, y: 800, z: 0.78, gz: 0.018 },
    { t: 26.55, d: 0.5, x: 540, y: 850, z: 0.9, gz: 0.01 }, { t: 30.95, d: 0.45, x: 540, y: 880, z: 0.94, gz: 0.012 }, { t: 32.4, d: 0.5, x: 540, y: 840, z: 1.04, gz: 0.01 }, { t: 33.55, d: 0.5, x: 540, y: 890, z: 0.88, gz: 0.02 },
    { t: 34.85, d: 0.5, x: 540, y: 820, z: 1.02, gz: 0.02 }, { t: 37.3, d: 0.6, x: 540, y: 850, z: 0.94, gz: 0.02 }, { t: 40.1, d: 0.55, x: 540, y: 890, z: 0.88, gz: 0.015 }, { t: 42.36, d: 0.5, x: 540, y: 880, z: 0.94 }
  ]
  const plano = (k, t) => { const p = PL[k], dt = Math.max(0, t - p.t); let z = p.z * (1 + (p.gz || 0) * dt), x = p.x; if (p.gx) x += p.gx * suave((t - p.gx0) / (p.gx1 - p.gx0)); return { x, y: p.y, z } }
  function cam (t) {
    let v = plano(0, t)
    for (let k = 1; k < PL.length; k++) { const p = PL[k]; if (t < p.t) break; const u = fase(t, p.t, p.d), e = p.zoom ? 1 - (P.zoom(t * 0.93) - 1) / 1.03 : lat(u), q = plano(k, t), lz = Math.exp(mez(Math.log(v.z), Math.log(q.z), e)); v = { x: mez(v.x, q.x, e), y: mez(v.y, q.y, e), z: lz } }
    let sx = 0, sy = 0, r = 0
    for (const [t0, a] of [[1.42, 13], [7.92, 12], [9.24, 10], [11.56, 15], [20.46, 10], [32.0, 9], [32.74, 9], [34.0, 9], [41.86, 10], [42.92, 11]]) { const d = t - t0; if (d > 0 && d < 0.4) { const k = a * Math.pow(1 - d / 0.4, 2); sx += k * Math.sin(d * 92 + t0); sy += k * Math.cos(d * 77 + t0 * 2); r += k * 0.00035 * Math.sin(d * 60) } }
    const iman = 0.35 * Math.sin(t * 0.8) + 0.25 * Math.sin(t * 1.7 + 1); return { x: v.x + iman * 5, y: v.y + iman * 4, z: v.z, sx, sy, r }
  }
  const pon = (ctx, c) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(W / 2 + c.sx, H / 2 + c.sy); ctx.rotate(c.r); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y) }
  const aPant = (c, x, y) => [W / 2 + (x - c.x) * c.z, H / 2 + (y - c.y) * c.z]
  // ---------- fondos (olas de cuadros por detrás de Diego). [t0, dur, color, oscuro?]
  const FONDOS = [[-9, 0.1, '#FFFFFF', 0], [10.98, 0.75, NEG, 1], [12.78, 0.75, '#FFFFFF', 0], [31.86, 0.6, '#E0683F', 2], [32.62, 0.6, NEG, 1], [33.72, 0.62, '#6F4BE0', 2], [34.62, 0.7, '#FFFFFF', 0], [42.34, 0.62, '#E0683F', 2]]
  const RAM = { '#FFFFFF': CO, [NEG]: CO, '#E0683F': ['#FFFFFF', '#FFE9DC', '#FFB894', '#E0683F', '#FFFFFF'], '#6F4BE0': P.DEG.violeta }
  function fondo (ctx, t, c) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); let k = 0; for (let i = 0; i < FONDOS.length; i++) if (t >= FONDOS[i][0]) k = i
    const f = FONDOS[k], u = fase(t, f[0], f[1]), [ox, oy] = aPant(c, 540, 640)
    const base = (f) => { ctx.fillStyle = f[2]; ctx.fillRect(0, 0, W, H); if (f[3]) { const g = ctx.createRadialGradient(ox, oy + 120, 60, ox, oy + 120, 1250); if (f[3] === 1) { g.addColorStop(0, 'rgba(255,150,105,.34)'); g.addColorStop(0.35, 'rgba(160,60,30,.16)'); g.addColorStop(1, 'rgba(0,0,0,.35)') } else { g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(0.5, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(30,0,20,.28)') } ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) } }
    base(u >= 1 ? f : FONDOS[k - 1] || f)
    if (u > 0 && u < 1 && k > 0) ola(ctx, u, f[2], { ox, oy, rampa: RAM[f[2]], sem: k + 2 })
    if (u > 0.8 && f[3]) { ctx.globalAlpha = suave((u - 0.8) / 0.2); if (u < 1) base(f); ctx.globalAlpha = 1 }
    return f
  }
  const oscuro = t => { let k = 0; for (let i = 0; i < FONDOS.length; i++) if (t >= FONDOS[i][0] + FONDOS[i][1] * 0.4) k = i; return FONDOS[k][3] }
  // ---------- Diego se deshace / se arma en cuadros. u = 0 entero, 1 deshecho
  const tmpO = lienzo(W, H), mini = lienzo(90, 160)
  function deshace (ctx, O, u, modo, rampa = CO) {
    const x = tmpO.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, W, H); x.drawImage(O, 0, 0); const m = mini.getContext('2d', { willReadFrequently: true }); m.clearRect(0, 0, 90, 160); m.imageSmoothingQuality = 'high'; m.drawImage(O, 0, 0, 90, 160); const d = m.getImageData(0, 0, 90, 160).data, cel = 12, F = []
    for (let j = 40; j < 158; j++) for (let i = 14; i < 76; i++) {
      const a = d[(j * 90 + i) * 4 + 3]; if (a < 6) continue
      const ny = (j - 40) / 118, nx = (i - 14) / 62, campo = modo === 'sube' ? mez(ny, 1 - nx, 0.45) : modo === 'cae' ? mez(1 - ny, nx, 0.3) : 1 - Math.hypot((nx - 0.5) * 0.8, ny - 0.16), r = az(i, j, 4), k = (u * 1.75 - (campo * 0.72 + r * 0.16 + (ruido(i / 9, j / 9, 6) - 0.5) * 0.3)) / 0.62
      if (k <= 0) continue; x.clearRect(i * cel, j * cel, cel, cel); if (k >= 1) continue
      const p = (j * 90 + i) * 4, dir = modo === 'sube' ? [mez(120, 520, r), -mez(160, 900, az(i, j, 9))] : modo === 'cae' ? [(r - 0.5) * 300, -mez(250, 900, az(i, j, 9))] : [(nx - 0.5) * 1500 * (0.4 + r), (ny - 0.35) * 1200 * (0.4 + r)], e = Math.pow(k, 1.9), w = Math.sin(k * 5 + r * 6) * 26 * k
      F.push([i * cel + 6 + dir[0] * e + w, j * cel + 6 + dir[1] * e, cel * mez(1.02, 0.35, k) * (r > 0.9 ? 1.6 : 1), d[p], d[p + 1], d[p + 2], a / 255, k, r])
    }
    ctx.drawImage(tmpO, 0, 0)
    for (const [X, Y, z, R, G, Bz, a, k, r] of F) { const c = P.rgb(rampa[1 + Math.min(2, Math.floor(r * 3))]), q = suave((k - 0.12) / 0.5) * 0.85; ctx.globalAlpha = a * (1 - suave((k - 0.62) / 0.38)); ctx.fillStyle = 'rgb(' + (mez(R, c[0], q) | 0) + ',' + (mez(G, c[1], q) | 0) + ',' + (mez(Bz, c[2], q) | 0) + ')'; ctx.fillRect(X - z / 2, Y - z / 2, z, z) }
    ctx.globalAlpha = 1
  }
  const uPers = t => t >= 38.15 && t < 39.42 ? 0.7 * Math.pow(fase(t, 38.2, 1.22), 1.15) : t >= 39.42 && t < 40.2 ? 0.7 * (1 - suave(fase(t, 39.42, 0.72))) : 0
  // ---------- logo de Claude
  function claude (ctx, x, y, s, giro = 0, a = 1) { if (s <= 1 || a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(giro); ctx.shadowColor = 'rgba(180,70,35,.4)'; ctx.shadowBlur = s * 0.12; ctx.shadowOffsetY = s * 0.05; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(IMG.claude, -s / 2, -s / 2, s, s); ctx.restore() }
  // ---------- caos de líneas de tiempo (lo difícil)
  function caos (ctx, t, a, rot) {
    if (a <= 0) return; ctx.save(); ctx.globalAlpha = a
    for (let r = 0; r < 26; r++) { const y = -320 + r * 92; if (y > 170 && y < 580) continue; const v = (r % 2 ? 1 : -1) * (170 + 260 * az(r, 1)), off = ((t * v) % 900 + 900) % 900; for (let i = -2; i < 4; i++) { const x = -700 + i * 900 + off + az(r, i + 5) * 300, w = 180 + 460 * az(r, i, 3), c = az(r, i, 5); ctx.fillStyle = c > 0.72 ? P.rgba(CO[2], 0.62) : c > 0.5 ? 'rgba(255,200,170,.28)' : 'rgba(255,255,255,.13)'; ctx.beginPath(); ctx.roundRect(x, y, w, 54, 14); ctx.fill(); ctx.fillStyle = c > 0.72 ? '#FFE3D2' : 'rgba(255,255,255,.5)'; for (let k = 0; k < 4; k++) { const X = x + 40 + k * w * 0.25; ctx.save(); ctx.translate(X, y + 27); ctx.rotate(Math.PI / 4); ctx.fillRect(-9, -9, 18, 18); ctx.restore() } } }
    ctx.strokeStyle = P.rgba(CO[1], 0.5); ctx.lineWidth = 5; for (let k = 0; k < 4; k++) { ctx.beginPath(); for (let i = 0; i <= 60; i++) { const x = -700 + i * 42, y = 250 + k * 380 + Math.sin(i * 0.22 + t * 3 + k) * 150 * Math.sin(i * 0.07 + k); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) } ctx.stroke() }
    ctx.restore()
  }
  // =====================================================  DETRÁS de Diego
  const capCafe = lienzo(W, H)
  // taza hecha con cuadros (dibujo propio): se arma desde abajo y echa vapor
  const TAZA = ['..CCCCCCCCCCCCCC......', '.CKKKKKKKKKKKKKKC.....', 'CKKKKKLLLLKKKKKKKCBBB.', 'WCKKKKKKKKKKKKKKCWB.BB', 'WWCCCCCCCCCCCCCCWW..BB', 'WWWWWWWWWWWWWWWWWW..BB', 'WWWWWWWWWWWWWWWWSW.BB.', 'WWWWWWWWWWWWWWWWSWBB..', '.WWWWWWWWWWWWWWSWBB...', '.WWWWWWWWWWWWWSSW.....', '..WWWWWWWWWWWSSW......', '...WWWWWWWWSSSW.......', 'DDDDDDDDDDDDDDDDDD....', '.DDDDDDDDDDDDDDDD.....'], TC = { C: '#F6EDE4', K: '#5E2F12', L: '#9A5526', W: '#E9DACB', S: '#CDB59F', B: '#DCC8B4', D: '#B98A62' }
  function taza (x, t) {
    const cel = 40, x0 = W / 2 - 9.5 * cel, y0 = 1010; if (t < 0) return
    for (let j = 0; j < TAZA.length; j++) for (let i = 0; i < 22; i++) { const c = TAZA[j][i]; if (!c || c === '.') continue; const k = P.muelle(fase(t, (13 - j) * 0.03 + az(i, j, 3) * 0.14, 0.45)); if (k <= 0) continue; const z = cel * k * 1.02; x.fillStyle = TC[c]; x.fillRect(x0 + i * cel + cel / 2 - z / 2, y0 + j * cel + cel / 2 - z / 2 - (1 - k) * 220, z, z) }
    for (let i = 0; i < 34; i++) { const u = (t * 0.55 + az(i, 1)) % 1, a = cl((t - 0.5) * 3) * Math.sin(u * Math.PI) * 0.5, z = 20 + 22 * az(i, 2), X = W / 2 - 60 + (az(i, 3) - 0.5) * 360 + Math.sin(u * 6 + i) * 40; x.globalAlpha = a; x.fillStyle = i % 3 ? '#C98B58' : '#E8B07A'; x.fillRect(Math.round(X / 20) * 20, Math.round((y0 - 10 - u * 250) / 10) * 10, z, z) } x.globalAlpha = 1
  }
  function cafe (t) { const x = capCafe.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); window.ESC.explosion.pinta(x, Math.min(2.55, t), { txt: 'CAFÉ', arriba: ['Tu mejor', 'momento'], abajo: ['del', 'día'], color: '#9A5526', tarjetas: false, celda: 12 }); taza(x, t - 0.35); return capCafe }
  function detras (ctx, t) {
    const osc = oscuro(t)
    // ---- B1 · gancho
    if (t < 3.6) {
      P.explosion(ctx, { x: 60, y: 330, w: 960, h: 250 }, { t: t - 1.4, celda: 13, color: CO, dur: 0.95, alcance: 380, semilla: 3 })
      linea(ctx, [{ s: 'Este', t: -0.2 }, { s: 'estilo', t: 0.2, peso: 800 }, { s: 'de', t: 0.56 }, { s: 'edición', t: 0.72, peso: 800 }], 574 - 34 * suave(fase(t, 1.12, 0.5)), 248, t, { px: 100, t1: 3.2, ent: 'cae', paso: 0.012 })
      corchetes(ctx, 70, 316, 940, 300, t, { t0: 1.5, t1: 2.5 })
      pal(ctx, 'PÍXEL', 540, 590, t, { t0: 1.36, t1: 3.22, px: 344, col: CO, ent: 'golpe', tr: -0.045 })
      bloques(ctx, 60, 320, 960, 280, t - 2.2, { n: 34, dur: 0.8, cel: 15, sem: 12, al: 120 })
    }
    // ---- B2 · Claude + mi propia skill
    if (t > 3.2 && t < 6.2) {
      linea(ctx, [{ s: 'y', t: 3.4 }, { s: 'yo', t: 3.5, peso: 800 }, { s: 'lo', t: 3.6 }, { s: 'hago', t: 3.68 }, { s: 'todo', t: 3.86, peso: 800 }, { s: 'desde', t: 4.1 }], 540, 150, t, { px: 82, t1: 4.92, ent: 'sube', sale: 'arriba' })
      const u = t - 4.42; if (u > 0) { const k = P.muelle(fase(u, 0, 0.7)), q = suave(fase(t, 4.98, 0.4)), s = mez(0, 450, k) * (1 - 0.6 * q); claude(ctx, 540, mez(400, 168, q), s, (1 - k) * -2.6 + 0.12 * u, 1 - suave(fase(t, 5.8, 0.2))); bloques(ctx, 300, 180, 480, 440, u - 0.05, { n: 36, dur: 0.8, cel: 16, sem: 21, al: 240 }) }
      pal(ctx, 'CLAUDE', 540, 540, t, { t0: 4.46, t1: 5.0, px: 226, col: TI, ent: 'descifra', fija: 0.045, sale: 'arriba', ds: 0.2 })
      linea(ctx, [{ s: 'con', t: 4.86 }, { s: 'mi', t: 5.12 }, { s: 'propia', t: 5.26, peso: 800 }], 540, 354, t, { px: 100, t1: 5.84, ent: 'crece', sale: 'funde', ds: 0.16 })
      pal(ctx, 'SKILL', 540, 600, t, { t0: 5.44, t1: 5.86, px: 290, col: CO, ent: 'cruza', sale: 'pix', ds: 0.22 })
    }
    // ---- B3 · fondo limpio, palabra enorme, píxeles
    if (t > 5.9 && t < 11.3) {
      linea(ctx, [{ s: 'fondo', t: 6.7, peso: 600 }], 540, 218, t, { px: 160, t1: 7.34, sale: 'lado' })
      pal(ctx, 'LIMPIO', 540, 520, t, { t0: 6.86, t1: 7.34, px: 390, col: CO, ent: 'mosaico', de: 0.42, sale: 'lado' })
      linea(ctx, [{ s: 'una', t: 7.42 }, { s: 'palabra', t: 7.56, peso: 800 }], 540, 384, t, { px: 104, t1: 8.78, ent: 'sube' })
      if (t > 7.8 && t < 9.2) { const s = mez(0.08, 1, atras(fase(t, 7.86, 0.5), 2.2)); ctx.save(); ctx.translate(540, 470); ctx.scale(s, s); ctx.translate(-540, -470); pal(ctx, 'ENORME', 540, 582, t, { t0: 7.8, t1: 8.78, px: 222, col: CO, ent: 'desliza', inc: 0.16, tr: -0.06 }); ctx.restore(); const u = sal(fase(t, 8.2, 0.35), 3) * (1 - fase(t, 8.75, 0.2)); if (u > 0) { ctx.save(); ctx.globalAlpha = u; ctx.strokeStyle = TI; ctx.lineWidth = 7; const a = 540 - 470 * u, b = 540 + 470 * u; ctx.beginPath(); ctx.moveTo(a, 268); ctx.lineTo(b, 268); ctx.moveTo(a, 242); ctx.lineTo(a, 294); ctx.moveTo(b, 242); ctx.lineTo(b, 294); ctx.stroke(); ctx.restore() } }
      P.explosion(ctx, { x: 0, y: 290, w: 1080, h: 280 }, { t: t - 9.2, celda: 13, color: CO, dur: 1.0, alcance: 440, semilla: 8 })
      linea(ctx, [{ s: 'y', t: 8.7 }, { s: 'estos', t: 8.94, peso: 800 }], 540, 316, t, { px: 112, t1: 9.72, ent: 'sube' })
      pal(ctx, 'PÍXELES', 540, 560, t, { t0: 9.17, t1: 9.78, px: 284, col: CO, ent: 'golpe', tr: -0.05, sale: 'pix', ds: 0.3 })
      linea(ctx, [{ s: 'que', t: 9.66 }, { s: 'salen', t: 9.86, peso: 800 }], 540, 350, t, { px: 116, t1: 10.8, ent: 'sube' })
      if (t > 10.2) { const ch = 'VOLANDO', w = mide(ch, 252); for (let i = 0; i < 7; i++) { const f = fase(t, 10.62 + 0.035 * i, 0.5), k = f * f; ctx.save(); const xi = 540 - w / 2 + mide(ch.slice(0, i), 252) + mide(ch[i], 252) / 2; ctx.translate(xi + (xi - 540) * 1.5 * k, 480 - 760 * k); ctx.rotate((az(i, 3) - 0.5) * 2.6 * k); ctx.scale(1 + 1.1 * k, 1 + 1.1 * k); ctx.globalAlpha = 1 - suave((f - 0.6) / 0.4); pal(ctx, ch[i], 0, 92, t, { t0: 10.26 + i * 0.03, px: 252, col: CO, ent: 'cae' }); ctx.restore() } }
    }
    // ---- B4 · dificilísimo (oscuro)
    if (t > 10.9 && t < 13.6) {
      caos(ctx, t, suave(fase(t, 11.1, 0.4)) * (1 - suave(fase(t, 12.75, 0.5))) * 0.62, 0)
      pal(ctx, 'Parece', 268, 402, t, { t0: 11.14, t1: 12.74, px: 120, peso: 600, col: '#FFF4EC', ent: 'sube' })
      const te = t - 11.56, v = te > 0 && te < 1 ? Math.sin(t * 70) * 5 * (1 - te) : 0
      pal(ctx, 'DIFICILÍSIMO', 540 + v, 540, t, { t0: 11.52, t1: 12.8, px: 162, col: NOCHE, ent: 'descifra', fija: 0.034, tr: -0.05 })
      pal(ctx, '¿verdad?', 818, 700, t, { t0: 12.42, t1: 12.86, px: 98, peso: 500, col: NOCHE, inc: 0.18, ent: 'desliza', sale: 'funde' })
    }
    // ---- B5 · ni saber editar
    if (t > 12.7 && t < 15.6) {
      linea(ctx, [{ s: 'Pues', t: 12.94 }, { s: 'no', t: 13.2, peso: 800 }, { s: 'tienes', t: 13.36 }], 540, 202, t, { px: 108, t1: 15.12, ent: 'cae', sale: 'arriba' })
      linea(ctx, [{ s: 'ni', t: 13.7 }, { s: 'que', t: 14.0 }, { s: 'saber', t: 14.16, peso: 800 }], 540, 301, t, { px: 108, t1: 15.12, ent: 'cae', sale: 'arriba' })
      pal(ctx, 'EDITAR', 540, 570, t, { t0: 14.56, t1: 15.14, px: 318, col: TI, ent: 'golpe', sale: 'pix', ds: 0.26 })
      const u = fase(t, 14.82, 0.3); if (u > 0 && t < 15.4) { const n = Math.floor(sal(u, 2) * 46), q = 1 - fase(t, 15.12, 0.2); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { ctx.globalAlpha = q * (az(i, j, 3) > 0.12 ? 1 : 0.4); ctx.fillStyle = CO[2 + (az(i, j, 9) > 0.7 ? 1 : 0)]; ctx.fillRect(540 - 552 + i * 24, 438 + j * 24 + Math.round(Math.sin(i * 0.4) * 1) * 6, 23, 23) } ctx.globalAlpha = 1 }
    }
    // ---- B6 · le enseñé este estilo a Claude
    if (t > 15.1 && t < 17.95) {
      const CA = [['ex', 190, 450, -0.12, 16.08], ['tr', 890, 440, 0.11, 16.2], ['lad', 540, 430, -0.02, 16.34]], q = suave(fase(t, 16.96, 0.42))
      CA.forEach(([n, x, y, a, t0], i) => { const k = P.muelle(fase(t, t0, 0.6)), e = k * (1 - q); if (t < t0) return; carta(ctx, mez(x, 540, q), mez(y, 330, q) + (1 - k) * 260, 262, 466, { ang: a * (1 - q) + (1 - k) * (i - 1) * 0.8, e, pinta: (c, w, h) => cubre(c, IMG[n], w, h, 1.04 + 0.05 * Math.sin(t * 2 + i)) }) })
      linea(ctx, [{ s: 'Le', t: 15.4 }, { s: 'enseñé', t: 15.56, peso: 800 }], 540, 132, t, { px: 110, t1: 16.02, ent: 'cae', sale: 'arriba' })
      linea(ctx, [{ s: 'este', t: 16.06 }, { s: 'estilo', t: 16.34, peso: 800 }, { s: 'a', t: 16.74 }], 540, 128, t, { px: 104, t1: 16.94, ent: 'cae', sale: 'arriba', ds: 0.16 })
      const u = t - 16.98; if (u > 0) { const k = P.muelle(fase(u, 0, 0.5)); claude(ctx, 540, 300, 420 * k, -1.8 * (1 - k) + 0.2 * u); bloques(ctx, 320, 120, 440, 380, u, { n: 34, cel: 16, sem: 41, al: 260 }) }
      pal(ctx, 'CLAUDE', 540, 590, t, { t0: 17.0, px: 214, col: TI, ent: 'descifra', fija: 0.03 })
    }
    // ---- cuadros que llenan el viaje de la cámara
    if ((t > 17.3 && t < 18.1) || (t > 19.15 && t < 20.05)) { const a0 = t < 18.5 ? cl((t - 17.3) * 9) * (1 - suave(fase(t, 17.78, 0.3))) : cl((t - 19.15) * 9) * (1 - suave(fase(t, 19.7, 0.32))); window.B.estelas(ctx, 900, -250, 4100, 2300, a0, 7) }
    // ---- tira de fotogramas (fuera, a la derecha): x 1900 → 4400
    if (t > 17.3 && t < 20.1) {
      const pl = suave(fase(t, 19.16, 0.45))
      for (let i = 0; i < 12; i++) { const x0 = 2200 + i * 300, y0 = 900 + (i % 2 ? 60 : -60), cx = plano(11, t).x, d = (x0 - cx) / 560, foco = Math.exp(-d * d * 2.2), x = mez(x0, 4900, pl), y = mez(y0, 900, pl), e = (0.86 + 0.34 * foco) * (1 - 0.45 * pl) * sal(fase(t, 17.42 + i * 0.02, 0.4), 3); carta(ctx, x, y, 350, 622, { e, ang: (i % 2 ? 0.05 : -0.05) * (1 - pl), r: 26, borde: 10, pinta: (c, w, h) => { cubre(c, IMG['f' + i], w, h); if (foco > 0.25) { const sy = h * ((t * 1.9 + i * 0.3) % 1); const g = c.createLinearGradient(0, sy - 120, 0, sy); g.addColorStop(0, 'rgba(240,130,90,0)'); g.addColorStop(1, 'rgba(240,130,90,' + 0.55 * foco + ')'); c.fillStyle = g; c.fillRect(0, sy - 120, w, 120); c.fillStyle = '#FFFFFF'; c.fillRect(0, sy, w, 5) } } }) }
      const cx = cam(t).x, q = 1 - fase(t, 19.2, 0.2); ctx.save(); ctx.globalAlpha = q; claude(ctx, cx - 0, 384, 170, t * 1.4); ctx.restore()
      linea(ctx, [{ s: 'lo', t: 17.62 }, { s: 'analizó', t: 17.74, peso: 800 }], cx, 218, t, { px: 112, t1: 18.1, ent: 'sube', sale: 'arriba', ds: 0.16 })
      if (t > 18.1 && t < 19.4) { ctx.save(); pal(ctx, 'FOTOGRAMA', cx, 268, t, { t0: 18.14, t1: 19.12, px: 158, col: CO, ent: 'descifra', fija: 0.03 }); linea(ctx, [{ s: 'a fotograma', t: 18.64, peso: 600 }], cx, 1450, t, { px: 128, t1: 19.12, ent: 'sube', sale: 'arriba' }); const n = Math.min(12, 1 + Math.floor(Math.max(0, t - 18.1) / 0.085)); pal(ctx, String(n).padStart(2, '0') + ' / 12', cx, 1560, t, { t0: 18.2, t1: 19.12, px: 84, fu: 'pix', col: CO[3], sombra: 0, ent: 'desliza' }); ctx.restore() }
      corchetes(ctx, cx - 250, 490, 500, 800, t, { t0: 17.75, t1: 19.1 })
    }
    // ---- B6b · y lo convertí en una SKILL
    if (t > 19.1 && t < 21.4) {
      linea(ctx, [{ s: 'y', t: 19.2 }, { s: 'lo', t: 19.34 }, { s: 'convertí', t: 19.46, peso: 800 }, { s: 'en', t: 19.92 }, { s: 'una', t: 20.28 }], 540, 327, t, { px: 98, t1: 20.96, ent: 'sube', sale: 'arriba' })
      bloques(ctx, 100, 320, 880, 260, t - 20.48, { n: 46, dur: 0.8, cel: 16, sem: 55, al: 200 })
      pal(ctx, 'SKILL', 540, 596, t, { t0: 20.4, t1: 20.98, px: 320, col: CO, ent: 'cruza', tr: -0.045 })
    }
    // ---- B7 · solo le digo
    if (t > 20.9 && t < 26.6) {
      linea(ctx, [{ s: 'Ahora', t: 21.1 }, { s: 'solo', t: 21.56, peso: 800 }, { s: 'le', t: 21.86 }, { s: 'digo:', t: 22.04, peso: 800 }], 540, -66, t, { px: 112, t1: 25.78, ent: 'cae', sale: 'funde' })
      prompt(ctx, t)
      linea(ctx, [{ s: 'por', t: 25.64 }, { s: 'ejemplo', t: 25.82, peso: 800, col: CO[2] }], 540, 506, t, { px: 104, t1: 26.5, ent: 'cae' })
    }
    // ---- B8 · listo / animación / colores / sonidos
    if (t > 26.5 && t < 31.3) {
      linea(ctx, [{ s: 'y me lo', t: 26.0 }, { s: 'entrega', t: 26.0, peso: 800 }], 540, 282, t, { px: 108, t1: 27.8, ent: 'sube', sale: 'arriba', ds: 0.18 })
      bloques(ctx, 130, 330, 820, 250, t - 27.16, { n: 40, cel: 16, sem: 61, al: 190 })
      pal(ctx, 'LISTO', 540, 590, t, { t0: 27.1, t1: 27.84, px: 372, col: CO, ent: 'cruza', sale: 'pix', ds: 0.2 })
      // animación
      linea(ctx, [{ s: 'con', t: 27.82 }, { s: 'la', t: 27.95 }], 540, 396, t, { px: 108, t1: 28.64, ent: 'sube', sale: 'arriba', ds: 0.18 })
      if (t > 28.0 && t < 29.1) { const q = 1 - fase(t, 28.66, 0.2), u = sal(fase(t, 28.1, 0.5), 2); ctx.save(); ctx.globalAlpha = q; ctx.strokeStyle = CO[1]; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 80 * u; i++) { const k = i / 80, x = -60 + 1200 * k, y = 606 - 120 * P.palabra(k * 0.8); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) } ctx.stroke(); const k = u, X = -60 + 1200 * k, Y = 606 - 120 * P.palabra(k * 0.8); ctx.fillStyle = CO[2]; ctx.translate(X, Y); ctx.rotate(Math.PI / 4); ctx.fillRect(-24, -24, 48, 48); ctx.restore() }
      'ANIMACIÓN'.split('').forEach((c, i) => { const w = mide('ANIMACIÓN', 188), x = 540 - w / 2 + mide('ANIMACIÓN'.slice(0, i), 188) + mide(c, 188) / 2, b = t > 28.05 ? Math.sin((t - 28.05) * 11 - i * 0.7) * 26 * Math.exp(-(t - 28.05) * 1.6) : 0; pal(ctx, c, x, 560 + b, t, { t0: 28.03 + i * 0.026, t1: 28.64, px: 188, col: TI, ent: 'cae', sale: 'arriba', ds: 0.18 }) })
      // colores
      linea(ctx, [{ s: 'con', t: 28.7 }, { s: 'los', t: 28.82 }], 540, 392, t, { px: 108, t1: 29.44, ent: 'sube', sale: 'arriba', ds: 0.18 })
      const DG = [CO, P.DEG.oro, P.DEG.menta, P.DEG.aurora, P.DEG.violeta, ['#FFE0EE', '#FF9CC6', '#F0428A', '#A81860', '#FFF'], CO]
      'COLORES'.split('').forEach((c, i) => { const w = mide('COLORES', 234), x = 540 - w / 2 + mide('COLORES'.slice(0, i), 234) + mide(c, 234) / 2; pal(ctx, c, x, 580, t, { t0: 28.97 + i * 0.04, t1: 29.5, px: 234, col: DG[(i + Math.floor(Math.max(0, t - 29.15) * 9)) % 7], ent: 'crece', sale: 'pix', ds: 0.2 }) })
      // sonidos
      linea(ctx, [{ s: 'y', t: 29.5 }, { s: 'hasta', t: 29.7, peso: 800 }, { s: 'los', t: 30.0 }], 540, 358, t, { px: 108, t1: 30.82, ent: 'sube', sale: 'arriba', ds: 0.18 })
      if (t > 30.0 && t < 31.2) { const u = sal(fase(t, 30.18, 0.35), 3) * (1 - suave(fase(t, 30.84, 0.28))); for (let i = -12; i < 60; i++) { const h0 = (0.25 + 0.75 * Math.abs(Math.sin(i * 0.5 + t * 9) * Math.sin(i * 0.21 - t * 5))) * 420 * u, n = Math.floor(h0 / 26); for (let j = 0; j < n; j++) { ctx.globalAlpha = 0.55 * (1 - j / 20); ctx.fillStyle = j > 9 ? CO[2] : CO[1]; ctx.fillRect(i * 26, 620 - j * 26, 22, 22) } } ctx.globalAlpha = 1 }
      pal(ctx, 'SONIDOS', 540, 570, t, { t0: 30.28, t1: 30.86, px: 236, col: CO, ent: 'golpe', sale: 'rompe' })
    }
    // ---- B9 · marca / negocio / vídeos
    if (t > 30.8 && t < 35.1) {
      linea(ctx, [{ s: 'Y', t: 31.0 }, { s: 'sirve', t: 31.2, peso: 800 }], 540, 400, t, { px: 190, t1: 31.62, ent: 'cae', sale: 'arriba', ds: 0.16 })
      linea(ctx, [{ s: 'para', t: 31.68 }, { s: 'tu', t: 31.84 }], 540, 342, t, { px: 112, t1: 32.44, col: t < 31.95 ? TI : '#FFFFFF', ent: 'sube', sale: 'arriba', ds: 0.16 })
      pal(ctx, 'MARCA', 540, 586, t, { t0: 31.96, t1: 32.5, px: 282, col: BL, ent: 'cruza', sale: 'lado', ds: 0.2 })
      linea(ctx, [{ s: 'para', t: 32.54 }, { s: 'tu', t: 32.62 }], 540, 383, t, { px: 108, t1: 33.26, col: '#FFE9DC', ent: 'sube', sale: 'arriba', ds: 0.16 })
      pal(ctx, 'NEGOCIO', 540, 572, t, { t0: 32.72, t1: 33.36, px: 208, col: NOCHE, ent: 'descifra', fija: 0.03, sale: 'rompe', ds: 0.24 })
      linea(ctx, [{ s: 'o', t: 33.36 }, { s: 'para', t: 33.46 }, { s: 'tus', t: 33.62 }, { s: 'propios', t: 33.84, peso: 800 }], 540, 284, t, { px: 108, t1: 34.6, col: t < 33.9 ? '#FFE9DC' : '#FFFFFF', ent: 'sube', sale: 'arriba', ds: 0.16 })
      pal(ctx, 'VÍDEOS', 540, 586, t, { t0: 34.16, t1: 34.66, px: 286, col: ['#FFFFFF', '#FFFFFF', '#F1E8FF', '#D3B2FF', '#FFFFFF'], ent: 'golpe', sale: 'pix', ds: 0.24 })
    }
    // ---- B10 · cambias la palabra / el color
    if (t > 34.6 && t < 37.5) {
      linea(ctx, [{ s: 'Cambias', t: 34.82 }, { s: 'la', t: 35.36 }], 540, 366, t, { px: 112, t1: 36.02, ent: 'cae', sale: 'arriba', ds: 0.18 })
      const L = ['PÍXEL', 'CAFÉ', 'MODA', 'VIAJES', 'PALABRA'], k = t < 35.5 ? -1 : Math.min(4, Math.floor((t - 35.5) / 0.085))
      if (k >= 0 && t < 36.5) { const d = k < 4 ? ((t - 35.5) % 0.085) / 0.085 : 1, off = (1 - sal(d, 2)) * 120; ctx.save(); pal(ctx, L[k], 540, 570 + off, t, { t0: 0, t1: 36.04, px: k === 4 ? 214 : 250, col: k === 4 ? CO : TI, ent: 'funde', sale: 'rompe', ds: 0.24 }); ctx.restore(); corchetes(ctx, 60, 400, 960, 200, t, { t0: 35.48, t1: 36.0 }) }
      linea(ctx, [{ s: 'cambias', t: 36.12 }, { s: 'el', t: 36.42 }], 540, 366, t, { px: 112, t1: 37.3, ent: 'cae', sale: 'arriba', ds: 0.18 })
      const DG = [CO, P.DEG.aurora, P.DEG.menta, P.DEG.violeta, P.DEG.oro, CO], m = Math.min(5, Math.max(0, Math.floor((t - 36.66) / 0.11))); pal(ctx, 'COLOR', 540, 586, t, { t0: 36.54, t1: 37.3, px: 280, col: DG[m], ent: 'golpe', sale: 'rompe' })
      if (t > 36.6 && t < 37.7) DG.slice(0, 5).forEach((D, i) => { const e = P.muelle(fase(t, 36.62 + i * 0.05, 0.5)) * (1 - suave(fase(t, 37.3, 0.25))), s = 92 * e * (m === i ? 1.25 : 1), x = 540 + (i - 2) * 128, y = 200; if (e > 0.01) { const g = ctx.createLinearGradient(x - s / 2, y - s / 2, x + s / 2, y + s / 2); g.addColorStop(0, D[1]); g.addColorStop(1, D[3]); ctx.fillStyle = g; ctx.fillRect(x - s / 2, y - s / 2, s, s) } })
    }
    // ---- B11 · te deshaces tú en píxeles, como yo
    if (t > 37.2 && t < 40.5) {
      linea(ctx, [{ s: 'o', t: 37.36 }, { s: 'te', t: 37.46 }, { s: 'deshaces', t: 37.84, peso: 800 }, { s: 'tú', t: 38.4, peso: 800, col: CO[2] }], 540, 276, t, { px: 106, t1: 39.36, ent: 'sube', sale: 'arriba', ds: 0.18 })
      pal(ctx, 'EN PÍXELES', 540, 470, t, { t0: 38.6, t1: 39.36, px: 190, col: CO, ent: 'mosaico', de: 0.5, sale: 'pix', ds: 0.3 })
      linea(ctx, [{ s: 'como', t: 39.45 }], 540, 283, t, { px: 112, t1: 40.06, ent: 'cae', sale: 'arriba', ds: 0.18 })
      pal(ctx, 'YO', 540, 590, t, { t0: 39.74, t1: 40.1, px: 400, col: CO, ent: 'cruza', sale: 'pix', ds: 0.24 })
    }
    // ---- B12 · guía y skill gratis
    if (t > 40.0 && t < 42.8) {
      linea(ctx, [{ s: 'La', t: 40.2 }, { s: 'guía', t: 40.42, peso: 800 }, { s: 'y', t: 40.74 }, { s: 'la', t: 40.96 }, { s: 'skill', t: 41.1, peso: 800 }, { s: 'son', t: 41.4 }], 540, 372, t, { px: 104, t1: 42.28, ent: 'sube', sale: 'arriba', ds: 0.2 })
      bloques(ctx, 60, 390, 960, 220, t - 41.9, { n: 50, dur: 0.9, cel: 17, sem: 71, al: 260 })
      pal(ctx, 'GRATIS', 540, 612, t, { t0: 41.82, t1: 42.32, px: 282, col: CO, ent: 'golpe', sale: 'pix', ds: 0.24 })
    }
    // ---- B13 · CTA
    if (t > 42.3) {
      P.explosion(ctx, { x: 60, y: 330, w: 960, h: 250 }, { t: t - 42.9, celda: 13, color: ['#FFFFFF', '#FFE9DC', '#FFC9AC', '#FF9A6E', '#FFFFFF'], dur: 1.1, alcance: 460, semilla: 5 })
      // rayos de luz que salen de la palabra
      const ry = cl((t - 42.92) / 0.35) * (0.8 + 0.2 * Math.sin(t * 3)); if (ry > 0) { ctx.save(); ctx.translate(540, 470); ctx.rotate((t - 42.9) * 0.12); for (let i = 0; i < 18; i++) { ctx.rotate(Math.PI / 9); const g = ctx.createLinearGradient(0, 0, 0, -1250); g.addColorStop(0, 'rgba(255,240,228,' + 0.22 * ry + ')'); g.addColorStop(1, 'rgba(255,240,228,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-95 - 45 * (i % 2), -1250); ctx.lineTo(95 + 45 * (i % 2), -1250); ctx.lineTo(14, 0); ctx.fill() } ctx.restore() }
      pal(ctx, 'Comenta', 540, 250, t, { t0: 42.46, px: 138, peso: 800, col: '#FFFFFF', sombra: 1, ent: 'cae', paso: 0.018 })
      pal(ctx, 'PÍXEL', 540, 590, t, { t0: 42.87, px: 352, col: ['#FFFFFF', '#FFFFFF', '#FFF4EC', '#FFDCC8', '#FFFFFF'], ent: 'golpe', tr: -0.045 })
    }
  }
  // ---------- prompt que se escribe (con las palabras de Diego)
  const ESC_P = [['Hazme ', 22.55, 22.75], ['un ', 22.76, 22.86], ['gancho ', 22.88, 23.22], ['con ', 23.26, 23.46], ['un ', 23.5, 23.62], ['estilo ', 23.66, 23.88], ['píxel ', 23.92, 24.26], ['que ', 24.32, 24.5], ['diga ', 24.56, 24.8], ['CAFÉ', 24.9, 25.25]]
  const PROMPT = ESC_P.map(p => p[0]).join('')
  function escritas (t) { let n = 0; for (const [s, a, b] of ESC_P) { if (t < a) break; n += Math.min(s.length, Math.ceil((t - a) / (b - a) * s.length + 0.01)) } return Math.min(PROMPT.length, n) }
  function prompt (ctx, t) {
    const k = P.muelle(fase(t, 22.0, 0.7)), q = suave(fase(t, 25.98, 0.4)); if (t < 22 || q >= 1) return
    const x = 540, y = 190, w = 1000, h = 430
    ctx.save(); ctx.translate(x, y); ctx.scale(mez(0.3, 1, k) * (1 + 0.6 * q), mez(0.3, 1, k) * (1 + 0.6 * q)); ctx.globalAlpha = cl((t - 22) * 7) * (1 - q)
    ctx.shadowColor = 'rgba(90,40,20,.30)'; ctx.shadowBlur = 70; ctx.shadowOffsetY = 34; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 54); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = P.rgba(CO[2], 0.35); ctx.lineWidth = 4; ctx.stroke()
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(IMG.claude, -w / 2 + 40, -h / 2 + 34, 84, 84); ctx.fillStyle = TI; ctx.font = FF(56, 800); ctx.letterSpacing = '-1.5px'; ctx.fillText('Claude', -w / 2 + 142, -h / 2 + 96)
    // texto en líneas
    const n = escritas(t), px = 82, L = ['Hazme un gancho con', 'un estilo píxel que', 'diga CAFÉ']; ctx.font = FF(px, 600); ctx.letterSpacing = -px * 0.03 + 'px'; let c = 0, cx = 0, cy = 0
    L.forEach((s, i) => { const vis = Math.max(0, Math.min(s.length, n - c)); const yy = -h / 2 + 206 + i * 84, xx = -w / 2 + 50; if (vis > 0) { let pre = s.slice(0, vis); if (i === 2) { const a = pre.slice(0, 5), b = pre.slice(5); ctx.fillStyle = '#2A2422'; ctx.fillText(a, xx, yy); if (b) { const aw = ctx.measureText(a).width; ctx.font = FF(px, 800); const g = ctx.createLinearGradient(xx + aw, yy - 60, xx + aw + 220, yy); g.addColorStop(0, '#E39A62'); g.addColorStop(0.5, '#9A5526'); g.addColorStop(1, '#5E2F12'); ctx.fillStyle = g; ctx.fillText(b, xx + aw, yy); cx = xx + aw + ctx.measureText(b).width } else cx = xx + ctx.measureText(a).width; cy = yy } else { ctx.fillStyle = '#2A2422'; ctx.fillText(pre, xx, yy); cx = xx + ctx.measureText(pre).width; cy = yy } } c += s.length + (i < 2 ? 1 : 0) })
    if (cy && (t % 0.6 < 0.36 || t < 25.3)) { ctx.fillStyle = CO[2]; ctx.fillRect(cx + 10, cy - 66, 7, 82) } else if (!cy) { ctx.fillStyle = '#B9AFA8'; ctx.fillText('¿Qué hacemos hoy?', -w / 2 + 50, -h / 2 + 206) }
    // botón de enviar
    const pr = t > 25.62 ? 1 - 0.22 * Math.sin(cl((t - 25.62) / 0.2) * Math.PI) : 1, bx = w / 2 - 84, by = h / 2 - 78, lis = fase(t, 25.2, 0.2); ctx.translate(bx, by); ctx.scale(pr, pr); ctx.fillStyle = lis > 0.5 ? CO[2] : '#E4DDD8'; ctx.beginPath(); ctx.arc(0, 0, 50, 0, 7); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -22); ctx.moveTo(-18, -4); ctx.lineTo(0, -22); ctx.lineTo(18, -4); ctx.stroke(); ctx.letterSpacing = '0px'; ctx.restore()
    if (t > 25.66 && t < 26.2) { const u = fase(t, 25.66, 0.4); ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = CO[2]; ctx.lineWidth = 10 * (1 - u); ctx.beginPath(); ctx.arc(x + w / 2 - 84, y + h / 2 - 78, 50 + 130 * sal(u, 3), 0, 7); ctx.stroke(); ctx.restore() }
  }
  // =====================================================  DELANTE (nunca sobre la cara)
  function delante (ctx, t) {
    etiqueta(ctx, 'está muy', 800, 178, t, { t0: 9e9 })
    if (t < 3.6) { etiqueta(ctx, 'muy viral', 770, 1010, t, { t0: 2.36, t1: 3.2, px: 118, ang: -0.1, lado: 1 }); if (t > 1.74) linea(ctx, [{ s: 'está', t: 1.8, peso: 800 }], 150, 1000, t, { px: 112, t1: 3.2, ent: 'crece' }) }
    // el móvil con la pieza CAFÉ a la izquierda
    if (t > 27.2 && t < 31.4) { const q = suave(fase(t, 30.88, 0.36)), k = P.muelle(fase(t, 27.28, 0.7)); movil(ctx, t, 128 - 620 * q - (1 - k) * 560, 1330, 0.27, -0.09 - (1 - k) * 0.5 + 0.02 * Math.sin(t * 1.7)) }
    // la guía real en el móvil y la skill
    if (t > 40.2 && t < 42.8) {
      const q = suave(fase(t, 42.28, 0.34)), k1 = sal(fase(t, 40.32, 0.6), 4), k2 = sal(fase(t, 41.0, 0.55), 4), b = Math.sin(t * 2.2) * 7, gl = 0.75 + 0.25 * Math.sin(t * 5)
      const halo = (x, y, w, h, a) => { ctx.save(); ctx.globalAlpha = a * gl; const g = ctx.createRadialGradient(x, y, 20, x, y, Math.max(w, h) * 0.85); g.addColorStop(0, 'rgba(255,120,70,.38)'); g.addColorStop(0.5, 'rgba(255,120,70,.12)'); g.addColorStop(1, 'rgba(255,120,70,0)'); ctx.fillStyle = g; ctx.fillRect(x - w * 1.4, y - h, w * 2.8, h * 2); ctx.restore() }
      const X1 = 270 - q * 900, Y1 = 1290 + (1 - k1) * 1000 + b, X2 = 812 + q * 900, Y2 = 1230 + (1 - k2) * 900 - b
      if (t > 40.32) { halo(X1, Y1, 440, 840, cl((t - 40.4) * 5) * (1 - q)); carta(ctx, X1, Y1, 440, 800, { ang: -0.07 - (1 - k1) * 0.4, r: 54, borde: 16, fondo: '#120F14', pinta: (c, w, h) => { const I = IMG.guia, k = w / I.width, sc = suave(fase(t, 41.55, 0.9)) * 420; c.imageSmoothingQuality = 'high'; c.drawImage(I, 0, -sc, w, I.height * k); const lu = fase(t, 40.75, 0.6); if (lu > 0 && lu < 1) { const cx = -200 + lu * (w + 400), g = c.createLinearGradient(cx - 120, 0, cx + 120, 100); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h) } } }) }
      if (t > 41.0) { halo(X2, Y2, 380, 460, cl((t - 41.05) * 5) * (1 - q)); carta(ctx, X2, Y2, 370, 450, { ang: 0.08 + (1 - k2) * 0.5, r: 54, borde: 14, fondo: '#1B151B', pinta: (c, w, h) => { const g = c.createRadialGradient(w / 2, 140, 10, w / 2, 140, 300); g.addColorStop(0, 'rgba(255,120,70,.65)'); g.addColorStop(1, 'rgba(255,120,70,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.imageSmoothingQuality = 'high'; c.save(); c.translate(w / 2, 150); c.rotate((t - 41) * 0.5); c.drawImage(IMG.claude, -105, -105, 210, 210); c.restore(); c.textAlign = 'center'; c.fillStyle = '#FFFFFF'; c.font = FF(56, 800); c.letterSpacing = '-2px'; c.fillText('estilo-pixel', w / 2, 330); c.letterSpacing = '0px'; c.fillStyle = CO[1]; c.font = FF(44, 0, 'pix'); c.fillText('SKILL', w / 2, 395) } }) }
    }
    // CTA: campo de comentario
    if (t > 42.3) comentario(ctx, t)
  }
  function movil (ctx, t, x, y, e, ang) { carta(ctx, x, y, W, H, { e, ang, r: 110, borde: 34, pinta: c => c.drawImage(cafe(1.15 + ((t - 27.2) * 0.42) % 1.4), 0, 0) }) }
  function comentario (ctx, t) {
    const k = P.muelle(fase(t, 42.5, 0.6)); if (k <= 0) return; const env = fase(t, 43.5, 0.4), x = 540, y = 1010 + (1 - k) * 520, w = 980, h = 200, lat2 = 1 + 0.035 * Math.sin(env * Math.PI)
    ctx.save(); ctx.globalAlpha = cl((t - 42.5) * 8); ctx.translate(x, y); ctx.scale(lat2, lat2)
    ctx.shadowColor = 'rgba(255,236,222,.9)'; ctx.shadowBlur = 60 + 24 * Math.sin(t * 5); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 100); ctx.fill(); ctx.shadowColor = 'rgba(70,15,0,.5)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetY = 0
    // foto con aros que laten
    const ax = -w / 2 + 108; for (let i = 0; i < 2; i++) { const u = ((t * 0.9 + i * 0.5) % 1); ctx.globalAlpha = cl((t - 42.5) * 8) * (1 - u) * 0.8; ctx.strokeStyle = CO[2]; ctx.lineWidth = 9 * (1 - u); ctx.beginPath(); ctx.arc(ax, 0, 92 + 46 * u, 0, 7); ctx.stroke() } ctx.globalAlpha = cl((t - 42.5) * 8)
    const g = ctx.createLinearGradient(ax - 95, -95, ax + 95, 95); g.addColorStop(0, '#FFB27A'); g.addColorStop(0.5, '#E0683F'); g.addColorStop(1, '#8F2A14'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ax, 0, 94, 0, 7); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ax, 0, 85, 0, 7); ctx.fill(); ctx.save(); ctx.beginPath(); ctx.arc(ax, 0, 79, 0, 7); ctx.clip(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(IMG.perfil, ax - 79, -79, 158, 158); ctx.restore()
    const s = 'PÍXEL', n = t < 42.9 ? 0 : Math.min(5, 1 + Math.floor((t - 42.9) / 0.085)), px = 112; ctx.font = FF(px, 800); ctx.letterSpacing = -px * 0.035 + 'px'; let cx = -w / 2 + 228
    if (n) { ctx.fillStyle = CO[2]; ctx.fillText(s.slice(0, n), cx, 41); cx += ctx.measureText(s.slice(0, n)).width } else { ctx.font = FF(66, 500); ctx.fillStyle = '#A79E98'; ctx.fillText('Añade un comentario…', cx, 24) }
    if (n && t % 0.6 < 0.36) { ctx.fillStyle = CO[2]; ctx.fillRect(cx + 10, -54, 9, 108) }
    const b = fase(t, 43.32, 0.2), pr = t > 43.5 ? 1 - 0.24 * Math.sin(cl((t - 43.5) / 0.2) * Math.PI) : 1; if (n) { ctx.translate(w / 2 - 104, 0); ctx.scale(pr * (0.6 + 0.4 * atras(b)), pr * (0.6 + 0.4 * atras(b))); ctx.fillStyle = b > 0 ? '#17141A' : '#EAE3DE'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, 7); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -30); ctx.moveTo(-25, -5); ctx.lineTo(0, -30); ctx.lineTo(25, -5); ctx.stroke() }
    ctx.letterSpacing = '0px'; ctx.restore()
    if (env > 0 && env < 1) { ctx.save(); ctx.globalAlpha = 1 - env; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 14 * (1 - env); ctx.beginPath(); ctx.arc(x + w / 2 - 104, y, 70 + 190 * sal(env, 3), 0, 7); ctx.stroke(); ctx.restore() }
    // el mensaje que le llega: guía + skill
    const m = P.muelle(fase(t, 43.66, 0.6)); if (m > 0) carta(ctx, 540, 1304 + (1 - m) * 260, 840, 236, { e: mez(0.7, 1, m), a: cl((t - 43.66) * 8), r: 48, borde: 8, fondo: '#17121A', pinta: (c, w2, h2) => { const I = IMG.guia; c.imageSmoothingQuality = 'high'; c.save(); c.beginPath(); c.roundRect(22, 22, 190, 192, 30); c.clip(); c.drawImage(I, 0, 170, I.width, I.width * 1.01, 22, 22, 190, 192); c.restore(); c.fillStyle = '#FFFFFF'; c.font = FF(70, 800); c.letterSpacing = '-2.4px'; c.fillText('Guía + skill', 244, 112); c.fillStyle = CO[1]; c.font = FF(50, 600); c.letterSpacing = '-1.2px'; c.fillText('Estilo píxel, gratis', 246, 178); c.letterSpacing = '0px' } })
    if (m > 0) bloques(ctx, 120, 1180, 840, 236, t - 43.72, { n: 34, cel: 15, sem: 88, al: 150, col: ['#FFFFFF', '#FFFFFF', '#FFE9DC', '#FFC9AC', '#FFFFFF'] })
    etiqueta(ctx, 'y te las envío', 672, 1142, t, { t0: 43.5, px: 92, ang: -0.05, lado: 1, col: ['#FFFFFF', '#2A1E24', '#17121A', '#0E0B10', '#FFFFFF'] })
  }
  // =====================================================  CUADRO
  const som = lienzo(90, 160), capP = lienzo(W, H)
  function pinta (ctx, t, A) {
    const c = cam(t), f = fondo(ctx, t, c), up = uPers(t), fuera = c.x > 1500
    const z = capP.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = 1; z.fillStyle = '#EEEAE6'; z.fillRect(0, 0, W, H); if (!fuera) { pon(z, c); z.globalAlpha = up > 0 && t > 1 ? 1 - suave(up / 0.25) : 1; z.imageSmoothingQuality = 'high'; z.drawImage(A.p, 0, 0, W, H) }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(capP, 0, 0); ctx.globalCompositeOperation = 'source-over'; pon(ctx, c)
    detras(ctx, t)
    pon(ctx, c); ctx.globalAlpha = 1
    if (!fuera) {
      // sombra de Diego sobre las palabras
      const s = som.getContext('2d'); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, 90, 160); s.drawImage(A.o, 0, 0, 90, 160); s.globalCompositeOperation = 'source-in'; s.fillStyle = 'rgba(40,12,4,1)'; s.fillRect(0, 0, 90, 160); ctx.globalAlpha = 0.2 * (1 - cl(up * 4)); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(som, 10, 14, W, H); ctx.globalAlpha = 1
      if (up > 0.002) deshace(ctx, A.o, up, t < 1 ? 'centro' : t < 39.42 ? 'sube' : 'cae'); else ctx.drawImage(A.o, 0, 0, W, H)
    }
    delante(ctx, t)
    // CAFÉ a pantalla completa y vuelta al móvil
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1
    const dest = capCam(t)
    if (dest) ctx.drawImage(dest, 0, 0)
  }
  // ---------- capas de pantalla completa
  const capA = lienzo(W, H)
  function capCam () { return null }
  const capH = lienzo(W, H)
  const uAura = t => t < 1.4 ? fase(t, 0.34, 0.86) : t < 6.4 ? 1 - fase(t, 5.82, 0.36) : fase(t, 6.6, 0.8)
  function casa (t, A) { // el vídeo de casa, con la cámara sujeta para no enseñar los bordes
    const x = capH.getContext('2d'), c = cam(t), z = Math.max(c.z, 1.03), c2 = Object.assign({}, c, { z, x: Math.max(59 + 540 / z, Math.min(1132 - 540 / z, c.x)), y: Math.max(-2 + 960 / z, Math.min(1925 - 960 / z, c.y)) })
    pon(x, c2); x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; x.drawImage(A.h, -240, -300, 1560, 2460)
    x.setTransform(1, 0, 0, 1, 0, 0); const g = x.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, 'rgba(20,10,4,.50)'); g.addColorStop(1, 'rgba(20,10,4,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 900); pon(x, c2)
    if (t < 2) linea(x, [{ s: 'Este', t: -0.2 }, { s: 'estilo', t: 0.2, peso: 800 }, { s: 'de', t: 0.56 }, { s: 'edición', t: 0.72, peso: 800 }], 574, 248, t, { px: 100, col: '#FFF8F1', sombra: 2, ent: 'cae', paso: 0.012 })
    else pal(x, 'Mira', 580, 420, t, { t0: 6.04, px: 330, col: ['#FFFFFF', '#FFFFFF', '#FFE9DA', '#F6B893', '#FFFFFF'], sombra: 1.6, ent: 'golpe' })
    return capH
  }
  function cuadro (ctx, t, A) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
    if (A.h && (t < 1.25 || (t > 5.8 && t < 7.45))) {
      const u = uAura(t); if (u <= 0.001) { ctx.drawImage(casa(t, A), 0, 0); return }
      if (u < 1) { const x = capA.getContext('2d'); pinta(x, t, A); const c = cam(t), M = window.B.matizAura(k => { k.translate(W / 2, H / 2); k.scale(c.z, c.z); k.translate(-c.x, -c.y); k.drawImage(A.o, 0, 0, W, H) }); window.B.aura(ctx, casa(t, A), capA, M, u, { t }); return }
    }
    if (t >= 25.84 && t < 27.42) {
      const u = fase(t, 25.84, 0.7), v = fase(t, 26.84, 0.56), cf = cafe(Math.max(0.02, t - 25.96)), MARR = ['#FFE9C9', '#E8B07A', '#A9632E', '#5E2F12', '#FFF1DC'], y = capCafe.getContext('2d')
      linea(y, [{ s: 'Y me lo', t: 26.2 }, { s: 'entrega', t: 26.56, peso: 800 }], W / 2, 270, t, { px: 100, ent: 'sube' })
      if (u < 1) { const x = capA.getContext('2d'); pinta(x, t, A); P.celdas(ctx, capA, cf, u, { celda: 14, modo: 'barrido', color: MARR, vivo: true, semilla: 5 }); return }
      if (v <= 0) { ctx.drawImage(cf, 0, 0); return }
      const x = capA.getContext('2d'); pinta(x, t, A); P.celdas(ctx, cf, capA, v, { celda: 14, modo: 'barrido', color: CO, vivo: true, semilla: 9 }); return
    }
    pinta(ctx, t, A)
  }
  // ---------- desenfoque de movimiento: varias pasadas cuando la cámara o las letras corren
  const RAP = [[1.36, 1.6], [5.44, 5.66], [20.4, 20.66], [27.1, 27.3], [31.96, 32.2], [39.74, 39.95], [42.87, 43.05]]
  function pasadas (t) { const a = cam(t), b = cam(t + 1 / 60); let d = 0; for (const [x, y] of [[0, 0], [1080, 1920], [540, 700]]) { const X = aPant(a, x, y), Y = aPant(b, x, y); if (Math.abs(a.x - b.x) > 400) return 14; d = Math.max(d, Math.hypot(X[0] - Y[0], X[1] - Y[1])) } let n = d > 7 ? Math.min(16, Math.ceil(d / 6)) : 1; for (const [p, q] of RAP) if (t >= p && t < q) n = Math.max(n, 5); if (t < 1.22 || (t > 5.8 && t < 7.42) || (t > 25.84 && t < 27.42)) n = 1; return n }
  const sub = lienzo(W, H)
  let FR = 0, acum = null
  function dibuja (t, A) {
    const c = document.getElementById('c'), x = c.getContext('2d', { willReadFrequently: true }), n = pasadas(t); if (n === 1) { cuadro(x, t, A); return n }
    // media exacta con lienzo de acumulación
    const s = sub.getContext('2d'); for (let i = 0; i < n; i++) { cuadro(s, Math.max(0, t + (i / n - 0.5) * 0.62 / 60), A); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1 / (i + 1); x.drawImage(sub, 0, 0) } x.globalAlpha = 1; return n
  }
  const bm = async u => createImageBitmap(await (await fetch(u)).blob(), { premultiplyAlpha: 'premultiply' })
  const pre = new Map(); const trae = n => { if (!pre.has(n)) { const k = String(n).padStart(5, '0'); pre.set(n, Promise.all([bm('/trabajo/f/p/' + k + '.jpg'), bm('/trabajo/f/o2/' + k + '.webp'), (n <= 95 || (n >= 345 && n <= 460)) ? bm('/trabajo/f/h/' + k + '.jpg') : null])) } return pre.get(n) }
  window.fotograma = async (n, paso = 1, tipo = 'image/jpeg', q = 0.97) => {
    const p = trae(n); for (let i = 1; i <= 3; i++) if (n + i * paso < 2689) trae(n + i * paso)
    const [P_, O, Ho] = await p; dibuja(n / 60, { p: P_, o: O, h: Ho }); pre.delete(n); P_.close(); O.close(); if (Ho) Ho.close()
    return document.getElementById('c').toDataURL(tipo, q)
  }
  window.listo = (async () => {
    await Promise.all(['500 80px "Inter Display"', '600 80px "Inter Display"', '800 80px "Inter Display"', '80px "Tesela Pixel"'].map(f => document.fonts.load(f, 'ÁÉáéñ¿PX')))
    await Promise.all([carga('claude', 'img/claude-logo.png'), carga('guia', 'img/guia.png'), carga('perfil', 'img/perfil.jpg'), carga('ex', 'img/01-explosion.jpg'), carga('pe', 'img/02-persona.jpg'), carga('lad', 'img/03-lados.jpg'), carga('tr', 'img/04-transicion.jpg'), ...Array.from({ length: 12 }, (_, i) => carga('f' + i, 'img/fot-' + i + '.jpg'))]); return true
  })()
  window.cam = cam; window.pasadas = pasadas
})()
