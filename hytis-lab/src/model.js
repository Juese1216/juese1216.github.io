// The teaching model uses logical scheduling slots, never clock times.
(function (root) {
  'use strict';
  const ceil = (a, b) => Math.ceil(a / b);
  const range = n => Array.from({ length: n }, (_, i) => i);
  const defaults = { m: 256, n: 384, k: 1024, sm: 4, bm: 128, bn: 128, bk: 64, layout: 'row', lo: 'auto' };
  const bounds = { m: [1, 8192], n: [1, 8192], k: [1, 16384], sm: [1, 144] };
  const choices = { bm: [64, 128, 256], bn: [32, 64, 128, 256], bk: [16, 32, 64, 128], layout: ['row','col','auto'] };
  function normalize(raw) {
    const conf = { ...defaults };
    for (const [key, [min, max]] of Object.entries(bounds)) {
      if (raw[key] !== '' && Number.isFinite(+raw[key]))
        conf[key] = Math.max(min, Math.min(max, Math.round(+raw[key])));
    }
    for (const [key, opts] of Object.entries(choices)) {
      const val = key === 'layout' ? raw[key] : +raw[key];
      if (opts.includes(val)) conf[key] = val;
    }
    if (/^(base|[0-9]{2,3}x[0-9]{2,3})$/.test(raw.lo)) conf.lo = raw.lo;
    return conf;
  }
  function waves(tiles, sm) {
    const full = Math.floor(tiles / sm), rem = tiles % sm;
    const count = full + Number(rem !== 0);
    return { tiles, sm, full, rem, count, fill: count ? tiles / (count * sm) : 0, last: rem || (count ? sm : 0) };
  }

  // Map a launch ordinal to a matrix coordinate. GM goes down a short column
  // and repeats across N, GN goes right inside a group of columns.
  function coord(i, rows, cols, order, group = 1) {
    if (order === 'row') return [Math.floor(i / cols), i % cols];
    if (order === 'col') return [i % rows, Math.floor(i / rows)];
    const alongM = order === 'gm', other = alongM ? cols : rows;
    const off = Math.floor(i / (group * other)) * group;
    const g = Math.min(group, (alongM ? rows : cols) - off);
    const local = i - off * other, a = off + local % g, b = Math.floor(local / g);
    return alongM ? [a, b] : [b, a];
  }
  function footprint(c, order, group, start, length) {
    const rows = ceil(c.m, c.bm), cols = ceil(c.n, c.bn);
    const ms = new Set(), ns = new Set(), cells = [];
    for (let i = start; i < Math.min(rows * cols, start + length); i++) {
      const [r, col] = coord(i, rows, cols, order, group);
      ms.add(r); ns.add(col); cells.push(r * cols + col);
    }
    const factor = ms.size * c.bm + ns.size * c.bn;
    return { ms: [...ms], ns: [...ns], cells, factor, bytes: factor * c.k * 2 };
  }
  function groupCost(c, order, group, limit) {
    let total = 0, first = 0;
    for (let start = 0; start < limit; start += c.sm) {
      const fp = footprint(c, order, group, start, Math.min(c.sm, limit - start));
      if (start === 0) first = fp.bytes;
      total += fp.bytes;
    }
    return { order, group, total, first };
  }
  // Section 3.3: for each orientation, compare V1 at the two nearest
  // integer group sizes. Only the two finalists compete on total volume.
  // Ties on V1 prefer the smaller total; exact ties are stable (GM first).
  function layoutSearch(c, limit = ceil(c.m,c.bm)*ceil(c.n,c.bn)){
    if(!limit)return {choices:[],finalists:[],best:{order:'col',group:1,first:0,total:0}};
    const choices=[],finalists=[];
    for(const order of ['gm','gn']){
      const gm=order==='gm', bound=gm?ceil(c.m,c.bm):ceil(c.n,c.bn);
      const center=Math.sqrt(c.sm*(gm?c.bn/c.bm:c.bm/c.bn));
      const sizes=new Set([Math.floor(center),Math.ceil(center)].map(s=>Math.min(bound,Math.max(1,s))));
      const candidates=Array.from(sizes,group=>groupCost(c,order,group,limit));
      choices.push(...candidates);
      finalists.push(candidates.sort((a,b)=>a.first-b.first || a.total-b.total)[0]);
    }
    const best=finalists[1].total<finalists[0].total?finalists[1]:finalists[0];
    return {choices,finalists,best};
  }
  function bestLayout(c,limit){return layoutSearch(c,limit).best;}
  function makePlan(raw) {
    const c = normalize(raw);
    const rows = ceil(c.m,c.bm), cols = ceil(c.n,c.bn);
    const base = waves(rows * cols, c.sm), firstCount = base.full * c.sm;
    const layout = c.layout === 'auto' ? bestLayout(c, firstCount) : { order:c.layout, group:1 };
    const at = i => {
      const [r, col] = coord(i, rows, cols, layout.order, layout.group);
      return { i, id:r * cols + col, r, col, x:col*c.bn, y:r*c.bm,
        h:Math.min(c.bm,c.m - r*c.bm), w:Math.min(c.bn,c.n - col*c.bn) };
    };
    const tail = range(base.rem).map(i => at(firstCount + i));
    const candidates = [];
    if (base.rem) {
      // Power-of-two divisors preserve alignment of the tails, even with clipped edges.
      for (let bm=c.bm; bm>=64; bm/=2) {
        for (let bn=c.bn; bn>=16; bn/=2) {
          if (bm === c.bm && bn === c.bn) continue;
          const count = tail.reduce((n, t) => n + ceil(t.h,bm)*ceil(t.w,bn), 0);
          candidates.push({ bm, bn, count, key:`${bm}x${bn}`, valid:count<=c.sm, area:bm*bn });
        }
      }
      candidates.sort((a,b)=> b.count-a.count || a.area-b.area || a.bm-b.bm);
    }
    // Heuristic for an illustration only. Real HyTiS times each viable pair on the device.
    const best = candidates.find(v => v.valid && v.count > base.rem);
    const choice = c.lo === 'auto' ? best : candidates.find(v => v.valid && v.key === c.lo);
    if (!choice && c.lo !== 'base') c.lo = 'auto';
    const selected = c.lo === 'auto' ? best : choice;
    const parts = [];
    if (selected) {
      for (const t of tail) {
        let p = 0;
        for (let dx=0; dx<t.w; dx+=selected.bn) {
          for (let dy=0; dy<t.h; dy+=selected.bm) {
            parts.push({ ...t, x:t.x+dx, y:t.y+dy, h:Math.min(t.h-dy,selected.bm),
              w:Math.min(t.w-dx,selected.bn), part:p++ });
          }
        }
      }
      parts.sort((a,b) => a.x-b.x || a.y-b.y);
    }
    const hybrid = selected ? waves(firstCount + parts.length,c.sm) : base;
    const tilesFor = (wave, useHybrid=false) => {
      if (wave < 0 || wave >= base.count) return [];
      if (wave === base.full) return useHybrid && selected ? parts : tail;
      return range(c.sm).map(i=>at(wave*c.sm+i));
    };
    return { c, rows, cols, base, hybrid, layout, tail, candidates, selected, parts, tilesFor, at, kSteps:ceil(c.k,c.bk) };
  }
  const matrices = {
    a: [[1,2,1,0],[2,1,0,1],[0,2,1,2],[1,0,2,1]],
    b: [[1,0,1,2,0,1],[2,1,1,0,2,1],[1,2,0,1,1,2],[0,1,2,1,2,1]]
  };
  function dot(i,j,end=4,start=0) {
    let value=0;
    for (let k=start;k<end;k++) value += matrices.a[i][k]*matrices.b[k][j];
    return value;
  }
  // Table 3 and sections 5.2–5.6 of Zhang et al. SC '25. Ratios, not percent gains.
  const results = {
    H100: { avg:1.12, peak:1.99, vs:[1.12,1.22,1.98,1.73], variants:[1.08,1.11,1.12],
      speed:[[16,23,61],[3,20,77],[2,17,81]], balance:[2.4,3.3,3.2], dram:[0.97,0.97,1.07],
      profile:19, search:14, max:66, memory:80 },
    A100: { avg:1.06, peak:2.08, vs:[1.06,1.21,1.34,1.18], variants:[0.96,1.05,1.06],
      speed:[[51,28,21],[26,30,44],[23,30,47]], balance:[0.94,1.28,1.30], dram:[0.96,0.99,1.07],
      profile:36, search:16, max:77, memory:40 }
  };
  const api = { defaults, bounds, choices, normalize, waves, coord, footprint, groupCost, layoutSearch, bestLayout, makePlan, matrices, dot, results, range, ceil };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Gemm = api;
})(globalThis);
