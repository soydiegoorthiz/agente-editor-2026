/* Aura: del vídeo de casa al plató. Sale del contorno de la persona, desenfoca, ilumina y va dejando el plano nuevo.
   B.aura(ctx, A, Bc, M, u, {t}) · A = casa, Bc = plató, M = lienzo con el recorte de la persona (mismo encuadre), u 0..1 */
(function (g) {
  'use strict'
  const P = g.PX, { W, H, lienzo } = P
  const FS = `#version 300 es
precision highp float; uniform sampler2D A,B,M; uniform vec2 R; uniform float u,t; out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}
vec3 bl(sampler2D s,vec2 uv,float r){if(r<.7)return texture(s,uv).rgb;vec3 c=vec3(0.);float w=0.;for(int i=0;i<22;i++){float a=float(i)*2.39996,d=sqrt((float(i)+.5)/22.)*r;float k=1.-.5*float(i)/22.;c+=texture(s,uv+vec2(cos(a),sin(a))*d/R).rgb*k;w+=k;}return c/w;}
vec3 ram(float x){vec3 a=vec3(1.,.90,.80),b=vec3(1.,.62,.40),c=vec3(.90,.36,.18),d=vec3(.50,.17,.40);x=clamp(x,0.,1.)*3.;return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):mix(c,d,x-2.);}
void main(){
 vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),uv=px/R; vec4 m4=texture(M,uv); float cerca=m4.r, cuerpo=m4.g;   // r: halo ancho del contorno · g: cuerpo
 float rad=length((px-vec2(.5,.47)*R)/vec2(R.x*.62,R.y*.6));
 vec2 q=px/R.x; float ru=fb(q*3.2+vec2(t*.55,-t*.8))-.5, ru2=fb(q*9.+vec2(-t*1.1,t*.7))-.5;
 float campo=clamp(mix(1.-cerca,rad*.86,.52),0.,1.3)+ru*.30+ru2*.06;
 float e=u*1.95-.34, s=(e-campo)/.42;               // <0 aún casa · >1 ya plató
 float f=smoothstep(.18,.78,s), ban=exp(-pow((s-.42)/.36,2.)), ant=exp(-pow((s+.10)/.42,2.));
 vec2 dir=normalize(px-vec2(.5,.45)*R+.001); float on=sin(campo*26.-t*9.)*.5+.5;
 vec2 ref=dir*(ban*26.+ant*10.)*(.6+.4*on)/R;
 float des=14.*u+34.*ban+18.*ant*u;
 vec3 a=bl(A,uv-ref*1.1,des*.9), b=bl(B,uv+ref*.7,26.*ban*(1.-f)+16.*(1.-smoothstep(.6,1.6,s))*step(.001,f));
 // separación de color en el borde
 if(ban>.05){a.r=bl(A,uv-ref*1.7,des*.6).r; b.b=texture(B,uv+ref*1.5).b;}
 a*=mix(1.,1.10,u); vec3 k=mix(a,b,f);
 vec3 ac=ram(s*.75+.15+ru*.4); float cara=cuerpo;    // sobre la persona, la luz es mucho más suave
 float I=(ban*.95+ant*.35*smoothstep(0.,.25,u))*mix(1.,.34,cara)*smoothstep(0.,.10,u)*(1.-smoothstep(.93,1.,u));
 k=mix(k,ac,I*.36); k=1.-(1.-k)*(1.-ac*I*.52);
 // contorno encendido antes de abrirse
 float bor=smoothstep(.10,.62,cerca)*(1.-cuerpo)*smoothstep(0.,.14,u)*(1.-smoothstep(.22,.52,u)); k=1.-(1.-k)*(1.-ram(.25+.4*(1.-cerca))*bor*1.05*(.8+.2*sin(t*16.+px.y*.01)));
 // polvo de cuadros finos dentro del aura
 for(int j=0;j<2;j++){float c=j==0?9.:15.;vec2 id=floor((px+vec2(0.,t*(j==0?120.:70.)))/c),fr=abs(fract((px+vec2(0.,t*(j==0?120.:70.)))/c)-.5)*2.;float r=h(id+float(j)*31.),v=step(.90,r)*step(max(fr.x,fr.y),.30+.65*h(id+9.));k=mix(k,ram(r*6.-5.3),v*(ban*.95+ant*.35)*(1.-cara)*smoothstep(.05,.2,u)*(.5+.5*sin(t*20.+r*90.)));}
 o=vec4(k+(h(px+t)-.5)/255.,1.);}`
  let G = null
  function prep () {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x }
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0)
    for (let k = 0; k < 3; k++) { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR) }
    const U = n => gl.getUniformLocation(p, n); gl.uniform1i(U('A'), 0); gl.uniform1i(U('B'), 1); gl.uniform1i(U('M'), 2); gl.uniform2f(U('R'), W, H); return { c, gl, u: U('u'), t: U('t') }
  }
  // recorte → rojo: halo ancho alrededor · verde: cuerpo
  const m0 = lienzo(135, 240), m1 = lienzo(135, 240), m2 = lienzo(135, 240)
  g.B.matizAura = function (dibuja) {
    const a = m0.getContext('2d'); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, 135, 240); a.save(); a.scale(1 / 8, 1 / 8); dibuja(a); a.restore(); a.globalCompositeOperation = 'source-in'; a.fillStyle = '#fff'; a.fillRect(0, 0, 135, 240)
    const x = m1.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, 135, 240)
    x.globalCompositeOperation = 'lighter'; for (const [r, k] of [[4, 0.36], [12, 0.34], [30, 0.5]]) { x.filter = 'blur(' + r + 'px)'; x.globalAlpha = k; x.drawImage(m0, 0, 0) } x.filter = 'none'; x.globalAlpha = 1
    const y = m2.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.filter = 'none'; y.fillStyle = '#000'; y.fillRect(0, 0, 135, 240); y.drawImage(m1, 0, 0); y.globalCompositeOperation = 'multiply'; y.fillStyle = '#f00'; y.fillRect(0, 0, 135, 240)
    const z = lienzo(135, 240), w = z.getContext('2d'); w.fillStyle = '#000'; w.fillRect(0, 0, 135, 240); w.filter = 'blur(1.4px)'; w.drawImage(m0, 0, 0); w.filter = 'none'; w.globalCompositeOperation = 'multiply'; w.fillStyle = '#0f0'; w.fillRect(0, 0, 135, 240); y.globalCompositeOperation = 'lighter'; y.drawImage(z, 0, 0); return m2
  }
  g.B.aura = function (ctx, A, Bc, M, u, { t = 0 } = {}) {
    G = G || prep(); const { gl } = G;[A, Bc, M].forEach((im, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im) }); gl.uniform1f(G.u, u); gl.uniform1f(G.t, t); gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.drawImage(G.c, 0, 0)
  }
})(window)
