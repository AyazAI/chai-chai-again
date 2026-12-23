// node test.js   Quick checks of the learning part. tools/bench.js measures how good it is.
const assert = require('assert'), B = require('./brain.js'), D = require('./drinkers.js');
const ok = (name, f) => { f(); console.log('ok  ' + name); };
const inside = r => B.KNOBS.every(k => r[k.id] >= k.min && r[k.id] <= k.max && Math.abs(B.round(k, r[k.id]) - r[k.id]) < 1e-9);
const cup = (r, score, says = {}) => ({ recipe: { ...B.STARTS.unsure, ...r }, score, says });

ok('every starting recipe can be measured with the spoons on the page', () => Object.values(B.STARTS).forEach(r => assert(inside(r))));
ok('the same cups always give the same next recipe', () => { const c = [cup({}, 6, { sugar: 1 })]; assert.deepEqual(B.next(B.learn(c), c), B.next(B.learn(c), c)); });
ok('"more ginger" gives more ginger, "less" gives less', () => { for (const v of [1, -1]) { const c = [cup({}, 6, { ginger: v })], n = B.next(B.learn(c), c); assert(v * (n.ginger - 2) > 0, JSON.stringify(n)); } });
ok('left-out things stay out', () => { const c = [cup({ sugar: 0 }, 5, { ginger: 1 })]; for (const last of [false, true]) assert.equal(B.next(B.learn(c), c, ['sugar'], last).sugar, 0); });
ok('a cup is not repeated while it is still exploring', () => { const c = [cup({}, 7), cup({ sugar: 3 }, 6)], n = B.key(B.next(B.learn(c), c)); assert(c.every(x => B.key(x.recipe) !== n)); });
ok('scores alone pull it towards the better cups', () => { const c = [cup({ sugar: 0 }, 2), cup({ sugar: 1.5 }, 5), cup({ sugar: 3.5 }, 9)]; assert(B.ranges(B.learn(c)).sugar.mid >= 2.5); });
ok('ten cups shrink the range of guesses', () => { const d = D.make(5), c = []; let r = B.STARTS.unsure; for (let i = 0; i < 10; i++) { c.push(d.drink(r)); r = B.next(B.learn(c), c); assert(inside(r)); } const a = B.ranges(B.learn([])).sugar, b = B.ranges(B.learn(c)).sugar; assert(b.hi - b.lo < a.hi - a.lo); });
ok('silly input does not break it: all zeros, all tens, contradictions', () => { for (const s of [0, 10]) { const c = Array.from({ length: 12 }, (_, i) => cup({ ginger: i % 6 }, s, { sugar: i % 2 ? 1 : -1 })); assert(inside(B.next(B.learn(c), c))); assert(Number.isFinite(B.mean(B.learn(c), B.STARTS.karak))); } });
