'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/model.js');
const { defaults, normalize, makePlan, coord, waves, groupCost, footprint, bestLayout, dot } = G;
const area = t=>t.h*t.w;
const sumArea = list=>list.reduce((sum,t)=>sum+area(t),0);
const overlap = (a,b)=>a.x<b.x+b.w && b.x<a.x+a.w && a.y<b.y+b.h && b.y<a.y+a.h;
const eq = assert.deepStrictEqual;

test('6 块、4 个 SM，尾部 50% → 100%，不改变 K 和第一级',()=>{
  const p=makePlan(defaults);
  eq(p.base,{tiles:6,sm:4,full:1,rem:2,count:2,fill:.75,last:2});
  assert.equal(p.selected.key,'64x128');
  assert.equal(p.hybrid.count,2);
  assert.equal(p.hybrid.last,4);
  assert.equal(p.kSteps,16);
  eq(p.tilesFor(0,true),p.tilesFor(0));
  eq(p.tilesFor(1,true).map(t=>[t.id,t.part,t.y,t.x,t.h,t.w]),[
    [4,0,128,128,64,128],[4,1,192,128,64,128],
    [5,0,128,256,64,128],[5,1,192,256,64,128]
  ]);
  assert.equal(p.candidates.find(v=>v.key==='64x64').valid,false);
  assert.equal(p.candidates.find(v=>v.key==='64x64').count,8);
  eq(p.tilesFor(-1,true),[]); eq(p.tilesFor(2),[]);
});

test('刚好多一块、尾波近满、没有剩余、没有满波、极小边界',()=>{
  const one=makePlan({...defaults,m:128,n:640});
  assert.equal(one.base.last,1);assert.equal(one.hybrid.last,4);
  const noFit=makePlan({...defaults,m:128,n:896});
  assert.equal(noFit.base.rem,3);assert.ok(!noFit.selected);eq(noFit.base,noFit.hybrid);
  const full=makePlan({...defaults,n:512,lo:'64x128'});
  assert.equal(full.base.full,2);eq(full.tail,[]);eq(full.base,full.hybrid);eq(full.candidates,[]);assert.equal(full.c.lo,'auto');
  const small=makePlan({...defaults,m:128,n:128});
  assert.equal(small.base.full,0);assert.equal(small.hybrid.last,4);
  const tiny=makePlan({m:1,n:1,k:1,sm:144,layout:'auto'});
  assert.equal(tiny.base.full,0);assert.ok(!tiny.selected);assert.equal(tiny.kSteps,1);
  assert.equal(tiny.tilesFor(0,true)[0].w,1);
  eq(waves(0,4),{tiles:0,sm:4,full:0,rem:0,count:0,fill:0,last:0});
});
test('可手动选 LO、退回 TO，对非法候选安全回退',()=>{
  assert.equal(makePlan({...defaults,lo:'128x64'}).selected.key,'128x64');
  assert.equal(makePlan({...defaults,lo:'base'}).selected,undefined);
  for (const lo of ['64x64','16x31','0','80x80','<b>','"onmouseover=1','auto']) {
    const p=makePlan({...defaults,lo});
    assert.equal(p.selected.key,'64x128');assert.equal(p.c.lo,'auto');
  }
  eq(normalize({m:'3.1',n:'-88',k:Infinity,bm:'128',bn:19,sm:600,layout:'bad'}),{...defaults,m:3,n:1,sm:144});
  eq(normalize({sm:'',bm:0,n:'NaN'}),defaults);
});
test('数值例子完整覆盖 24 个元素，两段累加与直接矩阵乘法一致',()=>{
  const expected=[[6,4,3,3,5,5],[4,2,5,5,4,4],[5,6,6,3,9,6],[3,5,3,5,4,6]];
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
    assert.equal(dot(i,j),expected[i][j],`C[${i},${j}]`);
    assert.equal(dot(i,j,2)+dot(i,j,4,2),dot(i,j));
  }
});
test('行、列、分组遍历对不完整分组也是一一映射',()=>{
  for(let rows=1;rows<=12;rows++)for(let cols=1;cols<=13;cols++){
    const seen=new Set();
    for(const order of ['row','col','gm','gn'])for(const group of [1,2,3,4,5,8,16]){
      seen.clear();
      for(let i=0;i<rows*cols;i++){
        const [r,c]=coord(i,rows,cols,order,group);
        assert.ok(r>=0&&c>=0&&r<rows&&c<cols);
        seen.add(r*cols+c);
        if(order==='gm'&&group===1) eq([r,c],coord(i,rows,cols,'row'));
        if(order==='gn'&&group===1) eq([r,c],coord(i,rows,cols,'col'));
      }
      assert.equal(seen.size,rows*cols);
    }
  }
});
test('第六章的 4×4 网格，分组使理想输入量减少 20%',()=>{
  const c={...defaults,m:512,n:512};
  eq(footprint(c,'gm',2,0,4).cells,[0,4,1,5]);
  eq(footprint(c,'gn',2,0,4).cells,[0,1,4,5]);
  eq(footprint(c,'gm',2,12,4).cells,[10,14,11,15]);
  const row=groupCost(c,'row',1,16),col=groupCost(c,'col',1,16),opt=bestLayout(c);
  assert.equal(row.first,1280*1024);assert.equal(row.first,col.first);
  assert.equal(opt.first,1024*1024);assert.equal(opt.total/row.total,.8);
  const wide=bestLayout({...c,m:256,n:1024,bm:64,bn:256});
  const tall=bestLayout({...c,m:1024,n:256,bm:256,bn:64});
  assert.equal(wide.total,4096*1024);assert.equal(tall.total,4096*1024);
  assert.equal(footprint({...c,k:2048},'gm',2,0,4).bytes,2*opt.first);
});
test('第七章的形状，两个主分块分别留下 64 × 192 和 64 × 64',()=>{
  const counts=bn=>{
    const p=makePlan({...defaults,m:320,n:704,bn});
    return [p.tail[0].h,p.tail[0].w,p.candidates.find(v=>v.key==='64x32').count,p.candidates.find(v=>v.key==='64x64').count];
  };
  eq(counts(256),[64,192,6,3]);eq(counts(64),[64,64,2,1]);
});
test('K 改变每个输出的归约开销，不改变输出分块和调度顺序',()=>{
  const a=makePlan({...defaults,layout:'auto',k:1,bk:16});
  const b=makePlan({...defaults,layout:'auto',k:16383,bk:128});
  eq(a.parts,b.parts);eq(a.tail,b.tail);eq(a.hybrid,b.hybrid);
  assert.equal(a.kSteps,1);assert.equal(b.kSteps,128);
});
test('表 3 的数据一致，分区占比之和为 100%',()=>{
  for(const d of Object.values(G.results)){
    for(const row of d.speed)assert.equal(row.reduce((a,b)=>a+b),100);
    assert.equal(d.avg,d.variants[2]);assert.equal(d.vs[0],d.avg);
    assert.ok(d.peak>d.avg);assert.ok(d.max>=d.search);
  }
  eq(G.results.H100.speed[2],[2,17,81]);eq(G.results.A100.speed[2],[23,30,47]);
  eq(G.results.H100.vs,[1.12,1.22,1.98,1.73]);eq(G.results.A100.vs,[1.06,1.21,1.34,1.18]);
});

