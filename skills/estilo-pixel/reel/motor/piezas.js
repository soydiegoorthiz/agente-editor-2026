/* Escenas del reel de referencia, hechas piezas: logo, abanico, análisis fotograma a fotograma, escena a pantalla completa,
   tarjetas, mensaje, comentario, fondos con vida y los extras de la palabra enorme. Todo depende solo de t. */
(function (g) {
  'use strict'
  const P = g.PX, { W, H, cl, mez, fase, sal, az, lienzo } = P, B = g.B, { CO, TI, suave, atras, FF, mide, pal, linea, bloques, carta, cubre, corchetes, estelas } = B
  const IMG = {}, LOGO = 'skill:claude.png', FOT = Array.from({ length: 12 }, (_, i) => 'skill:fot-' + i + '.jpg')
  const REF = [{ seq: 'skill:seq/explosion', n: 24, fps: 11 }, { seq: 'skill:seq/pantalla', n: 24, fps: 10 }, { seq: 'skill:seq/transicion', n: 24, fps: 7 }]
  const ruta = (seq, i) => seq + '/' + String(i).padStart(2, '0') + '.webp'
  // ---------- qué imágenes pide una pieza
  function pide (p) {
    const L = [], una = q => { if (!q) return; if (typeof q === 'string') L.push(q); else { if (q.img) L.push(q.img); if (q.seq) for (let i = 0; i < (q.n || 24); i++) L.push(ruta(q.seq, i)) } }
    una(p.img); una(p.perfil); if (p.seq) una({ seq: p.seq, n: p.n }); (p.imgs || []).forEach(una); (p.cartas || []).forEach(una)
    if (p.tipo === 'logo' && !p.img) L.push(LOGO); if (p.tipo === 'abanico' && !p.cartas) REF.forEach(una); if (p.tipo === 'analisis') { if (!p.imgs) FOT.forEach(una); if (p.logo !== false) una(p.logo || LOGO) }
    if (p.tipo === 'prompt' || p.ficha) una(p.logo || LOGO)
    return L
  }
  const medio = (q, t, i = 0) => typeof q === 'string' ? IMG[q] : q.seq ? IMG[ruta(q.seq, Math.floor(Math.max(0, t) * (q.fps || 10) + i * 5) % (q.n || 24))] : IMG[q.img]
  function logo (c, I, x, y, s, giro = 0, a = 1) { if (s <= 1 || a <= 0 || !I) return; c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(giro); c.shadowColor = 'rgba(180,70,35,.4)'; c.shadowBlur = s * 0.12; c.shadowOffsetY = s * 0.05; c.imageSmoothingQuality = 'high'; const h = s * I.height / I.width; c.drawImage(I, -s / 2, -h / 2, s, h); c.restore() }
  const fin = p => p.hasta == null ? 1e9 : p.hasta
  const E = {}
  // ---------- logo que entra girando, se puede apartar arriba (sube: {t, y, s})
  E.logo = (c, t, p) => {
    const u = t - p.t; if (u < 0 || t > fin(p) + 0.3) return; const k = P.muelle(fase(u, 0, 0.7)), S = p.sube, q = S ? suave(fase(t, S.t, 0.4)) : 0, s = mez(p.s || 450, S ? S.s || 180 : 0, q) * k, y = mez(p.y == null ? 400 : p.y, S ? S.y || 168 : 0, q), a = 1 - suave(fase(t, fin(p), 0.22))
    logo(c, IMG[p.img || LOGO], p.x || 540, y, s, (1 - k) * -2.6 + 0.12 * u, a); bloques(c, (p.x || 540) - 240, (p.y == null ? 400 : p.y) - 220, 480, 440, u - 0.05, { n: 36, dur: 0.8, cel: 16, sem: 21, al: 240 })
  }
  // ---------- abanico: tres vídeos o imágenes que saltan y se juntan
  E.abanico = (c, t, p, K) => {
    if (t < p.t || t > fin(p) + 0.45) return; const L = p.cartas || REF, cy = K.cabeza_y, q = suave(fase(t, fin(p), 0.42)), XY = [[190, -116, -0.12, 0], [890, -126, 0.11, 0.12], [540, -136, -0.02, 0.26]]
    L.slice(0, 3).forEach((m, i) => { const [x, dy, a, d] = XY[i], t0 = p.t + d, k = P.muelle(fase(t, t0, 0.6)); if (t < t0) return; carta(c, mez(x, 540, q), mez(cy + dy, cy - 236, q) + (1 - k) * 260, 262, 466, { ang: a * (1 - q) + (1 - k) * (i - 1) * 0.8, e: k * (1 - q), pinta: (x2, w, h) => cubre(x2, medio(m, t - t0 + 0.4, i), w, h, 1.04 + 0.03 * Math.sin(t * 2 + i)) }) })
  }
  // ---------- análisis: la cámara viaja a una tira de fotogramas y los va mirando uno a uno
  E.analisis = (c, t, p, K) => {
    const z = fin(p); if (t < p.t - 0.1 || t > z + 0.85) return; const L = p.imgs || FOT, n = L.length, cam = K.cam(t)
    const a0 = t < p.t + 0.75 ? cl((t - p.t + 0.1) * 9) * (1 - suave(fase(t, p.t + 0.38, 0.3))) : t > z - 0.15 ? cl((t - z + 0.13) * 9) * (1 - suave(fase(t, z + 0.42, 0.32))) : 0; if (a0 > 0) estelas(c, 900, -250, 4100, 2300, a0, 7)
    const pl = suave(fase(t, z - 0.12, 0.45)), q = 1 - fase(t, z - 0.08, 0.2), cx = cam.x, pas = 3600 / n
    for (let i = 0; i < n; i++) { const x0 = 2200 + i * pas, y0 = 900 + (i % 2 ? 60 : -60), d = (x0 - cx) / 560, foco = Math.exp(-d * d * 2.2), x = mez(x0, 4900, pl), y = mez(y0, 900, pl), e = (0.86 + 0.34 * foco) * (1 - 0.45 * pl) * sal(fase(t, p.t + 0.02 + i * 0.02, 0.4), 3); if (Math.abs(x - cx) < 1300) carta(c, x, y, 350, 622, { e, ang: (i % 2 ? 0.05 : -0.05) * (1 - pl), r: 26, borde: 10, pinta: (k, w, h) => { cubre(k, medio(L[i], t, i), w, h); if (foco > 0.25) { const sy = h * ((t * 1.9 + i * 0.3) % 1), gr = k.createLinearGradient(0, sy - 120, 0, sy); gr.addColorStop(0, P.rgba(CO[2], 0)); gr.addColorStop(1, P.rgba(CO[2], 0.55 * foco)); k.fillStyle = gr; k.fillRect(0, sy - 120, w, 120); k.fillStyle = '#FFFFFF'; k.fillRect(0, sy, w, 5) } } }) }
    if (p.logo !== false) { c.save(); c.globalAlpha = q; logo(c, IMG[p.logo || LOGO], cx, 384, 170, t * 1.4); c.restore() }
    if (p.palabras) linea(c, p.palabras.map(w => ({ s: w[0], t: w[1], peso: w[2] ? 800 : 600 })), cx, 218, t, { px: 112, t1: p.tTexto ? p.tTexto - 0.06 : z - 0.2, ent: 'sube', sale: 'arriba', ds: 0.16 })
    if (p.texto) { const tt = p.tTexto || p.t + 0.75; pal(c, p.texto, cx, 268, t, { t0: tt, t1: z - 0.16, px: Math.min(190, 158 * 9 / Math.max(6, p.texto.length)), col: CO, ent: 'descifra', fija: 0.03 }); if (p.pie) linea(c, [{ s: p.pie, t: p.tPie || tt + 0.5, peso: 600 }], cx, 1450, t, { px: 128, t1: z - 0.16, ent: 'sube', sale: 'arriba' }); const k = Math.min(n, 1 + Math.floor(Math.max(0, t - tt) / Math.max(0.05, (z - tt - 0.2) / n))); pal(c, String(k).padStart(2, '0') + ' / ' + n, cx, 1560, t, { t0: tt + 0.06, t1: z - 0.16, px: 84, fu: 'pix', col: CO[3], sombra: 0, ent: 'desliza' }) }
    corchetes(c, cx - 250, 490, 500, 800, t, { t0: p.t + 0.35, t1: z - 0.18 })
  }
  // ---------- dibujos hechos con cuadros (propios). Se arman desde abajo
  const DIB = {
    taza: { x: 9.5, vapor: true, c: { C: '#F6EDE4', K: '#5E2F12', L: '#9A5526', W: '#E9DACB', S: '#CDB59F', B: '#DCC8B4', D: '#B98A62' }, m: ['..CCCCCCCCCCCCCC......', '.CKKKKKKKKKKKKKKC.....', 'CKKKKKLLLLKKKKKKKCBBB.', 'WCKKKKKKKKKKKKKKCWB.BB', 'WWCCCCCCCCCCCCCCWW..BB', 'WWWWWWWWWWWWWWWWWW..BB', 'WWWWWWWWWWWWWWWWSW.BB.', 'WWWWWWWWWWWWWWWWSWBB..', '.WWWWWWWWWWWWWWSWBB...', '.WWWWWWWWWWWWWSSW.....', '..WWWWWWWWWWWSSW......', '...WWWWWWWWSSSW.......', 'DDDDDDDDDDDDDDDDDD....', '.DDDDDDDDDDDDDDDD.....'] },
    corazon: { x: 8.5, c: { R: '#E0447C', L: '#FF9CC6', D: '#A81860' }, m: ['..RRRR....RRRR...', '.RRLLRR..RRRRRR..', 'RRLLRRRRRRRRRRRR.', 'RRLRRRRRRRRRRRRD.', 'RRRRRRRRRRRRRRRD.', 'RRRRRRRRRRRRRRDD.', '.RRRRRRRRRRRRRD..', '..RRRRRRRRRRRD...', '...RRRRRRRRRD....', '....RRRRRRRD.....', '.....RRRRRD......', '......RRRD.......', '.......RD........'] },
    bolsa: { x: 8, c: { B: '#E0683F', L: '#F2A283', D: '#B23B1F', A: '#17141A' }, m: ['....AAAAAAAA....', '...AA......AA...', '...A........A...', 'BBBABBBBBBBBABBB', 'BLLLLLLLLLLLLLLD', 'BLBBBBBBBBBBBBBD', 'BLBBBBBBBBBBBBBD', 'BLBBBBBBBBBBBBBD', 'BLBBBBBBBBBBBBBD', 'BLBBBBBBBBBBBBBD', 'BLBBBBBBBBBBBBBD', 'BLBBBBBBBBBBBBBD', 'BBDDDDDDDDDDDDDD'] },
    estrella: { x: 8.5, c: { Y: '#FFD76A', L: '#FFF6D6', D: '#F2A03B' }, m: ['........Y........', '.......YYY.......', '.......YLY.......', '......YYLYY......', 'YYYYYYYLLYYYYYYYY', '.YYLLLLLLYYYYYYD.', '..YYLLYYYYYYYDD..', '...YYYYYYYYYDD...', '...YYYYYYYYYDD...', '..YYYYYYYYYYYDD..', '..YYYYYDDYYYYDD..', '.YYYYDD...DDYYDD.', '.YYDD.......DDYD.'] },
    movil: { x: 5.5, c: { N: '#17141A', P: '#E0683F', L: '#F2A283', W: '#FFFFFF' }, m: ['.NNNNNNNNN.', 'NNNNNNNNNNN', 'NPPPPPPPPPN', 'NPLLPPPPPPN', 'NPPPPWPPPPN', 'NPPPPWWPPPN', 'NPPPPWWWPPN', 'NPPPPWWPPPN', 'NPPPPWPPPPN', 'NPPPPPPPPPN', 'NPLLLLLPPPN', 'NPPPPPPPPPN', 'NNNNNWNNNNN', '.NNNNNNNNN.'] }
  }
  function dibujo (x, t, n) {
    const d = DIB[n]; if (!d || t < 0) return; const cel = 40, x0 = W / 2 - d.x * cel, y0 = 1010, F = d.m.length
    for (let j = 0; j < F; j++) for (let i = 0; i < d.m[j].length; i++) { const c = d.m[j][i]; if (c === '.') continue; const k = P.muelle(fase(t, (F - 1 - j) * 0.03 + az(i, j, 3) * 0.14, 0.45)); if (k <= 0) continue; const z = cel * k * 1.02; x.fillStyle = d.c[c]; x.fillRect(x0 + i * cel + cel / 2 - z / 2, y0 + j * cel + cel / 2 - z / 2 - (1 - k) * 220, z, z) }
    if (d.vapor) { for (let i = 0; i < 34; i++) { const u = (t * 0.55 + az(i, 1)) % 1, a = cl((t - 0.5) * 3) * Math.sin(u * Math.PI) * 0.5, z = 20 + 22 * az(i, 2), X = W / 2 - 60 + (az(i, 3) - 0.5) * 360 + Math.sin(u * 6 + i) * 40; x.globalAlpha = a; x.fillStyle = i % 3 ? '#C98B58' : '#E8B07A'; x.fillRect(Math.round(X / 20) * 20, Math.round((y0 - 10 - u * 250) / 10) * 10, z, z) } x.globalAlpha = 1 }
  }
  // ---------- escena a pantalla completa: el resultado de lo que dices
  const capE = new Map()
  function escena (p, t) {
    if (!capE.has(p)) capE.set(p, lienzo(W, H)); const C = capE.get(p), x = C.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1
    if (p.seq || p.img) { x.fillStyle = '#100C14'; x.fillRect(0, 0, W, H); cubre(x, medio(p.seq ? p : p.img, t), W, H, 1.02 + 0.02 * t) } else g.ESC.explosion.pinta(x, Math.min(2.55, t), { txt: p.txt || 'LISTO', arriba: p.arriba || ['', ''], abajo: p.abajo || ['', ''], color: p.color || '#9A5526', tarjetas: false, celda: 12 })
    if (p.dibujo) dibujo(x, t - 0.35, p.dibujo); return C
  }
  // ---------- tarjeta: imagen, vídeo, escena en pequeño o ficha con el logo
  E.tarjeta = (c, t, p, K) => {
    if (t < p.t || t > fin(p) + 0.4) return; const k = sal(fase(t, p.t, 0.6), 4), km = P.muelle(fase(t, p.t, 0.65)), q = suave(fase(t, fin(p), 0.35)), x0 = p.x || 540, l = x0 < 540 ? -1 : 1, w = p.w || 360, h = p.h || 480, b = Math.sin(t * 2.2 + x0) * 7
    const desdeAbajo = p.entra === 'abajo', x = x0 + l * (q * 900 + (desdeAbajo ? 0 : (1 - km) * 700)), y = (p.y == null ? 200 : p.y) + b + (desdeAbajo ? (1 - k) * 1000 : 0), ang = (p.ang || 0) + l * (1 - (desdeAbajo ? k : km)) * 0.5
    if (p.halo) { c.save(); c.globalAlpha *= cl((t - p.t - 0.1) * 5) * (1 - q) * (0.75 + 0.25 * Math.sin(t * 5)); const gr = c.createRadialGradient(x, y, 20, x, y, Math.max(w, h) * 0.85); gr.addColorStop(0, P.rgba(CO[2], 0.4)); gr.addColorStop(0.5, P.rgba(CO[2], 0.12)); gr.addColorStop(1, P.rgba(CO[2], 0)); c.fillStyle = gr; c.fillRect(x - w * 1.4, y - h, w * 2.8, h * 2); c.restore() }
    carta(c, x, y, w, h, { ang, e: p.e || 1, r: p.r || Math.min(54, w * 0.12), borde: p.borde || Math.max(10, w * 0.034), fondo: p.ficha ? '#1B151B' : p.oscuro ? '#120F14' : '#FFFFFF', a: cl((t - p.t) * 8), pinta: (z, a, o) => {
      if (p.ficha) { const gr = z.createRadialGradient(a / 2, o * 0.31, 10, a / 2, o * 0.31, a * 0.8); gr.addColorStop(0, P.rgba(CO[2], 0.65)); gr.addColorStop(1, P.rgba(CO[2], 0)); z.fillStyle = gr; z.fillRect(0, 0, a, o); logo(z, IMG[p.logo || LOGO], a / 2, o * 0.33, a * 0.56, (t - p.t) * 0.5); z.textAlign = 'center'; z.fillStyle = '#FFFFFF'; const px = Math.min(56, a * 0.8 / Math.max(1, mide(p.ficha.titulo || '', 1))); z.font = FF(px, 800); z.letterSpacing = -px * 0.035 + 'px'; z.fillText(p.ficha.titulo || '', a / 2, o * 0.73); z.letterSpacing = '0px'; if (p.ficha.sub) { z.fillStyle = CO[1]; z.font = FF(44, 0, 'pix'); z.fillText(p.ficha.sub, a / 2, o * 0.88) } z.textAlign = 'left'; return }
      if (p.escena) { const S = K.G.piezas.filter(y2 => y2.tipo === 'escena')[p.escena - 1]; if (S) { const C = escena(S, 1.15 + ((t - p.t) * 0.42) % 1.4); z.imageSmoothingQuality = 'high'; z.drawImage(C, 0, 0, a, o) } return }
      const I = medio(p.seq ? p : p.img, t - p.t); if (p.desliza) { z.imageSmoothingQuality = 'high'; z.drawImage(I, 0, -suave(fase(t, p.desliza, p.deslizaDur || 0.9)) * Math.max(0, Math.min(p.deslizaPx || 420, a * I.height / I.width - o)), a, a * I.height / I.width) } else cubre(z, I, a, o, 1.03)
      const lu = fase(t, p.t + 0.43, 0.6); if (p.brilla !== false && lu > 0 && lu < 1) { const cx = -200 + lu * (a + 400), g2 = z.createLinearGradient(cx - 120, 0, cx + 120, 100); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, 'rgba(255,255,255,.5)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); z.fillStyle = g2; z.fillRect(0, 0, a, o) }
    } })
  }
  // ---------- campo de comentario del cierre y el mensaje que llega
  E.comentario = (c, t, p, K) => {
    const k = P.muelle(fase(t, p.t, 0.6)); if (k <= 0) return; const env = p.enviar ? fase(t, p.enviar, 0.4) : 0, x = 540, y = (p.y || K.cabeza_y + 444) + (1 - k) * 520, w = 980, h = 200, e = 1 + 0.035 * Math.sin(env * Math.PI), a = cl((t - p.t) * 8)
    c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(e, e); c.shadowColor = 'rgba(255,236,222,.9)'; c.shadowBlur = 60 + 24 * Math.sin(t * 5); c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 100); c.fill(); c.shadowColor = 'rgba(70,15,0,.5)'; c.shadowBlur = 60; c.shadowOffsetY = 30; c.fill(); c.shadowColor = 'transparent'; c.shadowOffsetY = 0
    const ax = -w / 2 + 108; for (let i = 0; i < 2; i++) { const u = ((t * 0.9 + i * 0.5) % 1); c.globalAlpha = a * (1 - u) * 0.8; c.strokeStyle = CO[2]; c.lineWidth = 9 * (1 - u); c.beginPath(); c.arc(ax, 0, 92 + 46 * u, 0, 7); c.stroke() } c.globalAlpha = a
    const gr = c.createLinearGradient(ax - 95, -95, ax + 95, 95); gr.addColorStop(0, CO[1]); gr.addColorStop(0.5, CO[2]); gr.addColorStop(1, CO[3]); c.fillStyle = gr; c.beginPath(); c.arc(ax, 0, 94, 0, 7); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ax, 0, 85, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(ax, 0, 79, 0, 7); c.clip(); if (p.perfil) { const I = IMG[p.perfil], z = Math.max(158 / I.width, 158 / I.height); c.imageSmoothingQuality = 'high'; c.drawImage(I, ax - I.width * z / 2, -I.height * z / 2, I.width * z, I.height * z) } else { c.fillStyle = CO[1]; c.fillRect(ax - 79, -79, 158, 158) } c.restore()
    const s = p.texto, t0 = p.escribe || p.t + 0.4, n = t < t0 ? 0 : Math.min(s.length, 1 + Math.floor((t - t0) / 0.085)), px = Math.min(112, 560 / Math.max(1, mide(s, 1))); c.font = FF(px, 800); c.letterSpacing = -px * 0.035 + 'px'; let cx = -w / 2 + 228
    if (n) { c.fillStyle = CO[2]; c.fillText(s.slice(0, n), cx, px * 0.366); cx += c.measureText(s.slice(0, n)).width } else { c.font = FF(66, 500); c.fillStyle = '#A79E98'; c.fillText('Añade un comentario…', cx, 24) }
    if (n && t % 0.6 < 0.36) { c.fillStyle = CO[2]; c.fillRect(cx + 10, -54, 9, 108) }
    if (n) { const b = fase(t, t0 + 0.42, 0.2), pr = p.enviar && t > p.enviar ? 1 - 0.24 * Math.sin(cl((t - p.enviar) / 0.2) * Math.PI) : 1; c.translate(w / 2 - 104, 0); c.scale(pr * (0.6 + 0.4 * atras(b)), pr * (0.6 + 0.4 * atras(b))); c.fillStyle = b > 0 ? TI : '#EAE3DE'; c.beginPath(); c.arc(0, 0, 70, 0, 7); c.fill(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 30); c.lineTo(0, -30); c.moveTo(-25, -5); c.lineTo(0, -30); c.lineTo(25, -5); c.stroke() }
    c.letterSpacing = '0px'; c.restore(); if (env > 0 && env < 1) { c.save(); c.globalAlpha = 1 - env; c.strokeStyle = '#FFFFFF'; c.lineWidth = 14 * (1 - env); c.beginPath(); c.arc(x + w / 2 - 104, y, 70 + 190 * sal(env, 3), 0, 7); c.stroke(); c.restore() }
  }
  E.mensaje = (c, t, p, K) => {
    const m = P.muelle(fase(t, p.t, 0.6)); if (m <= 0) return; const y = (p.y || K.cabeza_y + 738) + (1 - m) * 260
    carta(c, 540, y, 840, 236, { e: mez(0.7, 1, m), a: cl((t - p.t) * 8), r: 48, borde: 8, fondo: '#17121A', pinta: z => { let x = 60; if (p.img) { const I = IMG[p.img]; z.imageSmoothingQuality = 'high'; z.save(); z.beginPath(); z.roundRect(22, 22, 190, 192, 30); z.clip(); const k = Math.max(190 / I.width, 192 / I.height); z.drawImage(I, 22 + 95 - I.width * k / 2, 22 - (p.arriba || 0) * k, I.width * k, I.height * k); z.restore(); x = 244 } z.fillStyle = '#FFFFFF'; const px = Math.min(70, (800 - x) / Math.max(1, mide(p.titulo || '', 1))); z.font = FF(px, 800); z.letterSpacing = -px * 0.035 + 'px'; z.fillText(p.titulo || '', x, 112); z.fillStyle = CO[1]; z.font = FF(50, 600); z.letterSpacing = '-1.2px'; z.fillText(p.sub || '', x + 2, 178); z.letterSpacing = '0px' } })
    bloques(c, 120, y - 124, 840, 236, t - p.t - 0.06, { n: 34, cel: 15, sem: 88, al: 150, col: ['#FFFFFF', '#FFFFFF', '#FFE9DC', '#FFC9AC', '#FFFFFF'] })
  }
  // ---------- fondos con vida
  function caos (c, t, a, cy) {
    if (a <= 0) return; c.save(); c.globalAlpha = a
    for (let r = 0; r < 26; r++) { const y = -320 + r * 92; if (y > cy - 396 && y < cy + 14) continue; const v = (r % 2 ? 1 : -1) * (170 + 260 * az(r, 1)), off = ((t * v) % 900 + 900) % 900; for (let i = -2; i < 4; i++) { const x = -700 + i * 900 + off + az(r, i + 5) * 300, w = 180 + 460 * az(r, i, 3), k = az(r, i, 5); c.fillStyle = k > 0.72 ? P.rgba(CO[2], 0.62) : k > 0.5 ? 'rgba(255,200,170,.28)' : 'rgba(255,255,255,.13)'; c.beginPath(); c.roundRect(x, y, w, 54, 14); c.fill(); c.fillStyle = k > 0.72 ? '#FFE3D2' : 'rgba(255,255,255,.5)'; for (let q = 0; q < 4; q++) { c.save(); c.translate(x + 40 + q * w * 0.25, y + 27); c.rotate(Math.PI / 4); c.fillRect(-9, -9, 18, 18); c.restore() } } }
    c.strokeStyle = P.rgba(CO[1], 0.5); c.lineWidth = 5; for (let k = 0; k < 4; k++) { c.beginPath(); for (let i = 0; i <= 60; i++) { const x = -700 + i * 42, y = 250 + k * 380 + Math.sin(i * 0.22 + t * 3 + k) * 150 * Math.sin(i * 0.07 + k); i ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke() } c.restore()
  }
  function rayos (c, t, a, cy) { if (a <= 0) return; c.save(); c.translate(540, cy - 96); c.rotate(t * 0.12); const ry = a * (0.8 + 0.2 * Math.sin(t * 3)); for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); const gr = c.createLinearGradient(0, 0, 0, -1250); gr.addColorStop(0, 'rgba(255,240,228,' + 0.22 * ry + ')'); gr.addColorStop(1, 'rgba(255,240,228,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-95 - 45 * (i % 2), -1250); c.lineTo(95 + 45 * (i % 2), -1250); c.lineTo(14, 0); c.fill() } c.restore() }
  // ---------- extras de la palabra enorme
  const DG = () => [CO, P.DEG.oro, P.DEG.menta, P.DEG.aurora, P.DEG.violeta, ['#FFE0EE', '#FF9CC6', '#F0428A', '#A81860', '#FFF'], CO]
  const letras = (s, px, x) => { const w = mide(s, px, 800, '', -0.045); return [...s].map((ch, i) => [ch, x - w / 2 + mide(s.slice(0, i), px, 800, '', -0.045) + mide(ch, px) / 2]) }
  const X = {
    antes (c, t, p) {
      const z = fin(p)
      if (p.barras) { const u = sal(fase(t, p.t - 0.1, 0.35), 3) * (1 - suave(fase(t, z - 0.02, 0.28))); if (u > 0) for (let i = -12; i < 60; i++) { const h0 = (0.25 + 0.75 * Math.abs(Math.sin(i * 0.5 + t * 9) * Math.sin(i * 0.21 - t * 5))) * 420 * u, n = Math.floor(h0 / 26); for (let j = 0; j < n; j++) { c.globalAlpha = 0.55 * (1 - j / 20); c.fillStyle = j > 9 ? CO[2] : CO[1]; c.fillRect(i * 26, p.y + 50 - j * 26, 22, 22) } } c.globalAlpha = 1 }
      if (p.curva && t > p.t && t < z + 0.2) { const q = 1 - fase(t, z, 0.2), u = sal(fase(t, p.t + 0.07, 0.5), 2); c.save(); c.globalAlpha = q; c.strokeStyle = CO[1]; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 80 * u; i++) { const k = i / 80, x = -60 + 1200 * k, y = p.y + 46 - 120 * P.palabra(k * 0.8); i ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke(); c.fillStyle = CO[2]; c.translate(-60 + 1200 * u, p.y + 46 - 120 * P.palabra(u * 0.8)); c.rotate(Math.PI / 4); c.fillRect(-24, -24, 48, 48); c.restore() }
    },
    despues (c, t, p) {
      const z = fin(p), w = mide(p.texto, p.px, 800, '', -0.045)
      if (p.tachado) { const u = fase(t, p.tachado, 0.3); if (u > 0 && t < z + 0.22) { const N = Math.ceil((w + 60) / 24), n = Math.floor(sal(u, 2) * N), q = 1 - fase(t, z - 0.02, 0.2); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { c.globalAlpha = q * (az(i, j, 3) > 0.12 ? 1 : 0.4); c.fillStyle = CO[2 + (az(i, j, 9) > 0.7 ? 1 : 0)]; c.fillRect(p.x - w / 2 - 30 + i * 24, p.y - p.px * 0.415 + j * 24 + Math.round(Math.sin(i * 0.4)) * 6, 23, 23) } c.globalAlpha = 1 } }
      if (p.regla) { const u = sal(fase(t, p.t + 0.4, 0.35), 3) * (1 - fase(t, z - 0.03, 0.2)); if (u > 0) { const y = p.regla === true ? p.y - p.px * 0.727 - 150 : p.regla, a = p.x - (w / 2 + 10) * u, b = p.x + (w / 2 + 10) * u; c.save(); c.globalAlpha = u; c.strokeStyle = TI; c.lineWidth = 7; c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.moveTo(a, y - 26); c.lineTo(a, y + 26); c.moveTo(b, y - 26); c.lineTo(b, y + 26); c.stroke(); c.restore() } }
      if (p.muestras) { const D = p.colores === true || !p.colores ? DG().slice(0, 5) : p.colores.map(q => Array.isArray(q) ? q : q === 'coral' ? CO : P.degradado(q)).slice(0, 5), m = Math.max(0, Math.floor((t - p.t - 0.12) / 0.11)) % Math.max(1, D.length); D.forEach((d, i) => { const e = P.muelle(fase(t, p.t + 0.08 + i * 0.05, 0.5)) * (1 - suave(fase(t, z, 0.25))), s = 92 * e * (m === i ? 1.25 : 1), x = 540 + (i - (D.length - 1) / 2) * 128, y = p.y - p.px * 0.727 - 230; if (e > 0.01) { const gr = c.createLinearGradient(x - s / 2, y - s / 2, x + s / 2, y + s / 2); gr.addColorStop(0, d[1]); gr.addColorStop(1, d[3]); c.fillStyle = gr; c.fillRect(x - s / 2, y - s / 2, s, s) } }) }
    },
    // devuelve true si ya ha pintado la palabra a su manera
    palabra (c, t, p, col, o) {
      const z = fin(p)
      if (p.vuela) { for (const [i, [ch, xi]] of letras(p.texto, p.px, p.x).entries()) { const f = fase(t, z - 0.18 + 0.035 * i, 0.5), k = f * f; c.save(); c.translate(xi + (xi - 540) * 1.5 * k, p.y - p.px * 0.36 - 760 * k); c.rotate((az(i, 3) - 0.5) * 2.6 * k); c.scale(1 + 1.1 * k, 1 + 1.1 * k); c.globalAlpha = 1 - suave((f - 0.6) / 0.4); pal(c, ch, 0, p.px * 0.36, t, { t0: p.t + i * 0.03, px: p.px, col, ent: 'cae' }); c.restore() } return true }
      if (p.curva) { for (const [i, [ch, xi]] of letras(p.texto, p.px, p.x).entries()) { const b = t > p.t ? Math.sin((t - p.t) * 11 - i * 0.7) * 26 * Math.exp(-(t - p.t) * 1.6) : 0; pal(c, ch, xi, p.y + b, t, { t0: p.t + i * 0.026, t1: z, px: p.px, col, ent: 'cae', sale: 'arriba', ds: 0.18 }) } return true }
      if (p.arcoiris) { const D = DG(); for (const [i, [ch, xi]] of letras(p.texto, p.px, p.x).entries()) pal(c, ch, xi, p.y, t, { t0: p.t + i * 0.04, t1: z, px: p.px, col: D[(i + Math.floor(Math.max(0, t - p.t - 0.18) * 9)) % 7], ent: 'crece', sale: 'pix', ds: 0.2 }); return true }
      if (p.cicla) { const L = p.cicla.concat([p.texto]), n = L.length - 1, k = Math.min(n, Math.floor((t - p.t) / 0.085)); if (k < 0) return true; const d = k < n ? ((t - p.t) % 0.085) / 0.085 : 1, px = k === n ? p.px : Math.min(250, p.px * mide(p.texto, 1) / Math.max(0.5, mide(L[k], 1))); pal(c, L[k], p.x, p.y + (1 - sal(d, 2)) * 120, t, { t0: 0, t1: z, px, col: k === n ? CO : TI, ent: 'funde', sale: 'rompe', ds: 0.24 }); return true }
      if (p.colores) { const D = p.colores === true ? DG() : p.colores.map(q => Array.isArray(q) ? q : q === 'coral' ? CO : P.degradado(q)), m = Math.min(D.length, Math.max(0, Math.floor((t - p.t - 0.12) / 0.11))); o.col = D[m % D.length] }
      if (p.estira) { const s = mez(0.08, 1, atras(fase(t, p.t + 0.06, 0.5), 2.2)), y = p.y - p.px * 0.5; c.translate(p.x, y); c.scale(s, s); c.translate(-p.x, -y) }
      return false
    }
  }
  g.EX = { IMG, E, X, pide, escena, caos, rayos, medio }
})(window)
