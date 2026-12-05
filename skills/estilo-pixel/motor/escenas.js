/* Escenas del estilo píxel. Cada una: dur (s) y pinta(ctx, t, op). Cuadro 1080×1920. Los ajustes (op) se explican en SKILL.md. */
(function (g) {
  'use strict'
  const P = g.PX, { W, H, cl, mez, fase, sal } = P, PF = px => `${px}px "Tesela Pixel",monospace`
  const ROJO = '#E8471C', TINTA = '#17141A'
  // ---------- contenido propio para las tarjetas
  const TJ = k => { const D = P.degradado(['coral', 'aurora', 'violeta'][k]); return (c, w, h) => { const G = c.createLinearGradient(0, 0, w, h); G.addColorStop(0, D[1]); G.addColorStop(.5, D[2]); G.addColorStop(1, D[3]); c.fillStyle = G; c.fillRect(0, 0, w, h); const g2 = c.createRadialGradient(w * .2, h * .1, 0, w * .2, h * .1, w); g2.addColorStop(0, 'rgba(255,255,255,.5)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'
    if (k === 0) { c.globalAlpha = .95; for (let i = 0; i < 15; i++) { const a = (.16 + .6 * Math.abs(Math.sin(i * .9 + .5) * Math.sin(i * .37 + 1))) * h * .6; c.beginPath(); c.roundRect(w * .1 + i * w * .055, h / 2 - a / 2, w * .028, a, 9); c.fill() } }
    if (k === 1) { c.globalAlpha = .92; c.beginPath(); c.arc(w / 2, h / 2, w * .2, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = D[3]; c.beginPath(); c.moveTo(w * .45, h / 2 - w * .09); c.lineTo(w * .45, h / 2 + w * .09); c.lineTo(w * .6, h / 2); c.fill() }
    if (k === 2) { for (let i = 0; i < 4; i++) { c.globalAlpha = [.95, .6, .8, .45][i]; c.beginPath(); c.roundRect(w * [.12, .12, .3, .2][i], h * (.28 + i * .13), w * [.62, .4, .5, .34][i], h * .07, 20); c.fill() } c.globalAlpha = 1; c.fillRect(w * .52, h * .22, 4, h * .58) } c.globalAlpha = 1 } }
  const CARDS = [TJ(0), TJ(1), TJ(2)]
  let aux = null
  // ---------- 1 · explosión: el estilo de las referencias, recreado con arte propio
  function explosionPalabra (ctx, t, op = {}) {
    const col = op.color || ROJO, base = P.degradado(col)[2], celda = op.celda || 12, txt = op.txt || 'PÍXEL'
    const z = P.zoom(t), fl = 1 - fase(t, 0, 0.16)
    if (!aux) aux = P.lienzo(W, H)
    const a = aux.getContext('2d'); a.setTransform(1, 0, 0, 1, 0, 0); P.plato(a)
    const tw = t - 0.5, px = Math.min(250, 250 * 760 / P.ancho(txt, 250, 800)), wp = P.ancho(txt, px, 800), caja = { x: W / 2 - wp / 2, y: 460, w: wp, h: 190 }
    // velo del color de la palabra sobre el plató
    const hl = P.halo(tw); if (tw > 0 && hl > 0.01) { const r = a.createRadialGradient(W / 2, 560, 40, W / 2, 560, 720); r.addColorStop(0, P.rgba(base, 0.3 * hl)); r.addColorStop(1, P.rgba(base, 0)); a.fillStyle = r; a.fillRect(0, 0, W, 1400) }
    if (op.pixeles !== false) P.explosion(a, caja, { t: tw, celda, color: col, dur: op.durPix || 0.85, turb: op.turb == null ? 0.35 : op.turb, pasoFps: op.fps || 0, semilla: op.semilla || 3, forma: op.forma || 0 })
    const ox = W / 2, oy = 1180; a.save(); a.translate(ox, oy); a.scale(z, z); a.translate(-ox, -oy)
    a.fillStyle = 'rgba(40,30,50,.16)'; if (op.sujetoImg || op.mascota) { a.beginPath(); a.ellipse(W / 2 + 60, 1460, 270, 26, 0, 0, 7); a.fill() }
    const M = (explosionPalabra.m = explosionPalabra.m || P.lienzo(480, 400)), mx = M.getContext('2d'); mx.clearRect(0, 0, 480, 400); if (op.sujetoImg) { const I = op.sujetoImg, k = Math.min(720 / I.width, 700 / I.height); a.imageSmoothingQuality = 'high'; a.drawImage(I, W / 2 + 60 - I.width * k / 2, 1476 - I.height * k, I.width * k, I.height * k) } else if (op.mascota) { P.tesela(mx, 0, 30, 30, { t, fps: 8 }); a.imageSmoothingQuality = 'high'; a.drawImage(M, W / 2 - 240 + 60, 1090) }; a.restore()
    a.save(); a.translate(ox, oy); a.scale(mez(1, z, 0.25), mez(1, z, 0.25)); a.translate(-ox, -oy)
    const ar = op.arriba || ['Edita en', 'estilo']; P.cae(a, ar[0] || '', 318, 388, t - 0.1, { px: 62 }); P.cae(a, ar[1] || '', 775, 388, t - 0.2, { px: 62 })
    a.restore()
    // mecha que sube
    const m = fase(t, 0.37, 0.16); if (m > 0 && m < 1) { const y0 = 1130, y1 = 560, hd = mez(y0, y1, sal(m, 2)), tl = mez(y0, y1, cl(m * 1.5 - 0.55)); P.guia(a, [[W / 2, tl], [W / 2 + 2, (tl + hd) / 2], [W / 2, hd]], 0.5, { color: base, grosor: 12, largo: 1 }) }
    P.gran(a, txt, W / 2, 560, tw, { px, color: col })
    ;(op.abajo || ['con', 'Claude']).slice(0, 2).forEach((s, i, v) => P.desliza(a, s, v.length < 2 ? 388 : 388 + i * (40 + P.ancho(v[0], 62, 600)), 762, t - 1.03 - i * 0.13, { px: 62 }))
    // tarjetas en escalera, 0,1 s entre una y otra
    const PT = [[250, 910, -0.07], [205, 1150, 0.06], [300, 1400, -0.03]]
    PT.forEach((p, i) => { const tc = t - 1 - i * 0.1; if (tc <= 0) return; const fon = { c: P.borrosa(a.canvas, 26), w: W, h: H }; if (op.tarjetas === false) return; const IMT = op.imagenes && op.imagenes[i]; P.tarjeta(a, IMT ? (c, w, h) => { const k = Math.max(w / IMT.width, h / IMT.height); c.drawImage(IMT, (w - IMT.width * k) / 2, (h - IMT.height * k) / 2, IMT.width * k, IMT.height * k) } : CARDS[i], p[0], p[1], 200 + i * 16, 260 + i * 18, { ang: p[2], esc: P.muelle(fase(tc, 0, 1), 1), des: 25 * (1 - fase(tc, 0, 0.17)), expo: 1.3 * (1 - sal(fase(tc, 0, 0.45), 2)), fondo: fon }) })
    P.guia(a, [[250, 700], [190, 900], [215, 1150], [360, 1430], [560, 1600]], fase(t, 0.93, 0.62), { color: base, grosor: 12 })
    const s = fase(t, 1.5, 0.3); if (s > 0 && s < 1) for (let i = 0; i < 5; i++) { const an = 0.1 + i * 0.42, r0 = mez(10, 90, sal(s)), r1 = mez(40, 110, sal(s)); a.strokeStyle = base; a.lineWidth = 7 * (1 - s); a.beginPath(); a.moveTo(560 + Math.cos(an) * r0, 1610 + Math.sin(an) * r0); a.lineTo(560 + Math.cos(an) * r1, 1610 + Math.sin(an) * r1); a.stroke() }
    ctx.drawImage(a.canvas, 0, 0, W, H)
    if (fl > 0.01) { ctx.save(); ctx.globalAlpha = fl * 0.6; ctx.drawImage(P.borrosa(a.canvas, 18 * fl + 2), 0, 0, W, H); ctx.globalAlpha = fl * 0.75; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore() }
  }
  // ---------- 2 · la persona se vuelve píxeles y se monta la mascota
  function persona (ctx, t, op = {}) {
    const DG = P.degradado(op.color || 'coral'), src = (persona.s = persona.s || P.lienzo(W, H)), x = src.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#100C14'; x.fillRect(0, 0, W, H)
    const z = 1 + .05 * fase(t, 0, 1.9), fu = op.imagen ? op.imagen(Math.min((op.nImagenes || 45) - 1, Math.floor(t * 30))) : null; if (fu) x.drawImage(fu, W / 2 - W * z / 2, H * .46 - H * .46 * z, W * z, H * z)
    const u = fase(t, 0.72, 1.2), FO = (persona.f = persona.f || P.lienzo(W, H)), fx = FO.getContext('2d'); P.fondo(fx, DG, t, { base: '#0A0709', fuerza: .75 })
    if (u <= 0) ctx.drawImage(src, 0, 0); else if (u >= 1) ctx.drawImage(FO, 0, 0); else P.celdas(ctx, src, FO, u, { celda: op.celda || 12, modo: op.modo || 'diagonal', color: DG, vivo: true, foto: .62 })
    const um = t - 1.95; if (um > 0) { const hl = P.halo(um); if (hl > .01) { const g2 = ctx.createRadialGradient(W / 2, 960, 60, W / 2, 960, 700); g2.addColorStop(0, P.rgba(DG[2], .5 * hl)); g2.addColorStop(1, P.rgba(DG[2], 0)); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H) } const ms = op.mensaje || 'HECHO CON CLAUDE', ps = ms.split(' '), gr = ps.pop(), pq = ps.join(' '); if (um > .05) P.explosion(ctx, { x: 160, y: 880, w: 760, h: 190 }, { t: um - .05, color: DG, dur: .9, semilla: 5 }); if (pq) P.desliza(ctx, pq, 0, 0, -1, {}); P.gran(ctx, gr, W / 2, 985, um, { px: Math.min(250, 250 * 760 / P.ancho(gr, 250, 800)), color: DG }); if (pq) { ctx.save(); ctx.globalAlpha = fase(um, .25, .3); P.texto(ctx, pq, W / 2, 800 - 14 * (1 - sal(fase(um, .25, .4))), { px: 64, peso: 600, color: '#FFF3EA' }); ctx.restore() } }
  }
  // ---------- 3 · cuadros redondeados que vienen de los lados y se funden en una píldora
  function lados (ctx, t, op = {}) {
    const D = P.degradado(op.color || 'aurora'), y = 560, txt = op.pildora || 'Un solo prompt', ti = op.titulo || '3 pasos', c = op.celda || 16; P.fondo(ctx, D, t)
    const anc = Math.max(420, P.ancho(txt, 78, 800) + 130), u = P.muelle(fase(t, 0.62, 0.7)), v = fase(t, 0.6, 0.1)
    for (const l of [-1, 1]) for (let j = 0; j < 9; j++) for (let i = 0; i < 26; i++) { const r = P.az(i, j, l + 5), tt = t - 0.12 - i * 0.012 - r * 0.1, k = fase(tt, 0, 0.5); if (k <= 0) continue; const e = 1 - Math.pow(1 - k, 3), x0 = W / 2 + l * (W / 2 + 80 + i * c * 1.3), x1 = W / 2 + l * (i * (c + 1) * .72 + 8), x = mez(x0, x1, e), yy = y + (j - 4) * (c + 1) * mez(1.5, 1, e) + (r - .5) * 40 * (1 - e), q = 1 - fase(t, 0.6 + i * .004, 0.16); if (q <= 0) continue; const f = i / 25, col = P.degradado(D)[Math.min(3, Math.floor(f * 4))]; ctx.globalAlpha = q * cl(k * 2) * mez(1, .25, f) * (r < .2 ? .35 : 1); ctx.fillStyle = r > .93 ? D[4] : col; ctx.fillRect(x - c / 2, yy - c / 2, c - 1.5, c - 1.5) }
    ctx.globalAlpha = 1
    if (v > 0) { const w = mez(160, anc, u), h = mez(120, 148, u), gr = ctx.createLinearGradient(W / 2 - w / 2, y - 60, W / 2 + w / 2, y + 60); gr.addColorStop(0, D[1]); gr.addColorStop(.5, D[2]); gr.addColorStop(1, D[3]); ctx.save(); ctx.shadowColor = D[2]; ctx.shadowBlur = 30 + 80 * P.halo(t - 0.6); ctx.globalAlpha = v; ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - w / 2, y - h, w, h * 2); ctx.clip(); P.texto(ctx, txt, W / 2, y + 27, { px: 78, peso: 800, color: '#FFFFFF', alfa: fase(t, 0.68, 0.16) }); ctx.restore() }
    P.gran(ctx, ti, W / 2, 960, t - 1.0, { px: Math.min(230, 230 * 780 / P.ancho(ti, 230, 800)), color: '#F4F6FF', plano: true })
    for (let i = 0; i < 3; i++) { const tt = t - 1.35 - i * 0.12; if (tt <= 0) continue; const e = P.muelle(fase(tt, 0, 0.6)), s2 = 230 * e, X = W / 2 + (i - 1) * 280, Y = 1300; P.explosion(ctx, { x: X - 115, y: Y - 115, w: 230, h: 230 }, { t: tt, celda: 10, color: D, dur: 0.75, semilla: i + 2, alcance: 150 }); const gr = ctx.createLinearGradient(X - s2 / 2, Y - s2 / 2, X + s2 / 2, Y + s2 / 2); gr.addColorStop(0, 'rgba(255,255,255,.20)'); gr.addColorStop(1, 'rgba(255,255,255,.05)'); ctx.save(); ctx.fillStyle = gr; ctx.strokeStyle = P.rgba(D[1], .55); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(X - s2 / 2, Y - s2 / 2, s2, s2, 46 * e); ctx.fill(); ctx.stroke(); ctx.restore(); ctx.save(); ctx.translate(X, Y); ctx.scale(e, e); P.texto(ctx, String(i + 1), 0, 44, { px: 124, peso: 800, color: '#FFFFFF' }); ctx.restore() }
  }
  // ---------- 4 · transición por celdas
  const placas = {}
  const PLA = [['coral', '#0B0708'], ['aurora', '#060912'], ['menta', '#04100D']]
  function placa (k, op = {}) {
    if (placas[k]) return placas[k]; const c = P.lienzo(W, H), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'
    const IM = op.imagenes && op.imagenes[k % op.imagenes.length]; if (IM) { const z = Math.max(W / IM.width, H / IM.height); x.drawImage(IM, (W - IM.width * z) / 2, (H - IM.height * z) / 2, IM.width * z, IM.height * z); return (placas[k] = c) }
    const D = P.degradado((op.colores || [])[k] || PLA[k][0]), TT = (op.textos || ['Graba', 'Pide', 'Publica'])[k] || '', TE = (op.etiquetas || ['Paso 1', 'Paso 2', 'Paso 3'])[k] || ''
    P.fondo(x, D, k * 2, { base: PLA[k][1], fuerza: 1.15 })
    const px = Math.min(250, 250 * 860 / P.ancho(TT || ' ', 250, 800)); P.gran(x, TT, W / 2, 930, 3, { px, color: D }); P.texto(x, TE, W / 2, 740, { px: 58, peso: 600, color: 'rgba(255,255,255,.78)' })
    return (placas[k] = c)
  }
  function transicion (ctx, t, op = {}) {
    const d = op.dur || 1.1, C = op.color
    if (op.modo) { const par = Math.floor(t / 2.2) % 3; P.celdas(ctx, placa(par, op), placa((par + 1) % 3, op), cl((t % 2.2 - 0.5) / d), { celda: op.celda || 14, modo: op.modo, color: C || PLA[(par + 1) % 3][0] }); return }
    const T = [[0.45, 'centro', 0, 1], [1.75, 'diagonal', 1, 2], [3.05, 'barrido', 2, 0]]
    for (const [t0, modo, a, b] of T) if (t >= t0 && t < t0 + d) return P.celdas(ctx, placa(a, op), placa(b, op), (t - t0) / d, { celda: op.celda || 14, modo, color: C || (op.colores || [])[b] || PLA[b][0] })
    ctx.drawImage(placa(t < 0.45 ? 0 : t < 1.75 ? 1 : t < 3.05 ? 2 : 0, op), 0, 0)
  }
  // ---------- 5 · pantalla retro: letra píxel, cuenta atrás, barra por celdas y líneas de barrido
  function pantalla (ctx, t, op = {}) {
    const p = op.paleta || P.PAL.ambar, tt = P.post(t, op.fps || 12), G = ctx.createRadialGradient(W / 2, 820, 50, W / 2, 820, 1250); G.addColorStop(0, p[1]); G.addColorStop(1, '#050302'); ctx.fillStyle = G; ctx.fillRect(0, 0, W, H)
    const z = 1 + 0.05 * (1 - sal(fase(t, 0, 3), 2)); ctx.save(); ctx.translate(W / 2, 900); ctx.rotate(-0.02 + 0.02 * sal(fase(t, 0, 2.6))); ctx.translate(0, 40); ctx.scale(z * 1.08, z * 1.08); ctx.translate(-W / 2, -900)
    ctx.save(); ctx.shadowColor = P.rgba(p[3], 0.5); ctx.shadowBlur = 90; ctx.fillStyle = '#E4DCCB'; ctx.beginPath(); ctx.roundRect(110, 420, 860, 960, 70); ctx.fill(); ctx.restore(); ctx.fillStyle = '#C9BFA9'; ctx.beginPath(); ctx.roundRect(110, 1335, 860, 45, [0, 0, 70, 70]); ctx.fill()
    ctx.fillStyle = '#17120C'; ctx.beginPath(); ctx.roundRect(160, 470, 760, 640, 34); ctx.fill(); ctx.save(); ctx.beginPath(); ctx.roundRect(176, 486, 728, 608, 24); ctx.clip(); ctx.fillStyle = p[0]; ctx.fillRect(176, 486, 728, 608)
    const n = Math.max(0, 10 - Math.floor(fase(tt, 0.35, 1.5) * 10.01)), fin = n === 0, hl = fin ? P.halo(t - 1.85) : 0
    const L = (s, x, y, px, c, al = 'center', bl = 24) => { ctx.save(); ctx.font = PF(px); ctx.textAlign = al; ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = bl; ctx.fillText(s, x, y); ctx.restore() }
    L('> ' + (op.cabecera || 'EDITANDO REEL'), 210, 570, 44, p[3], 'left', 14); L('00:' + String(n).padStart(2, '0'), 870, 570, 44, p[4], 'right', 14)
    const fi = op.final || 'LISTO'; L(fin ? fi : String(n), W / 2, 850, fin ? Math.min(200, 1000 / fi.length) : 260, p[3], 'center', 34 + 60 * hl)
    const s = op.linea || 'SILENCIOS·SUBS·MOTION', k = Math.floor(fase(tt, 0.35, 1.4) * s.length); L(s.slice(0, k) + (Math.floor(tt * 4) % 2 || !fin ? '▮' : ''), 222, 960, 44, p[4], 'left', 16)
    const nb = 18; ctx.strokeStyle = P.rgba(p[3], 0.6); ctx.lineWidth = 4; ctx.strokeRect(220, 1004, 640, 46); for (let i = 0; i < Math.floor(fase(tt, 0.35, 1.5) * nb + 0.01); i++) { ctx.fillStyle = p[3]; ctx.fillRect(228 + i * 35.1, 1012, 27, 30) }
    for (let y = 486; y < 1094; y += 6) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(176, y, 728, 2) } const by = 486 + ((t * 260) % 760) - 120; const gb = ctx.createLinearGradient(0, by, 0, by + 120); gb.addColorStop(0, P.rgba(p[4], 0)); gb.addColorStop(0.5, P.rgba(p[4], 0.07)); gb.addColorStop(1, P.rgba(p[4], 0)); ctx.fillStyle = gb; ctx.fillRect(176, by, 728, 120); ctx.restore()
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#E8643A', '#FFC24B', '#17120C'][i]; ctx.beginPath(); ctx.arc(230 + i * 92, 1222, 32, 0, 7); ctx.fill() } for (let i = 0; i < 5; i++) { ctx.fillStyle = '#A59A83'; ctx.beginPath(); ctx.roundRect(640, 1178 + i * 22, 230, 9, 4); ctx.fill() }
    P.tesela(ctx, W / 2 - 8 * 24, 168, 24, { t: tt, fps: 8 }); ctx.restore()
    if (fin) P.explosion(ctx, { x: 250, y: 730, w: 580, h: 190 }, { t: t - 1.85, celda: 12, color: p[3], dur: 0.8, semilla: 8, alcance: 220 })
  }
  // ---------- solo la explosión, con fondo transparente (para montar encima de tu vídeo)
  function suelta (ctx, t, op = {}) { ctx.clearRect(0, 0, W, H); P.explosion(ctx, { x: 190, y: 800, w: 700, h: 210 }, { t: t - 0.05, celda: op.celda || 12, color: op.color || 'coral', dur: 0.85, semilla: op.semilla || 3, forma: op.forma || 0 }) }
  g.ESC = { explosion: { dur: 2.6, pinta: explosionPalabra, mb: [0, 0.2] }, persona: { dur: 3.6, pinta: persona }, lados: { dur: 2.8, pinta: lados }, transicion: { dur: 4.4, pinta: transicion }, pantalla: { dur: 2.9, pinta: pantalla }, suelta: { dur: 0.95, pinta: suelta, alfa: true }, suelta2: { dur: 0.95, pinta: (c, t, op) => suelta(c, t, Object.assign({ forma: 1, semilla: 11 }, op)), alfa: true }, placa, CARDS }
})(window)
