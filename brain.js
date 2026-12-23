// The part that learns your taste. No libraries. Works in the page and in Node.
//
// It assumes you have one favourite chai somewhere, and that cups further from it score lower.
// It doesn't know where the favourite is, how fussy you are, or how steady your scores are, so it
// keeps hundreds of different guesses at once and throws out the ones your cups contradict.
(function (root) {
  const KNOBS = [
    { id: 'milk', name: 'Milk', min: 0.1, max: 1, step: 0.1 },      // share of the liquid
    { id: 'tea', name: 'Tea', min: 1, max: 3.5, step: 0.5 },         // level teaspoons per cup
    { id: 'simmer', name: 'Simmer', min: 1, max: 12, step: 1 },      // minutes after the milk goes in
    { id: 'sugar', name: 'Sugar', min: 0, max: 4, step: 0.5 },       // teaspoons per cup
    { id: 'ginger', name: 'Ginger', min: 0, max: 6, step: 1 },       // thin slices per cup
    { id: 'cardamom', name: 'Cardamom', min: 0, max: 4, step: 1 },   // pods per cup
  ];
  const STARTS = {
    unsure: { milk: 0.5, tea: 2, simmer: 4, sugar: 1.5, ginger: 2, cardamom: 1 },
    doodh: { milk: 1, tea: 2, simmer: 7, sugar: 2, ginger: 0, cardamom: 2 },
    karak: { milk: 0.6, tea: 3, simmer: 9, sugar: 2.5, ginger: 0, cardamom: 2 },
    masala: { milk: 0.4, tea: 2, simmer: 3, sugar: 1.5, ginger: 3, cardamom: 2 },
    light: { milk: 0.2, tea: 1.5, simmer: 2, sugar: 1, ginger: 0, cardamom: 0 },
  };
  const TASTES = ['strong', 'milk', 'sugar', 'ginger', 'cardamom'];  // what you can ask more or less of
  const TASTE_F = [1, 0, 3, 4, 5];                                   // which feature each one talks about

  const round = (k, v) => { const n = Math.round((v - k.min) / k.step); return +(k.min + Math.max(0, Math.min(Math.round((k.max - k.min) / k.step), n)) * k.step).toFixed(2); };
  const tidy = r => Object.fromEntries(KNOBS.map(k => [k.id, round(k, r[k.id])]));
  // Tea and simmering both make chai stronger, so they are learned as "how strong" and "by which route".
  // The first minutes of simmering draw out the most, so later minutes count for less.
  const drawn = t => (1 - Math.exp(-2.2 * t)) / 0.889, undrawn = v => v >= 0.99 ? 1 : -Math.log(1 - 0.889 * v) / 2.2;
  const features = r => {
    const u = KNOBS.map(k => (r[k.id] - k.min) / (k.max - k.min));
    u[2] = drawn(u[2]);
    return [u[0], (u[1] + u[2]) / 2, (u[1] - u[2]) / 2, u[3], u[4], u[5]];
  };
  const recipe = f => {
    const u = [f[0], f[1] + f[2], undrawn(f[1] - f[2]), f[3], f[4], f[5]];
    return tidy(Object.fromEntries(KNOBS.map((k, i) => [k.id, k.min + u[i] * (k.max - k.min)])));
  };
  const key = r => KNOBS.map(k => r[k.id]).join();

  function random(seed) { // mulberry32
    let a = seed >>> 0;
    const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    u.normal = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
    return u;
  }
  const phi = z => { // normal cumulative probability
    const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  };

  const D = 6, SPREAD = [0.27, 0.22, 0.15, 0.27, 0.3, 0.3], FUSSY = [0.45, 0.35, 0.7, 0.4, 0.5, 0.5];
  // z is 14 standard normal numbers: favourite (6), tolerance (6), top score, score wobble
  const unpack = (z, home) => ({
    m: home.map((h, i) => h + SPREAD[i] * z[i]),
    w: FUSSY.map((f, i) => f * Math.exp(0.35 * z[D + i])),
    top: 10 - 1.1 * Math.exp(0.5 * z[12]), sd: 0.8 * Math.exp(0.3 * z[13]),
  });
  const score = (g, f) => { let q = 0; for (let i = 0; i < D; i++) q += ((f[i] - g.m[i]) / g.w[i]) ** 2; return g.top * Math.exp(-q / 2); };
  function fit(g, cups) {
    let l = 0;
    for (const c of cups) {
      if (c.score != null) l -= ((c.score - score(g, c.f)) / g.sd) ** 2 / 2 + Math.log(g.sd);
      for (const [i, say] of c.says) {
        const d = (g.m[TASTE_F[i]] - c.f[TASTE_F[i]]) / 0.13;
        const more = phi(d - 0.6), less = phi(-d - 0.6);
        l += Math.log(0.03 + 0.91 * (say > 0 ? more : say < 0 ? less : 1 - more - less));
      }
    }
    return l;
  }

  // cups: [{recipe, score, says: {sugar: 1 (want more) | 0 (spot on) | -1 (want less)}}]
  function learn(cups, start = 'unsure', { samples = 600 } = {}) {
    const home = features(STARTS[start] || STARTS.unsure);
    const data = cups.map(c => ({ f: features(c.recipe), score: c.score, says: Object.entries(c.says || {}).map(([k, v]) => [TASTES.indexOf(k), v]).filter(s => s[0] >= 0) }));
    const rnd = random(data.length * 7919 + 17), out = [];
    // Elliptical slice sampling (Murray, Adams, MacKay 2010): four walks, so one stuck walk can't fool us.
    for (let walk = 0; walk < 4; walk++) {
      let z = Array.from({ length: 14 }, rnd.normal), l = fit(unpack(z, home), data);
      const keep = samples / 4, burn = 300, thin = 4;
      for (let s = 0; s < burn + keep * thin; s++) {
        const v = z.map(rnd.normal), floor = l + Math.log(1 - rnd());
        let a = rnd() * 2 * Math.PI, lo = a - 2 * Math.PI, hi = a;
        for (;;) {
          const y = z.map((q, i) => q * Math.cos(a) + v[i] * Math.sin(a)), ly = fit(unpack(y, home), data);
          if (ly > floor || hi - lo < 1e-6) { z = y; l = ly; break; }
          if (a < 0) lo = a; else hi = a;
          a = lo + rnd() * (hi - lo);
        }
        if (s >= burn && (s - burn) % thin === 0) out.push(unpack(z, home));
      }
    }
    return out;
  }

  const hold = (r, without) => { const o = { ...r }; for (const k of without) o[k] = 0; return o; };
  const mean = (guesses, r) => { const f = features(r); return guesses.reduce((s, g) => s + score(g, f), 0) / guesses.length; };

  function candidates(guesses, without, cups) {
    const seen = new Map(), add = r => { r = hold(r, without); seen.set(key(r), r); };
    guesses.forEach(g => add(recipe(g.m)));
    cups.forEach(c => add(tidy(c.recipe)));
    const mid = guesses[0].m.map((_, i) => guesses.reduce((s, g) => s + g.m[i], 0) / guesses.length);
    add(recipe(mid));
    return [...seen.values()];
  }
  // One step at a time uphill on the spoon-and-pod grid.
  function climb(r, value, without) {
    let v = value(r);
    for (let moved = true; moved;) {
      moved = false;
      for (const k of KNOBS) if (!without.includes(k.id)) for (const s of [-1, 1]) {
        const t = { ...r, [k.id]: round(k, r[k.id] + s * k.step) }, u = value(t);
        if (u > v + 1e-9) { r = t; v = u; moved = true; }
      }
    }
    return r;
  }

  // The recipe it would bet on.
  function best(guesses, without = [], cups = []) {
    const few = guesses.filter((_, i) => i % 3 === 0);
    const r = candidates(few, without, cups).map(r => [mean(few, r), r]).sort((a, b) => b[0] - a[0])[0][1];
    return climb(r, x => mean(guesses, x), without);
  }
  // The next cup to try: the one expected to beat everything so far by the most (expected improvement).
  function next(guesses, cups, without = [], last = false) {
    if (last) return best(guesses, without, cups);
    const few = guesses.filter((_, i) => i % 2 === 0), tried = new Set(cups.map(c => key(tidy(c.recipe))));
    const bar = few.map(g => Math.max(0, ...cups.map(c => score(g, features(c.recipe)))));
    const gain = r => { if (tried.has(key(r))) return 0; const f = features(r); return few.reduce((s, g, i) => s + Math.max(0, score(g, f) - bar[i]), 0) / few.length; };
    const r = candidates(few, without, []).map(r => [gain(r), r]).sort((a, b) => b[0] - a[0])[0][1];
    return climb(r, gain, without);
  }
  // Where the favourite amount probably is: 8 guesses in 10 fall between lo and hi.
  function ranges(guesses) {
    return Object.fromEntries(KNOBS.map(k => {
      const v = guesses.map(g => recipe(g.m)[k.id]).sort((a, b) => a - b), at = p => v[Math.floor(p * (v.length - 1))];
      return [k.id, { lo: at(0.1), mid: at(0.5), hi: at(0.9) }];
    }));
  }

  const Brain = { KNOBS, STARTS, TASTES, learn, next, best, mean, ranges, features, tidy, hold, round, random, key };
  if (typeof module !== 'undefined') module.exports = Brain; else root.Brain = Brain;
})(this);
