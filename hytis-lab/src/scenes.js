const Scenes = (() => {
  'use strict';
  const {icon,seg,tag,btn,pct,num}=UI;
  const {range, matrices, dot, waves, footprint, bestLayout, groupCost}=Gemm;
  const times=(n,f)=>range(n).map(f).join('');
  const vg=(inside,name,h=470,w=720)=>`<svg class="art" viewBox="0 0 ${w} ${h}" aria-label="${name}" role="group">${inside}</svg>`;
  const t=(x,y,value,size=17,c='ink',weight=600,anchor='middle',cls='')=>`<text x="${x}" y="${y}" fill="var(--${c})" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" class="${cls}">${value}</text>`;
  const r=(x,y,w,h,c='soft',border='line',rad=7,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${c==='none'?'none':'var(--'+c+')'}" stroke="${border==='none'?'none':'var(--'+border+')'}" stroke-width="1.4" ${extra}/>`;
  const line=(x,y,x2,y2,c='line',opt='')=>`<path d="M${x} ${y} L${x2} ${y2}" stroke="var(--${c})" stroke-width="1.6" fill="none" ${opt}/>`;
  const action=(name,v,label)=>`class="svg-btn" role="button" tabindex="0" data-action="${name}" data-value="${v}" aria-label="${label}"`;
  const heading=(i,title)=>`<span class="view-title">${icon(i,18)}${title}</span>`;
  const legend=(arr)=>`<div class="legend">${arr.map(([co,label])=>`<span><i class="swatch ${co}"></i>${label}</span>`).join('')}</div>`;
  const hint=(msg)=>`<div class="scene-hint">${icon('cursor',15)}${msg}</div>`;
  const framed=(controls,svg,footer='',css='')=>({controls,html:svg,zoom:true,footer,css:'diagram '+css});

  function architecture(s) {
    const sm=s.smId??1;
    const note=s.step===1?`SM ${sm} 先算 T${sm}${sm<2?'，再算 T'+(sm+4):'，第二波空闲'}`:s.step===2?`观察 SM ${sm} 内的张量核心`:'点选图中部件，查看对应讲解';
    return framed(seg([[0,'硬件结构','cube'],[1,'数据流','flow']],s.mode,'mode','架构视图'),
      s.mode?Architecture.flow(s.step,sm):Architecture.exploded(s.step,sm),
      s.mode?legend([['blue','输入数据'],['green','输出结果']]):hint(note),'hardware');
  }
  function gemm(s) {
    if(s.step===5)return Mechanisms.mapping(s);
    const k=s.step,focus=k>0,done=k===4,blocks=s.mode===1;
    const mr=Math.floor(s.tile/3),mc=s.tile%3;
    const ix=mr*2+Math.floor((s.cell||0)/2),jx=mc*2+(s.cell||0)%2;
    const stop=k===2?2:k>=3?4:0, begin=k===3?2:0, top=116;
    const dim=blocks?64:32;
    const sub=n=>String(n).replace(/[0-9]/g,n=>'₀₁₂₃₄₅₆₇₈₉'[+n]);
    const blockName=(l,a,b)=>l+sub(a)+sub(b);
    function matrix(letter,x,cols,desc,c){
      const w=cols*32,isA=letter==='A',isC=letter==='C';
      const cells=times(128/dim,i=>times(w/dim,j=>{
        const row=blocks?i:Math.floor(i/2), col=blocks?j:Math.floor(j/2);
        const inner=(isA?j:i)*(blocks?2:1), id=row*3+col;
        const sel=focus&&(isC?row===mr&&col===mc:(isA?row===mr:col===mc)&&(k===1||done||inner>=begin&&inner<stop));
        const on=!focus||sel||(isC&&done);
        const isTerm=sel&&k>=2&&(blocks||(isC?i===ix&&j===jx:isA?i===ix:j===jx));
        const value=blocks?(isC?'T'+id:blockName(letter,row,col)):
          isA?matrices.a[i][j]:isC?done?dot(i,j):sel&&stop?dot(i,j,stop):'·':matrices.b[i][j];
        const tx=x+j*dim,ty=top+i*dim, gap=blocks?3:1;
        const cell=r(tx+gap,ty+gap,dim-gap*2,dim-gap*2,isTerm?c:on?c+'-bg':'soft',isTerm?c:on?c+'-line':'line',blocks?7:4)+
          t(tx+dim/2,ty+dim/2+7,value,blocks?21:18,isTerm?'paper':on?c:'quiet',sel?720:540,'middle','eng');
        const part=isC?2:isA?0:1;
        const wrapped=isTerm?`<g class="calc-term" style="--lag:${part*.24}s">${cell}</g>`:cell;
        if(!isC||blocks||k<2) return wrapped;
        return `<g ${action('cell',i*6+j,'C['+i+', '+j+']，输出块 T'+id)}>${wrapped}</g>`;
      }));
      const framedRect=(cx,cy,cw,ch)=>r(x+cx*32-1,top+cy*32-1,cw*32+2,ch*32+2,'none',c,6,'style="stroke-width:2.5;pointer-events:none"');
      let highlight='';
      if(focus){
        const z=k===1||done?4:2;
        if(isA) highlight=framedRect(begin,mr*2,z,2);
        else if(isC) highlight=framedRect(mc*2,mr*2,2,2);
        else highlight=framedRect(mc*2,begin,2,z);
      }
      const taps=isC?times(6,id=>{
        const selectable=blocks||k<2;
        return `<g ${selectable?action('tile',id,'输出块 T'+id):'pointer-events="none"'}><rect x="${x+id%3*64}" y="${top+Math.floor(id/3)*64}" width="64" height="64" rx="5" fill="transparent" stroke="var(--green)" stroke-width="1.5" stroke-dasharray="5 4" opacity="${blocks?0:.65}"/></g>`;
      }):'';
      return t(x+w/2,59,letter,31,c,720)+t(x+w/2,89,desc,17,'muted',520)+cells+highlight+taps;
    }
    const exp=range(4).map(q=>`${matrices.a[ix][q]}×${matrices.b[q][jx]}`);
    const calc=stop ? exp.slice(0,stop).join(' + ')+` = ${dot(ix,jx,stop)}`:'';
    const pair=q=>blockName('A',mr,q)+' × '+blockName('B',q,mc);
    const label=blocks?'T'+s.tile:`C[${ix}, ${jx}]`;
    const topLine=[
      blocks?'每个方块含 2 × 2 个元素':'A 的列数和 B 的行数都是 K',
      `T${s.tile}  ·  第 ${mr*2+1}–${mr*2+2} 行和第 ${mc*2+1}–${mc*2+2} 列`,
      `第一轮  ·  ${label} 的部分和`,
      `第二轮  ·  ${label} 的最终值`,
      blocks?'已写回全部 6 个输出块':`已写回全部 24 个元素  ·  ${label}`
    ][k];
    const val=!k?'(4 × 4)  ×  (4 × 6)  =  (4 × 6)':k===1?'⌈4 / 2⌉ × ⌈6 / 2⌉ = 6 Tiles':
      blocks?(k===2?pair(0):pair(0)+' + '+pair(1)):calc;
    const links=(k===2||k===3)?waveLinks([0,1,2].map(i=>{
      const x=[64+begin*32,218+(blocks?mc*64+32:jx*32+16),474+(blocks?mc*64+32:jx*32+16)][i];
      const target=[209,360,511][i],color=['blue','violet','green'][i];
      return [x,target,color];
    }),251,312,4,1.3):line(90,283,630,283);
    const html=matrix('A',32,4,'M × K  ·  4 × 4','blue')+matrix('B',218,6,'K × N  ·  4 × 6','violet')+matrix('C',474,6,'M × N  ·  4 × 6','green')+
      t(189,190,'×',32,'muted',400)+t(441,190,'=',31,'muted',450)+links+
      r(45,313,630,122,'card','line',13)+t(360,352,topLine,20,'text',630)+t(360,399,val,22,'blue',640,'middle','eng');
    return framed(seg([[0,'矩阵数值'],[1,'分块视图']],s.mode,'mode','矩阵视图'),vg(html,'A 与 B 相乘得到 C 的二维分块图'),
      hint(!blocks&&k>=2?'点选 C 中任一元素，查看它的乘加过程':'点选矩阵 C 中的方块，选择计算区域'),'gemm');
  }

  function waveChart(s){
    const n=s.nTiles, stats=waves(n,4), left=78,bottom=335;
    let v=t(34,37,'波数',18,'muted',550,'start')+t(666,37,'4 个 SM',17,'muted',500,'end');
    v+=times(5,i=>line(left,bottom-64*i,675,bottom-64*i,'line',i?'stroke-dasharray="5 4"':'')+t(51,bottom-64*i+6,i,16,'muted'));
    v+=times(16,i=>{
      const x=left+i*37.4,y=bottom-64*Math.ceil((i+1)/4);
      return `<g ${action('tile-count',i+1,`${i+1} 个 Tile`)}>
        ${r(x+2,y,33,bottom-y,i+1===n?'blue':i%4===0&&i>0?'orange-bg':'blue-bg',i+1===n?'blue':i%4===0&&i>0?'orange-line':'blue-line',3)}
        ${t(x+18,bottom+24,i+1,16,i+1===n?'blue':'muted')}
      </g>`;
    });
    const cx=left+(n-1)*37.4+18,cy=bottom-stats.count*64;
    v+=`<circle cx="${cx}" cy="${cy}" r="6" fill="var(--blue)" stroke="var(--card)" stroke-width="2"/>`;
    v+=r(55,394,604,61,'card','line',11)+t(150,432,`${n} 个 Tile`,20,'blue')+t(350,432,`${stats.count} 波`,20)+t(532,432,`末波 ${stats.last} / 4`,20,'green');
    return vg(v,'每四个 Tile 跨入新一波的阶梯图');
  }
  function updateWaveChart(s){
    const input=$wave();
    if(!input) return;
    document.querySelector('.zoomed').innerHTML=waveChart(s);
    input.value=s.nTiles;
    input.style.setProperty('--pct',(s.nTiles-1)/15*100+'%');
    document.querySelector('#tile-number').textContent=s.nTiles;
  }
  const $wave=()=>document.querySelector('[data-input=tiles]');
  function waveScene(s){
    const k=s.step;
    if(k===3) return framed(heading('wave','波数随任务量的变化'),waveChart(s),
      `<label class="scene-slider">Tile 数量<input type="range" data-input="tiles" min="1" max="16" value="${s.nTiles}" style="--pct:${(s.nTiles-1)*100/15}%"><output id="tile-number">${s.nTiles}</output></label>`);
    if(k===4)return Charts.lesson('f1',s);
    return Mechanisms.schedule(s,0);
  }

  const strategies=s=>Mechanisms.schedule(s,s.step);
  const hytis=s=>Mechanisms.hybrid(s);
  function cache(s) {
    if(s.step===4)return Mechanisms.reuse(s);
    if(s.step===5)return Charts.lesson('f5',s);
    const k=s.step, wave=s.cacheWave, bm=[128,64,256][s.cacheShape],bn=[128,256,64][s.cacheShape];
    const c={m:4*bm,n:4*bn,k:1024,sm:4,bm,bn};
    const picked=bestLayout(c);
    const [order,g]=[['row',1],['col',1],[s.groupN?'gn':'gm',2],[picked.order,picked.group]][k];
    const fp=footprint(c,order,g,wave*4,4);
    const ids=range(16).map(i=>{ const [r,j]=Gemm.coord(i,4,4,order,g);return r*4+j; });
    const name={row:'行优先',col:'列优先',gm:'Group-M',gn:'Group-N'}[order];
    let v=t(217,45,'B  ·  列带',18,'violet')+t(54,107,'A',19,'blue')+t(54,128,'行带',15,'muted');
    v+=times(4,i=>{
      const y=144+i*65,x=95+i*65;
      const m=fp.ms.includes(i), n=fp.ns.includes(i);
      return r(23,y,58,59,m?'blue-bg':'soft',m?'blue':'line',6)+
        t(52,y+36,'A'+i,18,m?'blue':'quiet',600,'middle','eng')+
        r(x,63,59,59,n?'violet-bg':'soft',n?'violet':'line',6)+t(x+29,99,'B'+i,18,n?'violet':'quiet',600,'middle','eng')+
        times(4,j=>{
          const id=i*4+j,pid=ids.indexOf(id),active=fp.cells.includes(id);
          const tx=95+j*65;
          return `<g ${action('cache-wave',Math.floor(pid/4),'序号 '+pid+'，查看第 '+(Math.floor(pid/4)+1)+' 波')} ${active?'style="--lag:'+pid%4*115+'ms"':''}>${r(tx,y,59,59,active?'green-bg':'card',active?'green':'line',7)}
            ${t(tx+29,y+36,pid,19,active?'green':'muted',active?700:450,'middle','eng')}</g>`;
        });
    });
    const bytes=(val)=>num(val/1024)+' KiB';
    const whole=groupCost(c,order,g,16);
    v+=t(222,435,'C  ·  编号表示调度顺序',17,'muted',500);
    v+=r(391,36,308,372,'card','line',13)+t(414,76,k===3?'自动选择':'当前布局',16,'muted',500,'start')+
      t(414,113,name+(order.startsWith('g')?'  ·  s = '+g:''),23,'ink',680,'start')+
      line(414,140,671,140)+t(414,175,`${fp.ms.length} 条 A 行带 × ${bm}`,17,'blue',550,'start')+
      t(414,207,`${fp.ns.length} 条 B 列带 × ${bn}`,17,'violet',550,'start')+
      t(414,256,`第 ${wave+1} 波输入量`,16,'muted',500,'start')+t(414,294,bytes(fp.bytes),28,'green',700,'start','eng')+
      line(414,316,671,316)+t(414,351,'4 波总量',16,'muted',500,'start')+t(414,382,bytes(whole.total),21,'text',625,'start','eng');
    // Link each output to its two input bands. Repeated row or column numbers
    // count only once, regardless of how many tasks share them.
    const story=[],seenA=new Set(),seenB=new Set();
    const outline=(x,y,w,h,c)=>r(x,y,w,h,'none',c,6,'style="stroke-width:3.8"');
    v+='<g pointer-events="none" aria-hidden="true">';
    fp.cells.forEach((id,i)=>{
      const row=Math.floor(id/4),col=id%4,x=95+col*65,y=144+row*65,a=i*.195,b=(i+1)*.195;
      const reuse=[seenA.has(row)?'A'+row:'',seenB.has(col)?'B'+col:''].filter(Boolean).join('、');
      seenA.add(row); seenB.add(col);
      story.push(a+'~序号 '+(wave*4+i)+' · '+(reuse?'复用 '+reuse:'读入 A'+row+' 和 B'+col));
      v+=`<g data-anim="interval ${a} ${b}">${outline(23,y,58,59,'blue')}${outline(x,63,59,59,'violet')}${outline(x,y,59,59,'green')}
        ${r(x+5,y+49,49,4,'green','none',2,`data-anim="grow ${a} ${b} 49"`)}</g>`;
    });
    story.push('.78~共 '+seenA.size+' 条 A 和 '+seenB.size+' 条 B · '+bytes(fp.bytes));
    v+=`<g data-anim="flash .78 1">${outline(401,228,277,82,'green')}</g></g>`;
    const html=vg(v,'矩阵块调度顺序和每波 A、B 条带的复用')
      .replace('class="art"',`class="art mech" data-story="${story.join('|')}" data-duration="6800"`);
    return framed(k===2?seg([[0,'Group-M'],[1,'Group-N']],+!!s.groupN,'groupN','分组方向'):heading('stack','L2 输入量估算'),html,
      `<div class="cache-footer">${seg(range(4).map(i=>[i,'波 '+(i+1)]),wave,'cache-wave','当前波次')}${k===3?seg([[0,'方块'],[1,'宽块'],[2,'高块']],s.cacheShape,'cache-shape','输出块形状'):'<span>FP16 · K = 1024</span>'}</div>`+Motion.controls(),'mechanism');
  }

  function tuning(s){
    if(s.step===0)return Mechanisms.system(s);
    if(s.step===5)return Charts.lesson('f11',s);
    const k=s.step-1;
    const small=k===2;
    const values=small?[10,12,14,17]:[100,94,88,79];
    const config=small?['64 × 32','64 × 64','128 × 32','64 × 128']:['128 × 256','128 × 64','128 × 128','256 × 128'];
    const threshold=small?1.3:s.threshold;
    let rows=values.map((v,i)=>{
      const pass=small?v/values[0]<threshold:values[0]/v<threshold;
      return [config[i],small?v+' μs':v.toString(),(small?v/values[0]:values[0]/v).toFixed(2),pass?'保留':'淘汰',pass];
    });
    let header=['Tile 尺寸',small?'单波延迟':'吞吐分数',small?'相对延迟':'最佳 / 当前','判断'];
    let extra=small?`<span class="formula">ℓ₂ = 1.30</span>`:
      seg([[1.2,'1.20'],[1.1,'1.10'],[1.05,'1.05']],s.threshold,'threshold','吞吐阈值');
    let title=small?'相对延迟 &lt; ℓ₂':'吞吐分数比 &lt; ℓ₁';
    let bestTime=Infinity;
    let description=small?'示例中最短单波延迟为 10 μs。按式 (7)，只保留单波延迟低于 13 μs 的候选。':'论文按 64 × 64 虚拟块数调整 ℓ₁。低于 2,500 块取 1.20，2,500 至 5,000 块取 1.10，更多时取 1.05。';
    if(k===0){
      title='检查设备约束';
      header=['Tile 尺寸','共享内存','寄存器溢出','判断'];
      rows=[['128 × 256','160 KiB','无','保留',true],['128 × 64','96 KiB','无','保留',true],['256 × 256','256 KiB','无','超限',false],['64 × 256','176 KiB','有','溢出',false],['96 × 128','未测试','未测试','未对齐',false]];
      extra=tag('示例上限 192 KiB');
      description='论文的 H100 配置要求 bM 是 64 的倍数。96 不满足，所以跳过该行。其余候选还要检查资源利用情况。';
    }
    if(k===3){
      title='比较组合耗时';extra=tag(`4 个 SM · ℓ₁ = ${s.threshold.toFixed(2)}`);
      header=['TO','LO','尾部任务','示例耗时'];
      // The elapsed times are examples. Eligibility and residual counts are computed.
      const sample=[[256,32,null],[256,64,28],[256,0,36],[64,32,24],[64,0,31],[128,64,26]];
      const rates={256:100,64:94,128:88};
      rows=sample.filter(([bn])=>100/rates[bn]<s.threshold).map(([bn,lo,time])=>{
        const plan=Gemm.makePlan({...Gemm.defaults,m:320,n:704,bn});
        const n=lo?plan.candidates.find(v=>v.key==='64x'+lo).count:plan.base.rem;
        const pass=n<=4;
        if(pass)bestTime=Math.min(bestTime,time);
        return ['128×'+bn,lo?'64×'+lo:'不细分',n+' 个',pass?time+' μs':'超限',pass,time];
      });
      description='M = 320，N = 704，按行调度。这里只列出通过 TO 筛选的部分组合。回到第 3 步更改阈值，可以改变可选方案。';
    }
    const count=rows.filter(v=>v[4]).length;
    const a=i=>i*.81/rows.length;
    const explain=row=>{
      if(k===0)return row[0]+' · '+({'保留':'资源满足','溢出':'寄存器溢出','未对齐':'指令未对齐','超限':'共享内存超限'})[row[3]];
      if(k===3)return row[2]+'任务 · '+(row[4]?'耗时 '+row[3]:'超出一波');
      const cmp=row[4]?' &lt; ':' ≥ ';
      return row[2]+cmp+threshold.toFixed(2)+' · '+row[3];
    };
    const story=rows.map((row,i)=>a(i)+'~'+explain(row)).join('|')+'|.81~'+(k===3?'最短可行时间 · '+bestTime+' μs':'保留 '+count+' 个候选');
    return {css:'plain',controls:heading('tuning','微内核筛选'),html:`<section class="data-panel tuning" data-story="${story}" data-duration="${Math.max(6900,rows.length*1520)}">
      <div class="table-heading"><h3>${title}</h3>${extra}</div>
      <div class="table-scroll"><table><thead><tr>${header.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>
      ${rows.map((row,i)=>`<tr class="${k===3 && row[5]===bestTime?'winner':!row[4]?'eliminated':''}" data-anim="inspect ${a(i)} ${a(i+1)}">${row.slice(0,4).map((v,j)=>`<td>${j===3?tag(v,row[4]?(k===3&&row[5]!==bestTime?'blue':'green'):'orange'):v}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
      <div class="data-caption">${k!==3?`<strong>保留 ${count} / ${rows.length} 个候选</strong>`:`<strong>示例中的最短可行时间　${bestTime} μs</strong>`}<p>${description}</p></div>
      ${Motion.controls()}
      <div class="data-source">${icon('info',15)}教学样本 · 所有分数与时间均为示例</div>
    </section>`};
  }
  function results(s){
    const d=Gemm.results[s.gpu],k=s.step;
    if(k===0)return Charts.lesson('f9',s);
    if(k===2)return Charts.lesson('t3',s);
    if(k===4)return Charts.lesson('f10',s);
    let content='',note='',title='';
    function barChart(labels,values,max,colors){
      return `<div class="bars">${values.map((val,i)=>`<div class="bar-line">
        <span>${labels[i]}</span>
        <div class="track"><div style="--size:${val/max*100}%;--paint:var(--${colors?.[i]||'blue'})"></div>
          <i style="left:${100/max}%"></i>
        </div><b>${val.toFixed(2)}×</b>
      </div>`).join('')}<div class="axis-key"><i></i>基准 1.00×</div></div>`;
    }
    if(k===1){
      title='HyTiS 相对各基线的平均加速比';
      content=barChart(['cuBLAS','Inductor-Triton','Split-K','Stream-K'],d.vs,2.1);
      note='每一行使用不同的基线。柱子越长，HyTiS 相对该基线的平均加速越大。';
    }else{
      title='相对 cuBLAS 的用例分布';
      content=legend([['orange','较慢'],['muted','接近'],['blue','较快']])+`<div class="stack-chart">${d.speed.map((arr,i)=>`<div>
        <div class="row-txt"><span>${['HyTiS (L1)','HyTiS (STL)','HyTiS'][i]}</span><b>${arr.join('% / ')}%</b></div>
        <div class="segments">${arr.map((val,j)=>`<span style="width:${val}%;" title="${['较慢','接近','较快'][j]} ${val}%"></span>`).join('')}</div>
      </div>`).join('')}</div>`;
      note='以 0.98× 和 1.02× 为分界。百分比从左到右依次为较慢、接近和较快的用例占比。';
    }
    return {css:'plain',controls:seg([['H100','H100','chip'],['A100','A100','chip']],s.gpu,'gpu','论文测试设备'),
      html:`<section class="data-panel stats"><h3>${title}</h3>${content}
        <div class="data-caption"><p>${note}</p>${k===3?`<button class="text-btn long-k" data-action="lab-case" data-value="longK">${icon('flask',15)}试算 512 × 512 × 8192 的分块</button>`:''}</div>
        <button class="data-source" data-action="figure" data-value="${k<2?'f9':'t3'}">${icon('paper',15)}论文实测 · ${k<2?'§ 5.2，图 9':'§ 5.3，表 3'}</button>
      </section>`};
  }
  const render=s=>[architecture,gemm,waveScene,strategies,hytis,cache,tuning,results][s.chapter](s);
  return {render, updateWaveChart};
})();
