// Regla: la foto y el nombre del coach van SOLO en lo que él escribió. Nada
// automático ni de la IA se firma como él.   node pruebas/a-nombre-del-coach.mjs
import fs from 'node:fs'; import path from 'node:path';
const raiz = path.join(import.meta.dirname, '..'), lee = (p) => fs.readFileSync(path.join(raiz, p), 'utf8');
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + JSON.stringify(x)}`); if (!c) mal++; };
const src = fs.readdirSync(path.join(raiz, 'src')).filter(f => /\.jsx?$/.test(f)), usan = src.filter(f => /<FotoCoach/.test(lee(`src/${f}`))).sort();
ok('la foto solo sale en su nota, sus respuestas, la comunidad y «Mauro Morón, tu coach» del Programa', usan.join() === 'AcercaPrograma.jsx,Comunidad.jsx,RespuestaCoach.jsx', usan);
ok('…y ahí el texto es el que él escribió, sin completar', /\{(nota|r|x|n)\.texto\}/.test(lee('src/RespuestaCoach.jsx')) && /\{p\.texto\}/.test(lee('src/Comunidad.jsx')));
ok('la cabecera con frases automáticas no lleva firma', !src.some(f => /<CabeceraHoy[^>]*\sfirma(\s|=\{true|>)/.test(lee(`src/${f}`))));
const voz = await import('../src/vozCoach.js'), frases = JSON.stringify(voz.VARIANTES);
ok('las frases automáticas no hablan como el coach ni en su nombre', !/\bte guío\b|juntos|tu coach|Mauro|\bvi que\b|buscamos/i.test(frases), frases.match(/[^"]*(te guío|juntos|tu coach|Mauro|vi que|buscamos)[^"]*/i)?.[0]);
const cron = lee('api/push-cron.js').replace(/^\s*\/\/.*$/gm, '');
ok('los avisos automáticos no hablan como el coach', !/[Mm]ándame|[Ee]scríbeme|[Cc]uéntame|\bMauro\b/.test(cron));
ok('el chat tiene prohibido hablar como el coach', /NUNCA HABLES COMO MAURO/.test(lee('src/chatSpec.js')));
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
