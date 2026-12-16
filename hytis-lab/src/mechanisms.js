// Interactive reconstructions of the scheduling diagrams in the supplied paper.
// Task numbers match the figure panels. The vertical axis shows order, not measured time.
const Mechanisms = (()=>{
  'use strict';
  const {seg,icon}=UI;
  const many=(n,f)=>Gemm.range(n).map(f).join('');
  const col=c=>c==='none'?'none':'var(--'+c+')';
  const t=(x,y,str,size=18,c='text',wt=580,a='middle')=>`<text x="${x}" y="${y}" fill="${col(c)}" font-size="${size}" font-weight="${wt}" text-anchor="${a}">${str}</text>`;
  const r=(x,y,w,h,c='soft',stroke='line',radius=6,opts='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${col(c)}" stroke="${col(stroke)}" stroke-width="1.6" ${opts}/>`;
  const path=(d,c='line',w=1.6,extra='')=>`<path d="${d}" stroke="${col(c)}" stroke-width="${w}" fill="none" ${extra}/>`;
  const dash='stroke-dasharray="6 5"';
  const button=(name,v,label,child,active=false,cls='')=>`<g class="svg-btn ${cls}" role="button" tabindex="0" data-action="${name}" data-value="${v}" aria-pressed="${active}" aria-label="${label}"><title>${label}</title>${child}</g>`;
  const box=(x,y,w,h,txt,c='blue',on=false,sz=18,extra='')=>{
    const blank=c==='muted';
    return r(x,y,w,h,on?c:blank?'soft':c+'-bg',on?c:blank?'line':c==='red'?'red':c+'-line',Math.min(h/5,7),extra)+
      t(x+w/2,y+h/2+sz*.34,txt,sz,on?'paper':c,on?700:590);
  };
  const heading=(ic,name)=>`<span class="view-title">${icon(ic,18)}${name}</span>`;
  const hint=(msg)=>`<div class="scene-hint">${icon('cursor',15)}${msg}</div>`;
  const stage=(tools,v,label,footer='',h=470)=>({
    css:'diagram mechanism',controls:tools,zoom:true,footer,
    html:`<svg class="art mech" viewBox="0 0 720 ${h}" role="group" aria-label="${label}">${v}</svg>`
  });
  const goLab=`<button class="text-btn stage-cta" data-action="lab-start">${icon('flask',16)}去实验室调整参数</button>`;
  const animated=(scene,story,duration=6400,keepFooter=false)=>{
    scene.html=scene.html.replace('<svg ',`<svg data-story="${story}" data-duration="${duration}" `);
    scene.footer=Motion.controls()+(keepFooter?scene.footer:'');
    return scene;
  };
  const play=(shape,what,a,b,more='')=>`<g data-anim="${what} ${a} ${b}${more}">${shape}</g>`;
  const glow=(x,y,w,h,c,start,end)=>play(r(x,y,w,h,'none',c,6,'style="stroke-width:3.6"'),'flash',start,end);
  const names=['统一大块','统一小块','MikPoly','Split-K','Stream-K','HyTiS'];
  const assignments=[
    [[0,4],[1,5],[2,-1],[3,-1]],
    [[0,4,8],[1,5,9],[2,6,10],[3,7,11]],
    [[0,4],[1,5],[2,6,8,10],[3,7,9,11]],
    [[0,4],[1,5],[2,6],[3,7]],
    [[0,1],[2,3],[4,5],[6,7]],
    [[0,4],[1,5],[2,6],[3,7]]
  ];
  // x, y, width, height in units of one big output tile. A diagonal denotes
  // two contributions to the SAME output area, split along K.
  function geometry(m){
    const result=[];
    const put=(x,y,w=1,h=1,side=0)=>result.push({id:result.length,x,y,w,h,side});
    for(let i=0;i<(m===1?12:6);i++){
      const x=i%3,y=Math.floor(i/3);
      if(m===1) put(x,y/2,1,.5);
      else if(m===2) put(x,y,1,y?.5:1);
      else if(m===3&&i>3 || m===4&&x===1) {put(x,y,1,1,1);put(x,y,1,1,2);}
      else if(m===5&&i>3) put(x,1,1,.5);
      else put(x,y);
    }
    if(m===2)for(let i=0;i<6;i++) put(i/2,1.5,.5,.5);
    if(m===5){put(1,1.5,1,.5);put(2,1.5,1,.5);}
    return result;
  }
  function ink(m,id){
    if(id<0)return 'muted';
    if(m===1)return ['blue','green','violet'][Math.floor(id/4)];
    if(m===2)return id<6?'blue':'green';
    if(m===4)return [1,2,5,6].includes(id)?'orange':'blue';
    return id<4?'blue':m===5?'green':'orange';
  }
  function drawMap(m,selected,left,top,w=100,h=69,active=true){
    return geometry(m).map(({id,x,y,w:W,h:H,side})=>{
      const a=left+x*w+1,b=top+y*h+1,d=w*W-3,e=h*H-3,c=ink(m,id),on=id===selected;
      const shape=side?`<polygon points="${side===1?`${a},${b} ${a+d},${b} ${a},${b+e}`:`${a+d},${b} ${a+d},${b+e} ${a},${b+e}`}" fill="${col(on?c:c+'-bg')}" stroke="${col(c+'-line')}" stroke-width="1.6"/>`+
        t(a+(side===1?.28:.72)*d,b+(side===1?.3:.73)*e+6,'T'+id,17,on?'paper':c):
        box(a,b,d,e,'T'+id,c,on,Math.min(e*.68,d<60?17:21));
      return active?button('task',id,'输出图中的任务 '+id,shape,on):shape;
    }).join('');
  }
  function schedule(s,m){
    const columns=assignments[m], desc=geometry(m), k=s.step;
    const phase=s.phase??(s.chapter===2?k:s.chapter===4&&k===1?1:0);
    const selected=desc[s.task]?s.task:-1;
    const sm=columns.findIndex(col=>selected>=0&&col.includes(selected));
    const outcome=[
      '第二波只用 2 / 4 个 SM','12 个任务排成 3 个满波','第二种模式交给右侧两个 SM',
      '对角线标记 K 分段，需同步','跨 SM 的部分和需合并','只细分尾部，四个 SM 全忙'
    ][m];
    let v=t(197,28,'输出矩阵 C',18,'muted')+drawMap(m,selected,46,42);
    let overlay='';
    if(m===5||m===3){
      for(let index=0;index<2;index++){
        const a=147+index*100,b=112;
        overlay+=play(box(a,b,97,66,'T'+(index+4),'orange',false,20),'cover',.39,.48);
        const d=m===5?`M${a} 145h97`:`M${a} 178l97 -66`;
        overlay+=path(d,m===5?'green':'orange',3.6,'pathLength="1" stroke-dasharray="1" data-anim="cut .35 .49"');
      }
    }
    const inspect=id=>{
      const task=desc[id],owner=columns.findIndex(col=>col.includes(id));
      const explain=task.side?'同一输出区 · K 的'+(task.side===1?'前半段':'后半段'):
        m===2?'模式 '+(id<6?'0 · 上部区域':'1 · 底部横带'):
        m===5&&id>=4?'LO · 独立写回半块输出':task.h<1?'半块输出 · 遍历完整 K':'整块输出 · 遍历完整 K';
      return t(399,51,`T${id}   →   SM ${owner}`,23,ink(m,id),690,'start')+
        t(399,87,explain,17,'text',565,'start');
    };
    const sequence=[[[0,0],[.51,4]],[[0,0],[.31,4],[.59,8]],[[0,0],[.4,6],[.55,8],[.7,10]],
      [[0,0],[.5,4]],[[0,2],[.45,1]],[[0,0],[.5,4]]][m];
    const follow=selected>=0?inspect(selected):sequence.map(([from,id],i)=>play(inspect(id),'interval',from,sequence[i+1]?.[0]||1)).join('');
    v+=r(376,14,318,170,'card','line',12)+follow+path('M398 108H672')+
      t(399,140,outcome,17,'text',550,'start')+t(399,167,'点选矩阵或 SM 中的任务',15,'muted',500,'start');
    const base=405, full=[85,58,86,87,87,99][m], top=base-[170,174,172,162.5,162.5,152][m];
    v+=path('M47 407V355 M47 298V218l-6 9m6 -9 6 9','quiet',1.8)+t(45,320,'时',16,'muted')+t(45,341,'间',16,'muted');
    // Never animate detached ticks, labels or duplicate "flying" tiles.
    // Each slot, including an idle slot, is one group with one entrance.
    columns.forEach((ids,i)=>{
      const x=89+i*153, w=139;
      v+=r(x-4,top-6,w+8,base-top+13,'card','hair',8);
      let y=base;
      ids.forEach((id,j)=>{
        const idle=id<0, part=desc[id], on=!idle&&selected===id, c=ink(m,id);
        const short=!!part?.side, sync=short?m===3?'sync':'fixup':'';
        const tall=(m===2&&id>=6)?full/3:(short||m===5&&j===1)?full/2:full;
        const marked=phase===0 || (phase===1?j===0:j>=1);
        y-=tall;
        const tickCount=short?1:3;
        let group=box(x,y+2,w,tall-4,idle?'空闲':'T'+id,c,on,Math.min(tall*.56,21),idle?dash:'');
        const timings=m===1?[[.035,.27],[.31,.55],[.59,.83]]:
          m===2?[[.035,.345],[.4,.54],[.55,.69],[.7,.84]]:
          m===4?(i%2?[[.035,.255],[.4,.8]]:[[.035,.43],[.47,.7]]):[[.035,.34],[.51,.8]];
        let [a,b]=timings[j];
        if(m===2&&i<2&&j===1)b=.84;
        if(!idle){
          const progress=on?'paper':c;
          group+=r(x+4,y+tall-9,w-8,4,progress,'none',2,`data-anim="grow ${a} ${b} ${w-8}" opacity=".76"`);
          overlay+=glow(47+part.x*100,43+part.y*69,part.w*100-3,part.h*69-3,c,a,b);
          group+=glow(x,y+2,w,tall-4,c,a,b);
        }
        if(!idle && tall>36) group+=many(tickCount,q=>path(`M${x+(q+1)*w/(tickCount+1)} ${y+3}v6`,on?'paper':c,1.8));
        if(sync) {
          y-=32;
          group+=play(box(x,y+2,w,28,sync,'red',false,16),'uncover',b,b+.08);
        }
        const label=`SM ${i}${idle?' 空闲':' 执行任务 '+id}`;
        const content=idle?`<g role="img" aria-label="${label}">${group}</g>`:button('task',id,label,group,on);
        const centerY=y+(tall+(sync?32:0))/2;
        v+=`<g class="slot${marked?'':' subdued'}${idle?' idle':''}" data-slot="${i}-${j}" data-anim="enter ${a} ${b} ${x+w/2} ${centerY}">${content}</g>`;
      });
      v+=t(x+w/2,442,'SM '+i,18,sm===i?'blue':'muted',sm===i?720:580);
    });
    const tools=seg([[0,'全程'],[1,'首批'],[2,'后续']],phase,'phase','执行顺序');
    const stories=[
      '0~第一波 · T0–T3 同时计算|.38~等待下一波分配|.51~第二波 · 只有两个 SM 工作|.84~两个空槽 · 尾波填充率 50%',
      '0~第一波 · T0–T3|.31~第二波 · T4–T7|.59~第三波 · T8–T11|.86~三波满载 · 每个任务更小',
      '0~先算模式 0 的四个大块|.4~两种模式分占不同的 SM|.84~右侧两个 SM 各多算三块',
      '0~第一波 · 每块独立计算|.35~沿 K 拆开两个尾块|.51~第二波 · 各算一半 K|.80~同步并合并部分和',
      '0~把 K 段分给 4 个 SM|.25~先合并前一组部分和|.43~计算剩下的工作|.70~合并第二组部分和',
      '0~TO · 先算四个大块|.35~沿输出行切开两个尾块|.51~LO · 四个小块并行计算|.83~各自写回，无需合并'
    ];
    v+=`<g pointer-events="none" aria-hidden="true">${overlay}</g>`;
    return animated(stage(tools,v,names[m]+'的任务分配与四个 SM 的执行顺序','',454),stories[m]);
  }
  function compare(s){
    let v='';
    [0,5].forEach((m,j)=>{
      const x=34+342*j, c=m?'green':'orange';
      v+=t(x+154,36,m?'HyTiS · 只细分尾部':'统一大块',20,c)+drawMap(m,-1,x+4,56,100,67,false)+
        t(x+154,234,m?'4 个 64 × 128':'2 个 128 × 128',18,'text');
      v+=many(4,i=>{
        const left=x+77*i;
        return t(left+36,285,'SM '+i,16,'muted')+play(box(left+1,301,69,56,m||i<2?'T'+(i+4):'空闲',m||i<2?c:'muted',false,17,!m&&i>=2?dash:''),'enter',.43,.72,' '+(left+36)+' 329');
      });
      if(m)v+=`<g pointer-events="none">${play(many(2,i=>box(x+105+i*100,124,97,64,'T'+(4+i),'orange')),'cover',.26,.38)}
        ${path(`M${x+105} 156h197`,'green',3,'pathLength="1" stroke-dasharray="1" data-anim="cut .24 .4"')}</g>`;
      v+=play(t(x+154,413,m?'4 / 4   ·   100%':'2 / 4   ·   50%',24,c,710),'uncover',.7,.8);
      v+=r(x+9,432,289,7,'soft','none',3)+r(x+9,432,289,7,c,'none',3,`data-anim="grow .43 .7 ${j?289:144.5}"`);
    });
    return animated(stage(heading('layers','尾波填充率'),v+path('M360 22V422','line',1.6,dash),'统一调度与 HyTiS 在相同尾部区域的分块和填充率',goLab,455),'0~两边待算的区域相同|.24~只在右边按行细分|.43~分配给有空的 SM|.7~尾波槽位从一半变成全满',5900,true);
  }
  // Figure 7 specifies the geometry and capacity, but gives no numerical
  // dimensions. This scaled example is chosen to reproduce all four counts.
  function scenario(i){
    const [bm,bn]=i<2?[128,128]:[64,256];
    const lo=i%2?'64x128':'64x64';
    const params={...Gemm.defaults,bm,bn,m:320,n:256,sm:4,lo,layout:'col'};
    const plan=Gemm.makePlan(params), candidate=plan.candidates.find(u=>u.key===lo);
    const first=plan.tail[0];
    return {params,plan,candidate,first,rows:(params.m-first.y)/candidate.bm,cols:(params.n-first.x)/candidate.bn};
  }
  function search(s){
    const index=s.case7||0, {params:p,plan,candidate:u,first,rows,cols}=scenario(index);
    const co=u.valid?'green':'red',x=55,y=66,unit=.78,w=256*unit,h=320*unit;
    const left=x+first.x*unit,top=y+first.y*unit, tw=(256-first.x)*unit,th=(320-first.y)*unit;
    let v=t(155,29,'第一级 · TO',20,'blue')+t(536,29,'第二级 · LO',20,'green');
    v+=r(x,y,w,h,'card','line',2);
    for(let i=0;i<4;i++){
      const b=plan.at(i);
      v+=play(box(x+b.x*unit+1,y+b.y*unit+1,b.w*unit-2,b.h*unit-2,'W1 · '+i,'blue',false,17),'uncover',i*.067,.105+i*.067);
    }
    v+=play(r(left+1,top+1,tw-2,th-2,'orange-bg','orange',3,dash)+t(left+tw/2,top+th/2+6,'余区',17,'orange'),'uncover',.27,.36);
    const rw=Math.min(250,222*tw/th),rh=rw*th/tw,rx=535-rw/2,ry=189-rh/2;
    v+=path(`M${x+w+3} ${top}L${rx-5} ${ry} M${x+w+3} ${y+h}L${rx-5} ${ry+rh}`,'orange',1.5,dash);
    const mid=(x+w+rx)/2;
    v+=t(mid,(top+y+h+ry*2+rh)/4+6,'→',28,'orange');
    v+=many(u.count,i=>{
      const width=rw/cols,height=rh/rows;
      return play(box(rx+Math.floor(i/rows)*width+1,ry+(i%rows)*height+1,width-2,height-2,'W2 · '+i,i<4?'green':'red',false,width<70?15:17,i>=4?dash:''),'uncover',.4+i*.32/u.count,.49+i*.32/u.count);
    });
    v+=t(155,347,`${p.bm} × ${p.bn} · 按列调度`,17,'blue')+t(535,347,`${u.bm} × ${u.bn} · ${u.count} 个任务`,17,co);
    v+=r(33,372,654,74,co+'-bg',u.valid?'green-line':'red',11)+
      t(54,402,`C${index+1}　余区 ${320-first.y} × ${256-first.x}`,18,'text',620,'start')+
      t(54,428,`${rows} 行 × ${cols} 列 = ${u.count} 个小块`,17,'muted',550,'start')+
      play(t(658,416,u.valid?`${u.count} ≤ 4　保留计时`:'6 > 4　超出一波',21,co,700,'end'),'uncover',.76,.82);
    const buttons=seg(Gemm.range(4).map(n=>[n,'C'+(n+1)]),index,'case7','微内核组合');
    const foot=`<div class="trace-foot"><span>示例 C 为 320 × 256 · 4 个 SM</span><button class="text-btn" data-action="try-case">${icon('flask',15)}${u.valid?'试算这组':'看可行候选'}</button></div>`;
    return animated(stage(buttons,v,'图 7 的两级分块搜索空间，候选 C'+(index+1),foot,455),'0~按列选前 4 个大块|.27~找出还没算的区域|.4~逐列排入小块|.76~'+(u.valid?'只需一波，留给后续计时':'要多一波，淘汰 C1'),6200,true);
  }
  function kernelRun(s){
    const pid=s.pid||0;
    // Persistent blocks advance by nSM for every complete wave. Use a 10-tile
    // example with 2 full waves and 2 residual tiles, partitioned into 4 or 2 jobs.
    const keep=!!s.keep, plan=Gemm.makePlan({...Gemm.defaults,m:256,n:640,lo:keep?'base':'64x128'});
    const n=keep?2:4;
    let v=t(358,32,'256 × 640 输出  ·  4 个驻留线程块  ·  K = 1024',18,'muted');
    v+=many(4,i=>button('pid',i,'跟踪线程块 '+i,box(133+i*136,57,124,41,'pid '+i,'blue',i===pid,18),i===pid));
    for(let j=0;j<3;j++){
      v+=t(73,151+j*88,j<2?'TO '+(j+1):keep?'尾波':'LO',18,j<2?'blue':'green');
      v+=many(4,i=>{
        const work=plan.tilesFor(j,!keep)[i];
        const label=work?(j<2?'T'+work.id:keep?'T'+work.id:'T'+work.id+'ab'[work.part]):'退出';
        return path(`M${195+i*136} ${101+j*88}v15`,i===pid?'blue':'line',2)+play(button('pid',i,'线程块 '+i+'，'+label,box(133+i*136,118+j*88,124,52,label,work?(j<2?'blue':'green'):'muted',i===pid&&!!work,18,!work?dash:''),i===pid),'enter',.04+.285*j,.29+.285*j,' '+(195+i*136)+' '+(144+j*88))+
          (i===pid?play(`<circle cx="${195+i*136}" cy="${101+j*88}" r="4.5" fill="var(--blue)"/>`,'advance',.285*j,.04+.285*j,' 0 15')+glow(132+i*136,117+j*88,126,54,j===2?'green':'blue',.04+.285*j,.285*(j+1)):'');
      });
    }
    const last=plan.tilesFor(2,!keep)[pid];
    v+=r(49,363,622,85,'card','line',11)+t(71,396,`pid ${pid}　→　T${pid}　→　T${pid+4}　→　${pid<n?'处理尾部':'退出'}`,19,'blue',650,'start')+
      t(71,428,last?`尾部写回 C[${last.y}:${last.y+last.h}, ${last.x}:${last.x+last.w}]　·　16 轮 K`:`pid ≥ ${n}，没有分配到尾部任务`,17,'text',570,'start');
    return animated(stage(seg([[0,'混合调度'],[1,'只用 TO']],+keep,'keep','尾波调度方式'),v,'算法 1 的持久化线程块执行过程','',457),'0~起点 · 编号等于 pid|.285~下一波 · 任务编号加 4|.57~判断是否接手尾部|.85~写回独立区域后退出');
  }
  function hybrid(s){
    return [()=>schedule(s,0),()=>schedule(s,0),()=>schedule(s,5),()=>search(s),()=>compare(s),()=>kernelRun(s)][s.step]();
  }
  function mapping(s){
    const id=s.tile??1,iy=Math.floor(id/3),ix=id%3,q=s.round||0;
    const blocks=(name,cols,x,y,w,h,c,focus)=>many(cols*2,j=>{
      const a=Math.floor(j/cols),b=j%cols, on=focus(a,b);
      const g=box(x+b*w,y+a*h,w-3,h-3,name==='C'?'T'+j:name+a+b,c,on,16);
      return name==='C'?button('tile',j,'选择输出块 T'+j,g,on):g;
    });
    let v=t(188,28,'从矩阵中取块',20,'ink')+t(540,28,'按波分给 4 个 SM',20,'ink');
    v+=t(240,68,'B · 取第 '+(ix+1)+' 列块',16,'violet')+
      blocks('B',3,148,81,61,42,'violet',(a,b)=>a===q&&b===ix)+
      t(72,197,'A · 行块 '+(iy+1),16,'blue')+
      blocks('A',2,17,209,56,49,'blue',(a,b)=>a===iy&&b===q)+
      t(239,197,'C · 6 个输出块',16,'green')+
      blocks('C',3,148,209,61,49,'green',(a,b)=>a===iy&&b===ix)+
      path('M335 250H369m-11 -9 11 9-11 9','quiet',2.2);
    v+=r(17,334,314,96,'card','line',10)+t(174,365,'微内核 · 第 '+(q+1)+' 轮 K',17,'muted')+
      t(174,404,`T${id} += A${iy}${q} × B${q}${ix}`,21,'ink',660);
    v+=t(386,66,'尾波 · 2 个任务',15,'orange',600,'start')+
      t(386,139,'满波 · 4 个任务',15,'blue',600,'start');
    for(let i=0;i<4;i++){
      const x=384+80*i,on=id%4===i;
      v+=(i<2?button('tile',4+i,'尾波的 T'+(4+i),box(x,75,75,39,'T'+(4+i),'orange',id===4+i),id===4+i):box(x,75,75,39,'空闲','muted',false,16,dash))+
        button('tile',i,'满波的 T'+i,box(x,148,75,39,'T'+i,'blue',id===i),id===i)+
        r(x,197,75,134,on?'green-bg':'soft',on?'green':'line')+t(x+37.5,222,'SM '+i,16,on?'green':'text',680)+
        ['Tensor','Core','SMEM','REG'].map((item,k)=>t(x+37.5,[249,266,294,318][k],item,15,on?'green':'muted')).join('');
    }
    v+=box(384,342,315,40,'共享 L2 缓存','violet')+box(384,390,315,40,'全局显存 DRAM','muted');
    const tools=seg([[0,'前半段 K'],[1,'后半段 K']],q,'round','归约轮次');
    v+=`<g pointer-events="none">${glow(17+q*56,209+iy*49,53,46,'blue',0,.25)}${glow(148+ix*61,81+q*42,58,39,'violet',0,.25)}
      ${glow(148+ix*61,209+iy*49,58,46,'green',.25,.48)}
      ${glow(384+80*(id%4),id<4?148:75,75,39,'blue',.48,.68)}
      ${glow(384+80*(id%4),197,75,134,'green',.66,.89)}${glow(17,334,314,96,'green',.84,1)}</g>`;
    return animated(stage(tools,v,'图 2 中输出块和微内核的调度路径','',448),`0~从 A 的行块和 B 的列块取数|.25~计算目标块 T${id}|.48~分到第 ${Math.floor(id/4)+1} 波|.66~SM ${id%4} 执行乘加|.84~更新 T${id} 的累加值`,5500);
  }
  function reuse(s){
    const job=s.job??0;
    const sides=j=>[Math.floor(j/2),2+j%2];
    const slices=sides(job),labels=['A₁','A₂','B₁','B₂'];
    const colors=['blue','blue','orange','orange'];
    let v=t(168,34,'一波内的输出块',19)+t(526,34,'4 个 SM 共享 L2',19);
    v+=many(2,i=>box(20,133+i*71,76,67,labels[i],'blue',slices.includes(i),21)+
      box(111+i*91,65,87,58,labels[i+2],'orange',slices.includes(i+2),21));
    v+=many(4,j=>button('job',j,'C'+j+' 的两条输入带',box(111+j%2*91,133+Math.floor(j/2)*71,87,67,'C'+j,'green',j===job,22),j===job));
    v+=t(161,311,`C${job} 读取 ${labels[slices[0]]} 和 ${labels[slices[1]]}`,19,'green')+
      t(161,346,'每条输入带供两个 SM 使用',16,'muted',540)+path('M301 190h42l-9 -8m9 8-9 8','quiet',2);
    v+=r(358,227,345,94,'card','line',10)+r(358,332,345,51,'soft','line',8)+t(531,364,'全局显存 GMEM',17,'muted');
    for(const j of [...Gemm.range(4).filter(n=>n!==job),job]){
      const x=364+j*84,center=x+40, on=j===job;
      for (const q of sides(j)){
        const tx=404+q*84;
        const d=`M${center} 150C${center} 193 ${tx} 191 ${tx} 236l-4 -7m4 7 4 -7`;
        v+=path(d,'quiet',1.5,'opacity=".35"');
        if(on)v+=path(d,colors[q],3,`pathLength="1" stroke-dasharray="1" data-anim="reveal ${q<2?'.09 .34':'.36 .61'}"`);
      }
      v+=button('job',j,'SM '+j+' 对应 C'+j,r(x,70,80,80,on?'green-bg':'soft',on?'green':'line')+
        t(center,96,'SM '+j,16,on?'green':'text')+box(x+6,108,68,34,'C'+j,'green',on),on);
    }
    v+=many(4,j=>box(364+84*j,240,80,39,labels[j],colors[j],slices.includes(j),20))+t(531,305,'共享 L2 缓存',16,'muted');
    v+=r(22,404,680,48,'green-bg','green-line',9)+t(362,435,'V₁ = (2 × 128 + 2 × 128) × 1024 × 2 B = 1 MiB',19,'green',650);
    v+=`<g pointer-events="none">${slices.map((q,i)=>glow(364+84*q,240,80,39,colors[q],.3+.26*i,.84)).join('')}${glow(111+job%2*91,133+Math.floor(job/2)*71,87,67,'green',.7,1)}</g>`;
    return animated(stage(heading('stack','复用路径 · FP16'),v,'图 8 的四个 SM 共享两条 A 和两条 B 输入带','',469),`0~SM ${job} 计算 C${job}|.09~读取 A 的行带|.36~读取 B 的列带|.68~同一条带可供两个 SM 使用`,5200);
  }
  const pipeline=[
    ['TO','筛选吞吐优先内核','按单位时间的输出面积排序。先选满波中吞吐高的大块。'],
    ['LO','筛选延迟优先内核','从小块中选出单波用时短的候选，准备处理尾部。'],
    ['第一级','为满波划分大块','输入目标矩阵的 M、N、K。每个 TO 方案留下不同的余区。'],
    ['第二级','覆盖剩余区域','用 LO 覆盖余区。小块数超过 SM 数时，淘汰这一组合。'],
    ['联合计时','在目标 GPU 上实测','比较保留的组合和单级方案。缓存该形状的最快配置。'],
    ['布局选择','把结果反馈给第一级','比较分组顺序下的输入量，减少同一波重复读取的数据。']
  ];
  function system(s){
    let v=r(18,14,684,129,'blue-soft','blue-line',11)+t(40,43,'离线 · 在目标 GPU 上测试微内核',17,'blue',640,'start')+
      r(18,163,684,180,'soft','line',11)+t(40,193,'在线 · 输入目标矩阵 M × N × K',17,'text',640,'start');
    const loc=[[267,61],[490,61],[39,213],[267,213],[490,213],[39,290]];
    const arrow=d=>path(d,'quiet',2);
    v+=box(39,61,174,62,'资源与指令约束','muted',false,17)+
      arrow('M216 92H261l-8 -6m8 6-8 6 M444 92H484l-8 -6m8 6-8 6')+
      path('M298 123V152H26V245H37l-6 -5m6 5-6 5 M580 123V152H353V211l-5 -7m5 7 5 -7','blue',1.8,dash)+
      arrow('M216 245H261l-8 -6m8 6-8 6 M444 245H484l-8 -6m8 6-8 6')+
      path('M577 276V314H216l7 -5m-7 5 7 5 M126 290V276l-5 7m5 -7 5 7','orange',2);
    v+=loc.map(([x,y],i)=>{
      const c=i<2?'blue':i===5?'orange':'green', on=s.node===i;
      const shape=active=>box(x,y,174,i===5?43:62,(i+1)+'   '+pipeline[i][0],c,active,19);
      return button('node',i,'第 '+(i+1)+' 环节，'+pipeline[i][1],shape(false)+play(shape(true),'interval',i/6,(i+1)/6),on);
    }).join('');
    v+=r(18,361,684,95,'card','line',12)+pipeline.map(([,title,note],i)=>
      play(t(40,396,`0${i+1}　${title}`,21,'ink',660,'start')+
        t(40,432,note,17,'text',540,'start'),'interval',i/6,(i+1)/6)).join('');
    return animated(stage(heading('flow','HyTiS 系统总览'),v,'图 6 从离线筛选到调度、自动调优、布局反馈的六个环节','',467),pipeline.map((p,i)=>i/6+'~'+(i+1)+' · '+p[1]).join('|'),10200);
  }
  // Table 1 uses the authors' classifications. The five rows differ from
  // the six illustrative schedules in Figure 3.
  function methods(){
    const notes=[
      'Inductor 会自动选择调度配置，但表中使用固定布局，没有专门解决波量化。',
      'Split-K 分开计算同一块的部分和，需要同步和累加才能写回。',
      'Stream-K 按迭代量均分工作。跨线程块的输出需要合并部分和。',
      'MikPoly 预先指定分区边界。原表没有给它标注布局类型。',
      'HyTiS 在输出维度上细分尾部，并自动选择满波布局，无需跨块累加。'
    ];
    const timetable=i=>`data-anim="inspect ${i/5} ${(i+1)/5}"`;
    const story=Evidence.t1.map(([name],i)=>i/5+'~'+(i+1)+' / 5　'+name).join('|');
    const flag=v=>`<td class="${v?'has-feature':'no-feature'}">${v?'是':'否'}</td>`;
    const rows=Evidence.t1.map(([name,wq,as,tl,overhead],i)=>
      `<tr ${timetable(i)}><th scope="row"><button data-action="method" data-value="${i}" title="查看 ${name} 的设计">${name}</button></th>
      ${flag(wq)}${flag(as)}<td>${tl==='Fixed'?'固定':tl==='Adaptive'?'自适应':'—'}</td>
      <td>${overhead==='None'?'无':'累加与同步'}</td></tr>`).join('');
    const body=`<div class="method-table" data-story="${story}" data-duration="17500">
      <div class="scroll-table"><table aria-label="论文表 1 的五种方法">
      <thead><tr><th>方法</th><th scope="col">缓解波量化<small>WQ</small></th><th scope="col">自动调度<small>AS</small></th>
        <th scope="col">块布局<small>TL</small></th><th scope="col">额外开销</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="method-explain">${notes.map((note,i)=>`<p ${timetable(i)}>${note}</p>`).join('')}</div></div>`;
    return {html:body,controls:heading('list','点选方法名，停在这一行'),footer:Motion.controls()};
  }
  const samplePairs=Evidence.t2.grid.flatMap(n=>Evidence.t2.grid.map(k=>[n,k]));
  const commonCount=Evidence.t2.common.length*Evidence.t2.pairs.length;
  const perLayout=commonCount+samplePairs.length*Evidence.t2.grid.length;
  // Sequence numbers match table2-workloads.csv, including repeated shapes.
  function workloadAt(id){
    let i=Number(id)-1;
    if(!Number.isInteger(i)||i<0||i>=2*perLayout)i=perLayout+21;
    const nt=+(i<perLayout);i%=perLayout;
    const series=+(i>=commonCount);
    if(series)i-=commonCount;
    const q=series?samplePairs.length:Evidence.t2.common.length;
    return {nt,series,sampleRow:series?Math.floor(i/q):i%q,samplePair:series?i%q:Math.floor(i/q)};
  }
  function workload(s){
    const {pairs,grid,common}=Evidence.t2;
    const sampled=!!s.series;
    const rows=sampled?grid:common,options=sampled?samplePairs:pairs;
    const row=s.sampleRow??(sampled?0:21),pair=s.samplePair??0;
    const m=rows[row],[n,k]=options[pair],offset=s.nt?0:perLayout;
    const caseNo=1+offset+(sampled?commonCount+row*samplePairs.length+pair:pair*common.length+row);
    const otherRow=(sampled?common:grid).indexOf(m);
    const otherPair=(sampled?pairs:samplePairs).findIndex(([a,b])=>n===a&&k===b);
    const other=otherRow<0||otherPair<0?null:1+offset+
      (sampled?otherPair*common.length+otherRow:commonCount+otherRow*samplePairs.length+otherPair);
    return {m,n,k,caseNo,other,rows,options,row,pair};
  }
  function chooseWorkload(s,key,value){
    if(key==='series'){
      const {m,n,k}=workload(s);
      s.series=value;
      const rows=value?Evidence.t2.grid:Evidence.t2.common;
      s.sampleRow=rows.reduce((best,a,i)=>Math.abs(a-m)<Math.abs(rows[best]-m)?i:best,0);
      s.samplePair=Math.max(0,(value?samplePairs:Evidence.t2.pairs).findIndex(([a,b])=>a===n&&b===k));
    }else s[key]=value;
  }
  function sampleControls(s){
    const spec=workload(s),{caseNo,other,rows,options,row,pair}=spec;
    const select=(key,name,items,current)=>`<label>${name}<select data-input="workload" data-key="${key}" aria-label="${name||'用例来源'}">
      ${items.map((value,i)=>`<option value="${i}" ${+current===i?'selected':''}>${value}</option>`).join('')}</select></label>`;
    const controls=`<div class="sample-controls">${select('series','',['常用形状','网格采样'],s.series||0)}
      ${select('sampleRow','M',rows,row)}${select('samplePair','N × K',options.map(pair=>pair.join(' × ')),pair)}</div>`;
    const footer=`<div class="sample-caption"><span>清单第 ${caseNo} 组${other?'　与第 '+other+' 组输入相同':''}</span>
      <button class="text-btn" data-action="sample-lab" title="载入 M、N、K，用 128 × 128 大块模拟分配。输入转置不影响输出块的数量。">${icon('flask',15)}用 114 个 SM 试排</button></div>`;
    return {controls,footer};
  }
  // Layout refers to the input representation. The logical product and
  // the size of C stay unchanged when storing B transposed.
  function workloads(s){
    const {m,n,k}=workload(s);
    const nt=!!s.nt,w=646,a=w*3600/4624,b=w-a;
    let v=t(35,31,'4,624 组测试用例',22,'ink',680,'start')+
      t(684,30,'FP16 输入  ·  FP32 累加',17,'muted',530,'end')+
      r(36,52,w,44,'soft','none',5)+
      r(36,52,a-2,44,'blue','none',5,'data-anim="grow 0 .25 '+(a-2)+'"')+
      r(36+a+2,52,b-2,44,'violet','none',5,'data-anim="grow .25 .36 '+(b-2)+'"')+
      play(t(36+a/2,81,'常用形状   3,600',19,'paper',680),'uncover',.08,.21)+
      play(t(36+a+b/2,81,'采样  1,024',18,'paper',680),'uncover',.28,.38)+
      t(36,129,'常用形状',17,'blue',660,'start')+t(139,129,'M 从 512 到 8128，每隔 64 取值，搭配 15 组 N、K。',17,'text',530,'start')+
      t(36,162,'网格采样',17,'violet',660,'start')+t(139,162,'M、N、K 各取 8 个值，从 1024 开始，每次加 1024。',17,'text',530,'start')+
      path('M36 185H682')+t(36,218,'按脚本枚举输入 · 示意',18,'ink',650,'start')+t(683,218,`M = ${m}　 N = ${n}　 K = ${k}`,17,'muted',530,'end');
    // Use a common scale, so changing any dimension updates the corresponding
    // two sides. The light internal lines are guides, not the GEMM tile size.
    const scale=104/Math.max(m,n,k);
    const grid=(x,rows,cols,c,caption,start,end)=>{
      const width=cols*scale,height=rows*scale,y=315;
      const left=x-width/2,top=y-height/2;
      const countW=Math.max(1,Math.round(width/17)),countH=Math.max(1,Math.round(height/17));
      const dx=width/countW,dy=height/countH;
      return t(x,251,caption,18,c,620)+
        many(countW*countH,j=>r(left+(j%countW)*dx+.8,top+Math.floor(j/countW)*dy+.8,dx-1.6,dy-1.6,c+'-bg',c+'-line',1.6))+
        t(x,390,rows+' × '+cols,18,c,630)+
        glow(left-1,top-1,width+2,height+2,c,start,end);
    };
    v+=grid(132,m,k,'blue','A  ·  M × K',.41,.65)+
      grid(359,nt?n:k,nt?k:n,'violet',nt?'B  ·  N × K':'B  ·  K × N',.45,.71)+
      grid(583,m,n,'green','C  ·  M × N',.7,1)+
      t(245,322,'×',26,'quiet')+t(470,322,'=',26,'quiet')+
      play(t(359+scale*k/2+13,315-scale*n/2+3,nt?'T':'',17,'violet',700),'uncover',.4,.49)+
      t(360,435,nt?'NT　计算时转置 B，输出仍为 M × N。':'NN　A 和 B 都按原方向参与乘法。',18,'text',580);
    return animated(stage(seg([[0,'NN'],[1,'NT']],+nt,'nt','矩阵输入布局'),v,'表 2 的测试用例分布和 NN、NT 输入布局示例','',458),
      '0~3,600 组常用形状|.25~再加入 1,024 组采样用例|.40~观察 B 的存储方向|.70~输出的行数和列数不变',6600);
  }
  const draw={t,r,box,path,play,glow,many,dash};
  return {mapping,schedule,hybrid,scenario,reuse,system,workloads,geometry,assignments,names,draw,
    methods,workloadAt,workload,chooseWorkload,sampleControls};
})();
