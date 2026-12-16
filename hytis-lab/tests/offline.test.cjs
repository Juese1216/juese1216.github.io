'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {offlineDocument,packAssets}=require('../export.cjs');
const vm=require('node:vm');
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('单文件包含与网站相同的全部本地源码和图标，顺序正确',()=>{
  const html=offlineDocument(),index=read('index.html');
  const css=[...html.matchAll(/<style>\n([\s\S]*?)\n<\/style>/g)].map(m=>m[1]);
  const scripts=[...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map(m=>m[1]);
  const icon='data:image/svg+xml;base64,'+Buffer.from(read('mark.svg')).toString('base64');
  assert.equal(scripts.length,14);assert.equal(css.length,5);
  assert.deepEqual(css,[...index.matchAll(/rel="stylesheet" href="([^"?]+)(?:\?v=\d+)?"/g)].map(m=>read(m[1])));
  const expected=[...index.matchAll(/<script defer src="([^"?]+)(?:\?v=\d+)?"/g)]
    .map(m=>read(m[1]).replaceAll('mark.svg',icon).replace('{/*offlineAssets*/}',()=>JSON.stringify(packAssets())));
  assert.deepEqual(scripts.map(hash),expected.map(hash));
  assert.equal(html.split(icon).length,3);
  assert.ok(html.indexOf('<main')<html.indexOf('<script>'));
  // The runtime template's asset() references are verified below after evaluation.
  const markup=html.replace(/<script>\n[\s\S]*?\n<\/script>/g,'');
  assert.doesNotMatch(markup,/<(?:script|img|source)\b[^>]+\bsrc="(?!data:)|@import\s|url\(\s*['"]?https?|<link rel="stylesheet"/i);
});
test('15 个交互图解有原文入口，12 份 CSV 可离线解码且与源文件一致',()=>{
  const html=offlineDocument();
  const context=vm.createContext({});
  for (const [,code] of html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)){
    if(code.includes('document.querySelector(s);')&&code.includes('parseLocation();'))continue;
    new vm.Script(code).runInContext(context);
  }
  const Paper=vm.runInContext('Paper',context);
  assert.equal(Paper.allIds.length,15);
  for(const pathName of Object.keys(packAssets())){
    const asset=Paper.asset(pathName);
    assert.ok(asset.startsWith('data:'));
    const contents=Buffer.from(asset.split(',')[1],'base64');
    assert.equal(hash(contents),hash(fs.readFileSync(path.join(__dirname,'..',pathName))));
  }
  for(const id of Paper.allIds){
    const markup=Paper.figure({figure:id,tab:1});
    assert.match(markup,/doi\.org\/10\.1145\/3712285\.3759771/);
    assert.doesNotMatch(markup,/\.png|\.pdf|data:image\/png/);
    assert.ok(!/<img\b[^>]+src="(?!data:)/.test(markup));
    if(Paper.items[id].files.length)assert.ok(markup.includes('href="data:text/csv;charset=utf-8;base64,'));
  }

});
test('独立页面只提供学习与实验入口，不带旧版首页和放映模块',()=>{
  const html=offlineDocument();
  assert.doesNotMatch(html,/论文导读|汇报演示|汇报提纲|讲稿|#\/(?:start|outline|talk)\b|\bTalk\.|intro-hero|talk-screen|\.\/talk\.(js|css)/);
  assert.match(html,/HyTiS Lab 课程首页/);
  for(const name of ['交互课程','调度实验室','实验图表','术语速查','论文与资料'])assert.ok(html.includes(name));
  assert.equal(fs.existsSync(path.join(__dirname,'..','src/talk.js')),false);
  assert.equal(fs.existsSync(path.join(__dirname,'..','src/talk.css')),false);
});
test('导出结果可重复生成，未打包用户文档、主机目录和项目内部配置',()=>{
  const html=offlineDocument();
  assert.equal(offlineDocument(),html);
  assert.doesNotMatch(html,/\.openai\/hosting\.json|appgprj_|[A-Z]:[\\/]Users[\\/]|\.pdf\b|PK\x03\x04/);
  assert.match(html,/doi\.org\/10\.1145\/3712285\.3759771/);
  assert.match(html,/doi\.org\/10\.5281\/zenodo\.16674739/);
});
