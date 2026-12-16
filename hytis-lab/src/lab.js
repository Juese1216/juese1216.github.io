const Lab = (() => {
  'use strict';
  const {icon,btn,tag,seg,pct,num}=UI;
  const {defaults,bounds,choices,range}=Gemm;
  const presets=[
    ['论文示意',{...defaults}],
    ['刚好多一块',{...defaults,m:128,n:640}],
    ['整波填满',{...defaults,n:512}],
    ['尾波近满',{...defaults,m:128,n:896}],
    ['非整除边界',{...defaults,m:320,n:704,bn:256}],
    ['大规模示例',{...defaults,m:4096,n:4608,k:4096,sm:114,layout:'auto'}]
  ];
  const cases={
    uneven:{...defaults,m:1664,n:2304,k:4096,sm:114,layout:'auto'},
    grouped:presets[5][1],
    longK:{...defaults,m:512,n:512,k:8192,sm:108,layout:'auto'}
  };
  const desc={m:'输出行数',n:'输出列数',k:'归约长度',sm:'SM 数量'};
  const dim=(c,key,step)=>{
    const [min,max]=bounds[key];
    const caption=key==='sm'?desc.sm:`<b>${key.toUpperCase()}</b> ${desc[key]}`;
    return `<div class="param-line">
      <div><label for="p-${key}">${caption}</label>
        <div class="stepper">
        ${btn('lab-adjust','minus','减小'+desc[key],`data-value="${key},-${step}"`,'',14)}
        <input id="p-${key}" data-input="lab-number" data-key="${key}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${c[key]}">
        ${btn('lab-adjust','plus','增大'+desc[key],`data-value="${key},${step}"`,'',14)}
        </div>
      </div>
      <input type="range" aria-label="调整${desc[key]}" data-input="lab-range" data-key="${key}" min="${min}" max="${max}" step="1" value="${c[key]}">
    </div>`;
  };
  const tileSelect=(c,key)=>`<label><b>b${key[1].toUpperCase()}</b><span class="speed"><select data-input="lab-choice" data-key="${key}" aria-label="块尺寸 b${key[1].toUpperCase()}">${choices[key].map(v=>`<option ${v===c[key]?'selected':''}>${v}</option>`).join('')}</select>${icon('down',14)}</span></label>`;
  function inputs(s){
    const {c}=s.lab;
    return `<div class="lab-heading"><h2>${icon('tuning',19)}调度参数</h2><button data-action="lab-reset" class="text-btn">${icon('reset',15)}重置</button>
      <button class="text-btn expand-inputs" aria-expanded="${s.expanded}" data-action="expand-params">${s.expanded?'收起':'自定义'}${icon('down',16)}</button></div>
      <div class="presets">${presets.map(([name],i)=>`<button data-action="lab-preset" data-value="${i}">${name}</button>`).join('')}</div>
      <button class="param-summary" data-action="expand-params" aria-label="展开详细参数"></button>
      <div class="param-group">
        ${dim(c,'m',64)}${dim(c,'n',64)}${dim(c,'k',128)}
      </div>
      <div class="param-group">
        ${dim(c,'sm',1)}
        <div class="param-label">大块尺寸</div>
        <div class="tile-inputs">${['bm','bn','bk'].map(key=>tileSelect(c,key)).join('')}</div>
      </div>
      <div class="order-choice"><div class="param-label">第一级遍历顺序</div>${seg([['row','行优先'],['col','列优先'],['auto','自适应']],c.layout,'lab-layout','第一级遍历顺序')}</div>
      <p id="plan-caption"></p>`;
  }
  function shell(s){
    return `<div class="lab-header">
      <div><h1>调度实验室</h1>${tag('教学模拟')}</div>
      <div><button class="ref" data-action="lab-info">${icon('info',16)}模型说明</button><button class="button" data-action="copy" aria-label="复制实验链接">${icon('link',16)}<span>复制实验链接</span></button></div>
    </div>
    <div class="laboratory">
      <section class="card lab-inputs" id="params">${inputs(s)}</section>
      <div class="lab-right">
        <section class="card comparison"><div id="lab-visual"></div><div id="player"></div></section>
        <section class="card" id="lab-detail"></section>
      </div>
    </div>`;
  }
  function replaceInputs(s){ document.querySelector('#params').innerHTML=inputs(s); }
  function layoutName(p){
    return {row:'行优先',col:'列优先',gm:'Group-M',gn:'Group-N'}[p.layout.order]+(p.layout.order.startsWith('g')?' · s = '+p.layout.group:'');
  }
  function refresh(s){
    const p=s.lab,c=p.c;
    const el=document.querySelector('#params');
    el.classList.toggle('expanded',!!s.expanded);
    el.querySelector('.param-summary').textContent=`M × N × K = ${c.m} × ${c.n} × ${c.k}　·　${c.sm} SM`;
    el.querySelectorAll('[data-key]').forEach(input=>{
      const key=input.dataset.key;
      if (document.activeElement!==input) input.value=c[key];
      if(input.type==='range') input.style.setProperty('--pct',pct((input.value-input.min)/(input.max-input.min)));
    });
    el.querySelectorAll('[data-action=lab-adjust]').forEach(b=>{
      const [key,d]=b.dataset.value.split(',');
      b.disabled=c[key]===bounds[key][+d>0?1:0];
    });
    el.querySelectorAll('[data-action=lab-preset]').forEach(b=>{
      const sample=presets[+b.dataset.value][1];
      b.setAttribute('aria-pressed',Object.keys(sample).every(key=>sample[key]===c[key]));
    });
    const subtitle=c.layout==='auto'?(p.base.full?`自动选择 ${layoutName(p)}。`:'当前没有完整波。'):'';
    el.querySelector('#plan-caption').textContent=`${subtitle}每个输出块沿 K 迭代 ${p.kSteps} 次。`;
  }

  const rect=(x,y,w,h,f,b,rad=2,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${f}" stroke="${b}" ${extra}/>`;
  const txt=(x,y,t,color='var(--text)',size=13,weight=600)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}" font-weight="${weight}">${t}</text>`;
  const letters='abcdefghijklmnopqrstuvwxyz';
  const tileName=(tile,short=false)=>tile?(short?'':'T')+tile.id+(tile.part==null?'':(letters[tile.part]||'.'+(tile.part+1))):'空闲';
  function diagram(plan,wave,useHybrid) {
    const {c,rows,cols,base,selected}=plan;
    const tiles=plan.tilesFor(wave,useHybrid);
    const split=!!(useHybrid && selected && wave===base.full);
    const tone=split?'green':wave===base.full?'orange':'blue';
    const aspect=Math.min(4.5,Math.max(1.45,c.n/c.m));
    const H=Math.min(142,300/aspect),W=H*aspect, top=10+(142-H)/2, left=(360-W)/2;
    const unitX=W/c.n,unitY=H/c.m, gap=Math.min(4,W/cols*.12,H/rows*.12);
    const gridW=c.bn*unitX,gridH=c.bm*unitY;
    let v='';
    const line=(x,y,X,Y,w)=>`<path d="M${x} ${y}L${X} ${Y}" stroke="var(--card)" stroke-width="${w}"/>`;
    const dense=rows*cols>75;
    const inspect=(i,label)=>`role="button" tabindex="${c.sm<=12||i===0?0:-1}" aria-label="查看${useHybrid?'混合':'传统'}调度 ${label}" data-action="inspect" data-value="${+useHybrid},${i}"`;
    if(dense){
      v+=rect(left,top,W,H,'var(--soft)','var(--line)');
      if(cols<=110) for(let i=1;i<cols;i++)v+=line(left+i*gridW,top,left+i*gridW,top+H,Math.max(.65,gap));
      if(rows<=70) for(let i=1;i<rows;i++)v+=line(left,top+i*gridH,left+W,top+i*gridH,Math.max(.65,gap));
    }
    function tile(t,active,i){
      const rawW=t.w*unitX,rawH=t.h*unitY;
      const d=Math.min(gap,rawW*.14,rawH*.14),w=rawW-d,h=rawH-d,x=left+t.x*unitX+d/2,y=top+t.y*unitY+d/2;
      const name=tileName(t);
      const color=active?tone:'muted';
      const fill=active?`var(--${color}-bg)`:'var(--soft)';
      const stroke=active?`var(--${color})`:'var(--line)';
      const font=Math.min(16,h*.65, w/(name.length*.67+.45));
      const label=font>=10?txt(x+w/2,y+h/2+font*.34,name,stroke==='var(--line)'?'var(--quiet)':stroke,font,active?680:500):'';
      return `<g class="${active?'current-tile':''}" ${active?inspect(i,'输出块 '+name):''}><title>${name} · ${t.h} × ${t.w}${active?' · SM '+i:''}</title>${rect(x,y,w,h,active&&font<8?stroke:fill,stroke,Math.min(5,d+1))}${label}</g>`;
    }
    if (!dense){
      const active=new Set(tiles.map(t=>t.id));
      for(let i=0;i<base.tiles;i++){
        const current=plan.at(i);
        if(!active.has(current.id))v+=tile(current,false,i);
      }
    }
    v+=tiles.map((t,i)=>tile(t,true,i)).join('');
    const nCols=c.sm<=6?c.sm:c.sm<=12?Math.ceil(c.sm/2):Math.min(18,Math.ceil(Math.sqrt(c.sm*2.45)));
    const nRows=Math.ceil(c.sm/nCols), pitch=Math.min(82,338/nCols), sy=Math.min(57,90/nRows);
    const offset=(360-pitch*nCols)/2, origin=203+(90-sy*nRows)/2;
    if (c.sm<=6) {
      const links=tiles.map((t,i)=>{
        const sameCol=tiles.filter(other=>other.x===t.x && other.w===t.w);
        const fraction=(sameCol.indexOf(t)+1)/(sameCol.length+1);
        return [left+unitX*(t.x+t.w*fraction),offset+(i+.5)*pitch,tone];
      });
      v+=waveLinks(links,top+H+3,origin-2);
    } else v+=txt(180,185,'第 '+(wave+1)+' 波分配到 '+tiles.length+' 个 SM','var(--muted)',14,510);
    v+=range(c.sm).map(i=>{
      const tx=offset+i%nCols*pitch,ty=origin+Math.floor(i/nCols)*sy;
      const center=tx+pitch/2, active=i<tiles.length;
      const fg=active?`var(--${tone})`:'var(--line)';
      const color=active?'white':'var(--muted)';
      const caption=tileName(tiles[i]);
      const gap=sy>35?3:1.3;
      const fill=active?(tone==='blue'?'#3666ee':tone==='green'?'#008475':'#bb6014'):'var(--soft)';
      let box=rect(tx+gap,ty+gap,pitch-2*gap,sy-2*gap,fill,active?fill:fg,Math.min(sy/4,6),active?'':'stroke-dasharray="4 3"');
      if (sy>=40) {
        box+=txt(center,ty+sy/2-4,'SM '+i,color,13,540)+txt(center,ty+sy/2+13,caption,color,Math.min(16,(pitch-7)/caption.length*1.5),680);
      } else if(sy>=18) box+=txt(center,ty+sy/2+4,'S'+i,color,12);
      return `<g ${inspect(i,'SM '+i+' '+caption)}><title>SM ${i} · ${caption}</title>${box}</g>`;
    }).join('');
    return `<svg viewBox="0 0 360 298" role="group" aria-label="${useHybrid?'混合':'统一'}调度，第 ${wave+1} 波，${tiles.length} 个任务分配给 ${c.sm} 个 SM。">${v}</svg>`;
  }
  function visual(s){
    const p=s.lab, c=p.c, w=s.labWave, last=w===p.base.count-1;
    const partial=last && p.base.rem>0;
    const card=hy=>{
      const smaller=hy&&partial&&p.selected, choice=smaller||c;
      const name=hy?'HyTiS 混合调度':'传统统一分块';
      const used=last?(hy?p.hybrid.last:p.base.last):c.sm;
      const clr=smaller?'green':partial?'orange':'blue';
      return `<article class="compare-card ${hy?'hybrid-card':'uniform-card'}">
        <div class="compare-head"><h3>${name}</h3>${tag(choice.bm+' × '+choice.bn,clr)}</div>
        ${diagram(p,w,hy)}
        <div class="ratio"><span>本波填充率</span><strong class="${clr}">${pct(used/c.sm)}</strong><span>${used} / ${c.sm} SM</span></div>
        <div class="capacity"><div style="background:var(--${clr});width:${pct(used/c.sm)}"></div></div>
      </article>`;
    };
    return `<div class="compare-toolbar"><h2>${icon('layers',19)}调度对照</h2>
        <span>输出网格 ${p.rows} × ${p.cols}</span>
        <div>${partial?'尾波':'满波'}　<b>${w+1}</b> / ${p.base.count} 波</div></div>
        <div class="compare-switch">${seg([['both','并排对照'],['base','放大传统'],['hybrid','放大 HyTiS']],s.comparison,'lab-compare','对比视图')}</div>
        <div class="compare-body" data-view="${s.comparison}">${card(false)}${card(true)}</div>
        <div class="compare-foot">${icon('cursor',15)}${!last?'完整波使用相同的大块。':!partial?'末波刚好排满。':p.selected?'细分后仍遍历完整 K。':'本次保留原来的大块。'}点选 SM 查看任务。${!last?`<button data-action="lab-tick" data-value="${p.base.count-1}" class="text-btn">跳到末波</button>`:''}</div>`;
  }

  const readableBytes=n=>{
    const units=['B','KiB','MiB','GiB'];
    let j=0;
    while(n>=1024&&j<3){j++;n/=1024;}
    return num(+n.toFixed(2))+' '+units[j];
  };
  function layoutReport(p){
    const {c,base}=p,count=base.full*c.sm;
    if(!count)return '<p>当前输出不足一个满波。全部任务都在尾部，改换第一级的布局没有可比较的输入量。</p>';
    const {choices,finalists,best:auto}=Gemm.layoutSearch(c,count);
    const stats=[
      ['row','行优先',Gemm.groupCost(c,'row',1,count)],
      ['col','列优先',Gemm.groupCost(c,'col',1,count)],
      ['auto',layoutName({layout:auto}),auto]
    ];
    const large=Math.max(...stats.map(r=>r[2].total));
    const delta=1-stats[2][2].total/stats[0][2].total;
    const misses=stats[2][2].total>Math.min(stats[0][2].total,stats[1][2].total);
    const reason=misses?'本例中有更省的简单顺序。自适应只尝试少数分组大小，分组边界可能让一波多读几条输入带。':'分组布局只比较少数候选，未穷举所有排列。';
    const note=Math.abs(delta)<.00005?'与行优先相同':(delta>0?'比行优先低 ':'比行优先高 ')+pct(Math.abs(delta));
    const chosen=stats.find(([order])=>order===c.layout)[2];
    const fp=Gemm.footprint(c,chosen.order,chosen.group,0,c.sm);
    return `<div class="layout-report">${stats.map(([id,label,d])=>
      `<button class="layout-bar" data-action="lab-layout" data-value="${id}" aria-pressed="${c.layout===id}">
         <span>${label}</span><span><i style="width:${pct(d.total/large)}"></i></span><b>${readableBytes(d.total)}</b>
      </button>`).join('')}</div>
      <p>首波需 ${fp.ms.length} 条 A 行带、${fp.ns.length} 条 B 列带，估算为 ${readableBytes(fp.bytes)}。自适应布局的 ${base.full} 个满波总量${note}。</p>
      <p class="lab-note">${reason}按 FP16 和标称尺寸估算，忽略尾波、跨波命中和缓存替换。
      <button class="text-btn" data-action="lab-case" data-value="${misses?'grouped':'uneven'}">${misses?'试试分组占优的例子':'查看分组反例'} ${icon('right',14)}</button></p>
      <details class="layout-math"><summary>按论文第 3.3 节算一遍</summary>
        <p>先把每波的不同输入带数出来。第 1 波有 ${fp.ms.length} 条 A、${fp.ns.length} 条 B，每个 FP16 数占 2 字节。</p>
        <div class="layout-equation">V₁ = (${fp.ms.length} × ${c.bm} + ${fp.ns.length} × ${c.bn}) × ${num(c.k)} × 2 B = ${readableBytes(fp.bytes)}</div>
        <p><b>第一步　各选一个组大小。</b>Group-M 从 √(SM 数 × bN / bM) ≈ ${Math.sqrt(c.sm*c.bn/c.bm).toFixed(2)} 出发，Group-N 对调 bM 和 bN，得到 ${Math.sqrt(c.sm*c.bm/c.bn).toFixed(2)}。各自向上、向下取整，限制在可用行列内，优先选择首波输入量较小的一项。</p>
        <div class="scroll-table"><table class="source-table"><thead><tr><th>方向与组大小</th><th>首波 V₁</th><th>${base.full} 个满波合计</th><th>判断</th></tr></thead><tbody>
        ${choices.map(q=>`<tr class="${q===auto?'best-order':''}"><th>${layoutName({layout:q})}</th><td>${readableBytes(q.first)}</td><td>${readableBytes(q.total)}</td><td>${q===auto?'选用':finalists.includes(q)?'进入比较':'不选'}</td></tr>`).join('')}
        </tbody></table></div>
        <p><b>第二步　比较两个方向。</b>把每个方向入选方案的各满波输入量加起来，选总量较小的方向。本例自动选择 ${layoutName({layout:auto})}。演示中，首波并列时比较总量，两方向总量相同则取 Group-M。</p>
      </details>`;
  }
  function details(s){
    const p=s.lab,{c,base:b,hybrid:h,selected:l}=p;
    const desc=!b.rem?'所有槽位恰好填满，只用第一级。':
      l?`${b.rem} 个尾块改排为 ${h.last} 个小块${b.full?'。完整波的大块保持不变。':'。任务不足一波，只有第二级工作。'}`:
        c.lo==='base'?'已手动选择保留大块。':'没有能在一波内容纳更多任务的候选，保留原来的大块。';
    let content='';
    if(s.labTab===0){
      const cells=[
        ['第一级满波',b.full+' 波'],['原始尾块',b.rem+' 个'],['混合尾块',b.rem?h.last+' 个':'无尾波'],
        ['末波空闲 SM',`${c.sm-b.last} → ${c.sm-h.last}`]
      ];
      content=`<div class="lab-metrics">${cells.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>
        <p>${desc}槽位填充率只看分配到任务的 SM 数，不代表实测性能。</p>`;
    } else if(s.labTab===1){
      content=`<div class="candidates"><button data-action="lab-lo" data-value="auto" aria-pressed="${c.lo==='auto'}">自动选择</button>
        <button data-action="lab-lo" data-value="base" aria-pressed="${c.lo==='base'}">不细分</button>
        ${p.candidates.map(v=>`<button data-action="lab-lo" data-value="${v.key}" aria-pressed="${c.lo===v.key}" ${v.valid?'':'disabled'}>${v.bm}×${v.bn}<span>${v.count} 块${v.valid?'':' · 超限'}</span></button>`).join('')}</div>
        <p>${!b.rem?'没有剩余区域，无需生成小块。':`最多可同时放入 ${c.sm} 个任务。灰色候选需要多波，已排除。${l?'当前使用 '+l.bm+' × '+l.bn+'。':'当前保留大块。'}`}</p>`;
    }else if(s.labTab===2){
      const eq=[
        ['输出块总数',`⌈${c.m}/${c.bm}⌉ × ⌈${c.n}/${c.bn}⌉ = ${num(b.tiles)}`],
        ['波数',`⌈${num(b.tiles)} / ${c.sm}⌉ = ${num(b.count)}`],
        ['传统末波填充率',`${b.last} / ${c.sm} = ${pct(b.last/c.sm)}`],
        ['混合末波填充率',`${h.last} / ${c.sm} = ${pct(h.last/c.sm)}`],
        ['每块 K 迭代',`⌈${c.k} / ${c.bk}⌉ = ${p.kSteps}`],
        ['总计算量约',`2 × M × N × K ≈ ${num(2*c.m*c.n*c.k)} FLOP`]
      ];
      content=`<div class="derivation">${eq.map(([key,val])=>`<div><span>${key}</span><b>${val}</b></div>`).join('')}</div>`;
    }else content=layoutReport(p);
    return `<div class="lab-detail-header">${seg([[0,'调度摘要'],[1,'尾波候选'],[2,'计算过程'],[3,'L2 估算']],s.labTab,'lab-tab','调度详情')}
      <button class="text-btn" aria-label="回看原理" data-action="jump" data-value="${s.labTab===3?'5,3':'4,2'}">${icon('book',15)}<span>回看原理</span></button></div>
      ${content}`;
  }
  function inspect(s,hy,i){
    const {c,base,tilesFor,kSteps}=s.lab, wave=s.labWave,tiles=tilesFor(wave,hy),part=tiles[i];
    const name=hy?'HyTiS 混合调度':'传统统一分块';
    const pager=`<div class="inspect-ctrl">${btn('inspect','left','上一个 SM',`data-value="${+hy},${i-1}" ${i===0?'disabled':''}`)}<b>SM ${i} · ${tileName(part)}</b>${btn('inspect','right','下一个 SM',`data-value="${+hy},${i+1}" ${i+1===c.sm?'disabled':''}`)}</div>`;
    const alternate=`<button class="button wide" data-action="inspect" data-value="${+!hy},${i}">切换到${hy?'传统统一分块':'HyTiS 混合调度'}的 SM ${i}</button>`;
    const meta=`<div class="inspect-meta">${name} · 第 ${wave+1} / ${base.count} 波</div>${pager}`;
    if(!part) return meta+`<p>这一波只需要 ${tiles.length} 个任务，按编号依次分配给前 ${tiles.length} 个 SM，SM ${i} 暂时空闲。</p>`+alternate;
    const {x,y,w,h}=part;
    const row=`[${y}, ${y+h})`, col=`[${x}, ${x+w})`;
    const mat=(letter,index,u,v,width,height,color,sh)=>{
      const left=10+index*148;
      const q=(a,size)=>Math.min(108-size,a*108);
      const bw=Math.max(2.5,width*108),bh=Math.max(2.5,height*108);
      const draw=rect(left,37,108,108,'var(--soft)','var(--line)',5)+
        rect(left+q(u,bw),37+q(v,bh),bw,bh,`var(--${color})`,`var(--${color})`,1.5,'opacity=".84"');
      return txt(left+54,24,letter,`var(--${color})`,19,700)+draw+txt(left+54,168,sh,'var(--text)',14,580);
    };
    const diagram=mat('A',0,0,y/c.m,1,h/c.m,'blue',h+' × '+c.k)+txt(138,98,'×','var(--muted)',23)+
      mat('B',1,x/c.n,0,w/c.n,1,'violet',c.k+' × '+w)+txt(286,98,'=','var(--muted)',23)+
      mat('C',2,x/c.n,y/c.m,w/c.n,h/c.m,'green',h+' × '+w);
    return meta+`<svg viewBox="0 0 424 184" role="img" aria-label="高亮 A 的输入行带、B 的输入列带和 C 的写回位置">${diagram}</svg>
      <div class="inspect-summary"><div><span>取 A 行</span><b class="blue">${row}</b></div><div><span>取 B 列</span><b class="violet">${col}</b></div><div><span>写入 C</span><b class="green">${num(h*w)} 个元素</b></div></div>
      <p>${part.part==null?'整块 T'+part.id:'母块 T'+part.id+' 中的 '+tileName(part)} 覆盖 ${h} 行、${w} 列。每轮最多处理 ${c.bk} 项，沿 K 依次累加 ${kSteps} 轮。每个输出元素只由一个任务写回。</p>
      <p class="credit">下标从 0 开始，左端包含、右端不包含。图中各矩阵独立缩放，着色对应本任务的有效范围。</p>${alternate}`;
  }
  function info(){
    return `<h3>一波能处理多少块？</h3><p>采用论文的单 SM 单输出块假设。先划分输出网格，块行数与块列数分别为 ⌈M/bM⌉、⌈N/bN⌉。边界块只写入有效区域。图形按可用空间缩放。</p>
      <h3>模拟器如何选择小块？</h3><p>完整波按大块派发。对于剩下的区域，两维以 2 倍步长缩小，最小 bM = 64、bN = 16。按有效边界向上取整计算小块数。小块数超过 SM 数的候选会被排除。</p>
      <p>演示优先让更多 SM 有任务，平局时取面积更小的候选。若不能增加并行任务数则保留原方案。真实 HyTiS 会依靠离线评测和联合计时。此处固定 bK，不模拟寄存器、指令、带宽或启动开销。</p>
      <h3>自动布局如何计算？</h3><p>按论文第 3.3 节，先在每种分组方向内用首波输入量选组大小，再按所有满波的输入量比较两个方向。展开“L2 估算”下的计算可查看过程。尾部单独计算。为隔离分块影响，对照两侧使用相同的第一级顺序。</p>
      <h3>怎样解读填充率？</h3><p>每波有任务的 SM 数除以全部 SM 数。填充率不体现每个块的计算量和执行时间。空闲槽位减少不保证算子加速。K 只改变归约工作量，不改变输出网格。</p>
      <button class="button wide" data-action="paper">${icon('paper',16)}查看论文与实验代码出处</button>`;
  }
  return { shell, refresh, details, visual, inspect, info, presets, cases, replaceInputs };
})();
