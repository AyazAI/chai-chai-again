// Draws the chai. The colour of the tea comes from the recipe: more brew darkens it, milk lightens it.
(function (root) {
  const colour = r => {
    const f = Math.min(2.6, r.tea / 2 * (0.5 + 0.8 * (1 - Math.exp(-r.simmer / 4))) * 0.7 / (r.milk + 0.2));
    return [250, 240, 222].map((v, i) => Math.round(v * Math.exp(-f * [0.26, 0.68, 1.3][i])));
  };
  const rgb = (c, by = 0) => `rgb(${c.map(v => Math.round(Math.max(0, Math.min(255, by > 0 ? v + (255 - v) * by : v * (1 + by))))).join()})`;
  const at = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];

  // One cup from above, centred on 0,0. The saucer is 200 wide each way. Pass null for an empty cup.
  function cup(r, froth = true) {
    const c = r && colour(r);
    let s = `<circle cx="9" cy="14" r="200" fill="#c94f7d"/><circle r="200" fill="#fff"/><circle r="188" fill="none" stroke="#1f3fd0" stroke-width="9"/>
      <circle r="142" fill="#e9ebf6"/><circle cx="13" cy="20" r="129" fill="#c9cfe7"/>
      <g fill="none" stroke-width="21"><path d="M88-76L131-105A22 22 0 0 1 156-69L108-36" stroke="#c9cfe7" transform="translate(8 13)"/><path d="M88-76L131-105A22 22 0 0 1 156-69L108-36" stroke="#fff"/></g>
      <circle r="128" fill="#fff"/><circle r="117" fill="#d5daee"/><path d="M-117 0A117 117 0 0 0 117 0A124 124 0 0 1-117 0" fill="#f7f8fd"/>`;
    if (!c) return s + '<circle cx="2" cy="12" r="76" fill="#fff" stroke="#c3c9e3" stroke-width="3"/>';
    s += `<circle cy="3" r="108" fill="${rgb(c, -0.22)}"/><circle cx="2" cy="6" r="104" fill="${rgb(c)}"/>
      <path d="M-80-54A98 98 0 0 1 30-91A118 118 0 0 0-80-54Z" fill="${rgb(c, 0.5)}"/>`;
    if (froth) { // the longer it simmers with milk, the more froth clings to the edge
      const n = Math.round(6 + r.simmer * 2.2 * (0.4 + r.milk));
      for (let i = 0; i < n; i++) {
        const [x, y] = at(2, 6, 95 - (i * 7 % 5) * 2.4, 20 + i * 137.5 % 150), q = 3 + i * 5 % 7;
        s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${q}" fill="${rgb(c, 0.32)}" stroke="${rgb(c, -0.12)}" stroke-width="1.2"/>`;
      }
    }
    return s;
  }

  const ginger = 'M-30-6C-28-24-8-22 2-24C18-27 32-16 31 0C30 16 14 17 4 22C-12 28-33 14-30-6Z';
  const slice = `<path d="${ginger}" fill="#c94f7d" SHADOW/><path d="${ginger}" fill="#a9743a"/><path d="${ginger}" fill="#f3d27a" transform="scale(.87)"/><path d="M-12-6Q0-14 14-7M-14 4Q2-3 17 4" fill="none" stroke="#d9ac4c" stroke-width="2.5"/>`;
  const pod = `<path d="M-26 0Q0-22 26 0Q0 22-26 0Z" fill="#c94f7d" SHADOW/><path d="M-26 0Q0-22 26 0Q0 22-26 0Z" fill="#8fb63f"/><path d="M-26 0Q0 22 26 0Q0 8-26 0Z" fill="#5f8a22"/><path d="M-22-1Q0-12 22-1" fill="none" stroke="#c3dc7f" stroke-width="2.5"/>`;
  const cube = w => `<path d="M${-w}-17H${w}V24H${-w}Z" fill="#c94f7d" SHADOW/><path d="M${-w}-17H${w}V17H${-w}Z" fill="#fff"/><path d="M${-w} 17H${w}V26H${-w}Z" fill="#cfd4ea"/>`;
  const heap = k => `<g transform="scale(${k})"><path d="M-44 14C-36-6-20-26 0-26S38-8 46 12C30 26-30 27-44 14Z" fill="#c94f7d" SHADOW/><path d="M-44 14C-36-6-20-26 0-26S38-8 46 12C30 26-30 27-44 14Z" fill="#43190d"/><path d="M-26 4C-18-10-10-18 0-19C-2-8-12 4-26 4Z" fill="#7a3a20"/>${[[-52, 20], [50, 22], [34, 28], [-30, 28], [8, 30], [56, 8]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.6" fill="#43190d"/>`).join('')}</g>`;

  // The cup with everything that goes into it laid out around the saucer. Fits a 640 x 640 box.
  function scene(r) {
    let s = '';
    const put = (deg, art, turn = 0, rad = 262) => { const [x, y] = at(320, 320, rad, deg); s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})">${art.replace('SHADOW', `transform="rotate(${-turn}) translate(5 9) rotate(${turn})"`)}</g>`; };
    for (let i = 0; i < Math.round(r.ginger); i++) put(196 - i * 16, slice, i * 47, 262 + (i % 2) * 14);
    for (let i = 0; i < Math.round(r.cardamom); i++) put(292 + i * 13, pod, -40 + i * 55, 264 + (i % 2) * 14);
    for (let i = 0; i < Math.ceil(r.sugar - 0.01); i++) put(92 - i * 15, cube(r.sugar - i < 0.75 ? 9 : 18), 8 - i * 13, 268);
    put(228, heap(0.55 + r.tea * 0.17), 0, 278);
    return s + `<g transform="translate(320 320)">${cup(r)}</g>`;
  }
  const svg = (inner, box, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;

  const Cup = { colour, rgb, cup, scene, svg };
  if (typeof module !== 'undefined') module.exports = Cup; else root.Cup = Cup;
})(this);
