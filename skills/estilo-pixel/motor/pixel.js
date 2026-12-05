/* pixel.js · motor del estilo píxel de Viegas Estudio. Sin dependencias. Todo depende solo de t (segundos): vale para window.seek(t). */
(function (g) {
  'use strict'
  const W = 1080, H = 1920, PI2 = Math.PI * 2
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
  const mez = (a, b, u) => a + (b - a) * u
  const fase = (t, t0, d) => cl((t - t0) / d)
  const sal = (u, n = 3) => 1 - Math.pow(1 - u, n)
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c }
  // ---- azar fijo (siempre igual para el mismo sitio)
  const az = (x, y = 0, s = 0) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
  const ruido = (x, y, s = 0) => { const X = Math.floor(x), Y = Math.floor(y), k = v => v * v * (3 - 2 * v), u = k(x - X), v = k(y - Y); return mez(mez(az(X, Y, s), az(X + 1, Y, s), u), mez(az(X, Y + 1, s), az(X + 1, Y + 1, s), u), v) }
  // ---- curvas medidas fotograma a fotograma (30 fps)
  const tabla = (T, t) => { const x = t * 30; if (x <= 0) return T[0]; const i = Math.floor(x); if (i >= T.length - 1) return T[T.length - 1]; return mez(T[i], T[i + 1], x - i) }
  const ESC_PALABRA = [0.19, .25, .573, .871, 1.11, 1.246, 1.304, 1.311, 1.291, 1.239, 1.162, 1.084, 1.019, .974, .942, .922, .922, .935, .948, .961, .974, .987, 1]
  const HALO = [.1, .24, .5, .78, .95, 1, .98, .9, .78, .63, .5, .38, .28, .2, .13, .08, .04, .02, .01, 0]
  const ZOOM = [2.03, 1.69, 1.55, 1.463, 1.39, 1.328, 1.266, 1.235, 1.208, 1.178, 1.15, 1.13, 1.112, 1.094, 1.082, 1.07, 1.06, 1.05, 1.04, 1.034, 1.028, 1.022, 1.017, 1.012, 1.009, 1.006, 1.003, 1.001, 1]
  const palabra = t => t < 0 ? 0 : tabla(ESC_PALABRA, t)
  const halo = t => t < 0 ? 0 : tabla(HALO, t)
  const zoom = t => tabla(ZOOM, t)
  const muelle = (u, amp = 1, fr = 3.333, am = 7.6) => u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-am * u) * Math.cos(fr * 1.35 * u * Math.PI) * amp * (1 - u * u * u)
  // posterizar el tiempo: «a cuántos fotogramas por segundo se mueve»
  const post = (t, fps) => fps ? Math.floor(t * fps + 1e-6) / fps : t
  // ---- color
  const rgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)) }
  const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})` }
  const PAL = {
    teja: ['#1C0F0B', '#5A2416', '#A63A1C', '#E8471C', '#F79A6B', '#FFE7D6'],
    fosforo: ['#04120B', '#0B3B25', '#14814C', '#2BE38A', '#B9FFDC'],
    ambar: ['#140B02', '#4A2A04', '#9C5C06', '#F5A60B', '#FFE39A'],
    hielo: ['#071018', '#0F3550', '#1583B8', '#27D3FF', '#D8F8FF'],
    violeta: ['#100A1E', '#34206B', '#6F3FE0', '#B58CFF', '#F1E8FF'],
    tinta: ['#0B0B0D', '#F4F2F0']
  }
  // ---- tramado de Bayer (orden de los umbrales; n = 2, 4 u 8)
  const bayer = n => { let m = [[0]]; while (m.length < n) { const k = m.length, o = Array.from({ length: k * 2 }, () => Array(k * 2)); for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { const v = m[y][x] * 4; o[y][x] = v; o[y][x + k] = v + 2; o[y + k][x] = v + 3; o[y + k][x + k] = v + 1 } m = o } return m.map(f => f.map(v => (v + .5) / (n * n))) }
  const BAY = { 2: bayer(2), 4: bayer(4), 8: bayer(8) }
  // ---- desenfoque barato que funciona igual en Safari (reducir y ampliar)
  function borrosa (src, r, w = src.width, h = src.height) {
    const k = Math.max(1, r / 2.2); let a = lienzo(w / k, h / k), x = a.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, a.width, a.height)
    const b = lienzo(a.width, a.height); const y = b.getContext('2d'); y.globalAlpha = .25; for (const [dx, dy] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) { y.globalCompositeOperation = 'lighter'; y.drawImage(a, dx, dy) }
    return b
  }
  /* MOSAICO: reduce a una celda por bloque y amplía sin suavizar. Con paleta y tramado opcionales.
     celda en px del cuadro de salida. paleta: lista de HEX de oscuro a claro. tramado: 0, 2, 4 u 8. */
  function mosaico (ctx, src, x, y, w, h, { celda = 54, paleta = null, tramado = 0, contraste = 1, brillo = 0 } = {}) {
    const nc = Math.max(1, Math.round(w / celda)), nf = Math.max(1, Math.round(h / celda))
    let kk = 1; while (nc * kk * 2 <= (src.width || src.videoWidth || w)) kk *= 2
    let sm = lienzo(nc * kk, nf * kk), sx = sm.getContext('2d', { willReadFrequently: true }); sx.drawImage(src, 0, 0, sm.width, sm.height)
    while (kk > 1) { kk /= 2; const s2 = lienzo(nc * kk, nf * kk); sx = s2.getContext('2d', { willReadFrequently: true }); sx.drawImage(sm, 0, 0, s2.width, s2.height); sm = s2 }
    if (paleta) {
      const im = sx.getImageData(0, 0, nc, nf), d = im.data, P = paleta.map(rgb), n = P.length - 1, M = tramado ? BAY[tramado] : null
      for (let j = 0; j < nf; j++) for (let i = 0; i < nc; i++) {
        const p = (j * nc + i) * 4; let l = (d[p] * .2126 + d[p + 1] * .7152 + d[p + 2] * .0722) / 255; l = cl((l - .5) * contraste + .5 + brillo)
        const v = l * n, b = Math.floor(v), q = M ? (v - b > M[j % tramado][i % tramado] ? 1 : 0) : Math.round(v - b); const c = P[Math.min(n, b + q)]
        d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]
      }
      sx.putImageData(im, 0, 0)
    }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(sm, x, y, w, h); ctx.restore(); return sm
  }
  /* ESTELA PÍXEL: el corazón del estilo. Un trazo que se dibuja (fin) y se borra (inicio), deformado con ruido y pasado por mosaico.
     El trazo se pinta en un lienzo con UN píxel por celda: la cobertura parcial de la celda da sola los cuadros translúcidos. */
  function estela (ctx, { pts, t, celda = 54, grosor = 58, color = '#E8471C', dur = .5, cola = .34, turb = .35, semilla = 1, brillo = 0, pasoFps = 0, redondo = 0, hueco = 0, ox = 0, oy = 0 }) {
    const tt = post(t, pasoFps); if (tt <= 0 || tt >= dur) return
    const fin = sal(fase(tt, 0, dur * .62), 2), ini = cl(fase(tt, dur * cola, dur * (1 - cola))); if (fin - ini < .005) return
    const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l }
    const en = u => { let d = u * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = cl(d / seg[i]); return [mez(pts[i][0], pts[i + 1][0], k), mez(pts[i][1], pts[i + 1][1], k)] } d -= seg[i] } }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]) }
    const m = grosor + celda * 2; const gx = Math.floor((x0 - m - ox) / celda), gy = Math.floor((y0 - m - oy) / celda), nx = Math.ceil((x1 + m - ox) / celda) - gx, ny = Math.ceil((y1 + m - oy) / celda) - gy
    const S = 6, hi = lienzo(nx * S, ny * S), c = hi.getContext('2d'); c.scale(S / celda, S / celda); c.translate(-gx * celda - ox, -gy * celda - oy); c.strokeStyle = color; c.lineWidth = grosor; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.beginPath()
    const N = 46; for (let i = 0; i <= N; i++) { const u = mez(ini, fin, i / N), p = en(u); const a = turb * celda * 1.6; const nxv = (ruido(p[0] / 90 + tt * 3, p[1] / 90, semilla) - .5) * a, nyv = (ruido(p[0] / 90, p[1] / 90 + tt * 3, semilla + 9) - .5) * a; i ? c.lineTo(p[0] + nxv, p[1] + nyv) : c.moveTo(p[0] + nxv, p[1] + nyv) } c.stroke()
    const lo = lienzo(nx, ny), l = lo.getContext('2d', { willReadFrequently: true }); l.imageSmoothingQuality = 'high'
    // media exacta por celda
    const di = c.getImageData(0, 0, nx * S, ny * S).data, out = l.createImageData(nx, ny), C = rgb(color)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0; for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) s += di[((j * S + b) * nx * S + i * S + a) * 4 + 3]; s /= S * S; const p = (j * nx + i) * 4; out.data[p] = C[0]; out.data[p + 1] = C[1]; out.data[p + 2] = C[2]; out.data[p + 3] = s < 10 ? 0 : Math.round(cl(s / 255 * 1.25) * 4) / 4 * 255 }
    l.putImageData(out, 0, 0)
    ctx.save(); ctx.imageSmoothingEnabled = false
    if (brillo > 0) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = cl(brillo) * .8; const b = borrosa(lo, 1, nx, ny); ctx.drawImage(b, ox + gx * celda - celda * .5, oy + gy * celda - celda * .5, (nx + 1) * celda, (ny + 1) * celda); ctx.restore() }
    if (redondo || hueco) { const D = out.data; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = D[(j * nx + i) * 4 + 3]; if (!a) continue; ctx.fillStyle = rgba(color, a / 255); ctx.beginPath(); ctx.roundRect(ox + (gx + i) * celda + hueco / 2, oy + (gy + j) * celda + hueco / 2, celda - hueco, celda - hueco, redondo); ctx.fill() } } else ctx.drawImage(lo, ox + gx * celda, oy + gy * celda, nx * celda, ny * celda)
    ctx.restore()
  }
  // las cuatro estelas alrededor de una palabra (caja x,y,w,h), como un petardo. variante = reparte formas distintas
  function explosion (ctx, caja, o) {
    const { x, y, w, h } = caja, c = o.celda || 54, f = (o.forma || 0)
    const R = [
      [[x + w * .2, y - c * .2], [x + w * .2, y - c * 1.2], [x - c * .2, y - c * 1.2], [x - c * .2, y - c * 2.4]],
      [[x + w * .8, y - c * .2], [x + w * .8, y - c * 1.1], [x + w * .97, y - c * 1.1], [x + w * .97, y - c * 3]],
      [[x + w * .34, y + h + c * 1.5], [x + w * .05, y + h + c * 1.5], [x - c * 1.2, y + h + c * 1.5]],
      [[x + w * .78, y + h + c * 3.2], [x + w * .78, y + h + c * 1.6], [x + w * .97, y + h + c * 1.6], [x + w + c * 1.2, y + h + c * 1.6]]
    ]
    R.forEach((pts, i) => { if (o.solo != null && o.solo !== i) return; estela(ctx, Object.assign({}, o, { pts: f === 1 ? pts.slice(0, 2).concat([[pts[pts.length - 1][0], pts[1][1]]]) : pts, t: o.t - i * .017, semilla: (o.semilla || 1) + i * 7 })) })
  }
  // ---- transición por celdas A→B. modo: ruido | filas | centro | luma | diagonal
  function celdas (ctx, A, B, u, { celda = 54, modo = 'ruido', suave = .28, w = W, h = H, color = '#E8471C', banda = .12 } = {}) {
    ctx.drawImage(A, 0, 0, w, h); if (u <= 0) return
    const nc = Math.ceil(w / celda), nf = Math.ceil(h / celda); let lu = null
    if (modo === 'luma') { const s = lienzo(nc, nf), q = s.getContext('2d', { willReadFrequently: true }); q.drawImage(A, 0, 0, nc, nf); lu = q.getImageData(0, 0, nc, nf).data }
    const sx = (B.width || B.videoWidth) / w, sy = (B.height || B.videoHeight) / h
    for (let j = 0; j < nf; j++) for (let i = 0; i < nc; i++) {
      const r = az(i, j, 5); let o
      if (modo === 'filas') o = j / nf * .72 + r * .28; else if (modo === 'centro') o = Math.hypot((i + .5) / nc - .5, ((j + .5) / nf - .5) * h / w) / Math.hypot(.5, .5 * h / w) * .78 + r * .22
      else if (modo === 'diagonal') o = (i / nc + j / nf) / 2 * .76 + r * .24; else if (modo === 'luma') { const p = (j * nc + i) * 4; o = (1 - (lu[p] * .3 + lu[p + 1] * .6 + lu[p + 2] * .1) / 255) * .8 + r * .2 } else o = ruido(i / 4.2, j / 4.2, 3) * .55 + r * .45
      const k = (u * (1 + suave) - o) / suave; if (k <= 0) continue
      const X = i * celda, Y = j * celda, ww = Math.min(celda, w - X), hh = Math.min(celda, h - Y)
      if (k >= banda / suave * .9 || k >= 1) ctx.drawImage(B, X * sx, Y * sy, ww * sx, hh * sy, X, Y, ww, hh)
      if (k < 1) { ctx.fillStyle = rgba(color, Math.round(cl(1.15 - k) * 4) / 4); ctx.fillRect(X, Y, celda, celda) }
    }
  }
  // ---- nuestra mascota: «Tesela». Arte propio, evoca un asistente de bloque; no es el logo de nadie
  const TESELA = ['.......AA.......', '.......OO.......', '..CCCCCCCCCCCC..', '..CCCCCCCCCCCC..', '..CCKKCCCCKKCC..', 'DDCCKLCCCCKLCCDD', 'DDCCCPCCCCPCCCDD', '..CCCCPPPPCCCC..', '..DDDDDDDDDDDD..', '...CC..CC..CC...', '...DD..DD..DD...']
  const TCOL = { A: '#FFC24B', O: '#9C3A1B', C: '#E8643A', D: '#B8441F', K: '#1C0F0B', L: '#FFFFFF', P: '#8E2F14' }
  function tesela (ctx, x, y, cel, { t = 0, fps = 8, guino = true, orden = null, u = 1, col = TCOL } = {}) {
    const n = TESELA[0].length, m = TESELA.length, k = Math.floor(t * fps), salto = k % 4 === 1 || k % 4 === 2 ? 1 : 0, cierra = guino && k % 22 === 0
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      let c = TESELA[j][i]; if (c === '.') continue; if (cierra && (c === 'L' || (c === 'K' && j === 4))) c = j === 4 ? 'C' : 'K'
      let a = 1; if (u < 1) { const o = orden ? orden(i, j, n, m) : az(i, j, 2); a = cl((u * 1.25 - o) / .25); if (a <= 0) continue; a = Math.ceil(a * 4) / 4 }
      const patas = j >= 9; const sube = patas ? ((Math.floor(i / 4) + (k >> 1)) % 2 && salto ? -1 : 0) : -salto
      ctx.fillStyle = a < 1 ? rgba(col[c], a) : col[c]; const X0 = Math.round(x + i * cel), Y0 = Math.round(y + (j + sube * .5) * cel); ctx.fillRect(X0, Y0, Math.round(x + (i + 1) * cel) - X0, Math.round(y + (j + 1 + sube * .5) * cel) - Y0)
    }
  }
  const TES = { w: 16, h: 11 }
  // ---- plató infinito (fondo limpio)
  function plato (ctx, col = '#ECEAEE', w = W, h = H) { ctx.fillStyle = col; ctx.fillRect(0, 0, w, h); const gr = ctx.createRadialGradient(w / 2, h * .42, w * .1, w / 2, h * .46, h * .62); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(.55, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(120,112,130,.22)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h) }
  // ---- tarjeta con borde desenfocado (lo de detrás, borroso y más claro)
  function tarjeta (ctx, pinta, cx, cy, w, h, { ang = 0, esc = 1, r = 34, borde = 14, des = 0, expo = 0, fondo = null } = {}) {
    if (esc <= .01) return
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.scale(esc, esc)
    const bw = w + borde * 2, bh = h + borde * 2
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, r + borde); ctx.save(); ctx.clip()
    if (fondo) { const s = ctx.getTransform(); ctx.setTransform(fondo.m || new DOMMatrix()); ctx.globalAlpha = 1; ctx.drawImage(fondo.c, 0, 0, fondo.w, fondo.h); ctx.setTransform(s) }
    ctx.fillStyle = 'rgba(255,255,255,.52)'; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.restore()
    const q = lienzo(w, h), c = q.getContext('2d'); pinta(c, w, h); let img = q; if (des > .6) img = borrosa(q, des)
    ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, r); ctx.clip(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, -w / 2, -h / 2, w, h)
    if (expo > .01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = cl(expo); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.globalAlpha = cl(expo * .5); ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2, -h / 2, w, h) }
    ctx.restore(); ctx.restore()
  }
  // ---- línea guía: trazo que nace, recorre y se va
  function guia (ctx, pts, u, { color = '#E8471C', grosor = 16, largo = .34 } = {}) {
    if (u <= 0 || u >= 1) return; const b = cl(u * (1 + largo)), a = cl(b - largo * 1), e = Math.min(b, 1); if (e - a < .003) return
    const P = t => { const n = pts.length - 1, f = cl(t) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; const g0 = pts[Math.max(0, i - 1)], g1 = pts[i], g2 = pts[i + 1], g3 = pts[Math.min(n, i + 2)]; const q = d => .5 * ((2 * g1[d]) + (-g0[d] + g2[d]) * k + (2 * g0[d] - 5 * g1[d] + 4 * g2[d] - g3[d]) * k * k + (-g0[d] + 3 * g1[d] - 3 * g2[d] + g3[d]) * k * k * k); return [q(0), q(1)] }
    ctx.save(); ctx.fillStyle = color; const N = 40, L = [], R = []; for (let i = 0; i <= N; i++) { const t = mez(a, e, i / N), p = P(t), p2 = P(Math.min(1, t + .004)), p1 = P(Math.max(0, t - .004)), an = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) + Math.PI / 2, g = grosor / 2 * Math.sin(Math.PI * Math.pow(i / N, .9) * .94 + .04); L.push([p[0] + Math.cos(an) * g, p[1] + Math.sin(an) * g]); R.unshift([p[0] - Math.cos(an) * g, p[1] - Math.sin(an) * g]) }
    ctx.beginPath(); L.concat(R).forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.fill(); ctx.restore()
  }
  // ---- letra
  const F = (px, peso = 600) => `${peso} ${px}px "Inter Display","Inter",system-ui,-apple-system,"Segoe UI",sans-serif`
  function texto (ctx, s, x, y, { px = 60, peso = 600, color = '#17141A', al = 'center', tr = '-0.03em', alfa = 1, fuente = null } = {}) { ctx.save(); ctx.font = fuente || F(px, peso); ctx.textAlign = al; ctx.textBaseline = 'alphabetic'; try { ctx.letterSpacing = fuente ? '0px' : tr } catch (e) {} ctx.globalAlpha *= alfa; ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore() }
  function ancho (s, px, peso = 600) { const c = lienzo(1, 1).getContext('2d'); c.font = F(px, peso); try { c.letterSpacing = '-0.03em' } catch (e) {} return c.measureText(s).width }
  // palabra protagonista: crece con rebote, entra borrosa y con halo DE SU COLOR
  function gran (ctx, s, x, y, t, { px = 250, peso = 800, color = '#E8471C' } = {}) {
    if (t < 0) return; const e = palabra(t), hl = halo(t), w = ancho(s, px, peso)
    const q = lienzo(w + px * 2.6, px * 3.4), c = q.getContext('2d'); texto(c, s, q.width / 2, px * 2, { px, peso, color })
    ctx.save(); ctx.translate(x, y); ctx.scale(e, e); const dx = -q.width / 2, dy = -px * 2 + px * .36
    if (hl > .01) { ctx.imageSmoothingQuality = 'high'; const b = borrosa(q, 46), b2 = borrosa(q, 110); ctx.globalAlpha = hl * .8; ctx.drawImage(b, dx, dy, q.width, q.height); ctx.drawImage(b2, dx - 40, dy - 40, q.width + 80, q.height + 80); ctx.globalAlpha = 1 }
    const bl = 34 * (1 - fase(t, 0, .2)) + 60 * (1 - fase(t, 0, .075)); if (bl > 1.2) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(borrosa(q, bl), dx, dy, q.width, q.height) } else ctx.drawImage(q, dx, dy)
    ctx.restore()
  }
  // palabra pequeña que cae desde arriba con rebote suave
  function cae (ctx, s, x, y, t, o = {}) { if (t < 0) return; const m = 1 - muelle(fase(t, 0, .62)), dy = -150 * m, n = t < .12 ? 6 : 1; for (let i = 0; i < n; i++) { const tt = t - i * .006; const d2 = -150 * (1 - muelle(fase(tt, 0, .62))); ctx.save(); ctx.globalAlpha = cl(t / .1) / n * (n > 1 ? 1.25 : 1); texto(ctx, s, x, y + (n > 1 ? d2 : dy), o); ctx.restore() } }
  function desliza (ctx, s, x, y, t, o = {}) { if (t < 0) return; const u = sal(fase(t, 0, .3), 4), px = o.px || 60, w = ancho(s, px, o.peso || 600); const q = lienzo(w + 120, px * 2), c = q.getContext('2d'); texto(c, s, 60, px * 1.4, Object.assign({}, o, { al: 'left' })); const bl = 22 * (1 - u); ctx.save(); ctx.globalAlpha = u; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bl > 1.2 ? borrosa(q, bl) : q, x - 60 - 70 * (1 - u), y - px * 1.4, q.width, q.height); ctx.restore() }

  g.PX = { W, H, cl, mez, fase, sal, az, ruido, lienzo, palabra, halo, zoom, muelle, post, rgb, rgba, PAL, BAY, borrosa, mosaico, estela, explosion, celdas, tesela, TES, TESELA, TCOL, plato, tarjeta, guia, F, texto, ancho, gran, cae, desliza, ESC_PALABRA, HALO, ZOOM }
})(window)
