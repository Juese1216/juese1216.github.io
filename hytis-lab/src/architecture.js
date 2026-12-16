// Hand-built exploded axonometric diagram. Local coordinates (u,v) run along
// the edges of the die. The polyhedra share one projection and lighting rig.
const Architecture = (() => {
  const { range } = Gemm;
  const times = (n, f) => range(n).map(f).join('');
  const point = (u,v,h=0) => `${+(u-v).toFixed(2)},${+((u+v)*.47-h).toFixed(2)}`;
  const polygon = (p,fill,extra='') => `<polygon points="${p.map(a=>point(...a)).join(' ')}" fill="${fill}" ${extra}/>`;
  const rect = (x,y,w,h,z,color,extra='')=> polygon([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color,extra);
  const line = (a, color='#bacfff', width=.9, op=1) => `<polyline points="${a.map(p=>point(...p)).join(' ')}" stroke="${color}" stroke-width="${width}" opacity="${op}" fill="none" stroke-linejoin="round"/>`;
  const pin = (u,v,z,r,color) => `<ellipse cx="${u-v}" cy="${(u+v)*.47-z}" rx="${r}" ry="${r*.54}" fill="${color}"/>`;
  function slab(u,v,w,d,z,t,p,cut=2,edge='none') {
    const [top,left,right,front=right] = p;
    const a=u+w,b=v+d,c=cut;
    const face = (i,j,k,l,f) => polygon([[i,j,z],[k,l,z],[k,l,z-t],[i,j,z-t]],f,`stroke="${f}" stroke-width=".4"`);
    return face(u,b-c,u+c,b,left) + face(u+c,b,a-c,b,left) +
      face(a-c,b,a,b-c,front) + face(a,b-c,a,v+c,right) + face(a,v+c,a-c,v,right) +
      polygon([[u+c,v,z],[a-c,v,z],[a,v+c,z],[a,b-c,z],[a-c,b,z],[u+c,b,z],[u,b-c,z],[u,v+c,z]],top,
        `stroke="${edge}" stroke-width="1" stroke-linejoin="round"`);
  }
  const palette = {
    pcb:['url(#pcb)','#314669','#1b2d4c','#13284d'],
    contact:['#ffdb94','#ec8d30','#af6220'],
    dram:['url(#dram)','#ed8b28','#c66c1e','#aa5915'],
    mint:['url(#mint)','#52cdbc','#149382','#057a78'],
    bank:['url(#bank)','#11a595','#087c78','#14736b'],
    carrier:['url(#carrier)','#91b1ff','#668bea','#4467c1'],
    die:['url(#die)','#2959d6','#123dba','#0e39ae'],
    core:['url(#core)','#8badff','#5979ee','#435dd4']
  };
  function defs() {
    const grad = (name, ...colors) => `<linearGradient id="${name}" x1="0" y1="0" x2=".94" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    return `<defs>
      ${grad('pcb','#425985','#243654','#243963')}
      ${grad('dram','#ffe5a5','#ffb044','#ff942f')}
      ${grad('mint','#e7fff9','#abf5e7','#9cede2')}
      ${grad('bank','#1bcdb7','#20beab','#0eaa9a')}
      ${grad('carrier','#f2f6ff','#e3edff','#b8d3ff')}
      ${grad('die','#5d99ff','#457efa','#3262ed')}
      ${grad('core','#f6fbff','#d5e8ff','#abcaff')}
      <filter id="soft" x="-45%" y="-75%" width="190%" height="250%"><feGaussianBlur stdDeviation="12"/></filter>
      <filter id="tiny" x="-25%" width="150%" y="-35%" height="170%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>`;
  }
  function board() {
    let s = polygon([[0,0,-24],[232,0,-24],[232,232,-24],[0,232,-24]],'#182f6c','opacity=".23" filter="url(#soft)"');
    s+=slab(3,3,226,226,-12,6,palette.pcb,10);
    s+=slab(1,1,230,230,-9,4,['#b3c7e8','#637da7','#3b5178'],10);
    s+=slab(0,0,232,232,0,11,palette.pcb,10,'#5579ad');
    for (let i=14; i<=218; i+=4) {
      if (i%44 < 8) continue;
      s+=polygon([[i,232,-2],[i+2,232,-2],[i+2,232,-7],[i,232,-7]],'#eeb753');
      s+=polygon([[232,i,-2],[232,i+2,-2],[232,i+2,-7],[232,i,-7]],'#edb557');
    }
    for (let i=0;i<8;i++){
      const offset=4*i;
      const l=[[74+offset,146],[74+offset,163],[103+offset,192],[103+offset,212]];
      s+=line(l,'#81a2d4',.9,.8)+line(l.map(([x,y])=>[y,x]),'#748db4',.8,.8);
    }
    for (const i of [14,218]) for (const j of [14,218]) {
      s+=pin(i,j,0,6,'#839dc1')+pin(i,j,0,3.7,'#141d3b')+pin(i,j,0,2.2,'#516280');
    }
    for (let i=0;i<34;i++) {
      s+=pin(28+i*5.2,223,0,1.05,'#92acd9')+pin(223,28+i*5.2,0,1.05,'#92acd9');
    }
    for (const i of [18,66,114,162]) {
      for (const side of [0,1]) {
        const u=side?178:i,v=side?i:178,w=side?34:41,d=side?41:34;
        s+=slab(u-1,v-1,w+2,d+2,3,4,['#102442','#15213c','#0e1b2c'],2);
        for (let k=0;k<9;k++){
          s+=side?rect(u+w,v+3+k*4.2,4,2,2,'#f6c574'):rect(u+3+k*4.2,v+d,2,4,2,'#f6c574');
        }
        s+=slab(u,v,w,d,14,11,palette.dram,3,'#ffdc84');
        s+=line([[u+3,v+d-5,14],[u+3,v+5,14],[u+5,v+3,14],[u+w-4,v+3,14]],'#fffada',1.5,.8);
        for(let k=0;k<4;k++) s+=side?rect(u+14+k*4,v+7,1.5,25,14,'#e78322'):rect(u+7,v+14+k*4,25,1.5,14,'#e78322');
        s+=pin(u+8,v+8,14,2,'#fff6cf');
      }
    }
    s+=slab(211,211,11,11,3,3,['#91acda','#758cbc','#45628e'],1);
    return s;
  }
  function l2(){
    let s=rect(0,0,210,210,-14,'#142b47','opacity=".3" filter="url(#soft)"');
    s+=slab(2,2,206,206,-12,4,['#64e6dd','#138d8c','#0e696e'],7);
    s+=slab(0,0,210,210,0,13,palette.mint,7,'#7de2d3');
    s+=line([[3,205],[9,210],[202,210],[210,202],[210,9]],'#ecfffb',1.5);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
      let x=10+48*i, y=10+48*j;
      s+=slab(x,y,45,45,6,6,palette.bank,2,'#4de1c2');
      s+=rect(x+3,y+3,39,39,6,'#14a694');
      s+=times(6,k=>rect(x+5+k*6,y+5,4.75,35,6,'#38d5be'));
      s+=rect(x+5,y+21,35,3,6,'#17b39d');
    }
    s+=times(27,i=>line([[13+i*7,210,-4],[16+i*7,210,-4]],'#a1f9e7',2)+line([[210,13+i*7,-4],[210,16+i*7,-4]],'#74d6cc',1.7));
    return s;
  }
  function smChip(x,y,id){
    let s=rect(x,y,86,86,-2,'#2d519d','filter="url(#tiny)" opacity=".62"');
    s+=slab(x-1,y-1,88,88,6,7,['#849fff','#4267cf','#1b47c1'],3);
    s+=slab(x,y,86,86,8,2,['#c6d9ff','#aecaff','#88a8ff'],3);
    s+=slab(x,y,86,86,23,15,palette.die,3,'#81adff');
    for(let k=0;k<15;k++) {
      const d=k*5.1+6;
      s+=line([[x+d,y+86,12],[x+d,y+86,18]],'#70a6ff',1.25,.86);
      s+=line([[x+86,y+d,12],[x+86,y+d,18]],'#4f79e5',1.25,.86);
    }
    s+=line([[x+2,y+82,23],[x+2,y+5,23],[x+5,y+2,23],[x+81,y+2,23]],'#b3d1ff',1.25);
    s+=rect(x+7,y+7,54,48,23,'#1f51cb');
    s+=rect(x+7,y+58,72,21,23,'#2959d8');
    s+=`<text transform="matrix(1 .47 -1 .47 ${x+42-y-69} ${(x+42+y+69)*.47-23})" text-anchor="middle" font-size="16" fill="white" font-family="Arial,sans-serif" font-weight="800" letter-spacing="1">SM ${id}</text>`;
    for (let i=0; i<3; i++)for(let j=0; j<2; j++) {
      const u=x+9+i*17.5, v=y+10+j*22;
      s+=slab(u,v,14,18,29,6,palette.core,1.2,'#e3f2ff');
    }
    s+=rect(x+64,y+7,15,48,23,'#1f4abc');
    s+=times(6,k=>slab(x+66,y+10+7*k,11,4.4,25,2,['#95c8ff','#4e8aff','#3d78ed'],.6));
    return s;
  }
  function compute(){
    let s=rect(0,0,206,206,-15,'#112955','opacity=".3" filter="url(#soft)"');
    s+=slab(2,2,202,202,-8,5,['#678ae1','#4065b2','#3852ad'],6);
    s+=slab(0,0,206,206,0,10,palette.carrier,6,'#95b5ee');
    s+=line([[1,199],[7,205],[199,205],[205,199],[205,7]],'white',1.7);
    s+=times(34,i=>pin(i*5.35+14,201,0,1.45,'#648fe6')+pin(201,i*5.35+14,0,1.45,'#648fe6'));
    return s;
  }
  const interactive = (step,label,action='goto-step') => `data-action="${action}" data-value="${step}" role="button" aria-label="${label}" tabindex="0" class="part"`;
  const smControl = (id,step,selected) => interactive(id,'SM '+id,'select-sm') + ` aria-pressed="${step===1&&selected===id}"`;
  function guide(step, label, en, x,y, target, mid, color, selected){
    const right=x>380, a=right?x-11:x+11;
    const anchor=right?'end':'start', lineY=y+36, tx=target[0], ty=target[1];
    const turn=tx+(right?1:-1)*Math.abs(lineY-ty);
    return `<g ${interactive(step,label)} style="--tone:${color}">
      <path d="M${a} ${lineY} H${turn} L${tx} ${ty}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="${a}" cy="${lineY}" r="3" fill="${color}"/>
      <circle cx="${tx}" cy="${ty}" r="6.7" fill="${color}" stroke="white" stroke-width="2.4"/>
      <circle cx="${tx}" cy="${ty}" r="2.2" fill="white"/>
      <rect x="${right?x-159:x-5}" y="${y-26}" width="164" height="61" fill="transparent"/>
      <text x="${x}" y="${y}" text-anchor="${anchor}" font-size="19" font-weight="700" fill="${selected?'var(--tone)':'var(--ink)'}">${label}</text>
      <text x="${x}" y="${y+22}" text-anchor="${anchor}" class="eng" font-size="15" fill="${color}">${en}</text>
    </g>`;
  }
  function pipes(y1,y2,xs,color,active){
    return xs.map((x,i)=>{
      const y=y1-Math.abs(x)*.47, end=y2-Math.abs(x)*.47;
      return `<path d="M${380+x} ${y} V${end}" fill="none" stroke="${color}" stroke-dasharray="4 5" stroke-width="1.6" opacity=".72"/>
        <rect class="motion" rx="1.5" width="6" height="7" fill="${color}" x="-3" y="-3" opacity="${active?1:0}"><animateMotion path="M${380+x} ${end} V${y}" begin="-${(i*.44).toFixed(2)}s" dur="2.2s" repeatCount="indefinite"/></rect>`;
    }).join('');
  }
  let components;
  function exploded(step,selected=1) {
    components ||= { board:board(), l2:l2(), compute:compute(), chips:[[11,11],[11,109],[109,11],[109,109]].map(([x,y],i)=>smChip(x,y,i)) };
    const hi = step===0 || step===4;
    const smFocus = step===1 || step===2;
    const target = smFocus ? selected : 1;
    const centers = [[380,88],[282,134],[478,134],[380,180]];
    const [sx,sy]=centers[target], [tx,ty]=centers[step===2?selected:2];
    return `<svg viewBox="0 0 760 535" class="art exploded" role="group" aria-label="四个 SM、共享 L2 和显存的分层示意图">
      ${defs()}
      <g class="plane" opacity="${step&&step!==4?.51:1}">
        <g transform="translate(380 263)" ${interactive(4,'全局显存')}>${components.board}</g>
      </g>
      ${pipes(373,449,[-192,-140,-78,0,78,140,192],'#e3963a',hi||step===3)}
      <g class="plane" opacity="${step===1||step===2?.53:1}">
        <g transform="translate(380 165)" ${interactive(3,'L2 缓存')}>${components.l2}</g>
      </g>
      ${pipes(265,342,[-183,-140,-90,-28,28,90,140,183],'#359ade',step!==2)}
      <g class="plane" opacity="${step===3?.45:step===4?.7:1}">
        <g transform="translate(380 60)">${components.compute}
          ${components.chips.map((html,i)=>`<g ${smControl(i,step,selected)} transform="translate(0 ${smFocus&&i===target?-17:0})" opacity="${smFocus&&i!==target?.42:1}">${html}</g>`).join('')}
        </g>
      </g>
      ${guide(1,'流式多处理器',smFocus?'SM '+target:'SM × 4',32,71,[sx-51,sy+21-(smFocus?17:0)],0,'var(--blue)',step===1)}
      ${guide(2,'张量核心','Tensor Core',727,42,[tx+2,ty-18-(step===2||step===1&&target===2?17:0)],0,'var(--violet)',step===2)}
      ${guide(3,'二级缓存','L2 Cache',727,259,[514,277],0,'var(--green)',step===3)}
      ${guide(4,'全局显存','DRAM',38,381,[263,389],0,'var(--orange)',step===4)}
    </svg>`;
  }
  function flow(step,selected=1) {
    const r=(x,y,w,h,c,f,rad=10)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.5" rx="${rad}" fill="${f}"/>`;
    const t=(x,y,a,s=17,c='var(--ink)')=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-size="${s}" font-weight="650">${a}</text>`;
    const pipe=(x,y1,y2,c)=>`<path d="M${x} ${y1}V${y2}" stroke="${c}" stroke-width="2" stroke-dasharray="6 5"/>
      <path d="M${x-5} ${y2+Math.sign(y1-y2)*7}L${x} ${y2}l5 ${Math.sign(y1-y2)*7}" fill="none" stroke="${c}" stroke-width="2"/>
      <circle r="4" fill="${c}" class="motion"><animateMotion path="M${x} ${y1}V${y2}" dur="1.6s" repeatCount="indefinite"/></circle>`;
    return `<svg class="art flow" viewBox="0 0 760 520" role="group" aria-label="显存通过共享缓存在四个 SM 间传递数据">
      ${times(4,i=>`<g transform="translate(${48+169*i} 34)" opacity="${(step===1||step===2)&&selected!==i?.48:1}">
        <g ${smControl(i,step,selected)}>${r(0,0,156,169,'var(--blue)','var(--blue-bg)')}${t(78,31,'SM '+i,19,'var(--blue)')}
        ${r(10,107,136,47,'var(--line)','var(--card)',6)}${t(78,137,'本地存储',16)}</g>
        <g ${interactive(i,'SM '+i+' 的张量核心','select-tensor')}>${r(10,47,136,47,'var(--violet)','var(--violet-bg)',6)}${t(78,77,'Tensor Core',17,'var(--violet)')}</g>
        ${pipe(58,247,171,'var(--blue)')}${pipe(98,171,247,'var(--green)')}
      </g>`)}
      <g ${interactive(3,'L2 缓存')}>${r(48,283,663,66,'var(--green)','var(--green-bg)')}${t(380,323,'共享 L2 缓存',22,'var(--green)')}</g>
      ${pipe(207,425,350,'var(--blue)')}${pipe(548,350,425,'var(--green)')}
      ${t(145,394,'读 A、B',17,'var(--blue)')}${t(600,394,'写 C',17,'var(--green)')}
      <g ${interactive(4,'全局显存')}>${r(48,426,663,65,'var(--orange)','var(--orange-bg)')}${t(380,464,'全局显存 DRAM',22,'var(--orange)')}</g>
      </svg>`;
  }
  return { exploded,flow };
})();
