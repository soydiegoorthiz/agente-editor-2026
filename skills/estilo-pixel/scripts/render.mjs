// Estilo píxel · Viegas Estudio
// node render.mjs <escena> salida.mp4 [ajustes.json]          vídeo a 60 fps con sus sonidos
// node render.mjs suelta salida.mov [ajustes.json]            la explosión sola, con fondo transparente (ProRes 4444)
// node render.mjs <escena> hoja salida.jpg [ajustes.json]     hoja de 24 fotogramas para revisar
// Se ejecuta desde la carpeta de tu proyecto. Opciones: --sin-sonido · --sonido=mezcla|interfaz|glitch|drop
import { createRequire } from 'node:module'; import { spawn, spawnSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import { fileURLToPath } from 'node:url'
import { mezcla, ESTILOS } from './sonido.mjs'
const SK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PRO = process.cwd()
const arg = process.argv.slice(2), mudo = arg.includes('--sin-sonido'), A = arg.filter(a => !a.startsWith('--')), estilo = (arg.find(a => a.startsWith('--sonido=')) || '').slice(9)
const ESCENAS = ['explosion', 'persona', 'lados', 'transicion', 'pantalla', 'suelta', 'suelta2']
const fin = m => { console.error('✗ ' + m); process.exit(1) }
const esc = A[0]; if (!ESCENAS.includes(esc)) fin('Escena: ' + ESCENAS.join(' · '))
if (estilo && !ESTILOS.includes(estilo)) fin('Sonido: ' + ESTILOS.join(' · '))
const hoja = A[1] === 'hoja', sal = hoja ? A[2] : A[1], js = hoja ? A[3] : A[2]
if (!sal) fin('Falta el nombre del archivo de salida')
const op = js ? JSON.parse(fs.readFileSync(js, 'utf8').replace(/^﻿/, '')) : {}
if (spawnSync('ffmpeg', ['-version']).error) fin('Falta ffmpeg. Pídele a Claude que te ayude a instalarlo.')
// Playwright: en tu proyecto, en una carpeta de encima o en Documentos/Motion Graphics
let chromium; for (const d of [PRO, SK, path.join(os.homedir(), 'Documents', 'Motion Graphics'), path.join(os.homedir(), 'Documentos', 'Motion Graphics')]) { try { chromium = createRequire(path.join(d, 'x.js'))('playwright').chromium; break } catch {} }
if (!chromium) fin('Falta Playwright. En la carpeta de tu proyecto: npm i playwright && npx playwright install chromium')
// las rutas de imágenes del ajustes.json son de tu proyecto
if (Array.isArray(op.imagenes)) op.imagenes = op.imagenes.map(f => { if (!fs.existsSync(path.join(PRO, f))) fin('No encuentro la imagen ' + f); return '/proyecto/' + f.replace(/\\/g, '/') })
if (op.sujeto) { if (!fs.existsSync(path.join(PRO, op.sujeto))) fin('No encuentro la imagen ' + op.sujeto); op.sujeto = '/proyecto/' + op.sujeto.replace(/\\/g, '/') }
const M = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }
const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), pr = u.startsWith('/proyecto/'), base = pr ? PRO : SK, f = path.normalize(path.join(base, pr ? u.slice(10) : u)); if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end() } r.setHeader('content-type', M[path.extname(f).toLowerCase()] || 'application/octet-stream'); fs.createReadStream(f).pipe(r) }).listen(0, '127.0.0.1')
await new Promise(k => s.on('listening', k))
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }).catch(() => chromium.launch({ channel: 'chrome' })).catch(() => fin('No encuentro el navegador: npx playwright install chromium'))
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('ERROR', e.message)); p.on('requestfailed', e => console.log('FALTA', e.url()))
await p.goto(`http://127.0.0.1:${s.address().port}/motor/demo.html?op=${encodeURIComponent(JSON.stringify(op))}#${esc}`)
try { await p.evaluate(() => listo) } catch (e) { await b.close(); fin(e.message.split('\n')[0]) }
const dur = await p.evaluate(() => DUR)
const fr = async (t, tipo) => Buffer.from((await p.evaluate(([t, tipo]) => { seek(t); return document.getElementById('c').toDataURL(tipo, 0.95) }, [t, tipo])).split(',')[1], 'base64')
const cierra = ff => new Promise(k => { ff.on('close', k); ff.stdin.end() })
fs.mkdirSync(path.dirname(path.resolve(sal)), { recursive: true })
if (hoja) {
  const n = 24, ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=240:-1,tile=8x3', '-frames:v', '1', '-q:v', '3', sal], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let i = 0; i < n; i++) ff.stdin.write(await fr(dur * (i + 0.02) / n, 'image/jpeg')); await cierra(ff); console.log('✓ ' + sal)
} else {
  const mov = sal.endsWith('.mov'), n = Math.round(dur * 60), mudoV = mov || mudo ? sal : sal.replace(/\.mp4$/, '.sin-sonido.mp4')
  const cod = mov ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] : ['-vf', 'scale=out_color_matrix=bt709', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart']
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'png', '-i', '-', ...cod, mudoV], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let i = 0; i < n; i++) if (!ff.stdin.write(await fr(i / 60, 'image/png'))) await new Promise(k => ff.stdin.once('drain', k))
  await cierra(ff)
  if (!mov && !mudo) {
const e = mezcla(esc, mudoV, sal, dur, estilo, op, SK, PRO); if (e) fin('No pude añadir el sonido: ' + e); fs.unlinkSync(mudoV)
  }
  const c = +(spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', sal], { encoding: 'utf8' }).stdout || '0').trim()
  if (c !== n) fin(`Faltan fotogramas: ${c} de ${n}`); console.log(`✓ ${sal} · ${n} fotogramas · ${dur} s`)
}
await b.close(); s.close()
