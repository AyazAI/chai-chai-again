// How good is cup ten? node tools/bench.js [drinkers] [first seed] [how often a complaint is backwards]   (uses every processor core)
// Six ways to spend ten cups, on the same made-up drinkers. Scores are what the drinker truly
// thinks of the recipe each method would hand over at the end, not the wobbly number they said.
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads'), CORES = require('os').cpus().length;
const B = require('../brain.js'), D = require('../drinkers.js');
const N = +process.argv[2] || 200, FROM = +process.argv[3] || 1, CUPS = 10, MUDDLE = +(process.argv[4] || 0.07);
const start = B.STARTS.unsure;
function run(d, talk) {
  const cups = []; let r = start; const trail = [];
  for (let i = 0; i < CUPS; i++) { cups.push(d.drink(r, talk)); const g = B.learn(cups); trail.push(d.joy(B.best(g, [], cups))); r = B.next(g, cups, [], i + 2 >= CUPS); }
  return trail;
}
const top = cups => cups.reduce((a, b) => b.score > a.score ? b : a).recipe;
const ways = {
  'Never change the recipe': d => d.joy(start),
  'Ten random recipes, keep the best': (d, u) => d.joy(top(Array.from({ length: CUPS }, () => d.drink(B.tidy(Object.fromEntries(B.KNOBS.map(k => [k.id, k.min + u() * (k.max - k.min)]))), false)))),
  'Change one thing at a time': (d, u) => { let b = d.drink(start, false); for (let i = 1; i < CUPS; i++) { const k = B.KNOBS[(i - 1) % 6], j = (u() < 0.5 ? -1 : 1) * (k.max - k.min) * 0.3; const c = d.drink({ ...b.recipe, [k.id]: B.round(k, b.recipe[k.id] + j) }, false); if (c.score > b.score) b = c; } return d.joy(b.recipe); },
  'Fix what you complained about, by hand': d => { // no learning: a quarter turn at first, smaller each cup
    let r = start;
    for (let i = 0; i < CUPS; i++) for (const [t, v] of Object.entries(d.drink(r).says)) {
      const k = B.KNOBS.find(k => k.id === (t === 'strong' ? 'tea' : t));
      r = { ...r, [k.id]: B.round(k, r[k.id] + v * (k.max - k.min) * 0.25 * 0.85 ** i) };
    }
    return d.joy(r);
  },
  'This, scores only': d => run(d, false).pop(),
  'This, scores and "more / less"': d => run(d, true),
};

if (!isMainThread) {
  const rows = [];
  for (let s = FROM + workerData; s < FROM + N; s += CORES) rows.push(Object.values(ways).map(f => f(D.make(s, MUDDLE), B.random(s + 5e5))));
  parentPort.postMessage(rows);
} else Promise.all(Array.from({ length: CORES }, (_, i) => new Promise((ok, no) => new Worker(__filename, { workerData: i, argv: process.argv.slice(2) }).on('message', ok).on('error', no)))).then(parts => {
  const rows = parts.flat(), avg = f => rows.reduce((s, r) => s + f(r), 0) / rows.length, last = v => Array.isArray(v) ? v[CUPS - 1] : v;
  console.log(`${rows.length} made-up drinkers. A perfect cup is 9.6.`);
  Object.keys(ways).forEach((n, i) => console.log(n.padEnd(40), avg(r => last(r[i])).toFixed(1), ' 8 or better:', Math.round(avg(r => last(r[i]) >= 8) * 100) + '%'));
  console.log('This, after each cup:', Array.from({ length: CUPS }, (_, c) => avg(r => r[r.length - 1][c]).toFixed(1)).join(' '));
});
