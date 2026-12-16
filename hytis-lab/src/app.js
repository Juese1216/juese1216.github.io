// Navigation and playback. Everything works with file:// and offline.
(() => {
  'use strict';
  const { icon, btn, pad, seg, esc } = UI;
  const { chapters, terms } = Course;
  const $ = s=>document.querySelector(s);
  const dialog = $('#dialog'), main = $('#main');
  const read = (key,fallback) => {
    try { return JSON.parse(localStorage.getItem('hytis.v1.'+key)) ?? fallback; }
    catch { return fallback; }
  };
  const save=(key,v)=>{ try {localStorage.setItem('hytis.v1.'+key,JSON.stringify(v));} catch {} };
  const s={
    page:'lesson', chapter:0, step:0, mode:0, playing:false, speed:1,
    done:new Set([].concat(read('finished',[])).filter(i=>Number.isInteger(i)&&chapters[i])),
    visited:read('seen',{}), dark:read('dark',false), rail:read('compact',false), zoom:1, pos:[0,0],
    focus:false, panel:0, smId:1, tile:0, cell:0, nTiles:5, cacheWave:0, cacheShape:0,
    threshold:1.1, gpu:'H100', metric:0, lab:Gemm.makePlan(Gemm.defaults), labWave:1, labTab:0,
    expanded:false, comparison:'both', round:0, task:null, phase:null, node:0, job:0, groupN:0, pid:0, keep:0, case7:0,
    figure:'f9', term:0, q:'', tab:0, plot:{f1:13,f5:0,f9:5,f10:21,f11:0}, panel10:0
  };
  if(!s.visited || typeof s.visited!=='object') s.visited={};
  const chapter=()=>chapters[s.chapter];
  const total=()=>chapter().steps.length;
  const last=()=>s.step===total()-1;
  const current=()=>chapter().steps[s.step];
  const route=(i,k=0)=>`#/${chapters[i].id}/${k+1}`;
  const append=(value,old)=>{
    try {history[old?'replaceState':'pushState'](null,'',value);}
    catch { if(location.hash!==value) location.hash=value; }
  };
  const labRoute=()=> '#/lab?'+new URLSearchParams(s.lab.c).toString()+'&wave='+(s.labWave+1)+
    (s.labTab?'&detail='+s.labTab:'')+(s.comparison==='both'?'':'&compare='+s.comparison);
  const themeLabel=()=>s.dark?'切换浅色模式':'切换深色模式';
  function applyTheme(){
    document.documentElement.dataset.theme = s.dark?'dark':'light';
    $('meta[name=theme-color]').content = s.dark?'#0c1425':'#f5f7fc';
    const button=$('.theme-btn');
    if(button){
      button.title=themeLabel();
      button.setAttribute('aria-label',button.title);
    }
  }
  let timer, noticeTimer;
  function toast(msg) {
    const el=$('#toast'); el.textContent=msg; el.classList.add('visible');
    clearTimeout(noticeTimer); noticeTimer=setTimeout(()=>el.classList.remove('visible'),2300);
  }
  function noteStep(){
    const prev = Array.isArray(s.visited[s.chapter]) ? s.visited[s.chapter] : [];
    s.visited[s.chapter]=Array.from(new Set([...prev,s.step]));
    save('seen',s.visited); save('chapter',s.chapter); save('step.'+s.chapter,s.step);
  }
  function updateTitle(){
    const match={lab:'调度实验室',terms:'术语速查',figures:Paper.items[s.figure]?.name,paper:'论文与资料'};
    document.title=(match[s.page]||chapter().title)+' · HyTiS Lab';
  }
  function anchor(page){
    switch(page){
      case 'figures':{
        const query=new URLSearchParams();
        if(s.figure==='t2')query.set('case',Mechanisms.workload(s.figureDemo).caseNo);
        if(s.tab)query.set('source','1');
        return '#/figures/'+s.figure+(query.toString()?'?'+query:'');
      }
      case 'terms':return '#/terms/'+encodeURIComponent(terms[s.term][0]);
      case 'lesson':return route(s.chapter,s.step);
      case 'lab':return labRoute();
      default:return '#/'+page;
    }
  }
  function rememberStudy(){
    if(s.page==='lesson'||s.page==='lab'){
      s.origin={page:s.page,label:s.page==='lesson'?'回到'+chapter().title:'回到实验室',y:main.scrollTop||scrollY};
    }
  }
  function visit(page,replace=false){
    if(page==='terms'||page==='paper'||page==='figures')rememberStudy();
    stop();closeModal();
    if(page!=='figures'||s.page!=='figures')setFocusMode(false);
    s.page=page;append(anchor(page),replace);renderAll();
  }
  function figure(id='f9',showSource=false){
    if(!Paper.valid(id))id='f9';
    s.figure=id;s.tab=showSource?1:0;s.figureDemo=Paper.defaultView(id);
    visit('figures',s.page==='figures');
  }
  function glossary(id){
    const same=s.page==='terms';
    if(!same||!id){s.category=0;s.q='';}
    s.term=Guide.find(id);
    if(id&&same){updateTermList(false,true);return;}
    visit('terms',same);
    if(!id&&innerWidth>700)$('#term-search')?.focus();
  }
  function updateTermList(filter=false,scroll=false){
    const hits=Guide.results(s);
    if(hits.length&&(filter||!hits.some(item=>item.i===s.term)))s.term=hits[0].i;
    $('#term-list').innerHTML=Guide.entries(s,hits);
    $('#term-info').innerHTML=Guide.detail(s,hits);
    attachReading();
    $('#term-info').scrollTop=0;
    if(filter)$('#term-list').scrollTop=0;
    if(scroll||filter){
      append(anchor('terms'),true);
      const chosen=$('.term-entry.chosen');
      if(chosen&&innerWidth>700)chosen.scrollIntoView({block:'nearest'});
      if(scroll&&innerWidth<=700)$('#term-info').scrollIntoView({block:'start'});
    }
  }
  function parseLocation(){
    stop(); closeModal(); setFocusMode(false);
    const [p,query]=location.hash.replace(/^#\/?/,'').split('?');
    const [id,step]=p.split('/');
    const q=Object.fromEntries(new URLSearchParams(query));
    const lastChapter=Number(read('chapter',0));
    if(Number.isInteger(lastChapter)&&chapters[lastChapter])s.chapter=lastChapter;
    s.step=Math.min(total()-1,Math.max(0,Math.trunc(+read('step.'+s.chapter,0)||0)));
    if(id==='lab'){
      s.page='lab';s.lab=Gemm.makePlan(q);
      s.labTab=[1,2,3].includes(+q.detail)?+q.detail:0;
      s.comparison=['base','hybrid'].includes(q.compare)?q.compare:'both';
      s.labWave=Math.min(s.lab.base.count-1,Math.max(0,Math.floor(+q.wave||s.lab.base.count)-1));
    }else if(id==='figures'){
      s.page='figures';s.figure=Paper.valid(step)?step:'f9';s.tab=+(q.source||q.original)===1?1:0;
      s.figureDemo=Paper.defaultView(s.figure,q.case);
    }else if(id==='terms'){
      s.page='terms';s.category=0;s.q='';
      try{s.term=Guide.find(decodeURIComponent(step||''));}catch{s.term=0;}
    }else if(id==='paper')s.page='paper';
    else{
      const i=chapters.findIndex(c=>c.id===id);
      s.chapter=i<0?0:i;
      s.step=i<0?0:Math.min(total()-1,Math.max(0,Math.floor(Number(step)||1)-1));
      // Empty, obsolete and unknown routes all open the first lesson, without an extra history entry.
      if(i<0)append(route(0),true);
      s.page='lesson';stepDefaults();noteStep();
    }
    renderAll();
  }

  function stepDefaults(changeChapter=true){
    s.phase=null; s.task=null;
    if (changeChapter){s.node=0;s.case7=0;s.job=0;s.round=0;s.groupN=0;s.pid=0;s.keep=0;}
    if (s.chapter===1 && s.step===5 && changeChapter) s.tile=1;
    if(changeChapter) {s.mode=0; s.panel=0; s.zoom=1; s.pos=[0,0]; s.cacheWave=0; }
    if (s.chapter!==5 || s.step!==3) s.cacheShape=0;
    if (s.chapter===1 && s.step===0) {s.tile=0; s.cell=0;}
    if (s.chapter===2 && s.step===3) s.nTiles=5;
    if (s.chapter===7) s.metric=0;
  }
  function go(i,k,viaPlayer=false){
    if (!chapters[i]) return;
    if (!viaPlayer) stop();
    const changed=i!==s.chapter || s.page!=='lesson';
    if(changed) setFocusMode(false);
    closeModal();
    s.page='lesson'; s.chapter=i;
    s.step=Math.max(0,Math.min(total()-1,Math.floor(k)||0));
    stepDefaults(changed); noteStep();
    append(route(s.chapter,s.step), !changed);
    if (changed) renderAll();
    else { closeDrawer(); updateLesson(); }
    $('#announce').textContent=`${chapter().title}，第 ${s.step+1} 步，${current().title}`;
    if (viaPlayer && last()) stop();
  }
  function goLab(reset=false) {
    stop(); closeModal(); setFocusMode(false);
    if (reset) { s.lab=Gemm.makePlan(Gemm.defaults); s.labTab=0; s.labWave=1; s.comparison='both'; }
    append(labRoute(),s.page==='lab'); s.page='lab'; renderAll();
  }
  function renderHeader() {
    const navLink=(page,href,action,ic,label)=>`<a href="${href}" data-action="${action}" ${s.page===page?'aria-current="page"':''} aria-label="${label}">${icon(ic,18)}<span>${label}</span></a>`;
    $('#header').innerHTML=`<div class="brand-area">
      ${btn('drawer','menu',s.page==='figures'?'打开图表目录':'打开课程目录','','toggle-drawer',21)}
      <a class="brand" href="${route(0)}" data-action="chapter" data-value="0" aria-label="HyTiS Lab 课程首页"><img src="mark.svg" width="36" height="36" alt=""><span>HyTiS <b>Lab</b></span></a>
    </div>
    <nav class="top-nav" aria-label="主导航">
      ${navLink('lesson',route(s.chapter,s.step),'learn','book','交互课程')}
      ${navLink('lab','#/lab','lab','flask','调度实验室')}
      ${navLink('figures','#/figures/f9','figures','chart','实验图表')}
      ${navLink('terms','#/terms','terms','dict','术语速查')}
      ${navLink('paper','#/paper','paper','paper','论文与资料')}
    </nav>
    <div class="tools">
      ${btn('keyboard','keyboard','键盘快捷键（?）','','kbd-btn',20)}
      <button type="button" class="icon-btn theme-btn" data-action="theme" aria-label="${themeLabel()}" title="${themeLabel()}">
        ${icon('moon',20)}${icon('sun',20)}
      </button>
    </div>`;
  }

  function renderNav(){
    document.body.classList.toggle('rail',!!s.rail && s.page==='lesson');
    if(s.page==='figures'){$('#nav').innerHTML=Paper.nav(s);return;}
    const groups = [[0,3,'计算基础'],[3,7,'调度优化'],[7,8,'实验分析']];
    $('#nav').innerHTML=`<div class="nav-title"><strong>课程目录</strong>
        ${btn('rail','panel',s.rail?'展开目录':'收起目录','','rail-btn')}
        ${btn('drawer','close','关闭课程目录','','drawer-x')}
      </div>
      <nav class="outline" aria-label="章节列表">
      ${groups.map(([a,b,group])=>`<section><h2>${group}</h2>${chapters.slice(a,b).map((item,j)=>{
        const i=a+j, active=s.chapter===i&&s.page!=='lab';
        return `<a class="chapter ${active?'active':''}" ${active?'aria-current="page"':''} title="${pad(i+1)}  ${item.title}" href="${route(i)}" data-action="chapter" data-value="${i}">
          ${icon(item.icon,19)}<span>${item.title}</span>${s.done.has(i)?`<i class="complete">${icon('check',13)}</i>`:`<small>${pad(i+1)}</small>`}</a>`;
      }).join('')}</section>`).join('')}
      </nav>
      <div class="nav-foot">
        <div class="progress-txt">课程进度 <span><b>${s.done.size}</b> / ${chapters.length}</span></div>
        <div class="progress-meter" role="progressbar" aria-label="已完成章节" aria-valuenow="${s.done.size}" aria-valuemin="0" aria-valuemax="8">${chapters.map((c,i)=>`<span class="${s.done.has(i)?'done':''}"></span>`).join('')}</div>
        <button class="resume" data-action="progress">${icon('flag',15)}查看学习记录</button>
      </div>`;
  }
  function renderAll(){
    Motion.detach();Charts.endTour();
    closeDrawer(); updateTitle(); renderHeader(); renderNav();
    document.body.classList.toggle('lab-page',s.page==='lab');
    document.body.dataset.page=s.page;
    if(s.page==='terms'){
      main.innerHTML=Guide.dictionary(s);
      attachReading();
      if(innerWidth>700) $('.term-entry.chosen')?.scrollIntoView({block:'nearest'});
    }else if(s.page==='figures'){
      main.innerHTML=Paper.figure(s);
      attachFigure();
      $('#nav .active')?.scrollIntoView({block:'nearest'});
    }
    else if(s.page==='paper'){main.innerHTML=Paper.page(s);attachReading();}
    else if(s.page==='lab') {
      main.innerHTML=Lab.shell(s);
      renderLab();
    } else {
      main.innerHTML=`<div class="course-top">
        <div class="course-name"><h1>${chapter().title}</h1><span>${chapter().en}</span></div>
        <div class="course-actions">
          <button class="ref" data-action="source" title="查看对应的交互图解与论文出处"></button>
          <button class="button quiz" data-action="quiz">${icon('quiz',17)}随堂测验</button>
        </div>
      </div>
      <div class="lesson-layout">
        <section class="stage card" aria-label="互动演示">
          <div class="stage-toolbar"></div>
          <div id="scene"></div>
          <div id="player"></div>
        </section>
        <aside class="side">
          <article id="guide" class="card"></article>
          <section id="steps" class="card"></section>
        </aside>
      </div>`;
      updateLesson();
    }
    main.scrollTop=0;
    if (scrollY>0) window.scrollTo(0,0);
  }
  function rich(text){
    return text.replace(/\[\[(.+?)\]\]/g,(_,inner)=>{
      const [label,id=label]=inner.split('|');
      return `<button type="button" class="inline-term" data-action="term" data-value="${id}" title="查看术语">${label}</button>`;
    });
  }
  function updateLesson(){
    const count=total(), k=s.step, st=current();
    $('[data-action="learn"]').href=route(s.chapter,k);
    const fig=Paper.related(s),ref=$('.course-actions .ref');
    ref.dataset.value=fig;ref.innerHTML=icon('paper',15)+Paper.items[fig].label+' 图解';
    const previous=$('#guide');
    previous.innerHTML=`<div class="guide-counter"><span>步骤 <b>${pad(k+1)}</b> <em>/ ${pad(count)}</em></span>
        <div class="step-bars">${chapter().steps.map((_,i)=>`<span class="${i<=k?'filled':''}"></span>`).join('')}</div>
      </div>
      <div class="step-story" key="${k}">
        <h2>${st.title}</h2>
        <p>${rich(st.body)}</p>
        <div class="insight">${icon('bulb',18)}<div><strong>${s.chapter===7?'读图提示':'观察提示'}</strong><p>${st.observe}</p></div></div>
      </div>
      <div class="guide-buttons">
        <button class="button" data-action="prev" ${!k?'disabled':''}>上一步</button>
        <button class="button primary" data-action="${last()?'finish':'next'}">${!last()?'下一步':s.chapter===7?'完成课程':s.done.has(s.chapter)?'进入下一章':'完成并进入下一章'}</button>
      </div>`;
    previous.scrollTop=0;
    renderSteps();
    renderStage(); renderPlayer();
  }
  function renderSteps(){
    const k=s.step,[name,lines]=Course.companion(s);
    const sync=s.chapter!==0&&s.chapter!==7;
    const header=`<div class="step-heading">${icon(s.panel?'code':'list',18)}<h2>${s.panel?name:'本章步骤'}</h2>
      <button data-action="panel">${icon(s.panel?'list':name==='伪代码'?'code':'stats',15)}${s.panel?'本章步骤':name}</button></div>`;
    if(s.panel) {
      const item=(line,i)=>sync?
        `<button class="code-line" data-action="goto-step" data-value="${i}" ${i===k?'aria-current="step"':''}><small>${i+1}</small><code>${esc(line)}</code></button>`:
        `<div class="code-line"><code>${esc(line)}</code></div>`;
      $('#steps').innerHTML=header+`<div class="code-list">${lines.map(item).join('')}</div>`;
      scrollCurrent();
      return;
    }
    $('#steps').innerHTML=header+`
      <ol>${chapter().steps.map((v,i)=>{
        const checked=i!==k&&(s.visited[s.chapter]?.includes?.(i)||s.done.has(s.chapter));
        return `<li class="${i===k?'active':checked?'seen':''}"><button data-action="goto-step" data-value="${i}" ${i===k?'aria-current="step"':''}><span>${checked?icon('check',12):i+1}</span>${v.label}${i===k?icon('play',12):''}</button></li>`;
      }).join('')}</ol>`;
    scrollCurrent();
  }
  function scrollCurrent(){
    const steps=$('#steps'),line=steps.querySelector('li.active,[aria-current="step"]');
    if(!line||steps.clientHeight>=steps.scrollHeight)return;
    const r=steps.getBoundingClientRect(),a=line.getBoundingClientRect();
    if(a.bottom>r.bottom-4)steps.scrollTop+=a.bottom-r.bottom+5;
    if(a.top<r.top+3)steps.scrollTop-=r.top-a.top+5;
  }
  function renderStage(){
    Charts.endTour();
    const scene=Scenes.render(s);
    $('.stage-toolbar').innerHTML=`<div class="view-controls">${scene.controls}</div>
      <div class="view-tools">${scene.zoom?`<div class="zoom">
        ${btn('minus','minus','缩小')}<button class="scale" data-action="fit" title="重置缩放与位置">${Math.round(s.zoom*100)}%</button>${btn('plus','plus','放大')}</div><span class="vline"></span>`:''}
      ${btn('focus',s.focus?'small':'full',s.focus?'退出专注模式（Esc）':'专注模式（F）')}</div>`;
    const holder=$('#scene');
    holder.className=scene.css||'';
    holder.innerHTML=scene.zoom?`<div class="viewport"><div class="zoomed">${scene.html}</div></div>${scene.footer||''}`:scene.html;
    if(scene.zoom) setZoom(s.zoom);
    const svg=holder.querySelector('svg.art');
    Motion.attach(holder,matchMedia('(prefers-reduced-motion:reduce)').matches,s.speed);
    if (svg && matchMedia('(prefers-reduced-motion:reduce)').matches) svg.pauseAnimations?.();
  }
  function setZoom(z){
    const el=$('.zoomed');
    if (!el) return;
    s.zoom=Math.max(.75,Math.min(2.5,z));
    if(s.zoom<=1) s.pos=[0,0];
    s.pos=s.pos.map((v,i)=>Math.sign(v)*Math.min(Math.abs(v),Math.max(0,(s.zoom-.7)*[el.clientWidth,el.clientHeight][i]/2)));
    el.style.transform=`translate(${s.pos[0]}px,${s.pos[1]}px) scale(${s.zoom})`;
    el.parentElement.classList.toggle('grab',s.zoom>1);
    $('.scale').textContent=`${Math.round(s.zoom*100)}%`;
    $('.scale').toggleAttribute('data-default',s.zoom===1);
    $('[data-action="minus"]').disabled=s.zoom<=.75;
    $('[data-action="plus"]').disabled=s.zoom>=2.5;
  }
  function renderPlayer(){
    const lab=s.page==='lab', k=lab?s.labWave:s.step, count=lab?s.lab.base.count:total();
    const p=$('#player'); if(!p) return;
    if (p.dataset.count===String(count)) {
      const slider=p.querySelector('[data-input="seek"]');
      slider.value=k+1;
      slider.style.setProperty('--pct',(count>1?k*100/(count-1):100)+'%');
      p.querySelector('.timeline b').textContent=k+1;
      p.querySelector('[data-action="prev"]').disabled=k===0;
      p.querySelector('[data-action="next"]').disabled=k===count-1;
      const play=p.querySelector('[data-action="play"]');
      const label=s.playing?'暂停（空格）':'播放（空格）';
      if(play.title!==label){
        play.title=label;play.setAttribute('aria-label',label);
        play.innerHTML=icon(s.playing?'pause':'play',19);
      }
      return;
    }
    p.dataset.count=count;
    p.innerHTML=`<div class="controls">
      ${btn('play',s.playing?'pause':'play',s.playing?'暂停（空格）':'播放（空格）',count===1?'disabled':'','play-btn',19)}
      ${btn('prev','prev',lab?'上一波':'上一步（←）',k===0?'disabled':'')}
      ${btn('next','next',lab?'下一波':'下一步（→）',k===count-1?'disabled':'')}
      </div>
      <div class="timeline">
        <input type="range" min="1" max="${Math.max(2,count)}" value="${k+1}" aria-label="${lab?'选择波次':'选择步骤'}" data-input="seek" style="--pct:${count>1?k*100/(count-1):100}%" ${count===1?'disabled':''}>
        <span><b>${k+1}</b> / ${count}</span>
      </div>
      <div class="end-tools"><label class="speed"><select aria-label="播放速度" data-input="speed">${[0.5,1,1.5,2].map(v=>`<option value="${v}" ${v===s.speed?'selected':''}>${v}×</option>`).join('')}</select>${icon('down',14)}</label>
      ${btn('reset-step','reset',lab?'回到第一波':'从头开始（R）','','',18)}</div>`;
  }

  function stop() {
    clearTimeout(timer);
    if (!s.playing) return;
    s.playing=false;
    if($('#player')) renderPlayer();
  }
  function tick(){
    clearTimeout(timer);
    if(!s.playing) return;
    const lab=s.page==='lab';
    timer=setTimeout(()=>{
      if(!s.playing) return;
      if(lab) {
        seekLab(s.labWave+1,true);
        if(s.labWave>=s.lab.base.count-1) stop();
      } else go(s.chapter,s.step+1,true);
      tick();
    },(lab?1050:Math.max(6700,Number($('#scene [data-duration]')?.dataset.duration||0)+200))/s.speed);
  }
  function togglePlay(){
    const lab=s.page==='lab';
    if (s.playing) return stop();
    if (lab && s.lab.base.count===1) return;
    if(lab && s.labWave===s.lab.base.count-1) seekLab(0);
    if(!lab && last()) go(s.chapter,0);
    s.playing=true; renderPlayer(); tick();
  }
  function seek(k){
    stop();
    if(s.page==='lab') return seekLab(k);
    if(k>=0 && k<total()) go(s.chapter,k);
  }
  function setFocusMode(v) {
    s.focus=v; document.body.classList.toggle('focus-mode',v);
    if(v) closeDrawer();
    if(s.page==='figures'){
      const b=$('.atlas-back [data-action="focus"]');
      if(b)b.outerHTML=Paper.focusButton(v);
      main.scrollTop=0;
      if(scrollY>0)window.scrollTo(0,0);
    }
    if($('.stage-toolbar')) {
      const el=$('[data-action="focus"]');
      if(el) el.outerHTML=btn('focus',v?'small':'full',v?'退出专注模式（Esc）':'专注模式（F）');
    }
  }
  function renderLab() {
    const keepMath=$('.layout-math')?.open;
    $('#lab-visual').innerHTML=Lab.visual(s);
    $('#lab-detail').innerHTML=Lab.details(s);
    if(keepMath&&$('.layout-math'))$('.layout-math').open=true;
    Lab.refresh(s);
    renderPlayer();
  }
  function updateLab(patch,bindInputs=false){
    stop();
    const c={...s.lab.c,...patch};
    if(!('lo' in patch)&&Object.keys(patch).some(k=>!['k','bk'].includes(k))) c.lo='auto';
    s.lab=Gemm.makePlan(c); s.labWave=s.lab.base.count-1;
    if(bindInputs) Lab.replaceInputs(s);
    renderLab(); append(labRoute(),true);
  }
  function seekLab(k,auto=false){
    if(!auto) stop();
    s.labWave=Math.max(0, Math.min(s.lab.base.count-1,k));
    $('#lab-visual').innerHTML=Lab.visual(s);
    renderPlayer(); append(labRoute(),true);
  }
  function markDone(){
    s.done.add(s.chapter); save('finished',[...s.done]); renderNav();
  }
  function finish(){
    markDone();
    if(s.chapter<chapters.length-1) go(s.chapter+1,0);
    else progress();
  }
  const closeDrawer=()=>document.body.classList.remove('drawer-open');
  const closeModal=()=>{ if(dialog.open) dialog.close(); };
  function modal(title,content,kind='',ic='book'){
    stop(); closeDrawer();
    dialog.className=kind;
    dialog.innerHTML=`<div class="modal-heading"><h2 id="modal-title">${icon(ic,21)}${title}</h2>${btn('close','close','关闭','','',21)}</div><div class="modal-body">${content}</div>`;
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }

  function progress(){
    const count=s.done.size;
    modal('学习记录',`<h3 class="progress-title">已完成 ${count} / 8 章</h3><p>在最后一步完成章节或答对随堂测验，即可记录进度。记录保存在当前浏览器中。</p>
      <div class="jump-list">${chapters.map((v,i)=>`<button data-action="jump" data-value="${i},${+read('step.'+i,0)||0}">${pad(i+1)}　${v.title}<small>${s.done.has(i)?'已完成':s.visited[i]?.length?'已读 '+s.visited[i].length+' / '+v.steps.length:'未开始'}</small></button>`).join('')}</div>
      <button data-action="${count===8?'lab':'resume'}" class="button primary wide">${count===8?'进入调度实验室':'继续未完成章节'}</button>`,'','flag');
  }
  function quiz(value=null){
    const q=chapter().quiz, correct=value===q.answer;
    modal('随堂测验',`<span class="tag blue">${chapter().title}</span><h3 class="question">${q.question}</h3>
      <div class="choices">${q.options.map((t,i)=>`<button class="${value===i?(correct?'correct':'wrong'):''}" data-action="answer" data-value="${i}"><b>${'ABC'[i]}</b><span>${t}</span></button>`).join('')}</div>
      ${value===null?'':`<div class="feedback ${correct?'good':''}" role="status"><strong>${correct?'回答正确，已完成本章':'再想一想'}</strong><p>${q.reason}</p></div>`}
      ${correct?`<button data-action="finish" class="button primary wide">${s.chapter===7?'查看学习记录':'进入下一章'}</button>`:''}`,'quiz-dialog','quiz');
    if(correct) {markDone();updateLesson();}
  }
  function keys(){
    const reading=[['播放或暂停图解','P'],['重播当前图解','R']];
    const common=[[s.page==='terms'?'定位到术语搜索':'打开术语速查','/'],['显示快捷键','?']];
    const rows={
      terms:reading,paper:reading,
      lab:[['上一波 / 下一波','←','→'],['逐波播放或暂停','Space'],['回到第一波','R'],['暂停或继续分配动画','P']],
      figures:[['上一张 / 下一张','←','→'],['用翻页笔切换图表','PgUp','PgDn'],
        ...(s.tab?[]:[['播放或暂停图解、读图演示','P']]),['切换图表专注模式','F']],
      lesson:[['上一步 / 下一步','←','→'],['自动播放或暂停','Space'],['回到本章第一步','R'],['切换专注模式','F'],['播放或暂停图解、读图演示','P']]
    }[s.page]||[];
    rows.push(...common);
    rows.push([s.focus?'退出专注模式':
      ['terms','paper','figures'].includes(s.page)?'返回学习页面':'关闭弹窗或目录','Esc']);
    modal('键盘快捷键',`<div class="keylist">${rows.map(([label,...codes])=>`<div>${label}<span>${codes.map(x=>`<kbd>${x}</kbd>`).join('')}</span></div>`).join('')}</div>`,'shortcuts','keyboard');
  }

  const fromInput=t=>{
    const v=+t.value;
    switch(t.dataset.input){
      case 'speed': s.speed=v;Motion.speed(v);tick();break;
      case 'figure-choice':figure(t.value);break;
      case 'workload':{
        const key=t.dataset.key;
        Mechanisms.chooseWorkload(s.figureDemo,key,v);
        repaint();
        $('.sample-controls [data-key="'+key+'"]')?.focus({preventScroll:true});
        break;
      }
      case 'motion':stop();Motion.seek(v/1000);break;
      case 'tiles':stop();s.nTiles=v; Scenes.updateWaveChart(s);if(s.panel)renderSteps();break;
      case 'plot':plotAt(t.dataset.id,v);break;
      case 'seek':
        if(s.page==='lab') seekLab(v-1);
        else seek(v-1);
        break;
      case 'threshold':s.threshold=v;renderStage();break;
      case 'lab-number':
      case 'lab-range':
      case 'lab-choice':{
        const key=t.dataset.key;
        if(t.value!=='' && (t.type!=='number'||t.validity.valid)) updateLab({[key]: t.dataset.input==='lab-choice'?t.value:v});
        break;
      }
    }
  };
  let drag=null, ignoreClick=false;
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.viewport')||s.zoom<=1||e.button!==0) return;
    drag={x:e.clientX, y:e.clientY, start:[...s.pos], id:e.pointerId, target:e.target.closest('.viewport')};
  });
  document.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>4||drag.moved){
      if(!drag.moved) drag.target.setPointerCapture(e.pointerId);
      drag.moved=true; s.pos=[drag.start[0]+dx,drag.start[1]+dy];setZoom(s.zoom);
    }
  });
  function release(e) {
    if(drag&&drag.id===e.pointerId){
      if(drag.moved){ ignoreClick=true;setTimeout(()=>ignoreClick=false,70); }
      drag=null;
    }
  }
  document.addEventListener('pointerup',release);
  document.addEventListener('pointercancel',release);
  const activeState=()=>s.page==='figures'&&!Charts.ids.includes(s.figure)?s.figureDemo:s;
  function attachReading(){
    const el=$('.reading-sketch');
    if(el)Motion.attach(el,matchMedia('(prefers-reduced-motion:reduce)').matches,1);
    else Motion.detach();
  }
  function attachFigure(){
    Motion.detach();
    if(!$('.live-figure'))return;
    Motion.attach($('.live-figure'),matchMedia('(prefers-reduced-motion:reduce)').matches,1);
  }
  function repaint(){
    if(s.page==='figures'){
      $('.live-figure').outerHTML=Paper.live(s.figure,s.figureDemo);
      attachFigure();
      if(s.figure==='t2')append(anchor('figures'),true);
    }
    else {renderStage();if(s.panel)renderSteps();}
  }
  function plotAt(id,index){
    const g=activeState();
    stop();Charts.endTour();g.plot[id]=Math.max(0,Math.min((Charts.count(id,g)||6)-1,index));Charts.refresh(g);
  }
  function updateChartView(){
    stop();Charts.endTour();
    if(s.page==='lesson')repaint();
    else {
      const chart=main.querySelector('[data-chart]');
      if(chart)chart.outerHTML=Charts.chart(chart.dataset.chart,s);
    }
  }
  function pauseScene(){
    const host=$('#scene, #lab-visual');
    if(!host)return;
    const live=[...host.querySelectorAll('svg')].filter(el=>el.querySelector('animate,animateMotion,animateTransform'));
    const effects=(host.getAnimations?.({subtree:true})||[]).filter(a=>a.playState!=='finished');
    const play=live.length?live[0].animationsPaused():effects.some(a=>a.playState==='paused');
    live.forEach(el=>play?el.unpauseAnimations():el.pauseAnimations());
    effects.forEach(a=>play?a.play():a.pause());
    if(live.length||effects.length)toast(play?'图内动画已继续':'图内动画已暂停，再按 P 继续');
  }
  const actions={
    'motion-play':()=>{stop();if($('[data-chart]'))actions['plot-play']();else if($('.animation-strip'))Motion.toggle();else pauseScene();},
    'plot-play':()=>{stop();Charts.toggleTour(activeState(),s.page==='lesson'?s.speed:1);},
    'motion-reset':()=>{stop();Motion.reset();},
    skip:()=>main.focus(),
    panel:()=>{s.panel=1-s.panel;renderSteps();},
    'select-sm':v=>{s.smId=+v;go(0,1);},
    'select-tensor':v=>{s.smId=+v;go(0,2);},
    category:v=>{
      s.category=+v;
      document.querySelectorAll('[data-action="category"]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.value===s.category)));
      updateTermList(true);
    },
    'choose-term':v=>{s.term=+v;updateTermList(false,true);},
    'paper-concept':v=>{
      s.paperConcept=+v;
      $('.paper-brief').outerHTML=Sketches.overview(s.paperConcept);
      attachReading();
    },
    'back-study':()=>{
      const origin=s.origin;
      visit(origin?.page||'lesson');
      if(origin?.y){main.scrollTop=origin.y;if(innerWidth<=900)window.scrollTo(0,origin.y);}
    },
    paper:()=>visit('paper'),
    figures:()=>figure('f9'),
    figure:v=>figure(v),
    source:v=>figure(v),
    'fig-prev':()=>{const i=Paper.allIds.indexOf(s.figure);if(i>0)figure(Paper.allIds[i-1],s.tab===1);},
    'fig-next':()=>{const i=Paper.allIds.indexOf(s.figure);if(i<Paper.allIds.length-1)figure(Paper.allIds[i+1],s.tab===1);},
    'fig-tab':v=>{Charts.endTour();s.tab=+v;append(anchor('figures'),true);$('.atlas').outerHTML=Paper.figure(s);attachFigure();},
    method:v=>Motion.seek((+v+.5)/Evidence.t1.length),
    'sample-lab':()=>{
      const {m,n,k}=Mechanisms.workload(s.figureDemo);
      s.lab=Gemm.makePlan({...Lab.cases.grouped,m,n,k});
      s.labWave=s.lab.base.count-1;s.labTab=0;s.comparison='both';goLab();
      toast('已载入 M、N、K。这里按 114 个 SM 和 128 × 128 大块试排。');
    },
    learn:()=>s.page==='lesson'?closeDrawer():go(s.chapter,s.step),
    chapter:v=>go(+v,0), jump:v=>go(...v.split(',').map(Number)),
    'goto-step':v=>go(s.chapter,+v),
    prev:()=>seek((s.page==='lab'?s.labWave:s.step)-1),
    next:()=>seek((s.page==='lab'?s.labWave:s.step)+1),
    'reset-step':()=>seek(0), play:togglePlay,
    theme:(_,button)=>{
      s.dark=!s.dark;
      save('dark',s.dark);
      Motion.theme(button,applyTheme);
    },
    drawer:()=>document.body.classList.toggle('drawer-open'),
    rail:()=>{s.rail=!s.rail;save('compact',s.rail);renderNav();},
    close:closeModal, 'keyboard':keys, quiz:()=>quiz(), answer:v=>quiz(+v), finish, progress,
    resume:()=>{const i=chapters.findIndex((_,i)=>!s.done.has(i));go(i,read('step.'+i,0));},
    terms:()=>glossary(), term:v=>glossary(v),
    focus:()=>setFocusMode(!s.focus),
    plus:()=>setZoom(s.zoom+.25),minus:()=>setZoom(s.zoom-.25),fit:()=>{s.pos=[0,0];setZoom(1);},
    mode:v=>{stop();s.mode=+v;s.pos=[0,0];s.zoom=1;renderStage();},
    ...Object.fromEntries(['task','phase','node','job','case7','round','groupN','pid','keep','strategy','layoutMode','nt'].map(key=>[key,v=>{
      stop();const g=activeState();g[key]=+v;
      if(key==='phase')g.task=null;
      if(key==='task')g.phase=0;
      if(key==='strategy'){g.phase=null;g.task=null;}
      if(key==='layoutMode'){g.cacheShape=0;g.cacheWave=0;}
      repaint();
      if(key==='node')Motion.seek((g.node+.5)/6);
      if(key==='task')Motion.seek(1);
      if(key==='phase'&&g.phase)Motion.seek(g.phase===1?.2:.74);
    }])),
    'try-case':()=>{
      const {params,candidate}=Mechanisms.scenario(activeState().case7);
      s.lab=Gemm.makePlan({...params,lo:candidate.valid?params.lo:'auto'});
      s.labTab=1;s.labWave=s.lab.base.count-1;s.comparison='both';goLab();
      if(!candidate.valid)toast('C1 需要 6 个任务，已在候选列表中标出。图中显示可行组合。');
    },
    tile:v=>{stop();const g=activeState();g.tile=+v;g.cell=0;if(s.page==='lesson'&&!s.step)go(1,1);else repaint();},
    cell:v=>{
      stop();
      const row=Math.floor(+v/6),col=+v%6;
      s.tile=Math.floor(row/2)*3+Math.floor(col/2);
      s.cell=row%2*2+col%2;
      renderStage();if(s.panel)renderSteps();
    },
    'tile-count':v=>{stop();s.nTiles=+v;Scenes.updateWaveChart(s);if(s.panel)renderSteps();},
    'cache-wave':v=>{stop();activeState().cacheWave=+v;repaint();},
    'cache-shape':v=>{stop();activeState().cacheShape=+v;repaint();},
    threshold:v=>{stop();s.threshold=+v;renderStage();if(s.panel)renderSteps();},
    gpu:v=>{activeState().gpu=v;updateChartView();},metric:v=>{activeState().metric=+v;updateChartView();},
    panel10:v=>{activeState().panel10=+v;updateChartView();},
    scatter:v=>{activeState().plot.f11=+v;activeState().marker=-1;updateChartView();},
    marker:v=>{Charts.endTour();activeState().marker=+v;Charts.refresh(activeState());},
    plot:v=>{const [id,i]=v.split(',');plotAt(id,+i);},
    'plot-back':id=>plotAt(id,activeState().plot[id]-1),
    'plot-next':id=>plotAt(id,activeState().plot[id]+1),
    lab:()=>goLab(), 'lab-start':()=>goLab(true),
    'lab-preset':v=>updateLab(Lab.presets[+v][1],true),
    'expand-params':()=>{s.expanded=!s.expanded;Lab.replaceInputs(s);Lab.refresh(s);},
    'lab-compare':v=>{s.comparison=v;$('#lab-visual').innerHTML=Lab.visual(s);append(labRoute(),true);},
    'lab-case':v=>{
      s.labTab=v==='longK'?2:3;
      if(s.page==='lab')updateLab(Lab.cases[v],true);
      else {
        s.lab=Gemm.makePlan(Lab.cases[v]); s.labWave=s.lab.base.count-1;
        s.comparison='both';goLab();
      }
    },
    'lab-layout':v=>{s.labTab=3;updateLab({layout:v},true);},
    'lab-tab':v=>{s.labTab=+v;$('#lab-detail').innerHTML=Lab.details(s);append(labRoute(),true);},
    'lab-lo':v=>{updateLab({lo:v});},
    'lab-reset':()=>{s.labTab=0;s.comparison='both';updateLab(Gemm.defaults,true);},
    'lab-tick':v=>seekLab(+v),
    'lab-info':()=>modal('调度模型与限制',Lab.info(s),'paper-modal','info'),
    inspect:v=>{
      const [hy,i]=v.split(',').map(Number);
      modal('任务映射',Lab.inspect(s,!!hy,i),'inspection','target');
    },
    'lab-adjust':v=>{
      const [key,dx]=v.split(','),delta=+dx,val=s.lab.c[key];
      updateLab({[key]:val===1&&delta>1?delta:val+delta},true);
    },
    'copy':async()=>{
      try { await navigator.clipboard.writeText(location.href);toast('已复制实验链接'); }
      catch {modal('实验链接',`<p>复制下面的地址，可重新打开这组参数。</p><input class="copy-url" readonly value="${esc(location.href)}">`,'','link');$('.copy-url').select();}
    }
  };
  function refocus(node) {
    const a=node.dataset.action, val=node.dataset.value;
    const nodes=[...document.querySelectorAll('[data-action="'+a+'"]')];
    const next=nodes.find(el=>el.dataset.value===val&&!el.disabled && el.getClientRects().length);
    next?.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    if(ignoreClick) return;
    if(e.target===dialog) {
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) closeModal();
      return;
    }
    let el=e.target.closest('[data-action]');
    // During a full-page capture some browsers send a second click to <html>.
    if(e.target===document.documentElement&&e.target.dataset.themeMotion==='reveal'&&!dialog.open){
      const button=$('.theme-btn'), r=button?.getBoundingClientRect();
      if(r?.width&&e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom){
        el=button;
        button.focus({preventScroll:true});
      }
    }
    if(!el||el.disabled||e.defaultPrevented || (el.tagName==='A'&&(e.ctrlKey||e.metaKey||e.shiftKey))) return;
    const fn=actions[el.dataset.action];
    if(fn){
      e.preventDefault(); fn(el.dataset.value,el);
      if(e.detail===0 && !el.isConnected && !dialog.open) refocus(el);
    }
  });
  document.addEventListener('input',e=>{
    const t=e.target;
    if(t.id==='term-search'){s.q=t.value;updateTermList(true);return;}
    if(!t.dataset.input) return;
    fromInput(t);
  });
  document.addEventListener('change',e=>{
    const t=e.target;
    if(t.dataset.input==='lab-number'){
      const key=t.dataset.key;
      if(t.value!=='' && Number.isFinite(+t.value) && +t.value!==s.lab.c[key]) updateLab({[key]:+t.value});
      t.value=s.lab.c[key];
    }
  });
  document.addEventListener('keydown',e=>{
    const target=e.target, key=e.key;
    if(target.closest('[role="button"]') && !target.closest('button') && (key==='Enter'||key===' ')){
      e.preventDefault();target.closest('[role="button"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));return;
    }
    if (dialog.open||e.metaKey||e.altKey||e.ctrlKey) return;
    if(key==='Escape'&&target.id==='term-search'){target.blur();return;}
    if(target.matches('input,select,textarea') &&
       !(s.page==='figures'&&['Escape','f','F','p','P','PageDown','PageUp'].includes(key)) &&
       !(target.dataset.input==='motion'&&['terms','paper'].includes(s.page)&&key.toLowerCase()==='r') &&
       !(['motion','plot'].includes(target.dataset.input)&&key.toLowerCase()==='p'))return;
    if(key==='Escape'){
      if(document.body.classList.contains('drawer-open')) closeDrawer();
      else if(s.focus)setFocusMode(false);
      else if(['terms','figures','paper'].includes(s.page))actions['back-study']();
      else setFocusMode(false);
      return;
    }
    if(key===' '&&target.closest('button,a')&&target.matches(':focus-visible')) return;
    const k=key.toLowerCase();
    if(k==='/'){e.preventDefault();if(s.page==='terms')$('#term-search').focus();else glossary();return;}
    if(k==='?'){e.preventDefault();keys();return;}
    if(['terms','paper'].includes(s.page)&&(k==='p'||k==='r')){
      e.preventDefault();if(k==='p')Motion.toggle();else Motion.reset();return;
    }
    if(s.page==='figures'&&k==='p'){e.preventDefault();actions['motion-play']();return;}
    if(s.page==='figures'&&k==='f'){e.preventDefault();setFocusMode(!s.focus);return;}
    if(s.page==='figures'&&['arrowleft','arrowright','pageup','pagedown'].includes(k)){
      e.preventDefault();actions[k==='arrowleft'||k==='pageup'?'fig-prev':'fig-next']();return;
    }
    if(!['lesson','lab'].includes(s.page))return;
    const cmd={arrowright:'next',arrowleft:'prev',' ':'play','r':'reset-step','f':'focus','p':'motion-play'}[k];
    if(cmd){e.preventDefault();if(cmd!=='focus'||s.page==='lesson')actions[cmd]();}
  });

  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  window.addEventListener('hashchange',parseLocation);
  applyTheme();
  parseLocation();
})();
