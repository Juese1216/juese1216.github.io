// Small UI and vector primitives used by the course and sandbox.
const UI = (() => {
  const paths = {
    book:'M12 6c-3-2.7-7-2.7-10-2v15c3-.8 7-.7 10 1.3 3-2 7-2.1 10-1.3V4c-3-.7-7-.7-10 2v14',
    flask:'M9 3h6m-5 0v6l-6 10a1.4 1.4 0 0 0 1.2 2h13.6a1.4 1.4 0 0 0 1.2-2L14 9V3M8 13.4c3.5-2 5 2.5 8 0',
    dict:'M3 5a2.5 2.5 0 0 1 2.5-2.5H20v19H5.5A2.5 2.5 0 0 1 3 19V5Zm0 14c0-1.4 1.1-2.5 2.5-2.5H20M8 12l2.5-6 2.5 6M9 10h3m3-2h2m-2 3h2',
    paper:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M8 12h8m-8 4h6',
    keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm1.5 4h.2m3 0h.2m3 0h.2m3 0h.2m3 0h.2m-13 3h.2m3 0h.2m3 0h.2m3 0h.2m3 0h.2M8 15.3h8',
    moon:'M20.8 14.2A9 9 0 0 1 9.7 3.1a9 9 0 1 0 11.1 11.1Z',
    sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 19l-1.5-1.5M5 19l1.5-1.5M19 5l-1.5 1.5',
    panel:'M4 3.5h16q1.5 0 1.5 1.5v14q0 1.5-1.5 1.5H4q-1.5 0-1.5-1.5V5q0-1.5 1.5-1.5ZM9 4v16',
    menu:'M3 6h18M3 12h18M3 18h18',
    chip:'M7 5h10q2 0 2 2v10q0 2-2 2H7q-2 0-2-2V7q0-2 2-2ZM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
    grid:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM9 3v18m6-18v18M3 9h18M3 15h18',
    wave:'M2 13h4l3-9 5.5 16 3-10 1.5 3h3',
    gantt:'M4 3.5v17M8 5h9v3H8zM10 11h11v3H10zM7 17h7v3H7z',
    layers:'m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
    stack:'M4 6c0-4.5 16-4.5 16 0S4 10.5 4 6Zm0 0v12c0 4.5 16 4.5 16 0V6M4 12c0 4.5 16 4.5 16 0',
    tuning:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M7 4h4v4H7zM13 10h4v4h-4zM8 16h4v4H8z',
    chart:'M4 3v17h17M9 15v-4m5 4V5m5 10V8',
    cube:'m12 2 9.2 5v10L12 22l-9.2-5V7L12 2ZM3 7l9 5 9-5m-9 5v10',
    flow:'M4 4h6v6H4zm10 10h6v6h-6zm3-4V7h-4M7 14v3h4',
    full:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
    small:'M9 4v5H4m16 0h-5V4M9 20v-5H4m16 0h-5v5',
    plus:'M5 12h14M12 5v14', minus:'M5 12h14',
    reset:'M3 5v6h6m-6 0a9 9 0 1 1 2.4 7',
    play:'M7 4.7a1 1 0 0 1 1.5-.9l12 7.3a1 1 0 0 1 0 1.8l-12 7.3a1 1 0 0 1-1.5-.9z',
    pause:'M6 5h3.5v14H6zM14.5 5H18v14h-3.5z',
    prev:'M18 5 8 12l10 7zM5.5 5v14',
    next:'M6 5l10 7-10 7zM18.5 5v14',
    left:'m14.5 6-6 6 6 6', right:'m9.5 6 6 6-6 6', down:'m6 9 6 6 6-6',
    check:'m4.5 12 5 5 10-10', close:'m6 6 12 12M6 18 18 6',
    bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM9.5 20h5m-4 2h3',
    list:'M8.5 6H21M8.5 12H21M8.5 18H21M3 6h.8M3 12h.8M3 18h.8',
    info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-8v.1',
    quiz:'M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 2h6a1 1 0 0 1 1 1v3H8V3a1 1 0 0 1 1-1ZM8 14l3 3 5-6',
    search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 5.5 5.5',
    link:'M10 13a4.6 4.6 0 0 0 6.8.3l3-3a4.6 4.6 0 0 0-6.5-6.5l-2 2M14 11a4.6 4.6 0 0 0-6.8-.3l-3 3a4.6 4.6 0 0 0 6.5 6.5l2-2',
    target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v4m0 12v4M2 12h4m12 0h4M12 10v4m-2-2h4',
    cursor:'M5 3.5 20 10l-6 2 5 5-2.5 2.5-5-5-2 6z',
    code:'M7 7l-5 5 5 5m10-10 5 5-5 5m-3-13-4 16',
    flag:'M5 22V3c5-3 9 4 15 0v11c-6 4-10-3-15 0',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
    copy:'M9 9h12v12H9zM5 15H3V3h12v2',
    more:'M5 12h.3m6.5 0h.3m6.5 0h.3',
    stats:'M4 20V9h4v11H4Zm6 0V4h4v16h-4Zm6 0v-7h4v7h-4Z'
  };
  const icon = (key, size=18) => `<svg aria-hidden="true" class="ico i-${key}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${['play','pause','prev','next'].includes(key)?'currentColor':'none'}" stroke="currentColor" stroke-width="${key==='more'?3.5:1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]||paths.info}"/></svg>`;
  const btn = (action, ic, label, extra='', cls='', size=18) => `<button type="button" class="icon-btn ${cls}" data-action="${action}" aria-label="${label}" title="${label}" ${extra}>${icon(ic,size)}</button>`;
  const pad = n => String(n).padStart(2,'0');
  const pct = n => +(n*100).toFixed(1)+'%';
  const num = n => n.toLocaleString('en-US');
  const seg = (values, chosen, action, name) => `<div class="segment" role="group" aria-label="${name}">${values.map(([key,label,ic])=>`<button data-action="${action}" data-value="${key}" aria-pressed="${String(key)===String(chosen)}">${ic?icon(ic,16):''}${label}</button>`).join('')}</div>`;
  const tag = (text, tone='blue') => `<span class="tag ${tone}">${text}</span>`;
  const esc = s => String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  return { icon,btn,pad,pct,num,seg,tag,esc };
})();
// The vertical coordinate lives on the parent. Each dot follows a differently
// curved path at the same height, independent of the length of that path.
function waveLinks(links, y0, y1, size=3.2, duration=1.9) {
  if (!links.length) return '';
  const h=(y1-y0)/3;
  const paths=links.map(([a,b,c])=>`<path d="M${a} ${y0} C${a} ${y0+h} ${b} ${y1-h} ${b} ${y1}" stroke="var(--${c})" stroke-width="1.4" stroke-dasharray="3.5 4" fill="none" opacity=".62"/>`).join('');
  const dots=links.map(([a,b,c])=>`<circle cx="${a}" cy="0" r="${size}" fill="var(--${c})"><animate attributeName="cx" values="${a};${b}" calcMode="spline" keySplines=".3333333333 0 .6666666667 1" dur="${duration}s" repeatCount="indefinite"/></circle>`).join('');
  return `<g pointer-events="none" aria-hidden="true">${paths}<g class="motion wave-links"><animateTransform attributeName="transform" type="translate" values="0 ${y0};0 ${y1}" dur="${duration}s" repeatCount="indefinite"/>${dots}</g></g>`;
}
