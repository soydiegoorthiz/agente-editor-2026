// Sonido de las piezas: cuatro estilos. Cada entrada es [sonido, segundo del golpe, dB].
// node sonido.mjs <escena> <estilo> entrada.mp4 salida.mp4     cambia el sonido de una pieza ya hecha
import { spawnSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'
export const ESTILOS = ['mezcla', 'interfaz', 'glitch', 'drop']
const n = (k, f) => Array.from({ length: k }, (_, i) => f(i)), de = (l, i) => l[i % l.length]
const TEC = ['tecla-a', 'tecla-c', 'tecla-b', 'tecla-e', 'tecla-d'], REAL = ['tecla-d', 'tecla-b', 'tecla-espacio', 'tecla-e', 'tecla-a', 'tecla-c'], TAP = ['tap-a', 'tap-b', 'tap-c', 'tap-d'], CLI = ['clic-a', 'clic-b', 'clic-c'], GLI = ['glitch-a', 'glitch-d', 'glitch-c', 'glitch-b']
// letras que se escriben en la pantalla retro (22 letras entre 0,35 y 1,75 s), con ritmo de persona
const escribe = (l, db) => n(21, i => [de(l, i * 2 + (i % 3)), .4 + 1.4 * i / 21 + [0, .012, -.009, .018][i % 4], db - (i % 3) * 1.5])
const cuenta = (l, db) => n(10, i => [de(l, i), .37 + .15 * i, db])
const abc = ['a', 'b', 'c']
const T = {
  interfaz: {
    explosion: [['abrir', .04, -14], ['tap-a', .24, -8], ['tap-b', .34, -8], ['engranaje-b', .4, -17], ['interruptor-a', .53, -2], ['haptico-b', .53, -4], ['encajar', 1.06, -5], ['encajar', 1.16, -6], ['encajar', 1.26, -7], ['tecla-a', 1.1, -14], ['tecla-c', 1.2, -14], ['clic-a', 1.52, -7], ['hecho', 1.75, -9]],
    persona: [['obturador', .72, -3], ['engranaje-a', .9, -13], ['deslizar-b', 1.3, -10], ['engranaje-b', 1.6, -14], ['bloqueo', 2, -2], ['haptico-b', 2.01, -5], ...n(9, i => [de(TEC, i), 2.14 + .058 * i + [0, .01, -.006][i % 3], -8 - i % 2])],
    lados: [['carga-datos', .12, -16], ['encajar', .66, -2], ['interruptor-a', .72, -8], ['haptico-a', 1.02, -4], ['boton-c', 1.03, -4], ['tap-a', 1.41, -4], ['tap-b', 1.53, -4], ['tap-d', 1.65, -4], ['hecho', 1.95, -7]],
    transicion: [.45, 1.75, 3.05].flatMap((t, i) => [['boton-' + abc[i], t - .02, -4], [de(['deslizar-a', 'deslizar-b', 'deslizar-c'], i), t + .3, -9], [de(['encajar', 'interruptor-a', 'bloqueo'], i), t + .72, -4], ['haptico-a', t + .72, -7]]),
    pantalla: [...escribe(TEC, -6), ['carga-datos', .5, -20], ['carga-datos', 1.15, -20], ['tecla-espacio', 1.8, -3], ['haptico-b', 1.88, -5], ['interruptor-a', 1.9, -4], ['hecho', 2.05, -6], ['clic-b', 2.6, -9]] },
  glitch: {
    explosion: [['glitch-d', .03, -9], ['engranaje-b', .16, -13], ['clic-c', .24, -10], ['clic-a', .34, -10], ['glitch-h', .47, -10], ['seco-b', .53, -3], ['drop-c', .53, -9], ['glitch-c', .62, -8], ['glitch-d', .78, -18], ['glitch-a', 1.06, -10], ['glitch-d', 1.16, -10], ['glitch-a', 1.27, -12], ['carga-datos', 1.5, -15], ['glitch-i', 1.8, -14]],
    persona: [['glitch-d', .5, -16], ['obturador', .72, -8], ['glitch-a', .8, -9], ['glitch-g', 1.3, -8], ['datos-a', 1.2, -16], ['glitch-b', 1.55, -11], ['freno-cinta', 1.88, -10], ['seco-a', 2, -3], ['impacto', 2, -8], ['glitch-c', 2.08, -11], ['engranaje-b', 2.3, -12], ['glitch-d', 2.55, -15]],
    lados: [['carga-datos', .1, -14], ['glitch-d', .22, -13], ['glitch-h', .5, -11], ['seco-b', .65, -6], ['glitch-h', .95, -12], ['seco-a', 1.03, -3], ['glitch-c', 1.1, -12], ['glitch-d', 1.4, -8], ['glitch-a', 1.52, -9], ['glitch-d', 1.64, -8], ['glitch-i', 1.95, -12]],
    transicion: [.45, 1.75, 3.05].flatMap((t, i) => [['glitch-d', t, -9], [de(['glitch-g', 'glitch-h', 'glitch-i'], i), t + .42, -8], ['engranaje-a', t + .2, -15], ['seco-' + abc[i % 2], t + .62, -5], [de(['glitch-a', 'glitch-c'], i), t + .7, -11]]),
    pantalla: [...escribe(REAL, -9), ...cuenta(['glitch-d', 'clic-c', 'clic-a'], -14), ['carga-datos', 1.2, -18], ['freno-cinta', 1.78, -13], ['seco-a', 1.88, -3], ['glitch-g', 2.15, -9], ['glitch-i', 2.5, -13]] },
  drop: {
    explosion: [['whoosh-corto', .16, -8], ['seco-b', .24, -11], ['seco-b', .34, -10], ['aire-a', .47, -10], ['drop-a', .53, -2], ['clic-a', .53, -9], ['bajo', 1.06, -8], ['bajo', 1.16, -9], ['bajo', 1.26, -10], ['boton-c', 1.55, -10]],
    persona: [['whoosh-grave', 1.2, -5], ['drop-c', .74, -11], ['aire-b', 1.96, -12], ['impacto', 2, -1], ['drop-b', 2, -9], ['clic-b', 2.3, -13]],
    lados: [['whoosh-corto', .44, -7], ['seco-b', .64, -6], ['aire-b', 1, -12], ['drop-a', 1.03, -2], ['combo', 1.4, -5], ['clic-a', 1.95, -12]],
    transicion: [.45, 1.75, 3.05].flatMap((t, i) => [[de(['whoosh-grave', 'whoosh-corto', 'whoosh-grave'], i), t + .45, -6], [de(['drop-a', 'drop-c', 'impacto'], i), t + .56, -3], ['seco-b', t + .56, -11]]),
    pantalla: [...cuenta(['seco-b'], -12), ...n(4, i => ['bajo', .37 + .375 * i, -10]), ['aire-a', 1.85, -10], ['impacto', 1.89, -1], ['clic-b', 2.6, -11]] },
  mezcla: {
    explosion: [['whoosh-corto', .16, -13], ['tap-a', .24, -8], ['tap-b', .34, -8], ['engranaje-b', .4, -16], ['drop-a', .53, -4], ['interruptor-a', .53, -5], ['glitch-h', .66, -14], ['encajar', 1.06, -6], ['encajar', 1.16, -7], ['encajar', 1.26, -8], ['clic-a', 1.52, -8]],
    persona: [['obturador', .72, -4], ['glitch-g', 1.25, -13], ['whoosh-grave', 1.3, -11], ['aire-b', 1.96, -13], ['impacto', 2, -4], ['bloqueo', 2, -5], ...n(9, i => [de(TEC, i), 2.14 + .058 * i + [0, .01, -.006][i % 3], -9 - i % 2])],
    lados: [['carga-datos', .12, -17], ['encajar', .66, -3], ['aire-b', 1, -14], ['drop-a', 1.03, -5], ['boton-c', 1.03, -6], ['tap-a', 1.41, -5], ['tap-b', 1.53, -5], ['tap-d', 1.65, -5], ['hecho', 1.95, -8]],
    transicion: [['boton-a', .43, -5], ['deslizar-a', .75, -10], ['drop-a', 1.02, -7], ['interruptor-a', 1.17, -6], ['glitch-d', 1.75, -9], ['glitch-g', 2.2, -11], ['seco-a', 2.37, -5], ['clic-a', 2.5, -7], ['boton-c', 3.03, -5], ['whoosh-corto', 3.45, -9], ['drop-c', 3.6, -7], ['bloqueo', 3.75, -5]],
    pantalla: [...escribe(TEC, -7), ['carga-datos', .5, -21], ['carga-datos', 1.15, -21], ['freno-cinta', 1.78, -15], ['impacto', 1.89, -4], ['interruptor-a', 1.9, -5], ['glitch-h', 2.12, -14], ['hecho', 2.3, -8]] }
}
export function mezcla (esc, video, sal, dur, estilo, op = {}, SK, PRO) {
  let L = (T[estilo || op.sonido || 'mezcla'] || T.mezcla)[esc]; if (!L) return 'esta pieza no lleva sonido'
  if (op.tarjetas === false && esc === 'explosion') L = L.filter(x => !(x[1] >= 1 && x[1] < 1.4))
  const pic = JSON.parse(fs.readFileSync(path.join(SK, 'sonidos', 'clasicos', 'picos.json'), 'utf8')), voz = esc === 'persona' && fs.existsSync(path.join(PRO, 'persona', 'voz.wav')) ? path.join(PRO, 'persona', 'voz.wav') : null
  const ent = L.flatMap(x => ['-i', path.join(SK, 'sonidos', 'clasicos', x[0] + '.wav')]); if (voz) ent.push('-i', voz)
  const fil = L.map((x, i) => { const ini = x[1] - pic[x[0]], rec = Math.max(0, -ini); return `[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start=${rec.toFixed(3)},asetpts=PTS-STARTPTS,${rec > 0 ? 'afade=t=in:d=0.02,' : ''}volume=${x[2]}dB,adelay=${Math.round(Math.max(0, ini) * 1000)}:all=1[s${i}]` })
  if (voz) fil.push(`[${L.length + 1}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st=0.95:d=0.35[s${L.length}]`)
  const N = L.length + (voz ? 1 : 0), db = { interfaz: 9, glitch: 8, drop: 5, mezcla: 8 }[estilo || op.sonido || 'mezcla'] || 4
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', video, ...ent, '-filter_complex', fil.join(';') + ';' + n(N, i => `[s${i}]`).join('') + `amix=inputs=${N}:normalize=0:duration=longest,apad=whole_dur=${dur},atrim=0:${dur},afade=t=out:st=${(dur - 0.35).toFixed(2)}:d=0.35,volume=${db}dB,alimiter=limit=0.84:level=false[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', String(dur), '-movflags', '+faststart', sal], { encoding: 'utf8' })
  return r.status ? r.stderr : ''
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [esc, est, ent, sal] = process.argv.slice(2); if (!sal || !ESTILOS.includes(est)) { console.error('✗ node sonido.mjs <escena> ' + ESTILOS.join('|') + ' entrada.mp4 salida.mp4'); process.exit(1) }
  const dur = +spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=duration', '-of', 'csv=p=0', ent], { encoding: 'utf8' }).stdout.trim()
  const e = mezcla(esc, ent, sal, +dur.toFixed(2), est, {}, path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), process.cwd()); if (e) { console.error('✗ ' + e); process.exit(1) } console.log('✓ ' + sal)
}
