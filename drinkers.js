// Made-up drinkers, for the demo and the tests. They are deliberately NOT built the way brain.js
// imagines people: they taste strength through the milk, hate some mistakes more than others,
// score in whole numbers, wobble, and sometimes complain about the wrong thing.
(function (root) {
  const B = typeof require !== 'undefined' ? require('./brain.js') : root.Brain;
  const taste = r => {
    const brew = r.tea * (0.35 + 0.65 * (1 - Math.exp(-r.simmer / 5))); // most of the tea comes out early
    return { strong: brew * (1.25 - 0.5 * r.milk), milk: r.milk * 4, sugar: r.sugar * (1.1 - 0.06 * brew), ginger: r.ginger * 0.6, cardamom: r.cardamom * 0.9 };
  };
  // muddle: how often a complaint points the wrong way
  function make(seed, muddle = 0.07) {
    const u = B.random(seed), pick = (a, b) => a + (b - a) * u();
    const love = B.tidy({ milk: pick(0.2, 1), tea: pick(1, 3.5), simmer: pick(1, 12), sugar: pick(0, 4), ginger: pick(0, 6), cardamom: pick(0, 4) });
    const care = Object.fromEntries(B.TASTES.map(t => [t, [pick(0.6, 1.8), pick(0.6, 1.8)]]));
    const goal = taste(love);
    const off = r => { const t = taste(r); return B.TASTES.map(k => { const d = goal[k] - t[k]; return { k, d, hurt: care[k][d > 0 ? 0 : 1] * Math.abs(d) ** 1.4 }; }); };
    const joy = r => { const h = off(r).reduce((s, o) => s + o.hurt, 0); return 9.6 / (1 + h / 7 + (h / 9) ** 2); };
    return {
      love, joy,
      drink(r, talk = true) {
        const score = Math.max(0, Math.min(10, Math.round(joy(r) + 0.8 * u.normal()))), says = {};
        if (talk) for (const o of off(r).sort((a, b) => b.hurt - a.hurt).slice(0, 2)) {
          const felt = o.d + 0.35 * u.normal();
          says[o.k] = Math.abs(felt) < 0.35 ? 0 : (felt > 0 ? 1 : -1) * (u() < muddle ? -1 : 1);
        }
        return { recipe: r, score, says };
      },
    };
  }
  const Drinkers = { make, taste };
  if (typeof module !== 'undefined') module.exports = Drinkers; else root.Drinkers = Drinkers;
})(this);
