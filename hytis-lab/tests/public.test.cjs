'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const index=read('index.html'),md=read('README.md'),bib=read('references.bib');
const ctx=vm.createContext({});
for(const [,f] of index.matchAll(/<script defer src="([^"]+)"/g)){
  if(f!=='src/app.js')vm.runInContext(read(f),ctx);
}
const {Course,Paper,Gemm}=vm.runInContext('({Course,Paper,Gemm})',ctx);

test('README 中每个站内链接对应现有课程、图表、术语或可运行的实验',()=>{
  const rootURL='https://juese1216.github.io/hytis-lab/';
  const entries=new Set();
  for(const [,href] of md.matchAll(/\]\(([^)]+)\)/g)){
    if(!href.includes('://')){
      assert.ok(fs.existsSync(path.join(root,href)),href);
      continue;
    }
    if(!href.startsWith(rootURL))continue;
    const hash=new URL(href).hash;
    if(!hash)continue;
    const [part,query]=hash.slice(2).split('?');
    const [id,sub]=part.split('/');
    const chapter=Course.chapters.find(ch=>ch.id===id);
    if(chapter){
      assert.ok(chapter.steps[Number(sub)-1],href);
      entries.add(id);
    }else if(id==='figures')assert.ok(Paper.valid(sub),href);
    else if(id==='terms')assert.ok(Course.terms.some(([k])=>k===sub),href);
    else if(id==='lab'){
      const config=Object.fromEntries(new URLSearchParams(query));
      const p=Gemm.makePlan(config);
      if(config.n==='512')assert.equal(p.base.rem,0);
      else if(config.detail==='3')assert.equal(p.c.sm,114);
      else assert.equal(p.hybrid.last,4);
    }else assert.equal(id,'paper',href);
  }
  assert.equal(entries.size,8);
});
test('公开版的研究署名、引用、预览和教材来源齐全',()=>{
  const library=Paper.page({});
  for(const person of [...Paper.authors.split(', '),'Abdullah Bin Saqib','Dilum Sanjaya']){
    assert.ok(md.includes(person)&&library.includes(person),person);
  }
  for(const value of ['10.1145/3712285.3759771','10.5281/zenodo.16674739','Abdullah0915/SimuLab-Interactive-Simulations']){
    assert.ok(bib.includes(value)&&library.includes(value)&&md.includes(value),value);
  }
  const previews=Array.from(md.matchAll(/\]\((docs\/[a-z]+\.svg)\)/g),m=>m[1]);
  assert.equal(new Set(previews).size,5);
  for(const f of previews){
    const svg=read(f);
    assert.match(svg,/^<svg /);
    assert.doesNotMatch(svg,/<script|<foreignObject|<image|javascript:|\b(?:undefined|NaN)\b/);
  }
  assert.doesNotMatch(read('src/paper.js'),/figures\/.*\.png|\.pdf\b|data:image\/png/);
  assert.doesNotMatch(index,/(?:src|href)="(?:\/|https?:)/);
});
