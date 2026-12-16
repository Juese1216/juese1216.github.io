// All chart positions are derived from the cited records in evidence.js.
// Chart coordinates read from a printed figure always carry an estimate label.
const Charts=(()=>{
  'use strict';
  const E=Evidence,{seg,icon,btn,num}=UI;
  const ids=['f1','f5','f9','f10','f11','t3'];
  const labels={f1:'M 增大时，耗时怎样变化？',f5:'布局如何影响读取量和耗时？',f9:'六种方法相对 cuBLAS 的加速比',f10:'固定 N 和 K，逐步增加 M',f11:'找到最优方案需要多宽的门槛？',t3:'三种版本相对 cuBLAS 的表现'};
  const defaults={f1:13,f5:0,f9:5,f10:21,f11:0};
  const at=(id,s)=>s.plot?.[id]??defaults[id];
  const layouts=['行优先','列优先','Group-M','Group-N'];
  const versions=['HyTiS (L1)','HyTiS (STL)','HyTiS'];
  const allGPU=[['H100','H100','chip'],['A100','A100','chip']];
  const metrics=['加速比','SM 均衡','显存读取'];
  const text=(x,y,label,c='muted',size=16,anchor='middle',bold=false)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="var(--${c})" font-size="${size}" font-weight="${bold?680:500}">${label}</text>`;
  const line=(d,c='line',w=1,dash='',extra='')=>`<path d="${d}" stroke="var(--${c})" stroke-width="${w}" fill="none" ${dash?'stroke-dasharray="'+dash+'"':''} ${extra}/>`;
  const rect=(x,y,w,h,c,alpha=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--${c})" opacity="${alpha}" rx="3"/>`;
  const dot=(x,y,c,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="var(--${c})" stroke="var(--card)" stroke-width="1.5"/>`;
  const graph=(id,v,h=318)=>`<svg class="plot-svg" viewBox="0 0 748 ${h}" role="group" aria-label="${labels[id]}">${v}</svg>`;
  const key=(arr)=>`<div class="plot-legend">${arr.map(([c,label])=>`<span><i style="--tone:var(--${c})"></i>${label}</span>`).join('')}</div>`;
  const grid=(values,fy,left,right,fmt=String)=>values.map(v=>line(`M${left} ${fy(v)}H${right}`,'line',1.1)+text(left-12,fy(v)+5,fmt(v),'muted',16,'end')).join('');
  const zone=(id,i,x,width,top,bottom,hint,active=false)=>`<rect x="${x}" y="${top}" width="${width}" height="${bottom-top}" class="plot-hit" data-action="plot" data-value="${id},${i}" role="button" tabindex="${id==='f9'?0:-1}" aria-pressed="${active}" aria-label="${hint}"><title>${hint}</title></rect>`;
  const reading=(items)=>`<div class="readings">${items.map(([c,title,n])=>`<div><span>${title}</span><strong class="${c}">${n}</strong></div>`).join('')}</div>`;
  const info=(txt)=>`<p class="chart-note">${txt}</p>`;
  const nums=(x,n=2)=>Number(x).toFixed(n);
  const round=n=>+n.toFixed(2);
  const gpu=s=>seg(allGPU,s.gpu,'gpu','测试设备');
  const pickers=(id,s)=>{
    switch(id){
      case 'f9':case 't3':return gpu(s);
      case 'f10':return seg([[0,'1024 × 4096'],[1,'2048 × 8192']],s.panel10??0,'panel10','N × K');
      case 'f11':return seg([[0,'ℓ₁ · 吞吐'],[1,'ℓ₂ · 延迟']],at(id,s),'scatter','阈值');
      default:return `<span class="view-title">${icon('chart',17)}${id==='f1'?'H100 · N = 1024，K = 4096':'23 组布局实测'}</span>`;
    }
  };
  function slider(id,s,count,label){
    const i=at(id,s);
    return `<div class="plot-seek">${btn('plot-back','left','上一个数据点',`data-value="${id}" ${i?'':'disabled'}`)}
      <input type="range" min="0" max="${count-1}" value="${i}" data-id="${id}" data-input="plot" aria-label="${label}" style="--pct:${i*100/(count-1)}%">
      ${btn('plot-next','right','下一个数据点',`data-value="${id}" ${i===count-1?'disabled':''}`)}<output>${i+1} / ${count}</output></div>`;
  }
  const lineLabels=['cuBLAS','Inductor-Triton','HyTiS'],colors=['blue','violet','green'];
  function timing(id,s){
    const a=id==='f1',panel=s.panel10??0;
    const {curves,spans}=a?{curves:E.f1,spans:[]}:E.f10[panel],i=at(id,s),row=curves[i];
    const [m,...values]=row;
    const first=curves[0][0],last=curves.at(-1)[0], yMax=a?150:panel?900:240;
    const x0=58,x1=716,dx=(x1-x0)/(curves.length-1);
    const x=v=>x0+(v-first)*(x1-x0)/(last-first),y=v=>259-v*220/yMax;
    let v=text(11,20,'耗时 / μs　↓ 越低越快','muted',16,'start')+text(721,20,'M = '+num(m),'blue',18,'end',true);
    const shaded=spans.some(([lo,hi])=>m>=lo&&m<=hi);
    v+=spans.map(([l,r])=>rect(x(l),38,x(Math.min(r,last))-x(l),221,'orange',.12)).join('');
    v+=grid(Gemm.range(7).map(j=>yMax*j/6),y,x0,x1);
    v+=(a?[1024,1600,2176,2752,3328,3904,4480]:[512,1536,2560,3584,4608,5632,6656,8000]).map(z=>text(x(z),283,z)).join('')+text(389,308,'矩阵行数 M','muted',16);
    values.forEach((_,j)=>{
      v+=line(curves.map((data,h)=>(h?'L':'M')+round(x(data[0]))+' '+round(y(data[j+1]*1000))).join(''),colors[j],j===2?3.5:2.65,j===1?'6 3':'','class="trace-line" pathLength="1000" stroke-linejoin="round"');
    });
    v+=line(`M${x(m)} 36V259`,'quiet',1.6,'5 4')+values.map((z,j)=>dot(x(m),y(z*1000),colors[j],5.6)).join('');
    v+=curves.map(([z],j)=>zone(id,j,x(z)-dx/2,dx,34,263,'M = '+z,i===j)).join('');
    const legend=values.map((_,j)=>[colors[j],lineLabels[j]]);
    if(!a)legend.push(['orange','波量化明显区']);
    const cards=values.map((z,j)=>[colors[j],lineLabels[j],nums(z*1000,1)+' μs']);
    if(a&&i)cards.push(['orange','cuBLAS 环比',(row[1]>curves[i-1][1]?'+':'')+nums((row[1]/curves[i-1][1]-1)*100,1)+'%']);
    let note=a?(i?`与 M = ${curves[i-1][0]} 比较，cuBLAS 耗时从约 ${nums(curves[i-1][1]*1000,1)} μs 变到 ${nums(values[0]*1000,1)} μs。`:'最左端是第一个测量点。'):'';
    if(!a){
      const means=E.f10text[panel][shaded?0:1];
      note=`此点对 cuBLAS 约 ${nums(values[0]/values[2])}×。${shaded?'着色区':'非着色区'}平均对 cuBLAS 为 ${nums(means[0])}×，对 Inductor 为 ${nums(means[1])}×。`;
    }
    return key(legend)+graph(id,v)+reading(cards)+info(note);
  }
  function violin(s){
    const data=E.f9[s.gpu],i=at('f9',s),chosen=data[i];
    const tints=['orange','violet','quiet','blue','violet','green'];
    const x=j=>113+110*j, y=v=>259-v*102, ticks=[0,.5,1,1.5,2];
    let v=text(12,22,'相对 cuBLAS 的加速比　↑ 越高越快','muted',16,'start')+
      text(728,22,'中间短线表示中位数','muted',15,'end')+
      grid(ticks,y,57,718,n=>n.toFixed(1)+'×')+line(`M57 ${y(1)}H718`,'quiet',1.7,'6 5');
    data.forEach(({label,lo,hi,width,med},j)=>{
      const center=x(j),c=tints[j],selected=j===i;
      const half=sign=>width.map((w,k)=>[round(center+sign*w*.044),round(y(lo+(hi-lo)*k/(width.length-1)))].join(','));
      const pts=[...half(1),...half(-1).reverse()].join(' ');
      if(selected)v+=rect(center-50,33,100,233,c,.07);
      v+=`<g class="violin" style="--index:${j}">
        <polygon points="${pts}" stroke="var(--${c})" stroke-width="1.8" fill="var(--${c})" fill-opacity="${selected?.67:.36}"/>
        ${line(`M${center} ${y(hi)}V${y(lo)} M${center-9} ${y(hi)}h18 M${center-9} ${y(lo)}h18`,c,1.7)}
        ${line(`M${center-16} ${y(med)}h32`,'ink',3.2)}</g>`;
      const labelLines=[['Split-K'],['Stream-K'],['Inductor','Triton'],['HyTiS','(L1)'],['HyTiS','(STL)'],['HyTiS']][j];
      v+=labelLines.map((l,k)=>text(center,285+k*19,l,selected?c:'text',16,'middle',selected)).join('')+
        zone('f9',j,center-53.5,107,33,314,'选择 '+label,selected);
    });
    const items=[['text','下端点','≈ '+nums(chosen.lo)+'×'],[tints[i],'中位数','≈ '+nums(chosen.med)+'×'],['text','上端点','≈ '+nums(chosen.hi)+'×']];
    if(i>=3)items.unshift(['blue','表 3 平均',nums(E.t3[s.gpu][i-3][0][0])+'×']);
    return graph('f9',v)+reading(items)+info(`<b>${chosen.label}</b>　点选轮廓换方法。越宽代表该方法在这个区间的用例越密集，1× 虚线表示与基线持平。`);
  }
  function layoutsPlot(s,compact=false){
    const index=at('f5',s), d=E.f5[index];
    const floor=compact?174:252,height=compact?137:209;
    const x=i=>75+i*27,y=z=>floor-Math.log10(z/.16)/Math.log10(3.2/.16)*height,yr=z=>floor-height*z/100;
    let v=grid([.2,.4,.8,1.6,3.2],y,61,683)+text(11,19,'耗时 / ms · 对数轴','muted',16,'start')+
      text(735,19,'DRAM 读取量差异 / %','orange',16,'end');
    v+=[0,25,50,75,100].map(z=>text(696,yr(z)+4,z,'orange',15,'start')).join('');
    v+=E.f5.map((row,i)=>rect(x(i)-10,yr(row.diff),20,floor-yr(row.diff),'orange',i===index?.6:.25)+
      (i%2===0?text(x(i),floor+22,i+1,i===index?'blue':'muted',16):'')).join('');
    v+=(compact?'':text(373,300,'问题编号'))+line(E.f5.map((q,i)=>(i?'L':'M')+x(i)+' '+y(q.ms[q.pick])).join(''),'blue',2.2,'','class="trace-line" pathLength="1000"');
    v+=line(`M${x(index)} 34V${floor+4}`,'ink',1.5,'5 4');
    v+=E.f5.map((row,i)=>row.ms.map((val,j)=>dot(x(i),y(val),j===row.pick?'blue':'quiet',j===row.pick?4.8:3.7)).join('')+
      zone('f5',i,x(i)-13.5,27,35,floor+22,'第 '+(i+1)+' 组，'+row.shape.join(' × '),index===i)).join('');
    const best=d.ms.indexOf(Math.min(...d.ms));
    return key([['blue','最少读取布局的耗时'],['quiet','其他布局'],['orange','读量差异']])+graph('f5',v,compact?206:307)+
      `<div class="experiment-id"><b>第 ${index+1} 组　${d.shape.join(' × ')}</b><span>块 ${d.tile.slice(0,3).join(' × ')}</span></div>`+
      `<div class="scroll-table"><table class="source-table"><thead><tr><th>布局</th><th>耗时 / ms</th><th>读 / GiB</th><th>写 / GiB</th><th>L2 命中</th></tr></thead><tbody>${layouts.map((l,i)=>
        `<tr><th>${l}</th><td class="${i===best?'best':''}">${nums(d.ms[i],6)}</td><td class="${i===d.pick?'best':''}">${nums(d.read[i],5)}</td><td>${nums(d.write[i],5)}</td><td>${nums(d.hit[i])}%</td></tr>`).join('')}</tbody></table></div>`+
      info(`读取量差异 ${nums(d.diff,1)}%。${layouts[d.pick]}读取最少，${best===d.pick?'同时用时最短。':layouts[best]+'用时最短。'}`);
  }
  function scatter(s){
    const i=at('f11',s),data=E.f11[i],limit=i?1.36:1.22;
    const x=v=>63+v/8000*638,y=v=>266-(v-1)/(limit-1)*215;
    let v=text(13,23,'筛选所需的最小 '+(i?'ℓ₂':'ℓ₁'),'muted',16,'start')+text(728,23,'每个点对应图中的一个标记','muted',15,'end');
    v+=grid(i?[1,1.05,1.10,1.15,1.20,1.25,1.30,1.35]:[1,1.05,1.10,1.15,1.20],y,63,701,z=>nums(z));
    v+=[0,1000,2000,3000,4000,5000,6000,7000,8000].map(n=>text(x(n),292,n)).join('')+text(382,318,'虚拟块数量  ·  ⌈M / 64⌉ × ⌈N / 64⌉','text');
    // Keep overlaps: equal coordinates may belong to distinct plotted markers.
    v+=`<g class="cloud" fill="var(--blue)" fill-opacity=".37">${data.map(([u,z],idx)=>`<circle cx="${round(x(u))}" cy="${round(y(z))}" r="3.1" data-action="marker" data-value="${idx}"><title>${u} 块 · 约 ${nums(z,3)}</title></circle>`).join('')}</g>`;
    const profile=i?[[0,8000,1.3]]:[[0,2500,1.2],[2500,5000,1.1],[5000,8000,1.05]];
    v+=profile.map(([a,b,h],j)=>line(`M${x(a)} ${y(h)}H${x(b)}`,'orange',3,'7 4')+
      (j?line(`M${x(a)} ${y(profile[j-1][2])}V${y(h)}`,'orange',2,'5 4'):'')+
      text(x((a+b)/2),y(h)-10,nums(h),'orange',17,'middle',true)).join('');
    const marker=data[s.marker??-1];
    if(marker)v+=dot(x(marker[0]),y(marker[1]),'orange',6);
    return graph('f11',v,335)+reading(i?[['orange','论文采用 ℓ₂','1.30'],['green','论文报告覆盖','96.9%'],['text','超过门槛','3.1%']]:
      [['orange','低于 2,500 块','1.20'],['orange','2,500–5,000 块','1.10'],['orange','超过 5,000 块','1.05']])+
      info(marker?`点选位置为 ${num(marker[0])} 个虚拟块，对应阈值约为 ${nums(marker[1],3)}。`:`图中可读到 ${data.length} 个标记，重叠位置保留。点选标记查看估读值。覆盖率采用论文报告值。`);
  }
  function ablation(s){
    const rows=E.t3[s.gpu],m=s.metric??0;
    const bins=['低于 0.98×','0.98–1.02×','高于 1.02×'];
    let v=seg(metrics.map((z,i)=>[i,z]),m,'metric','表 3 指标')+key([['orange',bins[0]],['quiet',bins[1]],['blue',bins[2]]]);
    v+=`<div class="ablation">${rows.map((data,j)=>{
      const a=data[m];
      return `<div><div class="row-txt"><b>${versions[j]}</b><span>平均 <strong>${nums(a[0])}×</strong></span></div><div class="segments">${a.slice(1).map(([_,p],k)=>`<span title="${bins[k]} 占 ${p}%" style="width:${p}%">${p>=11?p+'%':''}</span>`).join('')}</div></div>`;
    }).join('')}</div>`;
    v+=`<div class="scroll-table"><table class="source-table"><thead><tr><th>各区均值 / 占比</th><th>低区</th><th>中区</th><th>高区</th></tr></thead><tbody>${rows.map((data,j)=>`<tr><th>${versions[j]}</th>${data[m].slice(1).map(([v,p])=>`<td>${nums(v)}× / ${p}%</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return v+info(['相对 cuBLAS 的耗时比。大于 1 表示该版本更快。','用 SM 活跃周期的极差除以均值衡量不均衡。此处报告相对基线的改善倍数。','基线的显存读取量除以该版本的读取量。大于 1 表示读得较少。'][m]);
  }
  const plot=(id,s,compact)=>id==='t3'?ablation(s):id==='f9'?violin(s):id==='f5'?layoutsPlot(s,compact):id==='f11'?scatter(s):timing(id,s);
  const count=(id,s)=>id==='f10'?E.f10[s.panel10||0].curves.length:id==='f1'||id==='f5'?E[id].length:0;
  // A short, presenter-controlled reading path. Each step selects a real
  // observation or metric. It never interpolates measurements between points.
  function route(id,s){
    switch(id){
      case 'f1':return [11,12,13,14,15];
      case 'f5':return [0,4,7,8,9];
      case 'f9':return [0,1,2,3,4,5];
      case 'f10':return [s.panel10?8:0,20,21,22,34];
      case 'f11':return [0,1];
      case 't3':return [0,1,2];
    }
  }
  const playButton=()=>`<button class="read-plot" data-action="plot-play" aria-label="播放读图演示" title="播放读图演示（P）">${icon('play',15)}<span>读图演示</span></button>`;
  let tour=null;
  function endTour(){
    if(!tour)return;
    clearTimeout(tour.timer);
    if(tour.box.isConnected){
      tour.box.classList.remove('plot-touring');
      const control=tour.box.querySelector('.read-plot');
      control.title='播放读图演示（P）';
      control.setAttribute('aria-label','播放读图演示');
      control.innerHTML=icon('play',15)+'<span>读图演示</span>';
    }
    tour=null;
  }
  function toggleTour(s,speed){
    const box=document.querySelector('[data-chart]');
    if(!box)return;
    const id=box.dataset.chart, steps=route(id,s);
    if(!tour||tour.box!==box){
      endTour();tour={box,cursor:0,playing:false,timer:0};
    }
    const state=tour,control=box.querySelector('.read-plot');
    clearTimeout(state.timer);
    state.playing=!state.playing;
    function show(){
      if(tour!==state||!box.isConnected)return;
      const pos=steps[state.cursor];
      if(id==='t3')s.metric=pos;
      else s.plot[id]=pos;
      if(id==='f11')s.marker=-1;
      if(id==='f11'||id==='t3'){
        const name=id==='f11'?'scatter':'metric';
        document.querySelectorAll('[data-action="'+name+'"]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.value===pos)));
      }
      box.classList.add('plot-touring');
      refresh(s);
      const label=state.playing?'暂停读图演示':'继续读图演示';
      control.title=label+'（P）';
      control.setAttribute('aria-label',label);
      control.innerHTML=icon(state.playing?'pause':'play',15)+'<span>'+(state.cursor+1)+' / '+steps.length+'</span>';
      if(state.playing)state.timer=setTimeout(()=>{
        if(tour!==state||!state.playing)return;
        if(++state.cursor===steps.length){endTour();return;}
        show();
      },(id==='f11'||id==='t3'?4700:id==='f5'?3700:2750)/(speed||1));
    }
    show();
  }
  const provenance={f1:'图 1 · 图中估读',f5:'图 5 · 作者原始 CSV',f9:'图 9 · 轮廓估读，均值来自表 3',f10:'图 10 · 逐点估读，均值来自 §5.4',f11:'图 11 · 散点估读，阈值来自 §5.5',t3:'表 3 · 论文表值'};
  function chart(id,s,mode='atlas'){
    const n=count(id,s);
    return `<section class="chart-block ${mode}-chart" data-chart="${id}">
      <div class="chart-tools">${mode==='lesson'?`<h3>${labels[id]}</h3>`:pickers(id,s)}${playButton()}</div>
      <div class="plot-body">${plot(id,s,mode!=='atlas')}</div>
      ${n?slider(id,s,n,id==='f5'?'选择问题编号':'选择 M'):''}
      ${mode==='lesson'?`<button class="data-source" data-action="figure" data-value="${id}">${icon('paper',15)}${provenance[id]} ${icon('right',14)}</button>`:''}
    </section>`;
  }
  const lesson=(id,s)=>({css:'plain chart-scene',controls:pickers(id,s),html:chart(id,s,'lesson')});
  function refresh(s){
    const el=document.querySelector('[data-chart]');
    if(!el)return;
    const id=el.dataset.chart,sel=at(id,s),n=count(id,s);
    el.classList.add('adjusted');
    el.querySelector('.plot-body').innerHTML=plot(id,s,!el.classList.contains('atlas-chart'));
    if(n){
      const slider=el.querySelector('[data-input="plot"]');
      slider.value=sel;
      slider.style.setProperty('--pct',sel/(n-1)*100+'%');
      el.querySelector('output').textContent=(sel+1)+' / '+n;
      el.querySelector('[data-action="plot-back"]').disabled=sel===0;
      el.querySelector('[data-action="plot-next"]').disabled=sel===n-1;
    }
  }
  return {ids,labels,provenance,chart,lesson,count,refresh,at,route,toggleTour,endTour};
})();
