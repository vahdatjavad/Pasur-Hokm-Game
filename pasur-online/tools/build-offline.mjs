/* Makes the offline, one-player version of the game: one file, docs/index.html.
   It uses the same code as the online version (the files in public/), so the rules are always the same.
   Run it after you change the game:  npm run build:offline
   It needs only Node.js. No packages to install. */
import {readFileSync, writeFileSync, mkdirSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), pub = join(here, '../public'), out = join(here, '../../docs/index.html');
const read = f => readFileSync(join(pub, f), 'utf8');
/* replace exactly one thing, and stop if the original file has changed */
const swap = (text, from, to) => {
  const n = text.split(from).length - 1;
  if (n !== 1) throw new Error(`Found ${n} times, expected 1: ${String(from).slice(0, 80)}`);
  return text.replace(from, () => to);
};

/* ---- JavaScript: each file becomes one function, so the browser has nothing to download ---- */
const importRe = /^import\s*\{([^}]*)\}\s*from\s*'[./]*(\w+)\.js';\s*$/gm;
const pack = (file, deps) => {
  let code = read(file); const names = [];
  code = code.replace(importRe, (_, list, from) => { list = list.replace(/ as /g, ': '); if (!deps.includes(from)) throw new Error(`${file} imports ${from}`); return `const {${list}} = ${from};` });
  code = code.replace(/^export\s*\{([^}]*)\};?\s*$/gm, (_, list) => { names.push(...list.split(',').map(s => s.trim()).filter(Boolean)); return '' });
  code = code.replace(/^export const (.*)$/gm, (_, rest) => { names.push(...[...rest.matchAll(/(?:^|, )([A-Za-z]\w*) = /g)].map(m => m[1])); return 'const ' + rest });
  code = code.replace(/^export function (\w+)/gm, (_, n) => { names.push(n); return 'function ' + n });
  code = code.replace(/^export class (\w+)/gm, (_, n) => { names.push(n); return 'class ' + n });
  if (/^\s*(import|export)\s/m.test(code)) throw new Error(`${file} has an import or export that this script does not know`);
  return {code, names};
};
/* the stickers go inside the file too */
const stickers = Object.fromEntries(readdirSync(join(pub, 'stickers')).filter(f => f.endsWith('.webp')).map(f => [f.slice(0, -5), `data:image/webp;base64,${readFileSync(join(pub, 'stickers', f)).toString('base64')}`]));
const engine = pack('engine.js', []), khabis = pack('khabis.js', []), words = pack('words.js', []), spy = pack('spy.js', ['words']), spyui = pack('spyui.js', ['words', 'spy']), core = pack('core.js', ['engine', 'khabis', 'spy']), app = pack('app.js', ['engine', 'core', 'khabis', 'spyui']);
app.code = swap(app.code, 'stkUrl = s => `/stickers/${s}.webp`', `stkUrl = s => (${JSON.stringify(stickers)})[s]`);
const js = `'use strict';
const engine = (() => {\n${engine.code}\nreturn {${engine.names.join(', ')}};\n})();
const khabis = (() => {\n${khabis.code}\nreturn {${khabis.names.join(', ')}};\n})();
const words = (() => {\n${words.code}\nreturn {${words.names.join(', ')}};\n})();
const spy = (() => {\n${spy.code}\nreturn {${spy.names.join(', ')}};\n})();
const spyui = (() => {\n${spyui.code}\nreturn {${spyui.names.join(', ')}};\n})();
const core = (() => {\n${core.code}\nreturn {${core.names.join(', ')}};\n})();
/* There is no server here: the page gets an empty address, so it never tries to open or join an online game. */
((location, history) => {\n${app.code}
/* offline: Enter in the name box starts the game */
$('hf').addEventListener('submit', () => $('go3').click());
})({pathname: '/', host: '', origin: '', protocol: 'https:', reload() {}}, {state: null, pushState() {}, replaceState() {}});
`;
if (js.includes('</script')) throw new Error('The code contains </script');

/* ---- page ---- */
let html = read('index.html');
html = swap(html, '<link rel="stylesheet" href="/spy.css">', `<style>\n${read('spy.css')}</style>`);
html = html.replace(/url\(\/fonts\/([\w-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(join(pub, 'fonts', f)).toString('base64')})`);
if (html.includes('/fonts/')) throw new Error('A font was not packed');
html = swap(html, /<script type="module" src="\/?app\.js"><\/script>/.exec(html)?.[0] ?? '<script app.js>', `<script type="module">\n${js}</script>`);
html = swap(html, '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/apple-180.png">', ''); // only the online game is an app
html = swap(html, '<title>Javad Games</title>', '<title>Javad Games: play alone</title>\n<!-- This file is made by pasur-online/tools/build-offline.mjs. Do not edit it by hand.\n     Fonts: Lalezar and Vazirmatn, SIL Open Font License 1.1. The license texts are in pasur-online/public/fonts. -->');
html = swap(html, 'Persian games to play online with your friends: Pasur, Hokm, 7 Khabis and Spy. Choose a game and open a room, join with a code, or play alone.', 'Play the Persian card games Pasur, Hokm and 7 Khabis against the computer. Free, in the browser, no sign-in.');
html = swap(html, 'Open the link, write your name and play with us.', 'Play Persian card games against the computer.');
html = swap(html, /<button type="button" class="go" id="go1">.*?<\/button>/.exec(html)?.[0] ?? '<button go1>', '<button type="button" id="go1" hidden></button>');
html = swap(html, /<button type="button" id="site".*?<\/button>/.exec(html)?.[0] ?? '<button site>', '<button type="button" id="site" hidden></button>'); // the offline page has no address of its own
html = swap(html, /<button type="button" class="go" id="go2">.*?<\/button><button type="button" id="go3">.*?<\/button>/.exec(html)?.[0] ?? '<two buttons>',
  '<button type="button" id="go2" hidden></button><button type="button" class="go" id="go3">Play<span>Against the computer</span></button>');

mkdirSync(dirname(out), {recursive: true}); writeFileSync(out, html);
console.log(`docs/index.html is ready (${Math.round(html.length / 1024)} KB)`);
