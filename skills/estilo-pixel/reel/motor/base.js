/* Piezas de animación del reel píxel. Todo depende solo de t. */
(function (g) {
  'use strict'
  const P = g.PX, { W, H, cl, mez, fase, sal, az, ruido, lienzo } = P, PI = Math.PI
  const CO = ['#FFD9C2', '#F2A283', '#E0683F', '#B23B1F', '#FFE9DC'], TI = '#17141A'
  const suave = u => { u = cl(u); return u * u * (3 - 2 * u) }
  const atras = (u, s = 1.9) => { u = cl(u); const v = u - 1; return 1 + (s + 1) * v * v * v + s * v * v }
  const lat = u => { u = cl(u); const v = Math.pow(u, 1.55); return 1 - Math.pow(1 - v, 4.2) } // latigazo: arranca rápido y frena largo
  const FF = (px, peso, fu) => fu === 'pix' ? px + 'px "Tesela Pixel"' : peso + ' ' + px + 'px "Inter Display"'
  const mc = lienzo(4, 4).getContext('2d')
  function mide (s, px, peso = 800, fu = '', tr = -0.035) { mc.font = FF(px, peso, fu); mc.letterSpacing = (fu === 'pix' ? 0 : tr * px) + 'px'; return mc.measureText(s).width }
  // ---------- sprites de letra (degradado en el espacio de la palabra, sombra aparte)
  const CACHE = new Map()
  function sprite (s, o) {
    const k = JSON.stringify([s, o]); if (CACHE.has(k)) return CACHE.get(k)
    const { px, peso = 800, fu = '', col = TI, inc = 0, tr = -0.035, sombra = 1 } = o, w = mide(s, px, peso, fu, tr), L = [], ch = [...s]
    for (let i = 0; i < ch.length; i++) {
      const a = mide(ch.slice(0, i).join(''), px, peso, fu, tr), b = mide(ch.slice(0, i + 1).join(''), px, peso, fu, tr), lw = b - a, m = px * 0.45, c = lienzo(lw + 2 * m, px * 1.75), x = c.getContext('2d')
      const pinta = (x, colr) => { x.save(); x.font = FF(px, peso, fu); x.textBaseline = 'alphabetic'; x.translate(m, px * 1.2); if (inc) x.transform(1, 0, -inc, 1, 0, 0); x.fillStyle = colr; x.fillText(ch[i], 0, 0); x.restore() }
      let colr = col; if (Array.isArray(col)) { colr = x.createLinearGradient(-a, -px * 0.78, w * 0.35 - a, px * 0.14); colr.addColorStop(0, col[1]); colr.addColorStop(0.45, col[2]); colr.addColorStop(1, col[3]) }
      pinta(x, colr)
      if (Array.isArray(col) && px > 120) { x.globalCompositeOperation = 'source-atop'; const b2 = x.createLinearGradient(0, px * 0.4, 0, px * 1.25); b2.addColorStop(0, 'rgba(255,255,255,.34)'); b2.addColorStop(0.35, 'rgba(255,255,255,0)'); b2.addColorStop(1, 'rgba(90,10,0,.20)'); x.fillStyle = b2; x.fillRect(0, 0, c.width, c.height) }
      let so = null; if (sombra) { so = lienzo(c.width + px * 0.8, c.height + px * 0.8); const y = so.getContext('2d'); y.filter = 'blur(' + px * 0.06 + 'px)'; const t2 = lienzo(c.width, c.height), z = t2.getContext('2d'); pinta(z, Array.isArray(col) ? P.rgba(col[3], 0.42 * sombra) : 'rgba(60,35,25,' + 0.26 * sombra + ')'); y.drawImage(t2, px * 0.4, px * 0.4 + px * 0.075) }
      L.push({ ch: ch[i], a, lw, c, so, m })
    }
    const r = { w, L, px, o }; CACHE.set(k, r); return r
  }
  // ---------- PALABRA animada. x = centro, o izquierda con al:'i'
  function pal (ctx, s, x, y, t, o) {
    const t0 = o.t0, t1 = o.t1 == null ? 1e9 : o.t1, ent = o.ent || 'crece', sale = o.sale || 'rompe', ds = o.ds || 0.3; if (t < t0 || t > t1 + ds + 0.05) return
    const so = { px: o.px, peso: o.peso, fu: o.fu, col: o.col, inc: o.inc, tr: o.tr, sombra: o.sombra }, S = sprite(s, so), n = S.L.length, px = o.px, x0 = o.al === 'i' ? x : x - S.w / 2, tt = t - t0, u1 = fase(t, t1, ds); if (u1 >= 1) return
    ctx.save()
    if (ent === 'golpe' || ent === 'cruza') { const e = ent === 'golpe' ? P.palabra(tt) : mez(5.2, 1, sal(fase(tt, 0, 0.42), 4)), al = cl(tt / 0.06); ctx.translate(x0 + S.w / 2, y - px * 0.36); ctx.scale(e, e); ctx.translate(-(x0 + S.w / 2), -(y - px * 0.36)); ctx.globalAlpha *= al }
    const mos = ent === 'mosaico' ? 1 - sal(fase(tt, 0, o.de || 0.5), 2) : 0, mosS = sale === 'pix' ? suave(u1) : 0, m = Math.max(mos, mosS)
    if (m > 0.015) { // palabra entera en bloques que se afinan
      const cel = Math.max(3, Math.round(m * px * 0.3)), ww = S.w + px * 1.4, hh = px * 1.9, nc = Math.ceil(ww / cel), nf = Math.ceil(hh / cel)
      let q = lienzo(nc * 4, nf * 4), z = q.getContext('2d'); z.imageSmoothingQuality = 'high'; z.scale(4 / cel, 4 / cel); z.translate(px * 0.7, px * 1.35); S.L.forEach(l => z.drawImage(l.c, l.a - l.m, -px * 1.2))
      const q2 = lienzo(nc, nf), z2 = q2.getContext('2d'); z2.imageSmoothingQuality = 'high'; z2.drawImage(q, 0, 0, nc, nf)
      ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= mosS > 0 ? 1 - Math.pow(u1, 2) : cl(tt / 0.1); ctx.drawImage(q2, x0 - px * 0.7, y - px * 1.35, nc * cel, nf * cel); ctx.restore(); return
    }
    const dib = cap => {
      for (let i = 0; i < n; i++) {
        const l = S.L[i]; if (l.ch === ' ') continue; let dx = 0, dy = 0, e = 1, r = 0, a = 1, gl = null; const cx = l.a + l.lw / 2, d = tt - (o.paso == null ? 0.028 : o.paso) * i
        if (ent === 'crece') { const u = fase(d, 0, 0.34); if (u <= 0) continue; e = mez(0.12, 1, atras(u, 1.5)); a = cl(u * 4); dy = (1 - sal(u, 3)) * px * 0.16; dx = (1 - sal(u, 3)) * px * 0.35 }
        else if (ent === 'cae') { const u = fase(d, 0, 0.46); if (u <= 0) continue; const k = P.muelle(u); dy = -(1 - k) * px * 2.2; r = (1 - k) * (i % 2 ? 0.5 : -0.5); a = cl(u * 6) }
        else if (ent === 'sube') { const u = fase(d, 0, 0.36); if (u <= 0) continue; const k = sal(u, 4); dy = (1 - k) * px * 0.9; a = cl(u * 3); r = (1 - k) * 0.22 }
        else if (ent === 'desliza') { const u = fase(tt, 0, 0.34), k = sal(u, 4); dx = -(1 - k) * px * 1.1; a = cl(u * 2.4) }
        else if (ent === 'descifra') { const u = fase(tt, 0, 0.16); a = cl(u * 3); if (tt < 0.2 + (o.fija || 0.07) * i) gl = 'QWNHXMZKVJRTYPB8'[Math.floor(az(i, Math.floor(tt * 30), 7) * 16)] }
        if (u1 > 0) {
          const di = (n - 1 - i) / Math.max(1, n - 1) * 0.45, k = cl((u1 - di) / 0.55)
          if (sale === 'rompe') { dx += px * (0.5 + az(i, 3) * 1.1) * k * k; dy += px * (-0.5 + az(i, 5) * 1.5) * k * k; r += (az(i, 9) - 0.5) * 3 * k * k; e *= 1 - 0.75 * k; a *= 1 - k } else if (sale === 'arriba') { dy -= px * 1.3 * k * k; a *= 1 - k } else if (sale === 'lado') { dx -= px * 2.6 * Math.pow(u1, 2.2); a *= 1 - u1 } else if (sale === 'funde') a *= 1 - u1
        }
        if (a <= 0.004 || e <= 0.01) continue
        ctx.save(); ctx.globalAlpha *= a; ctx.translate(x0 + cx + dx, y - px * 0.36 + dy); ctx.rotate(r); ctx.scale(e, e)
        if (gl) { if (cap === 1) { ctx.font = FF(px * 0.78, 0, 'pix'); ctx.textAlign = 'center'; ctx.fillStyle = Array.isArray(o.col) ? o.col[2] : (o.col || TI); ctx.fillText(gl, 0, px * 0.36) } } else if (cap === 0) { if (l.so) ctx.drawImage(l.so, -l.lw / 2 - l.m - px * 0.4, -px * 0.84 - px * 0.4) } else ctx.drawImage(l.c, -l.lw / 2 - l.m, -px * 0.84)
        ctx.restore()
      }
    }
    if ((ent === 'golpe' || ent === 'cruza') && Array.isArray(o.col)) { const h = P.halo(tt); if (h > 0.02) { ctx.save(); const q = lienzo((S.w + 3 * px) / 6, px * 2.7 / 6), z = q.getContext('2d'); z.scale(1 / 6, 1 / 6); z.translate(px * 1.5, px * 1.7); S.L.forEach(l => z.drawImage(l.c, l.a - l.m, -px * 1.2)); const q2 = P.borrosa(q, 10); ctx.globalAlpha *= h * 0.6; ctx.drawImage(q2, x0 - px * 1.5, y - px * 1.7, q.width * 6, q.height * 6); ctx.restore() } }
    const clave = Array.isArray(o.col) && px >= 150 && o.glow !== 0
    if (clave) { // resplandor propio, que respira
      const gl = S.glow || (S.glow = (() => { const k = 7, q = lienzo((S.w + 5 * px) / k, px * 4.4 / k), z = q.getContext('2d'); z.scale(1 / k, 1 / k); z.translate(px * 2.5, px * 2.6); S.L.forEach(l => z.drawImage(l.c, l.a - l.m, -px * 1.2)); const f = r => { const c = lienzo(q.width, q.height), y = c.getContext('2d'); y.filter = 'blur(' + r + 'px)'; y.drawImage(q, 0, 0); return c }; return [f(px * 0.16 / 7 * 1.2), f(px * 0.46 / 7 * 1.2)] })())
      const vis = cl((tt - 0.06) / 0.3) * (1 - u1), re = 0.86 + 0.14 * Math.sin(tt * 5.2), pico = 1 + 0.9 * Math.exp(-Math.max(0, tt - 0.1) * 4.5)
      ctx.save(); ctx.imageSmoothingQuality = 'high'; const a0 = ctx.globalAlpha; ctx.globalAlpha = cl(a0 * vis * re * pico * 0.58); ctx.drawImage(gl[1], x0 - px * 2.5, y - px * 2.6, S.w + 5 * px, px * 4.4); ctx.globalAlpha = cl(a0 * vis * re * pico * 0.62); ctx.drawImage(gl[0], x0 - px * 2.5, y - px * 2.6, S.w + 5 * px, px * 4.4); ctx.restore()
    }
    dib(0); dib(1)
    if (clave) { // luz que cruza la palabra y encendido de dentro
      const en = tt > 0.12 && u1 <= 0 && ent !== 'descifra' && ent !== 'crece' && ent !== 'cae', lu = (tt - (ent === 'descifra' ? 0.8 : 0.5)) / 0.62
      const pal0 = () => S.todo || (S.todo = (() => { const q = lienzo(S.w + px, px * 1.75), z = q.getContext('2d'); S.L.forEach(l => z.drawImage(l.c, l.a - l.m + px * 0.5, 0)); return q })())
      if (en) { const q = pal0(), k = 0.30 * Math.exp(-Math.max(0, tt - 0.12) * 2.6) + 0.07; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= k; ctx.drawImage(q, x0 - px * 0.5, y - px * 1.2); ctx.restore() }
      if (lu > 0 && lu < 1 && u1 <= 0) { const q = pal0(), t2 = lienzo(q.width, q.height), z = t2.getContext('2d'); z.drawImage(q, 0, 0); z.globalCompositeOperation = 'source-in'; const cx = -px + (q.width + 2 * px) * (lu * lu * (3 - 2 * lu)), g2 = z.createLinearGradient(cx - px * 0.55, 0, cx + px * 0.55, px * 0.5); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, 'rgba(255,246,236,.95)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); z.fillStyle = g2; z.fillRect(0, 0, q.width, q.height); ctx.save(); ctx.globalAlpha *= 0.9; ctx.drawImage(t2, x0 - px * 0.5, y - px * 1.2); ctx.restore() }
    }
    ctx.restore()
  }
  // línea de varias palabras, cada una con su segundo; centrada en cx
  function linea (ctx, ps, cx, y, t, o) {
    const px = o.px, an = ps.map(p => mide(p.s, p.px || px, p.peso || o.peso || 600, p.fu || '', -0.035)), es = px * 0.24, tot = an.reduce((a, b) => a + b, 0) + es * (ps.length - 1); let x = cx - tot / 2
    ps.forEach((p, i) => { pal(ctx, p.s, x, y, t, Object.assign({ al: 'i', peso: 600, col: TI, sombra: 0.5, ent: 'crece', paso: 0.016, t1: o.t1 }, o, p, { px: p.px || px, t0: p.t })); x += an[i] + es })
    return tot
  }
  // ---------- chispas de bloques: salen de una caja y se deshacen (no es la explosión)
  const LUZ = {}
  const luz = c => LUZ[c] || (LUZ[c] = (() => { const q = lienzo(64, 64), x = q.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, P.rgba(c, 0.85)); r.addColorStop(0.35, P.rgba(c, 0.28)); r.addColorStop(1, P.rgba(c, 0)); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return q })())
  function bloques (ctx, x, y, w, h, t, { n = 26, dur = 0.7, cel = 16, col = CO, sem = 1, al = 150 } = {}) {
    dur *= 1.35; if (t < 0 || t > dur) return; const u = t / dur, N = Math.round(n * 3.2); ctx.save(); const a0 = ctx.globalAlpha
    for (let i = 0; i < N; i++) {
      const a = az(i, 1, sem) * PI * 2, k = az(i, 2, sem), tam = az(i, 4, sem), bx = x + w / 2 + Math.cos(a) * w * 0.48, by = y + h / 2 + Math.sin(a) * h * 0.5, R = al * (0.25 + 1.15 * k * k), e = sal(u, 4), e2 = sal(Math.max(0, u - 0.05), 4), gi = (ruido(i * 3.1, u * 3, sem) - 0.5) * 60 * u
      const X = bx + Math.cos(a) * R * e + gi, Y = by + Math.sin(a) * R * 0.85 * e - 26 * u * u + gi * 0.6, X0 = bx + Math.cos(a) * R * e2 + gi, Y0 = by + Math.sin(a) * R * 0.85 * e2 - 26 * u * u
      const z0 = cel * (tam > 0.94 ? 1.9 : tam > 0.7 ? 0.95 : 0.5), z = z0 * sal(cl(u * 8), 2) * (1 - suave(fase(u, 0.35 + 0.45 * k, 0.45))); if (z < 1) continue
      const c = az(i, 6, sem), cc = c > 0.86 ? col[4] : col[1 + Math.min(2, Math.floor(c * 3.4))], al2 = a0 * (0.35 + 0.65 * az(i, 7, sem)) * (tam > 0.94 ? 0.55 : 1) * (0.75 + 0.25 * Math.sin(t * 22 + i))
      if (tam > 0.55) { ctx.globalAlpha = al2 * 0.42; ctx.drawImage(luz(cc), X - z * 2.6, Y - z * 2.6, z * 5.2, z * 5.2) }
      const L = Math.hypot(X - X0, Y - Y0); if (L > z) { ctx.globalAlpha = al2 * 0.35; ctx.strokeStyle = cc; ctx.lineWidth = z * 0.55; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X0, Y0); ctx.stroke() }
      ctx.globalAlpha = al2; ctx.fillStyle = cc; ctx.fillRect(X - z / 2, Y - z / 2, z, z)
    } ctx.restore()
  }
  // ---------- viaje de cámara: líneas de luz y cuadros finos en tres profundidades
  function estelas (ctx, x, y, w, h, a, sem = 1) {
    if (a <= 0.01) return; ctx.save(); const a0 = ctx.globalAlpha * a
    for (let i = 0; i < 150; i++) { const X = x + az(i, 1, sem) * w, Y = y + az(i, 2, sem) * h, L = 300 + 900 * az(i, 3, sem), g2 = 2 + 9 * az(i, 4, sem) * az(i, 5, sem), c = CO[1 + Math.floor(az(i, 6, sem) * 3)], gr = ctx.createLinearGradient(X - L / 2, 0, X + L / 2, 0); gr.addColorStop(0, P.rgba(c, 0)); gr.addColorStop(0.5, P.rgba(c, 0.8)); gr.addColorStop(1, P.rgba(c, 0)); ctx.globalAlpha = a0 * (0.25 + 0.6 * az(i, 7, sem)); ctx.fillStyle = gr; ctx.fillRect(X - L / 2, Y, L, g2) }
    for (let i = 0; i < 1000; i++) { const p = az(i, 4, sem + 3), z = p > 0.965 ? 40 : p > 0.8 ? 18 : 9, X = x + az(i, 1, sem + 3) * w, Y = y + az(i, 2, sem + 3) * h, b = cl((X - x) / 350) * cl((x + w - X) / 350), c = az(i, 6, sem), cc = c > 0.88 ? CO[4] : CO[1 + Math.min(2, Math.floor(c * 3.4))], al = a0 * b * (p > 0.965 ? 0.35 : 0.3 + 0.7 * az(i, 7, sem)); if (p > 0.6) { ctx.globalAlpha = al * 0.5; ctx.drawImage(luz(cc), X - z * 3, Y - z * 3, z * 6, z * 6) } ctx.globalAlpha = al; ctx.fillStyle = cc; ctx.fillRect(X, Y, z, z) }
    ctx.restore()
  }
  // ---------- etiqueta inclinada que cae con chispas
  function etiqueta (ctx, s, x, y, t, { t0, t1 = 1e9, px = 110, ang = -0.12, col = CO, txt = '#FFFFFF', lado = 1 } = {}) {
    if (t < t0 || t > t1 + 0.3) return; const u = fase(t, t0, 0.5), k = P.muelle(u), q = suave(fase(t, t1, 0.26)), w = mide(s, px) + px * 0.7, h = px * 1.28
    ctx.save(); ctx.translate(x + lado * (1 - k) * 260, y - (1 - k) * 520 + q * 260); ctx.rotate(ang + (1 - k) * lado * 0.9 + q * 0.5); ctx.globalAlpha *= cl(u * 8) * (1 - q)
    ctx.shadowColor = 'rgba(110,40,15,.35)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 20; const gr = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, col[1]); gr.addColorStop(0.5, col[2]); gr.addColorStop(1, col[3]); ctx.fillStyle = gr
    const c = 14; ctx.beginPath(); ctx.moveTo(-w / 2 + c, -h / 2); ctx.lineTo(w / 2 - c, -h / 2); ctx.lineTo(w / 2 - c, -h / 2 + c); ctx.lineTo(w / 2, -h / 2 + c); ctx.lineTo(w / 2, h / 2 - c); ctx.lineTo(w / 2 - c, h / 2 - c); ctx.lineTo(w / 2 - c, h / 2); ctx.lineTo(-w / 2 + c, h / 2); ctx.lineTo(-w / 2 + c, h / 2 - c); ctx.lineTo(-w / 2, h / 2 - c); ctx.lineTo(-w / 2, -h / 2 + c); ctx.lineTo(-w / 2 + c, -h / 2 + c); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent'
    ctx.font = FF(px, 800); ctx.letterSpacing = -0.035 * px + 'px'; ctx.textAlign = 'center'; ctx.fillStyle = txt; ctx.fillText(s, 0, px * 0.35); ctx.letterSpacing = '0px'; ctx.restore()
    const ti = t - t0 - 0.2; if (ti > 0 && ti < 0.5) bloques(ctx, x - w / 2, y - h / 2, w, h, ti, { n: 22, dur: 0.5, cel: 12, col, sem: Math.round(t0 * 10), al: 130 })
    if (ti > 0 && ti < 0.22) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col[2]; ctx.lineWidth = 9 * (1 - ti / 0.22); for (let i = 0; i < 7; i++) { const a = -PI * 0.95 + i * PI * 0.15, r = h * 0.75 + ti * 420; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (w * 0.5 + ti * 260), Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (w * 0.5 + 50 + ti * 320), Math.sin(a) * (r + 44)); ctx.stroke() } ctx.restore() }
  }
  // ---------- tarjeta con borde claro y sombra (pinta(c,w,h))
  function carta (ctx, x, y, w, h, { ang = 0, e = 1, r = 36, borde = 12, a = 1, fondo = '#FFFFFF', pinta, sx = 1 } = {}) {
    if (e <= 0.01 || a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(ang); ctx.scale(e * sx, e); ctx.shadowColor = 'rgba(70,30,15,.30)'; ctx.shadowBlur = 46; ctx.shadowOffsetY = 26; ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.roundRect(-w / 2 - borde, -h / 2 - borde, w + 2 * borde, h + 2 * borde, r + borde); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, r); ctx.clip(); ctx.fillStyle = fondo; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.translate(-w / 2, -h / 2); if (pinta) pinta(ctx, w, h); ctx.restore()
  }
  const cubre = (c, I, w, h, z = 1) => { const iw = I.width, ih = I.height, k = Math.max(w / iw, h / ih) * z; c.imageSmoothingQuality = 'high'; c.drawImage(I, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k) }
  // ---------- corchetes de enfoque
  function corchetes (ctx, x, y, w, h, t, { t0, t1 = 1e9, col = CO[2] }) {
    if (t < t0 || t > t1 + 0.2) return; const u = sal(fase(t, t0, 0.3), 3), q = 1 - fase(t, t1, 0.2), m = (1 - u) * 90, l = 46; ctx.save(); ctx.globalAlpha *= u * q; ctx.strokeStyle = col; ctx.lineWidth = 11
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = x - m + a * (w + 2 * m), Y = y - m + b * (h + 2 * m), sx = a ? -1 : 1, sy = b ? -1 : 1; ctx.beginPath(); ctx.moveTo(X + sx * l, Y); ctx.lineTo(X, Y); ctx.lineTo(X, Y + sy * l); ctx.stroke() } ctx.restore()
  }
  // ---------- ola de cuadros que cambia el color del fondo (en pantalla). u 0..1
  // puntos de trama -> cuadros con degradado, halo de luz y algún cuadro grande translúcido
  const olaLo = lienzo(90, 160), rgb_ = P.rgb
  function ola (ctx, u, col, { cel = 12, ox = 540, oy = 700, rampa = CO, sem = 2 } = {}) {
    if (u <= 0) return; if (u >= 1) { ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); return }
    const R = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)), nc = 90, nf = 160, lo = olaLo.getContext('2d'), im = lo.createImageData(nc, nf), D = rampa.map(rgb_), LL = []
    for (let j = 0; j < nf; j++) for (let i = 0; i < nc; i++) {
      const cx = (i + 0.5) * cel, cy = (j + 0.5) * cel, r1 = az(i, j, sem), d = Math.hypot(cx - ox, cy - oy) / R + (ruido(cx / 190, cy / 190, sem) - 0.5) * 0.30 + (ruido(cx / 60, cy / 60, sem + 4) - 0.5) * 0.07 + (r1 - 0.5) * 0.05, k = (u * 1.72 - 0.16 - d) / 0.42; if (k <= 0) continue
      if (k >= 0.96) { ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillRect(i * cel, j * cel, cel, cel); continue }
      if (k > 0.42) { ctx.globalAlpha = suave((k - 0.42) / 0.54); ctx.fillStyle = col; ctx.fillRect(i * cel, j * cel, cel, cel) }
      const r2 = az(i, j, sem + 8), r3 = az(i, j, sem + 3), ban = Math.exp(-Math.pow((k - 0.36) / 0.26, 2)), v = cl(k * 2.1 + (r3 - 0.5) * 0.5, 0, 1.99), q = Math.floor(v), f = v - q, A = D[1 + q], Bc = D[2 + q], c = r3 > 0.92 ? D[4] : [A[0] + (Bc[0] - A[0]) * f, A[1] + (Bc[1] - A[1]) * f, A[2] + (Bc[2] - A[2]) * f]
      const p = (j * nc + i) * 4; im.data[p] = c[0]; im.data[p + 1] = c[1]; im.data[p + 2] = c[2]; im.data[p + 3] = ban * 235 * (0.4 + 0.6 * r2)
      LL.push([cx, cy, k, c, r1, r2])
    }
    lo.putImageData(im, 0, 0); ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
    ctx.globalAlpha = 0.85; ctx.filter = 'blur(26px)'; ctx.drawImage(olaLo, 0, 0, W, H); ctx.globalAlpha = 0.6; ctx.filter = 'blur(80px)'; ctx.drawImage(olaLo, 0, 0, W, H); ctx.filter = 'none'
    for (const [cx, cy, k, c, r1, r2] of LL) { const sale = 1 - suave((k - 0.5) / 0.46), a = sale * (0.3 + 0.7 * r2); if (a < 0.03) continue; ctx.globalAlpha = a; ctx.fillStyle = 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; if (k < 0.3) { const r = cel * 0.48 * sal(k / 0.3, 2); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill() } else { const z = cel * mez(0.94, 0.4, cl((k - 0.45) / 0.5)) * (r1 > 0.2 ? 1 : 0.55); ctx.fillRect(cx - z / 2, cy - z / 2, z, z) } if (r1 > 0.988 && k > 0.12 && k < 0.7) { const z = 30 + 60 * r2; ctx.globalAlpha = a * 0.30; ctx.fillRect(cx - z / 2, cy - z / 2, z, z) } }
    ctx.restore(); ctx.globalAlpha = 1
  }
  g.B = { CO, TI, suave, atras, lat, FF, mide, sprite, pal, linea, bloques, etiqueta, carta, cubre, corchetes, ola, estelas, luz }
})(window)
