// node build.js   Packs the page into one file, chai-chai-again.html, that works offline.
const fs = require('fs'), read = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const css = read('style.css').replace(/url\((font\/[\w-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(__dirname + '/' + f, 'base64')})`);
const html = read('index.html').replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace(/<script src="([\w.]+)"><\/script>/g, (_, f) => `<script>${read(f)}</script>`);
fs.writeFileSync(__dirname + '/chai-chai-again.html', html);
