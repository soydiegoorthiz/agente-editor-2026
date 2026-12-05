;/* elegante.js · cuadros pequeños con degradado y resplandor propio (se carga después de pixel.js y cambia sus piezas).
   Todo depende solo de t. La transición va por GPU (WebGL2); si no hay, usa una versión sencilla. */
(function (g) {
  'use strict'
  const P = g.PX, { W, H, cl, mez, fase, sal, az, ruido, lienzo, rgb, rgba, post } = P
  // degradados: del frente a la cola + un acento (2.ª pasada)
  P.DEG = {
    lima: ['#F4FFB0', '#D7FF2E', '#7DFF6A', '#19E6A8', '#B79CFF'],
    coral: ['#FFE9C9', '#FFB27A', '#F2683C', '#C2336B', '#FFD1F0'],
    aurora: ['#E9FBFF', '#7FE7FF', '#5B8CFF', '#8A4BFF', '#FFC7F2'],
    oro: ['#FFF6D6', '#FFD76A', '#F2A03B', '#B5622E', '#FFE9F0'],
    menta: ['#EFFFF6', '#9BFFD0', '#2BE3A0', '#0E9C8A', '#CFE8FF'],
    violeta: ['#F7EEFF', '#D3B2FF', '#9B6BFF', '#5A3FE0', '#9FE8FF']
  }
  const deg = c => Array.isArray(c) ? c : P.DEG[c] || null
  // de un solo color saca un degradado suave: claro → color → más frío y oscuro
  const hsl = h => { let [r, v, a] = rgb(h).map(x => x / 255), M = Math.max(r, v, a), m = Math.min(r, v, a), l = (M + m) / 2, d = M - m, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, t = 0; if (d) t = M === r ? ((v - a) / d + 6) % 6 : M === v ? (a - r) / d + 2 : (r - v) / d + 4; return [t * 60, s, l] }
  const hex = (t, s, l) => { t = (t + 360) % 360; const f = n => { const k = (n + t / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0') }; return '#' + f(0) + f(8) + f(4) }
  P.degradado = c => { const D = deg(c); if (D) return D; const [t, s, l] = hsl(c), fr = t < 70 || t > 340 ? 6 : 26; return [hex(t + 14, Math.min(1, s * .9), cl(l + .34, 0, .93)), hex(t + 12, s, cl(l + .12, 0, .8)), hex(t, s, l), hex(t - fr, s, cl(l - .12, .12, 1)), hex(t + 60, .8, .84)] }
  const tono = (D, u) => { u = cl(u) * 3; const i = Math.min(2, Math.floor(u)), a = rgb(D[i]), b = rgb(D[i + 1]), k = u - i; return [mez(a[0], b[0], k), mez(a[1], b[1], k), mez(a[2], b[2], k)] }
  const inOut = u => mez(u, .5 - .5 * Math.cos(Math.PI * u), .8)

  // ---------- estela: muchos cuadros pequeños, degradado a lo largo del recorrido, bordes que se deshacen y halo de su color
  P.estela = function (ctx, { pts, t, celda = 12, grosor = 84, color = '#E8471C', dur = .7, cola = .36, turb = .35, semilla = 1, brillo = .9, pasoFps = 0, ox = 0, oy = 0 }) {
    const tt = post(t, pasoFps); if (tt <= 0 || tt >= dur) return
    const fin = sal(fase(tt, 0, dur * .66), 3), ini = cl(Math.pow(fase(tt, dur * cola, dur * (1 - cola)), 1.5)); if (fin - ini < .005) return
    const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l }
    const en = u => { let d = u * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = cl(d / seg[i]); return [mez(pts[i][0], pts[i + 1][0], k), mez(pts[i][1], pts[i + 1][1], k)] } d -= seg[i] } }
    const D = P.degradado(color), N = 70, M = []; for (let i = 0; i <= N; i++) { const u = mez(ini, fin, i / N), p = en(u), a = turb * 34; M.push([p[0] + (ruido(p[0] / 90 + tt * 2, p[1] / 90, semilla) - .5) * a, p[1] + (ruido(p[0] / 90, p[1] / 90 + tt * 2, semilla + 9) - .5) * a, i / N]) }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of M) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]) }
    const r0 = grosor * .62, gx = Math.floor((x0 - r0 * 1.7 - ox) / celda), gy = Math.floor((y0 - r0 * 1.7 - oy) / celda), nx = Math.ceil((x1 + r0 * 1.7 - ox) / celda) - gx, ny = Math.ceil((y1 + r0 * 1.7 - oy) / celda) - gy
    if (nx * ny > 40000) return
    const lo = lienzo(nx, ny), l = lo.getContext('2d'), out = l.createImageData(nx, ny), sale = 1 - fase(tt, dur * .78, dur * .22), q = Math.floor(tt * 24)
    ctx.save()
    const CEL = []
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cx = ox + (gx + i + .5) * celda, cy = oy + (gy + j + .5) * celda; let dm = 1e9, um = 0
      for (let k = 0; k <= N; k++) { const dx = cx - M[k][0], dy = cy - M[k][1], d = dx * dx + dy * dy; if (d < dm) { dm = d; um = M[k][2] } }
      const ra = r0 * (.5 + .5 * um) * (1 + .5 * (ruido(cx / 46, cy / 46, semilla + 3) - .5)), d = Math.sqrt(dm) / ra; if (d > 1.65) continue
      const bor = cl((1.5 - d) / .95), az0 = az(gx + i, gy + j, semilla), viva = az(gx + i, gy + j, semilla + q) > .12 ? 1 : .45
      let a = bor * bor * mez(.25, 1, Math.pow(um, .7)) * (d > .8 && az0 < (d - .8) * 1.1 ? .12 : 1) * viva * sale; if (a < .03) continue
      const c = az0 > .93 && um > .35 ? rgb(D[4]) : tono(D, mez(1.02, .2, um) + d * .14), p = (j * nx + i) * 4
      out.data[p] = c[0]; out.data[p + 1] = c[1]; out.data[p + 2] = c[2]; out.data[p + 3] = a * 255; CEL.push([ox + (gx + i) * celda, oy + (gy + j) * celda, c, a])
    }
    l.putImageData(out, 0, 0)
    if (brillo > 0) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; for (const [k, al] of [[2.2, .55], [5, .4]]) { ctx.globalAlpha = brillo * al; const b = lienzo(Math.max(2, nx / k + 4), Math.max(2, ny / k + 4)), bx = b.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(lo, 2, 2, nx / k, ny / k); const s = celda * k; ctx.drawImage(b, ox + gx * celda - 2 * s, oy + gy * celda - 2 * s, b.width * s, b.height * s) } }
    ctx.globalAlpha = 1; const h = Math.max(1, celda * .09)
    for (const [x, y, c, a] of CEL) { ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; ctx.fillRect(x + h / 2, y + h / 2, celda - h, celda - h) }
    ctx.restore()
  }
  // explosión: una ola de cuadros pequeños sale de la palabra, con rayos irregulares, y se deshace hacia fuera
  const ss = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k) }
  P.explosion = function (ctx, caja, { t, celda = 12, color = '#E8471C', dur = .8, semilla = 3, forma = 0, alcance = 340, brillo = 1, pasoFps = 0 }) {
    const tt = post(t, pasoFps); if (tt <= 0 || tt >= dur) return
    const e = tt / dur, fr = 1 - Math.pow(1 - e, 2.6), fin = 1 - ss(.5, 1, e), D = P.degradado(color), { x, y, w, h } = caja, A = alcance, kx = forma === 1 ? 1.7 : 1, ky = forma === 1 ? .55 : 1
    const gx = Math.floor((x - A * 1.5 * kx) / celda), gy = Math.floor((y - A * 1.5 * ky) / celda), nx = Math.ceil((x + w + A * 1.5 * kx) / celda) - gx, ny = Math.ceil((y + h + A * 1.5 * ky) / celda) - gy
    const lo = lienzo(nx, ny), l = lo.getContext('2d'), out = l.createImageData(nx, ny), CEL = [], mx = x + w / 2, my = y + h / 2
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cx = (gx + i + .5) * celda, cy = (gy + j + .5) * celda, dx = Math.max(x + w * .12 - cx, 0, cx - x - w * .88) / kx, dy = Math.max(y + h * .2 - cy, 0, cy - y - h * .8) / ky, d = Math.hypot(dx, dy) / A; if (d > 1.5) continue
      const an = Math.atan2((cy - my) * 1.6, cx - mx), ry = .70 + .30 * ruido(Math.cos(an) * 5 + 9, Math.sin(an) * 5 + semilla, semilla) + .34 * (ruido(cx / 62, cy / 62, semilla + 4) - .5) + .16 * (ruido(cx / 22, cy / 22, semilla + 8) - .5), r1 = az(gx + i, gy + j, semilla), r2 = az(gx + i, gy + j, semilla + 5), dn = d / ry
      const q = (fr * 1.5 - dn + (r2 - .5) * .12) / .74; if (q <= 0 || q >= 1) continue
      const a = ss(0, .18, q) * (1 - ss(.34, 1, q)) * mez(.22, 1, ss(.1, .6, r1)) * fin * (1 - ss(.7, 1.25, dn)); if (a < .03) continue
      const c = r2 > .93 ? rgb(D[4]) : tono(D, .16 + q * .95), ta = mez(.2, .9, ss(0, .4, q)), p = (j * nx + i) * 4
      out.data[p] = c[0]; out.data[p + 1] = c[1]; out.data[p + 2] = c[2]; out.data[p + 3] = a * 255; CEL.push([cx, cy, c, a, ta])
    }
    l.putImageData(out, 0, 0); ctx.save()
    if (brillo > 0) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; for (const [k, al] of [[2.5, .5], [7, .55]]) { ctx.globalAlpha = brillo * al; const b = lienzo(Math.max(2, nx / k + 4), Math.max(2, ny / k + 4)), bx = b.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(lo, 2, 2, nx / k, ny / k); const s = celda * k; ctx.drawImage(b, gx * celda - 2 * s, gy * celda - 2 * s, b.width * s, b.height * s) } }
    ctx.globalAlpha = 1
    for (const [cx, cy, c, a, ta] of CEL) { const z = celda * ta; ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; ctx.fillRect(cx - z / 2, cy - z / 2, z, z) }
    ctx.restore()
  }
  // palabra con degradado y halo propio
  P.gran = function (ctx, s, x, y, t, { px = 250, peso = 800, color = '#E8471C', plano = false } = {}) {
    if (t < 0) return; const e = P.palabra(t), hl = P.halo(t), w = P.ancho(s, px, peso), D = P.degradado(color)
    const q = lienzo(w + px * 2.6, px * 3.4), c = q.getContext('2d'); P.texto(c, s, q.width / 2, px * 2, { px, peso, color: Array.isArray(color) || P.DEG[color] ? D[2] : color })
    if (!plano) { c.globalCompositeOperation = 'source-in'; const y0 = px * 1.22, gr = c.createLinearGradient(q.width / 2 - w / 2, y0, q.width / 2 + w / 2, y0 + px * .9); gr.addColorStop(0, D[1]); gr.addColorStop(.45, D[2]); gr.addColorStop(1, D[3]); c.fillStyle = gr; c.fillRect(0, 0, q.width, q.height); c.globalCompositeOperation = 'source-over' }
    ctx.save(); ctx.translate(x, y); ctx.scale(e, e); const dx = -q.width / 2, dy = -px * 2 + px * .36; ctx.imageSmoothingQuality = 'high'
    if (hl > .01) { const b = P.borrosa(q, 46), b2 = P.borrosa(q, 110); ctx.globalAlpha = hl * .75; ctx.drawImage(b, dx, dy, q.width, q.height); ctx.drawImage(b2, dx - 40, dy - 40, q.width + 80, q.height + 80); ctx.globalAlpha = 1 }
    const bl = 34 * (1 - fase(t, 0, .2)) + 60 * (1 - fase(t, 0, .075)); if (bl > 1.2) ctx.drawImage(P.borrosa(q, bl), dx, dy, q.width, q.height); else ctx.drawImage(q, dx, dy); ctx.restore()
  }
  // fondo con profundidad: manchas suaves del degradado que se mueven despacio
  P.fondo = function (ctx, D, t = 0, { base = '#07080C', fuerza = 1, w = W, h = H } = {}) {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h)
    ;[[.2, .16, .95, D[2], .34], [.88, .5, .9, D[3], .42], [.3, .92, 1.05, D[1], .2]].forEach(([x, y, r, c, a], i) => { const X = w * (x + .05 * Math.sin(t * .7 + i * 2)), Y = h * (y + .03 * Math.cos(t * .6 + i)), g2 = ctx.createRadialGradient(X, Y, 0, X, Y, w * r); g2.addColorStop(0, rgba(c, a * fuerza)); g2.addColorStop(.5, rgba(c, a * .3 * fuerza)); g2.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h) })
  }

  // ---------- transición: una ola de cuadros pequeños con degradado que deja ver el plano siguiente. Sin negro por medio.
  const FS = `#version 300 es
precision highp float; uniform sampler2D A,B; uniform vec2 R; uniform float u,cel,sem,fot; uniform int modo; uniform vec3 g[5]; out vec4 o;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21)+sem*.017);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float campo(vec2 c){vec2 q=c/R; if(modo==1)return (q.x*.5+(1.-q.y))/1.5; if(modo==2)return 1.-q.y+.10*sin(q.x*3.14159); if(modo==3)return q.x+.06*sin(q.y*6.); return length(c-R*vec2(.5,.48))/(length(R)*.5);}
vec3 rampa(float x){x=clamp(x,0.,1.)*3.;return x<1.?mix(g[0],g[1],x):x<2.?mix(g[1],g[2],x-1.):mix(g[2],g[3],x-2.);}
vec3 blur(sampler2D s,vec2 uv,float r){if(r<.6)return texture(s,uv).rgb;vec3 c=texture(s,uv).rgb;float t=1.;for(int i=0;i<14;i++){float a=float(i)*2.39996,d=sqrt((float(i)+.5)/14.)*r;c+=texture(s,uv+vec2(cos(a),sin(a))*d/R).rgb;t+=1.;}return c/t;}
vec2 zoom(vec2 uv,float z){return (uv-.5)/z+.5;}
void main(){
 vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),id=floor(px/cel),c=(id+.5)*cel,f=fract(px/cel); float r1=h1(id),r2=h1(id+17.3),r3=h1(id+41.7);
 float an=.50,ru=(no(c/210.+sem)-.5)*.24+(no(c/60.+3.)-.5)*.07,e=u*(1.+an+.30)-.10;
 float p=(e-(campo(c)+ru+(r1-.5)*.09))/an, ps=(e-(campo(px)+(no(px/210.+sem)-.5)*.24+(no(px/60.+3.)-.5)*.07))/an; float q=clamp(p,0.,1.);
 float rev=smoothstep(.40,.86,q+(r2-.5)*.22);
 vec2 uv=px/R; float ban=exp(-pow((ps-.45)/.5,2.));
 vec3 a=blur(A,zoom(uv,1.+.05*u),9.*ban+1.5*u), b=blur(B,zoom(uv,1.07-.07*smoothstep(0.,1.,u)),20.*(1.-smoothstep(.45,1.5,ps))*step(.001,rev));
 vec3 k=mix(a,b,rev);
 float nace=smoothstep(0.,.34,q), muere=(1.-smoothstep(.46,.98,q+(r3-.5)*.16))*(1.-smoothstep(.88,1.,q)), lado=mix(.10,.93,nace); vec2 m=abs(f-.5)*2.; float s=max(m.x,m.y),bd=1.6/cel*2.;
 float cu=1.-smoothstep(lado-bd,lado,s);
 vec3 col=rampa(q*1.05+(r2-.5)*.16); if(r3>.90)col=mix(col,g[4],.85); else if(r3<.07)col=mix(col,vec3(1.),.75);
 if(fot>0.){vec3 pf=vec3(0.);for(int i=0;i<4;i++)pf+=texture(A,zoom((id+vec2(.25+.5*mod(float(i),2.),.25+.5*floor(float(i)/2.)))*cel/R,1.+.05*u)).rgb*.25; pf=pf*1.12+.02; col=mix(pf,col,mix(1.-fot,1.,smoothstep(.30,.80,q))*smoothstep(0.,.5,r2+q*.6));}
 col*=mix(1.10,.86,f.y); float al=cu*muere*smoothstep(0.,.10,q)*mix(.32,1.,smoothstep(.12,.55,r1));
 float halo=exp(-pow((ps-.30)/.30,2.))*step(-.6,ps); vec3 hc=rampa(ps*.75+.34); k=1.-(1.-k)*(1.-hc*halo*.42);
 k=mix(k,col,al*.94); k+=col*al*.10;
 o=vec4(k+(h1(px)-.5)/255.,1.);}`
  let GL = null, EN = null // EN: compilando en segundo plano (solo en páginas web, con PX_ASYNC)
  function prepara () {
    if (GL !== null) return GL; if (EN) { if (performance.now() < EN.t || (EN.ext && !EN.gl.getProgramParameter(EN.pr, EN.ext.COMPLETION_STATUS_KHR))) return null; const e = EN; EN = null; return acaba(e) }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); if (!gl) return (GL = false)
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!g.PX_ASYNC && !gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x }
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (g.PX_ASYNC) { const ext = gl.getExtension('KHR_parallel_shader_compile'); EN = { c, gl, pr, ext, t: performance.now() + (ext ? 60 : 2500) }; return null }
    return acaba({ c, gl, pr })
  }
  function acaba ({ c, gl, pr }) {
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return (GL = false); gl.useProgram(pr)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0)
    const tex = k => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); for (const x of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t }
    tex(0); tex(1); const U = n => gl.getUniformLocation(pr, n); gl.uniform1i(U('A'), 0); gl.uniform1i(U('B'), 1); gl.uniform2f(U('R'), W, H)
    return (GL = { c, gl, U: { u: U('u'), cel: U('cel'), sem: U('sem'), modo: U('modo'), g: U('g'), fot: U('fot') }, ult: [null, null] })
  }
  P.calienta = () => { const k = () => { const G = prepara(); if (G) { G.gl.drawArrays(G.gl.TRIANGLES, 0, 3) } else if (G === null) setTimeout(k, 120) }; k() }
  P.MODOS = ['centro', 'diagonal', 'barrido', 'lado']
  P.celdas = function (ctx, A, B, u, { celda = 14, modo = 'centro', color = 'lima', w = W, h = H, semilla = 3, vivo = false, foto = 0 } = {}) {
    if (u <= 0) return ctx.drawImage(A, 0, 0, w, h); if (u >= 1) return ctx.drawImage(B, 0, 0, w, h)
    const G = prepara(), D = P.degradado(color)
    if (!G) { ctx.drawImage(A, 0, 0, w, h); ctx.globalAlpha = inOut(u); ctx.drawImage(B, 0, 0, w, h); ctx.globalAlpha = 1; return }
    const { gl, U } = G; [A, B].forEach((im, k) => { if (!vivo && G.ult[k] === im) return; gl.activeTexture(gl.TEXTURE0 + k); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); G.ult[k] = im })
    gl.uniform1f(U.u, inOut(u)); gl.uniform1f(U.cel, celda); gl.uniform1f(U.sem, semilla); gl.uniform1f(U.fot, foto); gl.uniform1i(U.modo, Math.max(0, P.MODOS.indexOf(modo))); gl.uniform3fv(U.g, new Float32Array(D.flatMap(x => rgb(x).map(v => v / 255)))); gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.drawImage(G.c, 0, 0, w, h)
  }
})(window)
