// Prepara tu vídeo para la escena «persona»: saca 45 fotogramas verticales y tu voz.
// node persona.mjs mi-video.mp4 [segundo de inicio] [posición horizontal 0-1]   (se ejecuta desde la carpeta de tu proyecto)
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'
const [, , v, t0 = '0', x = '0.5'] = process.argv
if (!v || !fs.existsSync(v)) { console.error('✗ Dime qué vídeo: node persona.mjs mi-video.mp4 3.2'); process.exit(1) }
fs.mkdirSync('persona', { recursive: true })
const corre = a => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { encoding: 'utf8' }); if (r.error) { console.error('✗ Falta ffmpeg'); process.exit(1) } return r }
const r = corre(['-ss', t0, '-i', v, '-t', '1.5', '-vf', `fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)*${+x}:(ih-1920)/2`, '-frames:v', '45', '-q:v', '3', 'persona/p%02d.jpg'])
if (r.status) { console.error('✗ ' + r.stderr); process.exit(1) }
corre(['-ss', t0, '-i', v, '-t', '1.5', '-vn', '-ar', '48000', 'persona/voz.wav'])
console.log(`✓ ${fs.readdirSync('persona').filter(f => f.endsWith('.jpg')).length} fotogramas en persona/${fs.existsSync('persona/voz.wav') ? ' y tu voz' : ''}`)
