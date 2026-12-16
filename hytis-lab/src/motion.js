// One clock per scene keeps the moving parts and captions in sync.
const Motion=(()=>{
  const clip=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-(1-clip(x))**3;
  let handle=0, runner, rate=1;
  function controls(replay='重播图内动画'){
    return `<div class="animation-strip">
      ${UI.btn('motion-play','pause','暂停图内动画')}
      <span class="animation-caption"></span>
      <input aria-label="图内动画进度" type="range" data-input="motion" min="0" max="1000" value="0">
      ${UI.btn('motion-reset','reset',replay)}
    </div>`;
  }
  function attach(host,paused=false,speed=1) {
    detach();
    const strip=host.querySelector('.animation-strip'), svg=host.querySelector('[data-story]');
    if(!strip||!svg)return;
    const scrub=strip.querySelector('input'), message=strip.querySelector('.animation-caption'),key=strip.querySelector('[data-action="motion-play"]');
    const captions=svg.getAttribute('data-story').split('|');
    const frames=captions.map(txt=>[+txt.split('~')[0],txt.split('~')[1]]);
    const duration=+(svg.getAttribute('data-duration')||6400);
    let now=performance.now(),p=paused?1:0,playing=!paused;
    rate=speed;
    const paint=[...svg.querySelectorAll('[data-anim]')].map(el=>{
      const [kind,a,b,dx,dy]=el.dataset.anim.split(' ');
      const start=+a, end=+b;
      const opacity=x=>el.setAttribute('opacity',x.toFixed(3));
      return v=>{
        const t=clip((v-start)/(end-start));
        switch(kind) {
          case 'inspect':{
            const state=v<start?'waiting':v<end?'current':'done';
            if(el.dataset.stage!==state)el.dataset.stage=state;
            break;
          }
          case 'enter': {
            const f=ease(t*4);
            opacity(.26+.74*f);
            const scale=.88+.12*f;
            el.setAttribute('transform',`translate(${+(dx||0)*(1-scale)} ${+(dy||0)*(1-scale)}) scale(${scale})`);
            break;
          }
          case 'interval':{
            const active=v>=start&&(v<end||end===1&&v===1);
            if((el.getAttribute('visibility')!=='hidden')!==active)el.setAttribute('visibility',active?'visible':'hidden');
            if(el.parentElement.dataset.action==='node'&&el.parentElement.getAttribute('aria-pressed')!==String(active))el.parentElement.setAttribute('aria-pressed',String(active));
            break;
          }
          case 'slide':{
            const rem=1-ease(t);
            el.setAttribute('transform',`translate(${rem*(+dx)} ${rem*(+dy)})`);
            break;
          }
          case 'advance':
            el.setAttribute('transform',`translate(${t*(+dx)} ${t*(+dy)})`);
            opacity(v>=start&&v<=end?1:0);
            break;
          case 'cut':
            el.setAttribute('stroke-dashoffset',1-t);
            opacity(v>=start&&v<end+.1?1:0);
            break;
          case 'cover':opacity(1-ease(t));break;
          case 'uncover':opacity(ease(t));break;
          case 'grow':el.setAttribute('width',Math.max(.001,t*(+dx)));break;
          case 'flash':opacity(v>=start&&v<end?Math.min(1,t*12,(1-t)*8):0);break;
          case 'reveal':el.setAttribute('stroke-dashoffset',1-t);break;
        }
      };
    });
    const show=()=>{
      paint.forEach(f=>f(p));
      const title=frames.filter(v=>v[0]<=p).at(-1)?.[1]||'';
      if(message.textContent!==title){
        message.textContent=title;
        scrub.setAttribute('aria-valuetext',title);
      }
      scrub.value=Math.round(1000*p);scrub.style.setProperty('--pct',p*100+'%');
    };
    const label=()=>{
      key.innerHTML=UI.icon(playing?'pause':'play',16);
      key.title=playing?'暂停图内动画':'播放图内动画';
      key.setAttribute('aria-label',key.title);
    };
    const loop=time=>{
      if(!svg.isConnected)return;
      const elapsed=Math.min(90,Math.max(0,time-now));now=time;
      if(playing){p=(p+elapsed*rate/duration)%1;show();handle=requestAnimationFrame(loop);}
    };
    function run(on,value) {
      cancelAnimationFrame(handle); playing=on;
      if(value!==undefined)p=value;
      if(playing&&p===1)p=0;
      now=performance.now();label();show();
      if(playing)handle=requestAnimationFrame(loop);
    }
    runner={toggle:()=>run(!playing),reset:()=>run(true,0),seek:x=>run(false,clip(x)),pause:()=>run(false)};
    run(playing);
  }
  function detach(){cancelAnimationFrame(handle); runner=null;}

  // A theme change must never attach, detach, or rewind the active lesson.
  let cancelTheme;
  function theme(button,apply){
    cancelTheme?.();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      apply();
      return;
    }
    const root=document.documentElement;
    let view,timer;
    const clear=()=>{
      // An interrupted transition may finish after the next click.
      if(cancelTheme!==cancel)return;
      clearTimeout(timer);
      delete root.dataset.themeMotion;
      root.style.removeProperty('--theme-center');
      root.style.removeProperty('--theme-radius');
      cancelTheme=null;
    };
    const cancel=()=>{
      clear();
      view?.skipTransition();
    };
    cancelTheme=cancel;
    if(typeof document.startViewTransition==='function'&&button){
      const {left,top,width,height}=button.getBoundingClientRect();
      const x=left+width/2,y=top+height/2;
      const radius=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))+2;
      root.style.setProperty('--theme-center',x+'px '+y+'px');
      root.style.setProperty('--theme-radius',radius+'px');
      root.dataset.themeMotion='reveal';
      try{
        view=document.startViewTransition(()=>{if(cancelTheme===cancel)apply();});
        view.ready.catch(()=>{}); // Skipping rejects ready but still completes the DOM update.
        view.finished.then(clear,clear);
        return;
      }catch{
        // If the browser cannot start a capture, use the same fade as older browsers.
      }
    }
    root.dataset.themeMotion='fade';
    apply();
    timer=setTimeout(clear,360);
  }
  return {attach,detach,controls,theme,toggle:()=>runner?.toggle(),reset:()=>runner?.reset(),seek:x=>runner?.seek(x),pause:()=>runner?.pause(),speed:x=>{rate=x;}};
})();