// Geometric checks use only the returned rectangles, not the splitting formula.
function verifyPlan(config,small=false){
  const p=makePlan(config),{c,base:b,hybrid:h,parts,tail,selected}=p;
  const all=new Set(),coverage=small?new Uint8Array(c.m*c.n):null;
  let original=0,updated=0;
  assert.ok(h.last>=b.last&&h.last<=c.sm);
  assert.equal(b.count,h.count);
  assert.equal(p.tail.length,b.rem);
  if(selected){
    assert.equal(parts.length,selected.count);assert.ok(parts.length<=c.sm);
    assert.equal(sumArea(tail),sumArea(parts));
    for(const parent of tail){
      const sub=parts.filter(t=>t.id===parent.id);
      assert.equal(sumArea(sub),area(parent));
      for(let i=0;i<sub.length;i++){
        const t=sub[i];
        assert.ok(t.x>=parent.x&&t.y>=parent.y&&t.x+t.w<=parent.x+parent.w&&t.y+t.h<=parent.y+parent.h);
        for(let j=0;j<i;j++) assert.ok(!overlap(t,sub[j]));
      }
    }
  }
  for(let wave=0;wave<b.count;wave++){
    const basic=p.tilesFor(wave),hybrid=p.tilesFor(wave,true);
    if(wave<b.full) eq(basic,hybrid);
    assert.ok(hybrid.length>0&&hybrid.length<=c.sm);
    for (const t of basic){
      assert.ok(!all.has(t.id));all.add(t.id);
      assert.equal(t.id,Math.floor(t.y/c.bm)*Math.ceil(c.n/c.bn)+Math.floor(t.x/c.bn));
      assert.equal(t.x%c.bn,0);assert.equal(t.y%c.bm,0);
    }
    for (const t of hybrid){
      assert.ok(t.x>=0&&t.y>=0&&t.w>0&&t.h>0&&t.y+t.h<=c.m&&t.x+t.w<=c.n);
      if(coverage) for(let y=t.y;y<t.y+t.h;y++)for(let x=t.x;x<t.x+t.w;x++) coverage[y*c.n+x]++;
    }
    original+=sumArea(basic);updated+=sumArea(hybrid);
  }
  assert.equal(all.size,b.tiles);assert.equal(original,c.m*c.n);assert.equal(updated,c.m*c.n);
  if(coverage)assert.ok(coverage.every(n=>n===1),'every output element must be written exactly once');
}
test('固定种子生成 1,200 个问题，覆盖非方形、裁边、各级布局和微内核组合',()=>{
  let seed=0x1342;
  const rnd=max=>(seed=(1664525*seed+1013904223)>>>0)%max;
  const pick=values=>values[rnd(values.length)];
  for(let i=0;i<1200;i++){
    const small=i<220;
    const config={m:1+rnd(small?280:1940),n:1+rnd(small?300:2011),k:1+rnd(16384),sm:1+rnd(144),
      bm:pick(G.choices.bm),bn:pick(G.choices.bn),bk:pick(G.choices.bk),layout:['auto','row','col'][i%3]};
    if(i%4===0) {
      const choices=makePlan(config).candidates.filter(t=>t.valid);
      if(choices.length) config.lo=pick(choices).key;
    }
    try{verifyPlan(config,small);}
    catch(e){throw new Error(JSON.stringify(config)+' '+e.message,{cause:e});}
  }
});
test('最大范围下的 32,768 个输出块与 144 个 SM，同样完整覆盖',()=>{
  verifyPlan({m:8192,n:8192,k:16384,sm:144,bm:64,bn:32,bk:16,layout:'auto'});
});
