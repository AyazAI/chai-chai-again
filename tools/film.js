// Films the demo: node tools/film.js <folder for frames> [part] [parts]   (needs Playwright)
// STILLS=1000,9000 takes single pictures instead. The drinker is made up; the page's own code picks every recipe.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const path = require('path'), fs = require('fs');
const [out, part = 0, parts = 1] = process.argv.slice(2);
const FPS = 30, END = 27600, SEED = +(process.env.SEED || 30);

function build(seed) {
  const who = Drinkers.make(seed), cups = []; let r = Brain.STARTS.unsure, g;
  for (let i = 0; i < 10; i++) { cups.push(who.drink(r)); g = Brain.learn(cups); r = Brain.next(g, cups, [], i >= 8); }
  const final = Brain.best(g, [], cups);
  const stage = document.createElement('div'); stage.id = 'film';
  stage.innerHTML = `<style>
    body>*:not(#film){display:none!important}
    #film{position:fixed;inset:0;width:1920px;height:1080px;overflow:hidden;background:#ff9dbf;color:#36061c}
    #film *{white-space:pre-line}
    #film .pic{position:absolute;left:60px;top:20px;width:800px}
    #film .big{position:absolute;left:930px;top:150px;width:920px;font:400 104px/1.04 "Bagel Fat One"}
    #film .say{position:absolute;left:930px;top:400px;width:920px;font:600 52px/1.3 Onest}
    #film .tag{position:absolute;right:50px;top:40px;font:600 38px/1 Onest}
    #film .tray{position:absolute;left:0;right:0;bottom:0;height:226px;background:linear-gradient(#e9edf4,#c5cddb);border-top:8px solid #f9fbfe;display:grid;grid-template-columns:repeat(10,1fr);padding:16px 40px;text-align:center;font:400 40px/1 "Bagel Fat One"}
    #film .tray svg{width:142px;display:block;margin:0 auto 4px}
    #film table{position:absolute;left:930px;top:330px;font:600 40px/1.42 Onest;border-spacing:0}
    #film td,#film th{padding-right:70px;text-align:left}
    #film .end{position:absolute;left:930px;top:210px;width:930px}
    #film .end b{display:block;font:400 150px/1 "Bagel Fat One";margin-bottom:34px}#film .end span{font:600 48px/1.35 Onest}
  </style><div class="pic"></div><div class="big"></div><div class="say"></div><div class="tag">Made-up drinker</div><table></table><div class="end"><b>Chai,\nChai Again</b><span>Find yours, one cup at a time.\nFree and open source.</span></div><div class="tray"></div>`;
  document.body.append(stage);
  const q = s => stage.querySelector(s), show = (s, on) => q(s).style.display = on ? '' : 'none';
  const u = Brain.random(4), any = Array.from({ length: 14 }, () => Brain.tidy(Object.fromEntries(Brain.KNOBS.map(k => [k.id, k.min + u() * (k.max - k.min)]))));
  const WORD = { strong: ['Weaker', 'Stronger'], milk: ['Less milk', 'More milk'], sugar: ['Less sugar', 'More sugar'], ginger: ['Less ginger', 'More ginger'], cardamom: ['Less cardamom', 'More cardamom'] };
  const words = c => { const w = Object.entries(c.says).filter(s => s[1]).map(([k, v]) => WORD[k][v < 0 ? 0 : 1] + ', please.'); return w.length ? `“${w.join('\n')}”` : '“Don’t change a thing.”'; };
  const unit = { milk: v => Math.round(v * 250) + ' ml', tea: v => v + ' tsp', simmer: v => v + ' min', sugar: v => v + ' tsp', ginger: v => v + (v === 1 ? ' slice' : ' slices'), cardamom: v => v + (v === 1 ? ' pod' : ' pods') };
  q('table').innerHTML = '<tr><th></th><th>It found</th><th>Secret</th></tr>' + Brain.KNOBS.map(k => `<tr><td>${k.name}</td><td>${unit[k.id](final[k.id])}</td><td>${unit[k.id](who.love[k.id])}</td></tr>`).join('');
  const from = []; let t0 = 6200; for (let i = 0; i < 10; i++) { from.push(t0); t0 += i < 3 ? 2300 : 1050; }
  const REVEAL = t0 + 500, LAST = REVEAL + 4600;
  window.film = t => {
    let rec, prev, k = 1, i = -1;
    if (t < 3400) { i = Math.floor(t / 260); rec = any[i % 14]; prev = any[(i + 13) % 14]; k = t % 260 / 120; i = -1; }
    else if (t < from[0]) { rec = cups[0].recipe; prev = any[Math.floor(3399 / 260) % 14]; k = (t - 3400) / 300; }
    else if (t < REVEAL) { i = from.filter(f => f <= t).length - 1; rec = cups[i].recipe; prev = i ? cups[i - 1].recipe : rec; k = (t - from[i]) / 260; }
    else { rec = final; prev = cups[9].recipe; k = (t - REVEAL) / 260; i = 10; }
    k = Math.max(0, Math.min(1, k)); k = k * k * (3 - 2 * k);
    const mix = Object.fromEntries(Brain.KNOBS.map(n => [n.id, prev[n.id] + (rec[n.id] - prev[n.id]) * k]));
    q('.pic').innerHTML = Cup.svg(Cup.scene(mix), '14 14 612 612');
    const rated = i < 0 ? 0 : i > 9 ? 10 : i + (t - from[i] > (i < 3 ? 800 : 420) ? 1 : 0);
    if (stage.dataset.n !== String(rated)) { stage.dataset.n = rated; q('.tray').innerHTML = cups.map((c, j) => `<div>${Cup.svg(Cup.cup(j < rated ? c.recipe : null, false), '-206 -206 420 424')}${j < rated ? c.score + '/10' : ''}</div>`).join(''); }
    show('.tag', t >= from[0] && t < LAST); show('table', t >= REVEAL && t < LAST); show('.end', t >= LAST); show('.big', t < LAST); show('.say', t < REVEAL);
    q('.big').style.top = t >= REVEAL ? '100px' : t < from[0] ? '230px' : '190px';
    q('.big').style.fontSize = t >= REVEAL ? '76px' : '';
    q('.big').textContent = t < 3400 ? '226,800 ways to make one cup of chai.' : t < from[0] ? 'This looks for yours in ten cups.' : t < REVEAL ? `Cup ${i + 1}${rated > i ? `: ${cups[i].score}/10` : ''}` : `After ten cups, a ${who.joy(final).toFixed(1)}.\nCup one was a ${who.joy(cups[0].recipe).toFixed(1)}.`;
    q('.say').textContent = t >= from[0] && rated > i ? words(cups[i]) : '';
  };
  return { first: who.joy(cups[0].recipe), last: who.joy(final), scores: cups.map(c => c.score), final, love: who.love };
}

(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => { console.error(e); process.exit(1); });
  await p.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await p.evaluate(() => Promise.all(['20px "Bagel Fat One"', '600 20px Onest'].map(f => document.fonts.load(f))));
  const info = await p.evaluate(build, SEED); if (+part === 0) console.log(JSON.stringify(info));
  fs.mkdirSync(out, { recursive: true });
  if (process.env.STILLS) for (const t of process.env.STILLS.split(',')) { await p.evaluate(t => film(t), +t); await p.screenshot({ path: `${out}/still-${t}.png` }); }
  else for (let f = +part; f < END / 1000 * FPS; f += +parts) { await p.evaluate(t => film(t), f * 1000 / FPS); await p.screenshot({ path: `${out}/${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); }
  await b.close();
})();
