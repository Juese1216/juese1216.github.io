'use strict';
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const asset = file=>readFileSync(path.join(__dirname,'..',file),'utf8');
const index = asset('index.html');
const context=vm.createContext({});
for (const [,file] of index.matchAll(/<script defer src="([^"?]+)(?:\?v=\d+)?"><\/script>/g)) {
  const script=new vm.Script(asset(file),{filename:file});
  if(file!=='src/app.js')script.runInContext(context);
}
const {Course,Scenes,Gemm,Lab}=vm.runInContext('({Course,Scenes,Gemm,Lab})',context);
const app=asset('src/app.js');
const state = {chapter:0,step:0,mode:0,smId:1,tile:0,cell:0,nTiles:5,cacheWave:0,cacheShape:0,
  threshold:1.1,gpu:'H100',metric:0,zoom:1,expanded:false,comparison:'both',labTab:0,labWave:0};
function check(html){
  assert.ok(html.length>0);
  assert.doesNotMatch(html,/\b(undefined|NaN|Infinity|null)\b/);
  assert.doesNotMatch(html,/(?:height|width)="-/);
  for (const tag of ['svg','g','button','section','div','table','article','text','span']){
    const a=html.match(new RegExp('<'+tag+'(?:>| )','g'))||[];
    const b=html.match(new RegExp('</'+tag+'>','g'))||[];
    assert.equal(a.length,b.length,tag+' tags unbalanced');
  }
  for (const [,action] of html.matchAll(/data-action="([^"]+)"/g)) {
    const pattern=new RegExp('(?:\\W|^)[\\x27"]?'+action+'[\\x27"]?\\s*(?::|,|})');
    assert.match(app,pattern,'event handler for '+action);
  }
}

