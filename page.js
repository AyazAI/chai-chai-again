{
  const $ = id => document.getElementById(id), KEY = 'chai-chai-again', GOAL = 10, MAX = 40;
  const SKIP = ['sugar', 'ginger', 'cardamom'];
  const STARTS = { unsure: 'Not sure', doodh: 'Doodh patti', karak: 'Karak', masala: 'Masala chai', light: 'Just a splash of milk' };
  const ASK = { strong: ['Strength', 'Weaker', 'Stronger'], milk: ['Milk', 'Less', 'More'], sugar: ['Sugar', 'Less', 'More'], ginger: ['Ginger', 'Less', 'More'], cardamom: ['Cardamom', 'Less', 'More'] };
  const fresh = () => ({ start: 'unsure', without: [], mugs: 1, cups: [], draft: null });

  // ---- saving. Anything read back (storage or a link) is rebuilt field by field, never trusted as is.
  function clean(o) {
    const s = fresh(); if (!o || typeof o !== 'object') return s;
    if (Object.hasOwn(Brain.STARTS, o.start)) s.start = o.start;
    if (Array.isArray(o.without)) s.without = SKIP.filter(k => o.without.includes(k));
    if ([1, 2, 3, 4].includes(o.mugs)) s.mugs = o.mugs;
    const says = v => Object.fromEntries(Brain.TASTES.filter(t => v && [-1, 0, 1].includes(v[t])).map(t => [t, v[t]]));
    const recipe = r => r && Brain.KNOBS.every(k => Number.isFinite(r[k.id])) ? Brain.tidy(r) : null;
    if (Array.isArray(o.cups)) for (const c of o.cups.slice(0, MAX)) { const r = recipe(c && c.recipe); if (r && Number.isInteger(c.score) && c.score >= 0 && c.score <= 10) s.cups.push({ recipe: r, score: c.score, says: says(c.says) }); }
    if (o.draft) { const r = recipe(o.draft.recipe); if (r) s.draft = { recipe: r, score: Number.isInteger(o.draft.score) && o.draft.score >= 0 && o.draft.score <= 10 ? o.draft.score : null, says: says(o.draft.says) }; }
    return s;
  }
  const load = () => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } };
  const pack = s => btoa(JSON.stringify([s.start, s.without, s.mugs, s.cups.map(c => [...Brain.KNOBS.map(k => c.recipe[k.id]), c.score, c.says])])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function unpack(t) {
    try {
      const [start, without, mugs, cups] = JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/')));
      return clean({ start, without, mugs, cups: cups.map(c => ({ recipe: Object.fromEntries(Brain.KNOBS.map((k, i) => [k.id, c[i]])), score: c[6], says: c[7] })) });
    } catch { return null; }
  }

  let S = load(), mode = 'mine', at = null, guesses, suggested, panel = 'recipe', busy = 0, saved = true;
  // at: which cup is open. S.cups.length means the next one.
  const save = () => { if (mode !== 'mine') return; try { localStorage.setItem(KEY, JSON.stringify(S)); saved = true; } catch { saved = false; } };

  function think() {
    guesses = Brain.learn(S.cups, S.start);
    suggested = S.cups.length ? Brain.next(guesses, S.cups, S.without, S.cups.length >= GOAL - 1) : Brain.hold(Brain.STARTS[S.start], S.without);
    at = S.cups.length;
    if (!S.draft) S.draft = { recipe: { ...suggested }, score: null, says: {} };
  }
  const open = () => at < S.cups.length ? S.cups[at] : S.draft;

  // ---- words
  const ml = v => Math.round(v / 5) * 5;
  const spoons = v => { const w = Math.floor(v), h = v - w >= 0.25; return v === 0 ? 'None' : (w || '') + (h ? '½' : '') + ' tsp'; };
  function amounts(r, mugs) {
    const n = (v, one, many) => v === 0 ? 'None' : `${v} ${v === 1 ? one : many}`;
    return {
      milk: `${ml(250 * r.milk * mugs)} ml`, tea: spoons(r.tea * mugs), simmer: `${r.simmer} min`, sugar: spoons(r.sugar * mugs),
      ginger: n(r.ginger * mugs, 'slice', 'slices'), cardamom: n(r.cardamom * mugs, 'pod', 'pods'), water: r.milk >= 1 ? 'None' : `${ml(250 * (1 - r.milk) * mugs)} ml`,
    };
  }
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function why() {
    if (!S.cups.length) return S.start === 'unsure' ? 'A middle-of-the-road cup to start from.' : 'A normal version of what you usually drink. We start here.';
    const a = S.cups[S.cups.length - 1].recipe, b = suggested, more = [], less = [];
    for (const k of Brain.KNOBS) if (a[k.id] !== b[k.id]) (b[k.id] > a[k.id] ? more : less).push(k.id === 'simmer' ? 'simmering' : k.id);
    const t = [more.length && 'more ' + list(more), less.length && 'less ' + list(less)].filter(Boolean);
    const diff = t.length ? `Compared with your last cup: ${t.join(', and ')}.` : 'The same as your last cup, because it can’t find a better bet.';
    return diff + (S.cups.length === GOAL - 1 ? ' This is its best bet.' : '');
  }
  function steps(r) {
    const s = [], spice = [r.ginger && 'ginger', r.cardamom && 'crushed cardamom'].filter(Boolean), tea = r.sugar ? 'tea and sugar' : 'tea';
    if (r.milk >= 1) s.push(`Warm the milk${spice.length ? ' with the ' + list(spice) : ''} until it steams.`, `Add the ${tea} and bring it to the boil.`);
    else s.push(spice.length ? `Boil the water with the ${list(spice)} for 2 minutes.` : 'Boil the water.', `Add the ${tea} and boil for 1 minute.`, 'Add the milk and bring it back to the boil.');
    return [...s, `Turn it down and simmer for ${r.simmer} ${r.simmer === 1 ? 'minute' : 'minutes'}. Stir, and don’t let it boil over.`, 'Strain into your mug.'];
  }

  // ---- drawing. Everything put into HTML here is our own text or a cleaned number.
  const pressed = on => `aria-pressed="${!!on}"`;
  function draw() {
    const c = open(), next = at === S.cups.length, r = c.recipe, demo = mode === 'demo';
    $('picture').innerHTML = Cup.svg(Cup.scene(r), '14 14 612 612', 'A cup of chai seen from above, with its ingredients around it');
    $('banner').hidden = mode === 'mine' && saved;
    if (!saved && mode === 'mine') $('banner').textContent = 'This browser won’t save your cups. Copy a link to them before you leave.';
    if (demo) $('banner').innerHTML = '<span>Watching a made-up drinker. Nobody real is drinking this.</span><span class="row"><button data-do="again">Another drinker</button><button data-do="home">Back to my chai</button></span>';
    if (mode === 'link') $('banner').innerHTML = `<span>These cups came from a link.${load().cups.length ? ' Keeping them replaces the ones saved here.' : ''}</span><span class="row"><button data-do="keep">Keep them here</button><button data-do="home">Don’t keep them</button></span>`;
    drawPanel(c, next, r, demo);
    const n = Math.max(GOAL, Math.ceil(S.cups.length / GOAL) * GOAL);
    $('tray').innerHTML = Array.from({ length: n }, (_, i) => {
      const done = i < S.cups.length, here = i === S.cups.length;
      const text = done ? `${S.cups[i].score}/10` : here && !demo ? 'Next' : '&nbsp;';
      return `<button data-cup="${i}" ${done || here ? '' : 'disabled'} ${i === at ? 'aria-current="true"' : ''} aria-label="Cup ${i + 1}${done ? `, scored ${S.cups[i].score} out of 10` : here ? ', next' : ', not made yet'}">${Cup.svg(`<g>${Cup.cup(done ? S.cups[i].recipe : null, false)}</g>`, '-206 -206 420 424')}${text}</button>`;
    }).join('');
    drawRanges();
  }

  function drawPanel(c, next, r, demo) {
    const n = S.cups.length, a = amounts(r, S.mugs), p = $('panel');
    const block = edit => `<ul class="amounts">${['tea', 'milk', 'water', 'sugar', 'ginger', 'cardamom'].map(id => {
      const k = Brain.KNOBS.find(k => k.id === id);
      return `<li class="${a[id] === 'None' ? 'zero' : ''}">${k ? k.name : 'Water'}<b>${a[id]}</b>${edit && k ? `<span class="step"><button data-step="${id}" data-by="-1" aria-label="Less ${id}">−</button><button data-step="${id}" data-by="1" aria-label="More ${id}">+</button></span>` : ''}</li>`;
    }).join('')}${edit ? `<li>Simmer<b>${a.simmer}</b><span class="step"><button data-step="simmer" data-by="-1" aria-label="Simmer for less time">−</button><button data-step="simmer" data-by="1" aria-label="Simmer for longer">+</button></span></li>` : ''}</ul>`;

    if (demo) {
      const last = S.cups[at], done = n >= GOAL;
      p.innerHTML = done && at === n
        ? `<h3>${secret.joy(r) > 8.5 ? 'Found it, near enough' : 'Close, but not there yet'}</h3><p>After ten cups it suggests this recipe. The drinker’s secret favourite is on the right.</p>${compare(r, secret.love)}<p>This drinker would truly give it <b>${secret.joy(r).toFixed(1)}</b>. Their secret favourite gets 9.6. The first cup deserved ${secret.joy(S.cups[0].recipe).toFixed(1)}.</p><div class="row"><button class="go" data-do="home">Now find mine</button></div>`
        : `<h3>Cup ${at + 1}${last ? `: ${last.score}/10` : ''}</h3><p>${last ? said(last) : 'Brewing…'}</p>${block()}<p>Simmer for ${r.simmer} min.</p>`;
      return;
    }
    const pickers = next && !n ? `<div class="row" style="margin-bottom:22px"><button data-do="demo">Watch it work on a made-up drinker</button></div><p class="label">What do you usually drink?</p><div class="starts">${Object.entries(STARTS).map(([k, t]) => `<button data-start="${k}" ${pressed(S.start === k)}>${t}</button>`).join('')}</div>` : '';
    const skips = next && panel === 'recipe' ? `<p class="label">Leave out</p><div class="starts">${SKIP.map(k => `<button data-skip="${k}" ${pressed(S.without.includes(k))}>${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>` : '';
    if (next && n >= GOAL && panel === 'recipe') {
      const f = Brain.mean(guesses, r), high = S.cups.reduce((b, c) => c.score > b.score ? c : b);
      p.innerHTML = `<h3>Your chai</h3><p>After ${n} cups, this is its best bet. It expects you to score it about ${f.toFixed(1)}. Your highest score so far was ${high.score}.</p>${block()}${mugs()}${method(r)}
        <div class="row"><button class="go" data-do="picture">Save it as a picture</button>${n < MAX ? '<button data-do="rate">Score another cup</button>' : ''}</div>
        <p style="margin-top:16px">To be sure, ask someone to make this and your usual cup, without saying which is which.</p>${skips}`;
      return;
    }
    if (next && panel === 'recipe') {
      p.innerHTML = `${pickers}<h3>Cup ${n + 1}</h3><p>${why()}</p>${block()}${mugs()}${method(r)}
        <div class="row"><button class="go" data-do="rate">I drank it</button></div><br>${skips}`;
      return;
    }
    const made = panel === 'edit';
    p.innerHTML = `<h3>${next ? `How was cup ${at + 1}?` : `Cup ${at + 1}`}</h3>
      <div class="scores" role="group" aria-label="Score out of 10">${Array.from({ length: 11 }, (_, i) => `<button data-score="${i}" ${pressed(c.score === i)}>${i}</button>`).join('')}</div>
      <div class="ends"><span>Poured it away</span><span>Perfect</span></div>
      <p class="label">What would make it better? Skip any you’re not sure about.</p>
      <div class="says">${Brain.TASTES.filter(t => !S.without.includes(t)).map(t => `<span>${ASK[t][0]}</span>${[-1, 0, 1].map(v => `<button data-say="${t}" data-v="${v}" ${pressed(c.says[t] === v)} aria-label="${ASK[t][0]}: ${v ? ASK[t][v < 0 ? 1 : 2] : 'just right'}">${v ? ASK[t][v < 0 ? 1 : 2] : 'Just right'}</button>`).join('')}`).join('')}</div>
      ${made ? `<p class="label">What went in the pot${S.mugs > 1 ? `, for ${S.mugs} cups` : ''}</p>${block(true)}` : ''}
      <div class="row"><button class="go" data-do="save" ${c.score == null ? 'disabled' : ''}>${next ? (n + 1 >= GOAL ? 'Show my chai' : 'Get the next recipe') : 'Done'}</button>
      ${made ? '' : '<button data-do="edit">I made it differently</button>'}
      ${next ? '<button class="plain" data-do="back">Back to the recipe</button>' : '<button class="plain" data-do="drop">Remove this cup</button>'}</div>`;
  }
  const mugs = () => `<div class="row" style="margin-bottom:16px"><span class="label">Cups to make</span>${[1, 2, 3, 4].map(i => `<button data-mugs="${i}" ${pressed(S.mugs === i)} aria-label="Make ${i}">${i}</button>`).join('')}</div>`;
  const method = r => `<ol>${steps(r).map(s => `<li>${s}</li>`).join('')}</ol><div class="row" style="margin-bottom:18px"><button data-do="timer" id="timer">${clock()}</button></div>`;
  const said = c => { const s = Object.entries(c.says).map(([k, v]) => v ? `${ASK[k][v < 0 ? 1 : 2]}${k === 'strong' ? '' : ' ' + k}, please.` : `${ASK[k][0]} is just right.`); return s.length ? `“${s.join(' ')}”` : '“No complaints.”'; };
  const compare = (a, b) => { const x = amounts(a, 1), y = amounts(b, 1); return `<div class="says" style="grid-template-columns:auto 1fr 1fr"><span></span><b>It found</b><b>Secret</b>${Brain.KNOBS.map(k => `<span>${k.name}</span><b>${x[k.id]}</b><b>${y[k.id]}</b>`).join('')}</div>`; };

  function drawRanges() {
    const g = Brain.ranges(guesses), n = S.cups.length;
    $('know').textContent = n ? 'Blue is where your favourite amount probably is. The shorter the bar, the surer it is.' : 'Not much yet. The blue bars get shorter as you score cups.';
    if ($('ranges').children.length === 0) $('ranges').innerHTML = Brain.KNOBS.map(k => `<div class="range"><span>${k.name}</span><i><b></b></i><span></span></div>`).join('');
    Brain.KNOBS.forEach((k, i) => {
      const row = $('ranges').children[i], bar = row.querySelector('b'), out = S.without.includes(k.id), { lo, hi } = g[k.id], w = k.max - k.min, pad = k.step / 2;
      const one = amounts({ ...suggested, [k.id]: lo }, 1)[k.id], two = amounts({ ...suggested, [k.id]: hi }, 1)[k.id], unit = two.replace(/^[\d½]+ ?/, '');
      bar.style.left = Math.max(0, (lo - pad - k.min) / w * 100) + '%'; bar.style.width = (Math.min(k.max, hi + pad) - Math.max(k.min, lo - pad)) / w * 100 + '%'; bar.hidden = out;
      row.lastChild.textContent = out ? 'left out' : one === two ? one : `${one === 'None' ? 0 : one.replace(/ .*/, '')} to ${two.replace(/ .*/, '')} ${unit}`;
    });
  }

  // ---- timer
  let end = 0, tick, sound;
  const clock = () => { const s = Math.ceil((end - Date.now()) / 1000); return end ? s > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left. Stop` : 'Time’s up. Strain it!' : `Start the ${open().recipe.simmer} minute timer`; };
  function timer() {
    clearInterval(tick);
    if (end) { end = 0; } else {
      end = Date.now() + open().recipe.simmer * 60000;
      try { sound = sound || new AudioContext(); sound.resume(); } catch { }
      tick = setInterval(() => {
        if ($('timer')) $('timer').textContent = clock();
        if (Date.now() >= end) { clearInterval(tick); if (sound) for (let i = 0; i < 6; i++) { const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + i * 0.35; o.frequency.value = 880; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g).connect(sound.destination); o.start(t); o.stop(t + 0.3); } }
      }, 250);
    }
    if ($('timer')) $('timer').textContent = clock();
  }
  const stop = () => { clearInterval(tick); end = 0; };

  // ---- the made-up drinker
  let secret, seed = 3;
  const wait = t => new Promise(r => setTimeout(r, t));
  async function demo() {
    const run = ++busy; mode = 'demo'; S = fresh(); secret = Drinkers.make(seed++); stop(); think(); draw(); scrollTo({ top: 0 });
    for (let i = 0; i < GOAL; i++) {
      await wait(i < 2 ? 900 : 450); if (run !== busy) return;
      S.cups.push(secret.drink(S.draft.recipe)); at = i; draw();
      await wait(i < 2 ? 1900 : 1050); if (run !== busy) return;
      S.draft = null; think(); if (i === GOAL - 1) S.draft.recipe = Brain.best(guesses, [], S.cups); draw();
    }
  }
  function home() { busy++; mode = 'mine'; S = load(); panel = 'recipe'; stop(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); think(); draw(); scrollTo({ top: 0 }); }

  // ---- the picture you can share
  async function picture() {
    const r = open().recipe, a = amounts(r, 1), cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 1200; cv.height = 1200;
    const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(Cup.svg(Cup.scene(r), '14 14 612 612').replace('<svg', '<svg width="820" height="820"')); await im.decode();
    x.fillStyle = '#ff9dbf'; x.fillRect(0, 0, 1200, 1200); x.drawImage(im, 190, 130, 820, 820);
    x.fillStyle = '#36061c'; x.textAlign = 'center'; x.font = '84px "Bagel Fat One"'; x.fillText('My perfect chai', 600, 112);
    ['tea', 'milk', 'water', 'sugar', 'ginger', 'cardamom', 'simmer'].forEach((k, i) => { const cx = 600 + (i - 3) * 162; x.font = '600 25px Onest'; x.fillText(k[0].toUpperCase() + k.slice(1), cx, 1012); x.font = '36px "Bagel Fat One"'; x.fillText(a[k], cx, 1056); });
    x.font = '500 25px Onest'; x.fillText(`One mug, after ${S.cups.length} cups. Find yours: ayazai.github.io/chai-chai-again`, 600, 1142);
    const link = document.createElement('a'); link.download = 'my-chai.png'; link.href = cv.toDataURL('image/png'); link.click();
  }

  // ---- clicks
  const actions = {
    rate() { panel = 'rate'; stop(); }, edit() { panel = 'edit'; }, back() { panel = 'recipe'; at = S.cups.length; },
    save() { const c = open(); if (c.score == null) return; if (at === S.cups.length) S.cups.push(c); S.draft = null; panel = 'recipe'; think(); scrollTo({ top: 0, behavior: 'smooth' }); },
    drop() { S.cups.splice(at, 1); S.draft = null; panel = 'recipe'; think(); },
    keep() { mode = 'mine'; history.replaceState(null, '', location.pathname + location.search); },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, c = open();
    if (d.do === 'demo' || d.do === 'again') return demo();
    if (d.do === 'home') return home();
    if (d.do === 'picture') return picture();
    if (d.do === 'timer') return timer();
    if (d.do) actions[d.do]();
    else if (d.start) { S.start = d.start; S.draft = null; stop(); think(); }
    else if (d.skip) { S.without = S.without.includes(d.skip) ? S.without.filter(k => k !== d.skip) : [...S.without, d.skip]; S.draft = null; stop(); think(); }
    else if (d.mugs) S.mugs = +d.mugs;
    else if (d.score) c.score = +d.score;
    else if (d.say) { if (c.says[d.say] === +d.v) delete c.says[d.say]; else c.says[d.say] = +d.v; }
    else if (d.step) { const k = Brain.KNOBS.find(k => k.id === d.step); c.recipe[k.id] = Brain.round(k, c.recipe[k.id] + d.by * k.step); }
    else if (d.cup) { if (mode === 'demo' && S.cups.length < GOAL) return; const i = +d.cup; if (at < S.cups.length && panel !== 'recipe') { S.draft = null; think(); } at = i; panel = i === S.cups.length ? 'recipe' : 'rate'; }
    else return;
    const keep = [...b.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${a.value}"]`).join('');
    save(); draw();
    const same = document.querySelector(keep); if (same) same.focus({ preventScroll: true }); // redrawing must not lose your place on the keyboard
  });
  $('copy').onclick = async () => { const u = location.href.split('#')[0] + '#c=' + pack(S); try { await navigator.clipboard.writeText(u); $('note').textContent = 'Copied. Open it on another phone or computer to carry on there.'; } catch { $('note').textContent = u; } };
  let sure = 0;
  $('wipe').onclick = () => { if (mode !== 'mine') return home(); if (Date.now() - sure > 6000) { sure = Date.now(); $('wipe').textContent = 'Really delete every cup?'; setTimeout(() => $('wipe').textContent = 'Start over', 6000); return; } sure = 0; $('wipe').textContent = 'Start over'; S = fresh(); panel = 'recipe'; stop(); think(); save(); draw(); scrollTo({ top: 0 }); };

  function begin() { const m = location.hash.match(/^#c=([\w-]+)$/), s = m && unpack(m[1]); if (s) { busy++; S = s; mode = 'link'; panel = 'recipe'; } think(); draw(); }
  addEventListener('hashchange', begin);
  begin();
}
