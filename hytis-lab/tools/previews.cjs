'use strict';
// Rebuild the README artwork from the same renderers, CSV-derived values and
// tile planner used by the course. No browser, screenshots or paper images.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const dest=path.join(root,'docs');
fs.mkdirSync(dest,{recursive:true});
const context=vm.createContext({});
for(const [,f] of read('index.html').matchAll(/<script defer src="([^"]+)"/g)){
  if(f!=='src/app.js')vm.runInContext(read(f),context,{filename:f});
}
const {Gemm,Architecture,Paper,Charts}=vm.runInContext('({Gemm,Architecture,Paper,Charts})',context);
const colors=read('src/style.css').split('}').slice(0,2).map(block=>
  Object.fromEntries([...block.matchAll(/--([\w-]+):(#[0-9a-f]+);/g)].map(([,k,v])=>[k,v])));
const type='system-ui,Microsoft YaHei,PingFang SC,Noto Sans CJK SC,sans-serif';
function write(name,w,h,title,body,extra=''){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>${title}</title><style>text{font-family:${type}}.eng,.mono{font-family:Consolas,monospace}${extra}
@media(prefers-reduced-motion:reduce){.motion{display:none}*{animation:none!important}}</style>
${body}</svg>\n`;
  if(/\b(?:undefined|NaN|Infinity)\b|<script|var\(--/.test(svg))throw Error(name);
  fs.writeFileSync(path.join(dest,name+'.svg'),svg);
}
function text(x,y,txt,c,size=20,weight=600,anchor='start'){
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="${weight}" text-anchor="${anchor}">${txt}</text>`;
}
const rect=(x,y,w,h,color,line='none',r=8,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" stroke="${line}" ${attr}/>`;
const plan=Gemm.makePlan(Gemm.defaults);
function panel(hybrid){
  const first=plan.tilesFor(0,hybrid),tail=plan.tilesFor(1,hybrid);
  const bg=hybrid?'#0f393d':'#432c20',ink=hybrid?'#65edd4':'#ffb675',line=hybrid?'#1c847e':'#a46128';
  let svg=rect(0,0,532,384,'#131f36','#2b3c5a',18);
  svg+=text(25,43,hybrid?'HyTiS 混合调度':'统一大块','#f5f8ff',25,700);
  svg+=text(509,43,hybrid?'100%':'50%',ink,29,730,'end')+text(393,41,'尾波填充率','#abbdd7',16,500,'end');
  const slot=(x,y,w,h,label,kind,sz)=>{
    const idle=kind==='idle',a=kind==='first';
    return `<g class="${kind}">`+rect(x,y,w,h,idle?'#141f31':a?'#213c71':bg,idle?'#6a7892':a?'#4469b1':line,6,idle?'stroke-dasharray="5 4"':'')+
      text(x+w/2,y+h/2+sz*.35,label,idle?'#90a1bd':a?'#b8d1ff':ink,sz,650,'middle')+'</g>';
  };
  const label=t=>'T'+t.id+(t.part==null?'':String.fromCharCode(97+t.part));
  const x0=110,dx=133,dy=58;
  for(const t of [...first,...tail]){
    const half=t.h===64;
    svg+=slot(x0+t.x/128*dx,72+t.y/128*dy,dx-6,half?25:dy-6,label(t),t.id<4?'first':'last',half?16:19);
  }
  svg+=text(24,135,'矩阵 C','#92a9ce',17);
  svg+='<path d="M24 205H508" stroke="#2b3c5a"/>';
  for(let i=0;i<4;i++){
    const x=x0+i*100;
    svg+=text(x+46,236,'SM '+i,'#a7b9d6',17,560,'middle');
    svg+=slot(x,250,92,46,label(first[i]),'first',19);
    svg+=slot(x,309,92,46,tail[i]?label(tail[i]):'空闲',tail[i]?'last':'idle',18);
  }
  return svg+text(24,280,'第一波','#a7b9d6',17)+text(24,339,'第二波',ink,17);
}
const mark=read('mark.svg').replace(/<svg[^>]*>/,'').replace('</svg>','');
write('waves',1152,502,'四个 SM 计算六块输出。细分最后两块以后，第二波的任务数从两个增加到四个。',
  rect(0,0,1152,502,'#0b1325','none',21)+
  `<g transform="translate(32 25)">${mark}</g>`+
  text(84,55,'HyTiS Lab','#f0f5ff',30,760)+
  text(1120,53,'GEMM     256 × 384 × 1024      /      4 SM','#a7bddd',19,550,'end')+
  `<g transform="translate(32 87)">${panel(false)}</g><g transform="translate(588 87)">${panel(true)}</g>`,
  `.first{animation:one 6s ease-in-out infinite}.last,.idle{animation:two 6s ease-in-out infinite}
  @keyframes one{0%,38%,89%,100%{opacity:1}49%,78%{opacity:.62}}
  @keyframes two{0%,89%,100%{opacity:1}10%,32%{opacity:.43}46%,78%{opacity:1}}`);
function figure(name,title,raw,dark=false,legend=[]){
  const p=colors[+dark];
  const [,w0,h0,body]=raw.match(/<svg[^>]*viewBox="0 0 (\d+) (\d+)"[^>]*>([\s\S]*?)<\/svg>/);
  const w=+w0+40,h=name==='gpu'||name==='cache'?Math.round(w*.721):Math.round(w*.538);
  const scale=Math.min(1,(h-30)/+h0);
  const visual=body.replace(/<rect [^>]*class="plot-hit"[\s\S]*?<\/rect>/g,'')
    .replace(/<[^>]*data-anim="flash[^>]*\/>/g,'')
    .replace(/ (?:class="svg-btn[^"]*"|data-[\w-]+="[^"]*"|role="button"|tabindex="[^"]*"|aria-[\w-]+="[^"]*")/g,'')
    .replace(/ style="--tone:[^"]+"/g,'').replace(/var\(--([\w-]+)\)/g,(_,k)=>p[k]);
  const key=legend.map(([x,k,n])=>rect(x,373,14,14,p[k],'none',4)+text(x+22,387,n,p.text,17)).join('');
  const y=legend.length?22:(h-h0*scale)/2;
  write(name,w,h,title,rect(.5,.5,w-1,h-1,p.card,p.line,16)+
    `<g transform="translate(${(w-w0*scale)/2} ${y}) scale(${scale})">${visual}</g>`+key);
}
const pick=html=>html.match(/<svg[^>]+class="(?:art mech|plot-svg)"[\s\S]*?<\/svg>/)[0];
figure('gpu','GPU 中的计算单元、共享缓存与显存',Architecture.exploded(0));
figure('cache','输出分块与 L2 复用',pick(Paper.live('f8',Paper.defaultView('f8'))),true);
const chart=id=>pick(Charts.chart(id,{gpu:'H100',plot:{},panel10:0}));
figure('speedup','H100 加速比分布 · 图 9 估读',chart('f9'),true,[[33,'green','H100  ·  HyTiS'],[575,'muted','图 9  ·  坐标估读']]);
figure('timing','M 增长时的耗时 · 图 10a 估读',chart('f10'),false,
  [[41,'blue','cuBLAS'],[161,'violet','Inductor-Triton'],[349,'green','HyTiS'],[465,'orange','波量化明显区'],[647,'muted','图 10a']]);
