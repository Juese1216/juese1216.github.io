'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const read=(p)=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const source=p=>read(p);
const chartState=()=>({gpu:'H100',metric:0,marker:-1,panel10:0,plot:{f1:13,f5:0,f9:5,f10:21,f11:0}});
const clock={now:()=>0};
const schedule=new Map();
let raf=0;
const ctx=vm.createContext({performance:clock,requestAnimationFrame:fn=>{schedule.set(++raf,fn);return raf;},
  cancelAnimationFrame:i=>schedule.delete(i)});
for(const [,file] of source('index.html').matchAll(/<script defer src="([^"?]+)(?:\?v=\d+)?"><\/script>/g)){
  if(file!=='src/app.js')new vm.Script(source(file),{filename:file}).runInContext(ctx);
}
const {Gemm,Mechanisms,Course,Paper,Charts,Guide,Scenes,Motion,Evidence:E}=vm.runInContext(
  '({Gemm,Mechanisms,Course,Paper,Charts,Guide,Scenes,Motion,Evidence})',ctx);
const eq=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
const clean=html=>{assert.ok(html?.length);assert.doesNotMatch(html,/\b(undefined|NaN|Infinity|null)\b|(?:height|width)="-/);};
// Only derived CSV files have no embedded commas. Preserve the original byte for byte.
const csv=name=>read('data/'+name+'.csv').trim().split(/\r?\n/).slice(1).map(row=>row.split(','));

test('15 个图表与出处一一对应，每个图表有有效的课程和原文入口',()=>{
  assert.equal(Paper.allIds.length,15);
  assert.equal(new Set(Paper.allIds).size,15);
  for(const id of Paper.allIds){
    const {chapter,step,label,page}=Paper.items[id];
    assert.ok(page>=2&&page<=10);
    assert.ok(Course.chapters[chapter].steps[step]);
    const state={...chartState(),figure:id,tab:0,figureDemo:Paper.defaultView(id)};
    const html=Paper.figure(state),raw=Paper.figure({...state,tab:1});
    clean(html);clean(raw);assert.match(html,/论文出处/);assert.ok(html.includes(label));
    assert.ok(raw.includes('PDF 第 '+page+' 页'));
    assert.ok(raw.includes('p. '+(1603+page)));
    assert.ok(raw.includes('https://doi.org/10.1145/3712285.3759771'));
    assert.ok(raw.includes(Paper.authors));
    if(Charts.ids.includes(id)){assert.ok(html.includes('data-chart="'+id+'"'));assert.match(html,/播放读图演示/);}
    else {assert.match(html,/动态演示/);assert.match(html,/data-story="/);assert.match(html,/图内动画进度/);}
    assert.ok(html.includes('href="#/'+Course.chapters[chapter].id+'/'+(step+1)+'"'));
  }
  const paper=Paper.page({});
  clean(paper);assert.doesNotMatch(paper,/<dialog/);
  assert.equal((paper.match(/class="paper-index-item"/g)||[]).length,15);
  assert.equal((paper.match(/ download="/g)||[]).length,12);
});

test('28 个术语均可按名检索，返回原理步骤，显示可重播图解和例子',()=>{
  for(const [i,[key]] of Course.terms.entries()){
    const s={q:key.toLowerCase(),term:i,category:0};
    const html=Guide.dictionary(s);
    assert.ok(Guide.results(s).some(x=>x.i===i));assert.equal(Guide.find(key),i);
    clean(html);assert.match(html,/重播术语示意/);assert.match(html,/放回论文里看/);
    assert.ok(html.includes(Guide.examples[key][1]));
  }
  const empty=Guide.dictionary({q:'<script>unknown</script>',term:0,category:0});
  assert.match(empty,/没有匹配的术语/);assert.doesNotMatch(empty,/<script>/);
});

test('表 2 的动态用例可以独立切换两种输入布局',()=>{
  for(const nt of [0,1]){
    const out=Mechanisms.workloads({nt}).html;
    assert.ok(out.includes(nt?'N × K':'K × N'));assert.ok(out.includes('1856 × 1024'));
  }
});

test('图 3 六种策略覆盖同一工作量，任务不漏不重，空闲和刻度与块同组',()=>{
  for(let k=0;k<6;k++){
    const parts=Mechanisms.geometry(k),jobs=Mechanisms.assignments[k].flat().filter(t=>t>=0);
    eq(jobs.sort((a,b)=>a-b),parts.map(p=>p.id));
    assert.equal(parts.reduce((n,p)=>n+p.w*p.h/(p.side?2:1),0),6);
    for(let j=0;j<4;j++)for(let i=0;i<6;i++){
      const x=i*.5+.2,y=j*.5+.2;
      const cover=parts.filter(p=>p.x<=x&&x<p.x+p.w&&p.y<=y&&y<p.y+p.h);
      assert.equal(cover.reduce((a,p)=>a+(p.side?.5:1),0),1);
    }
    const html=Mechanisms.schedule({step:k,chapter:3},k).html;
    clean(html);
    const slots=html.split('<g class="slot').slice(1);
    assert.equal(slots.length,Mechanisms.assignments[k].flat().length);
    for(const slot of slots){
      const match=slot.match(/data-slot="(\d+)-(\d+)" data-anim="enter ([\d.]+) ([\d.]+) /);
      assert.ok(match);const [,sm,j,a,b]=match;const id=Mechanisms.assignments[k][sm][j];
      if(id<0){
        assert.match(slot,/idle/);assert.match(slot,/空闲/);assert.match(slot,/fill="var\(--soft\)"/);
        assert.equal(+a,.51); assert.equal(+b,.8);
      }else{
        assert.ok(slot.includes('SM '+sm+' 执行任务 '+id));
        assert.ok(slot.includes('data-anim="grow '+a+' '+b+' '));
        if(j==='0'&&!parts[id].side)assert.equal((slot.match(/v6" stroke=/g)||[]).length,3);
      }
    }
  }
  const wave=vm.runInContext('waveLinks([[0,5,"green"],[8,12,"green"],[4,19,"green"],[3,10,"green"]],30,60)',ctx);
  assert.equal((wave.match(/<animateTransform /g)||[]).length,1);
  assert.equal((wave.match(/cy="0"/g)||[]).length,4);assert.equal((wave.match(/attributeName="cx"/g)||[]).length,4);
  assert.doesNotMatch(wave,/animateMotion/);
});

test('图 7 四组候选各自精确覆盖余区，只淘汰 6 块的 C1',()=>{
  for(let i=0;i<4;i++){
    const {params,plan,first,rows,cols,candidate}=Mechanisms.scenario(i);
    assert.equal(params.sm,4);assert.equal(plan.base.full,1);
    assert.equal(rows*cols,[6,3,4,2][i]);assert.equal(candidate.count,rows*cols);assert.equal(candidate.valid,!!i);
    const tail=(params.m-first.y)*(params.n-first.x);
    assert.equal(tail,plan.tail.reduce((a,v)=>a+v.w*v.h,0));
    assert.equal(tail,candidate.count*candidate.bm*candidate.bn);
    clean(Paper.live('f7',{...Paper.defaultView('f7'),case7:i}));
  }
});

test('第 3.3 节先确定各方向的首波最小值，再按满波总量选方向',()=>{
  for(const sm of [1,4,7,21,88,114,132,144])for(const bm of [64,128,256])for(const bn of [32,64,128,256]){
    const c={...Gemm.defaults,sm,bm,bn,m:3421,n:7281,layout:'auto'};
    const plan=Gemm.makePlan(c),limit=plan.base.full*sm;
    const {best,finalists,choices}=Gemm.layoutSearch(c,limit);
    eq(plan.layout,best);assert.equal(finalists.length,2);
    for(const r of finalists){
      const group=choices.filter(d=>d.order===r.order);
      const gm=r.order==='gm',center=Math.sqrt(sm*(gm?bn/bm:bm/bn));
      const candidates=[Math.ceil(center),Math.floor(center)].map(s=>Math.min(gm?plan.rows:plan.cols,Math.max(1,s)));
      assert.ok(candidates.includes(r.group));
      assert.equal(r.first,Math.min(...group.map(x=>x.first)));
      assert.equal(r.total,Math.min(...group.filter(x=>x.first===r.first).map(x=>x.total)));
    }
    assert.equal(best.total,Math.min(...finalists.map(d=>d.total)));
  }
  // Here selecting by total volume before V1 would give 14 MiB instead of 15.
  const c={...Gemm.defaults,m:320,n:704,k:4096,bn:256};
  const ans=Gemm.layoutSearch(c,8);
  assert.equal(ans.best.first,6*1048576);assert.equal(ans.best.total,15*1048576);
  assert.ok(ans.choices.some(x=>x.first>ans.best.first&&x.total<ans.best.total));
});

test('各张原理图独立初始化，重开图表不会沿用前一张图的选项',()=>{
  const a=Paper.defaultView('f3');
  a.tile=5;a.strategy=4;a.case7=3;a.pid=1;
  const b=Paper.defaultView('f3');
  assert.equal(b.strategy,0);assert.equal(b.tile,1);
  assert.equal(Paper.defaultView('f7').case7,0);
  assert.equal(Paper.defaultView('a1').pid,2);
  for(const id of Paper.allIds.filter(id=>!Charts.ids.includes(id))){
    const first=Paper.live(id);
    clean(first);assert.equal(first,Paper.live(id,Paper.defaultView(id)));
    assert.match(first,/图内动画进度/);
  }
});

test('共用时间轴在暂停、拖动、重播和切换页面后只保留一个时钟',()=>{
  function node(anim=''){
    const attrs={};
    return {dataset:{anim},style:{setProperty:(k,v)=>attrs[k]=v},attrs,
      getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=String(v)};
  }
  const msg=node(),slider=node(),button=node();
  const strip={querySelector:k=>k==='input'?slider:k.includes('caption')?msg:button};
  const layers=Array.from({length:6},(_,i)=>node('interval '+(i/6)+' '+((i+1)/6)));
  layers.forEach(el=>{el.parentElement=node();el.parentElement.dataset.action='node';});
  const row=node('inspect .3 .5'),bar=node('grow .3 .5 120'),slot=node('enter .3 .5 30 50');
  const svg={isConnected:true,getAttribute:k=>k==='data-duration'?'1000':'0~首帧|.5~中间|.83~结尾',querySelectorAll:()=>[...layers,row,bar,slot]};
  const host={querySelector:k=>k.includes('animation-strip')?strip:svg};
  function only(i){
    eq(layers.map(x=>x.attrs.visibility!=='hidden'),layers.map((_,j)=>j===i));
    eq(layers.map(x=>x.parentElement.attrs['aria-pressed']),layers.map((_,j)=>String(j===i)));
  }
  Motion.attach(host,false);only(0);assert.equal(schedule.size,1);
  assert.equal(row.dataset.stage,'waiting');
  Motion.seek(.4);only(2);assert.equal(row.dataset.stage,'current');
  assert.equal(+slider.value,400);assert.ok(Math.abs(+bar.attrs.width-60)<.00001);
  assert.equal(schedule.size,0);
  Motion.seek(1);only(5);assert.equal(msg.textContent,'结尾');assert.equal(+bar.attrs.width,120);
  assert.equal(row.dataset.stage,'done');
  Motion.toggle();only(0);assert.equal(schedule.size,1);assert.equal(+slot.attrs.opacity,.26);
  Motion.pause();assert.equal(schedule.size,0);Motion.reset();Motion.attach(host,false);
  assert.equal(schedule.size,1);Motion.attach(host,true);only(5);assert.equal(schedule.size,0);
  Motion.detach();Motion.toggle();assert.equal(schedule.size,0);
});
test('12 个 CSV 下载与数据目录字节一致，图 5 的 92 组原始计时可交叉核对',()=>{
  const ids=Object.keys(Paper.recordNames);
  assert.equal(ids.length,12);
  for(const id of ids){
    assert.ok(Paper.downloads([id]).includes('href="data/'+id+'.csv"'));
    assert.ok(read('data/'+id+'.csv').length>0);
  }
  const rows=csv('fig5-tidy'),raw=read('data/fig5-original.csv').trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length,92);assert.equal(raw.length,23);
  rows.forEach((row,i)=>{
    const r=Math.floor(i/4),n=i%4,d=E.f5[r];
    eq(row.slice(0,7).map(Number),[r+1,...d.shape,...d.tile.slice(0,3)]);
    assert.equal(row[7],['Row','Column','Group-M','Group-N'][n]);
    eq(row.slice(8).map(Number),[d.ms[n],d.read[n],d.write[n],d.hit[n],+(d.pick===n)]);
    const orig=raw[r].split(',').slice(1+n*5,6+n*5).map(Number);
    eq([orig[0],...orig.slice(2)],[d.ms[n],d.read[n],d.write[n],d.hit[n]]);
    assert.equal(d.pick,d.read.indexOf(Math.min(...d.read)));
    assert.ok(Math.abs(d.diff-100*(1-Math.min(...d.read)/Math.max(...d.read)))<.000001);
  });
  assert.equal(E.f5.filter(d=>d.ms[d.pick]===Math.min(...d.ms)).length,13);
});

test('图 1、9、10、11 的全部估读点与图表一致，图 9 轮廓独立于表 3 均值',()=>{
  eq(csv('fig1-plot').map(x=>x.map(Number)),E.f1);
  assert.equal(E.f1.length,55);eq(E.f1[13],[1856,.06807,.065776]);
  const v=csv('fig9-plot'),density=csv('fig9-density-contours');
  assert.equal(v.length,12);assert.equal(density.length,1200);
  v.forEach(([gpu,name,...values],i)=>{
    const d=E.f9[gpu][i%6];assert.equal(d.label,name);eq(values.map(Number),[d.lo,d.med,d.hi]);
    assert.ok(d.lo<=d.med&&d.med<=d.hi);
    d.width.forEach((w,j)=>{
      const [g,n,y,rel]=density[i*100+j];
      assert.equal(g,gpu);assert.equal(n,name);assert.ok(Math.abs(+y-(d.lo+(d.hi-d.lo)*j/99))<.000001);
      assert.equal(+rel,w/1000);
    });
  });
  eq(['H100','A100'].map(g=>+E.f9[g][5].hi.toFixed(2)),[1.99,2.08]);
  const timings=csv('fig10-plot');
  assert.equal(timings.length,236);
  timings.forEach(([p,m,n,k,c,t,h,shade],i)=>{
    const series=E.f10[+(p==='b')];
    eq([m,c,t,h].map(Number),series.curves[i%118]);eq([+n,+k],[series.n,series.k]);
    assert.equal(!!+shade,series.spans.some(([l,r])=>+m>=l&&+m<=r));
  });
  csv('fig10-paper').forEach(([p,n,k,region,c,t])=>eq([+c,+t],E.f10text[+(p==='b')][+(region==='other')]));
  const marks=csv('fig11-plot');
  eq(E.f11.map(a=>a.length),[894,895]);
  for(let i=0;i<2;i++)eq(marks.filter(r=>r[0]==='l'+(1+i)).map(r=>r.slice(1).map(Number)),E.f11[i]);
});
test('两个 GPU 的表 3 均值、区间与占比，以及离线评测耗时均有一致出处',()=>{
  const t=csv('table3-paper');assert.equal(t.length,18);
  t.forEach(([gpu,label,metric,...vals],i)=>{
    const j=Math.floor(i%9/3); assert.equal(label,E.f9[gpu][j+3].label);
    eq(vals.map(Number),E.t3[gpu][j][i%3].flat());
    const r=Gemm.results[gpu];assert.equal(+vals[0],[r.variants,r.balance,r.dram][i%3][j]);
    if(i%3===0)eq([+vals[2],+vals[4],+vals[6]],r.speed[j]);
    assert.equal(+vals[2]+ +vals[4]+ +vals[6],100);
  });
  csv('performance-paper').forEach(([gpu,...row])=>{
    const d=Gemm.results[gpu];eq(row.map(Number),[...d.vs,d.profile,d.search,d.max]);
  });
});
test('读图路线可以覆盖每个交互图的有效选点，图 5 含反例，图 10 同时包含加速和减速',()=>{
  for(const gpu of ['A100','H100'])for(const panel10 of [0,1]){
    const s={...chartState(),gpu,panel10};
    for(const id of Charts.ids){
      const track=Charts.route(id,s);
      assert.ok(track.length>1);
      for(const step of track){
        if(id==='t3')s.metric=step;
        else s.plot[id]=step;
        for(const mode of ['atlas','lesson'])clean(Charts.chart(id,s,mode));
      }
      if(id==='f5')assert.ok(track.some(j=>E.f5[j].ms[E.f5[j].pick]>Math.min(...E.f5[j].ms)));
      if(id==='f10')eq([...new Set(track.map(i=>{const r=E.f10[panel10].curves[i];return r[1]>r[3]}))].sort(),[false,true]);
    }
  }
});
test('微内核四张表逐行演示，所有选项与门槛对应',()=>{
  for(const step of [1,2,3,4])for(const threshold of [1.05,1.1,1.2]){
    const html=Scenes.render({...Paper.defaultView('f6'),chapter:6,step,threshold}).html;
    clean(html);assert.match(html,/图内动画进度/);assert.match(html,/教学样本/);
    const rows=[...html.matchAll(/data-anim="inspect ([\d.]+) ([\d.]+)"/g)];
    assert.ok(rows.length>=3); rows.forEach(([,a,b],i)=>{assert.ok(+a<+b);if(i)assert.equal(a,rows[i-1][2]);});
    if(step===1)assert.match(html,/未对齐/);
  }
});

test('图例有独立可拖动的时间轴，论文概览两次都只调度 4 块',()=>{
  const sketches=vm.runInContext('Sketches',ctx);
  const unique=new Set();
  for(const [key] of Course.terms){
    const visual=sketches.sketch(key);
    const d=sketches.diagram(key);
    clean(visual);
    assert.match(visual,/重播术语示意/);assert.match(visual,/图内动画进度/);
    const moments=d.story.split('|').map(str=>+str.split('~')[0]);
    assert.equal(moments[0],0);assert.ok(moments.length>=3);
    assert.ok(moments.every((a,i)=>a<1&&(!i||a>moments[i-1])));
    const actions=[...visual.matchAll(/data-anim="([^"]+)"/g)];
    assert.ok(actions.length>1);
    for(const [,anim] of actions){
      const [what,...nums]=anim.split(' ');
      assert.ok(['uncover','cover','enter','interval','slide','flash','grow','cut','reveal','advance'].includes(what));
      assert.ok(nums.every(v=>Number.isFinite(+v))&&+nums[1]>+nums[0]);
    }
    unique.add(d.content+d.story);
  }
  assert.equal(unique.size,28);
  for(const i of [0,1]){
    const html=Paper.page({paperConcept:i});clean(html);
    assert.match(html,/重播论文示意/);
    if(i){
      assert.equal((html.match(/>C[0-3]<\/text>/g)||[]).length,8);
      assert.doesNotMatch(html,/>C[4-7]<\/text>/);
      assert.match(html,/1 A \+ 4 B = 5 条带/);assert.match(html,/2 A \+ 2 B = 4 条带/);
    }else assert.match(html,/T5b/);
  }
});

test('表 1 逐项对应五种论文方法，专注模式保留图表和出处入口',()=>{
  const html=Paper.live('t1');
  clean(html);
  eq(csv('table1-paper').map(([name,w,a,...rest])=>[name,+w,+a,...rest]),E.t1);
  assert.equal(E.t1.length,5);
  assert.equal((html.match(/data-action="method"/g)||[]).length,5);
  for(const [name] of E.t1)assert.ok(html.includes('>'+name+'</button>'));
  for(const focus of [true,false])for(const id of Paper.allIds){
    const page=Paper.figure({...chartState(),figure:id,tab:0,figureDemo:Paper.defaultView(id),focus});
    assert.ok(page.includes(focus?'退出图表专注模式':'放大图表'));
  }
});
test('图 9、表 3 两种输入布局共 4,624 组，保留两类之间的 126 个重复项',()=>{
  const records=csv('table2-workloads');
  assert.equal(records.length,4624);
  const seen=new Map(),byKind={common:0,grid:0};
  const rows=new Set(),pairs=new Set();
  let duplicate=0;
  records.forEach(([id,kind,layout,m,n,k,br,bc,same],index)=>{
    const s=Mechanisms.workloadAt(id),actual=Mechanisms.workload(s);
    assert.equal(+id,index+1);assert.equal(actual.caseNo,+id);
    eq([actual.m,actual.n,actual.k],[+m,+n,+k]);
    eq([+br,+bc],s.nt?[+n,+k]:[+k,+n]);
    assert.equal(s.nt,+(layout==='NT'));assert.equal(kind,s.series?'grid':'common');
    byKind[kind]++;
    if(kind==='common'){
      rows.add(+m);pairs.add(n+'x'+k);
      assert.ok(+m>=512&&+m<8192&&+m%64===0);
    }else for(const size of [+m,+n,+k])assert.ok(size>=1024&&size<=8192&&size%1024===0);
    const hash=[layout,m,n,k].join(':');
    if(seen.has(hash)){
      duplicate++;assert.equal(+same,seen.get(hash));assert.equal(actual.other,+same);
    }else {assert.equal(same,'');seen.set(hash,+id);}
    if(actual.other)assert.equal(Mechanisms.workload(Mechanisms.workloadAt(actual.other)).other,+id);
  });
  assert.equal(duplicate,126);assert.equal(seen.size,4498);
  eq(byKind,{common:3600,grid:1024});assert.equal(rows.size,120);assert.equal(pairs.size,15);
  for(const id of [0,-1,1.25,4625,'invalid',undefined])assert.equal(Mechanisms.workload(Mechanisms.workloadAt(id)).caseNo,2334);
  const s=Mechanisms.workloadAt(2334);
  Mechanisms.chooseWorkload(s,'series',1);assert.equal(Mechanisms.workload(s).caseNo,4180);
  Mechanisms.chooseWorkload(s,'samplePair',63);s.nt=1;
  const d=Mechanisms.workload(s);
  eq([d.m,d.n,d.k,d.caseNo,d.other],[2048,8192,8192,1928,1345]);
  for(const id of [1,22,1309,1800,1801,2312,2313,4109,4113,4624]){
    const demo=Paper.defaultView('t2',id);const out=Paper.live('t2',demo);
    clean(out);assert.ok(out.includes('清单第 '+id+' 组'));
    assert.ok(out.includes('用 114 个 SM 试排'));
    const [,,,,,,br,bc]=records[id-1];
    assert.ok(out.includes('>'+br+' × '+bc+'</text>'));
  }
});
