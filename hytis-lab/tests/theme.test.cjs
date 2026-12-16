'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=name=>readFileSync(path.join(__dirname,'..',name),'utf8');

function preview({reduced=false,api='normal',width=1280,height=720}={}){
  const props=new Map(),timers=new Set(),views=[];
  const root={dataset:{},style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)}};
  const document={documentElement:root};
  if(api!=='missing')document.startViewTransition=update=>{
    if(api==='throws')throw Error('Capture unavailable');
    let end,skip;
    const view={
      ready:new Promise((_,reject)=>{skip=reject;}),
      finished:new Promise(resolve=>{end=resolve;}),
      update,end,skipped:false,
      skipTransition(){this.skipped=true;skip(Error('Skipped'));end();}
    };
    views.push(view);
    return view;
  };
  const ctx=vm.createContext({
    document,innerWidth:width,innerHeight:height,
    matchMedia:query=>({matches:reduced&&query.includes('prefers-reduced-motion')}),
    setTimeout:f=>{timers.add(f);return f;},clearTimeout:f=>timers.delete(f)
  });
  const theme=vm.runInContext(source('src/motion.js')+'\nMotion.theme',ctx);
  const button={getBoundingClientRect:()=>({left:width-45,top:12.5,width:34,height:34})};
  const switchTo=next=>theme(button,()=>{root.dataset.theme=next;});
  return {props,timers,views,state:root.dataset,switchTo};
}

test('扩散从按钮中心开始，桌面与手机上都能覆盖最远角，结束后清理临时样式',async()=>{
  for(const [width,height] of [[1280,720],[390,844],[2560,1440]]){
    const {switchTo,state,views,props}=preview({width,height});
    switchTo('dark');
    assert.equal(state.theme,undefined);
    assert.equal(state.themeMotion,'reveal');
    assert.equal(props.get('--theme-center'),(width-28)+'px 29.5px');
    assert.ok(parseFloat(props.get('--theme-radius'))>=Math.hypot(width-28,height-29.5));
    views[0].update();
    assert.equal(state.theme,'dark');
    views[0].end();
    await views[0].finished;
    assert.deepEqual(state,{theme:'dark'});
    assert.equal(props.size,0);
  }
});

test('快速切换时，过期的回调不能覆盖新主题或清除新动效',async()=>{
  const {switchTo,state,views,props}=preview();
  switchTo('dark');
  switchTo('light');
  assert.equal(views[0].skipped,true);
  views[1].update();
  views[0].update();
  await views[0].finished;
  assert.deepEqual(state,{theme:'light',themeMotion:'reveal'});
  assert.equal(props.size,2);
  views[1].end();
  await views[1].finished;
  assert.deepEqual(state,{theme:'light'});
  assert.equal(props.size,0);
});

test('减少动态效果时，同步切换且不启动截图或渐变计时器',()=>{
  const {switchTo,state,views,props,timers}=preview({reduced:true});
  for(const next of ['dark','light']){
    switchTo(next);
    assert.deepEqual(state,{theme:next});
    assert.equal(views.length+props.size+timers.size,0);
  }
});

test('浏览器缺少过渡接口或无法开始截图时，使用可打断的配色渐变',()=>{
  for(const api of ['missing','throws']){
    const {switchTo,state,timers,props}=preview({api});
    switchTo('dark');
    assert.deepEqual(state,{theme:'dark',themeMotion:'fade'});
    switchTo('light');
    assert.deepEqual(state,{theme:'light',themeMotion:'fade'});
    assert.equal(timers.size,1);
    for(const end of timers)end();
    assert.deepEqual(state,{theme:'light'});
    assert.equal(props.size,0);
  }
});

test('在样式表前读取深色偏好，浏览器禁用本地存储时可正常启动',()=>{
  const html=source('index.html'),init=html.match(/<script data-theme-init>([\s\S]*?)<\/script>/);
  assert.ok(init&&init.index<html.indexOf('rel="stylesheet"'));
  for(const pref of ['true','false',null,'blocked']){
    const dataset={};
    const localStorage={getItem(key){
      if(pref==='blocked')throw Error('Blocked');
      return key==='hytis.v1.dark'?pref:null;
    }};
    vm.runInNewContext(init[1],{localStorage,document:{documentElement:{dataset}}});
    assert.equal(dataset.theme,pref==='true'?'dark':undefined);
  }
});