test('完整课程目录、测验、术语和同步步骤',()=>{
  assert.equal(Course.chapters.length,8);
  assert.equal(Course.chapters.reduce((n,c)=>n+c.steps.length,0),45);
  assert.equal(new Set(Course.chapters.map(c=>c.id)).size,8);
  const terms=Course.terms.map(t=>t[0]);
  assert.equal(terms.length,28);
  assert.equal(new Set(terms).size,terms.length);
  for(const [, , ,chapter,step] of Course.terms)assert.ok(Course.chapters[chapter].steps[step]);
  Course.chapters.forEach((ch,chapter)=>{
    const q=ch.quiz;
    assert.ok(q.options[q.answer]&&q.question&&q.reason);
    assert.equal(new Set(q.options).size,3);
    ch.steps.forEach((item,step)=>{
      assert.ok(item.label&&item.title&&item.body&&item.observe);
      const s={...state,chapter,step};
      const [name,lines]=Course.companion(s);
      assert.equal(lines.length,ch.steps.length);assert.ok(name);
      for(const [,key] of item.body.matchAll(/\[\[(.+?)\]\]/g)){
        assert.ok(terms.includes(key.split('|').at(-1)),key);
      }
      const scene=Scenes.render(s);
      check(scene.html+scene.controls+(scene.footer||''));
    });
  });
});
test('所有 SM、两种 GEMM 视图、24 个输出元素的两轮乘加',()=>{
  for(let smId=0;smId<4;smId++)for(const mode of [0,1])for(const step of [1,2]){
    const s=Scenes.render({...state,step,mode,smId});
    check(s.html);assert.ok(s.html.includes('SM '+smId));
  }
  for(let row=0;row<4;row++)for(let col=0;col<6;col++)for(const step of [2,3,4]){
    const tile=Math.floor(row/2)*3+Math.floor(col/2),cell=row%2*2+col%2;
    const data={...state,chapter:1,step,tile,cell};
    const {html}=Scenes.render(data);
    check(html);
    assert.ok(html.includes(`C[${row}, ${col}]`));
    assert.ok(html.includes(' = '+Gemm.dot(row,col,step===2?2:4)+'</text>'));
    const block=Scenes.render({...data,mode:1}).html;
    check(block);
    assert.ok(block.includes('T'+tile));
  }
});
test('波数量化与 L2 三种分块，四种顺序和四个波次',()=>{
  for(let nTiles=1;nTiles<=16;nTiles++){
    const {html}=Scenes.render({...state,chapter:2,step:3,nTiles});
    check(html);assert.ok(html.includes(Math.ceil(nTiles/4)+' 波'));
  }
  for(let step=0;step<4;step++)for(let cacheShape=0;cacheShape<3;cacheShape++)for(let cacheWave=0;cacheWave<4;cacheWave++){
    const {html}=Scenes.render({...state,chapter:5,step,cacheShape,cacheWave});
    check(html);assert.ok(html.includes('第 '+(cacheWave+1)+' 波输入量'));
  }
});
test('改动吞吐门槛会传递给联合计时的示例选择',()=>{
  for(const [threshold,count,best] of [[1.05,1,28],[1.1,2,24],[1.2,3,24]]){
    const s={...state,chapter:6,threshold};
    const first=Scenes.render({...s,step:2}).html;
    assert.ok(first.includes('保留 '+count+' / 4 个候选'));
    const timing=Scenes.render({...s,step:4}).html;
    check(timing);assert.ok(timing.includes('最短可行时间　'+best+' μs'));
    assert.equal((timing.match(/class="winner"/g)||[]).length,1);
  }
});
test('H100 与 A100 的所有结果视图和指标都有来源',()=>{
  for(const gpu of ['H100','A100'])for(let step=0;step<5;step++)for(let metric=0;metric<3;metric++){
    const scene=Scenes.render({...state,chapter:7,step,gpu,metric});
    check(scene.html);assert.match(scene.html,/图 9|图 10|表 3/);
    if(step===0)assert.ok(scene.html.includes(Gemm.results[gpu].peak.toFixed(2)));
  }
});
test('六个实验预设、极值、四种明细和每波首尾 SM 均可生成',()=>{
  check(Lab.info());
  const examples=[...Lab.presets.map(p=>p[1]),{m:1,n:1,sm:1},{m:1,n:1,sm:144},
    {m:8192,n:8192,k:16384,sm:144,bm:64,bn:32,bk:16,layout:'auto'}];
  for(const raw of examples){
    const lab=Gemm.makePlan(raw);
    const s={...state,lab};
    check(Lab.shell(s));
    for(const labTab of [0,1,2,3])check(Lab.details({...s,labTab}));
    for(const labWave of new Set([0,lab.base.count-1])){
      check(Lab.visual({...s,labWave}));
      for(const hybrid of [false,true])for(const id of [0,lab.c.sm-1]){
        const html=Lab.inspect({...s,labWave},hybrid,id);
        check(html); assert.ok(html.includes('SM '+id));
      }
    }
  }
});
test('分组布局与反例比较同一组满波的输入量，不把启发式选择当作全局最优',()=>{
  for(const [raw,mb,cta] of [[Lab.cases.grouped,[400,365,239],'查看分组反例'],[Lab.cases.uneven,[50,45,53],'试试分组占优']]){
    const lab=Gemm.makePlan(raw),n=lab.base.full*lab.c.sm;
    const actual=['row','col'].map(order=>Gemm.groupCost(lab.c,order,1,n).total/1048576);
    actual.push(lab.layout.total/1048576);assert.deepEqual(actual,mb);
    const html=Lab.details({...state,lab,labTab:3});
    check(html);assert.ok(html.includes(cta));
  }
});
test('本地静态入口不依赖第三方脚本、字体或登录数据',()=>{
  for(const [,file] of index.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    assert.doesNotMatch(file,/^https?:/);assert.ok(asset(file.replace(/\?v=\d+$/,'')));
  }
  assert.doesNotMatch([app,asset('src/scenes.js'),asset('src/lab.js')].join(''),/\bfetch\s*\(|WebSocket|XMLHttpRequest/);
  assert.doesNotMatch(index,/codex-preview|<iframe\b/);
});
