// Short, scrubbable illustrations for reading a definition or the paper overview.
// Keep all diagrams on the same clock as the corresponding full-page scenes.
const Sketches=(()=>{
  'use strict';
  const {t,r,box,path,play,glow,many,dash}=Mechanisms.draw;
  const show=(a,shape,span=.12)=>play(shape,'uncover',a,a+span);
  const cap=(x,msg,tone='text',size=18)=>t(x,23,msg,size,tone,650);
  const foot=(x,msg,tone='text',size=18)=>t(x,123,msg,size,tone,640);
  const link=(x,y,xx,yy,a,b,color='blue')=>
    path(`M${x} ${y}L${xx} ${yy}`,color,1.65,dash+' opacity=".56"')+
    play(`<circle cx="${x}" cy="${y}" r="4.8" fill="var(--${color})"/>`,'advance',a,b,' '+(xx-x)+' '+(yy-y));
  const art=(content,story,duration=6400)=>({content,story,duration});
  const line=(x,y,width,color,a,b)=>r(x,y,width,9,'card','line',4)+
    r(x,y,width,9,color,'none',4,`data-anim="grow ${a} ${b} ${width}"`);

  function slots(key){
    const fill=key==='填充率',sm=key==='SM';
    const x=i=>87+i*108;
    let v=t(40,56,'第 1 波',17)+t(40,103,'第 2 波',17);
    for(let i=0;i<4;i++){
      const a=x(i),idle=i>=2;
      v+=cap(a+49,'SM '+i,sm&&i===0?'blue':'muted')+
        box(a,33,98,36,'T'+i,'blue')+
        line(a+4,60,90,'blue',.05,.34)+
        play(box(a,79,98,36,idle?'空闲':'T'+(i+4),idle?'muted':'orange',false,18,idle?dash:'')+
          (idle?'':line(a+4,106,90,'orange',.48,.76)),'enter',.43,.86,' '+(a+49)+' 97');
      if(sm&&i===0)v+=glow(a-2,4,102,119,'blue',.67,1);
      if(fill||!sm)v+=glow(a,33,98,36,'blue',0,.38)+(idle?'':glow(a,79,98,36,'orange',.4,.8));
      if(fill&&idle)v+=glow(a,79,98,36,'quiet',.79,1);
    }
    return art(v,sm?'0~每一列是一个计算单元|.43~第二波有两个 SM 空闲|.68~SM 0 先算 T0，再算 T4':
      fill?'0~第一波填满 4 / 4 个位置|.43~第二波只填了 2 / 4|.79~合计 6 / 8 = 75%':
      '0~T0 到 T3 同时开工|.43~T4 和 T5 要等下一波|.77~6 个任务分成两波完成');
  }
  function cta(){
    let v=cap(91,'SM 0','blue')+r(10,33,162,91,'blue-bg','blue-line',8)+
      t(91,59,'同一组线程',17,'blue',650)+many(12,i=>show(.017*i,
        r(30+i%6*21,70+Math.floor(i/6)*22,16,16,'blue','none',4)))+
      cap(253,'任务号')+box(211,34,84,36,'T0','blue')+box(211,87,84,36,'T4','orange')+
      link(172,56,211,52,.21,.32)+link(172,96,211,105,.5,.66,'orange')+cap(426,'写回 C','green')+
      many(6,i=>box(340+i%3*58,35+Math.floor(i/3)*47,52,40,'T'+i,'muted',false,16));
    v+=link(295,52,339,55,.32,.42)+show(.42,box(340,35,52,40,'T0','blue',true,16))+
      path('M295 105H315V128H424V122','orange',2,'data-anim="reveal .66 .78" pathLength="1" stroke-dasharray="1"')+
      show(.78,box(398,82,52,40,'T4','orange',true,16));
    return art(v,'0~线程块里的线程一起工作|.22~先算 T0，写回左上角|.50~驻留的线程块接着算 T4|.78~两次写到不同位置');
  }
  function tensor(){
    const matrix=(x,name,a,c)=>cap(x+45,name,c)+many(4,i=>box(x+46*(i%2),34+45*Math.floor(i/2),42,41,a[i],c,i===0));
    return art(matrix(9,'A',[1,2,0,1],'blue')+t(125,84,'×',24)+
      matrix(150,'B',[1,0,2,1],'violet')+t(266,84,'+',25)+matrix(290,'C',[1,1,0,1],'orange')+
      t(400,84,'=',24)+show(.52,matrix(422,'D',[6,3,2,2],'green'))+
      glow(9,34,88,41,'blue',.0,.42)+glow(150,34,42,86,'violet',.08,.42)+
      glow(290,34,42,41,'orange',.36,.6)+glow(422,34,42,41,'green',.57,1),
      '0~示意 D = A × B + C|.14~左上角先算 1×1 + 2×2|.37~加上 C 左上角原有的 1|.56~得到 5 + 1 = 6');
  }
  function memory(key){
    const dram=key==='DRAM';
    let v=cap(72,'显存 DRAM','text')+box(9,43,126,64,'A 的行带','muted')+
      cap(254,'共享 L2','violet')+box(193,43,122,64,'缓存副本','muted')+
      link(135,75,193,75,.04,.26,'violet')+
      show(.24,box(193,43,122,64,'A 的行带','violet',true))+
      link(315,65,389,36,.27,.46,'blue')+link(315,85,389,100,.57,.76,'green')+
      box(389,13,122,46,'SM 0','blue')+box(389,77,122,46,'SM 1','green')+
      glow(389,13,122,46,'blue',.45,.62)+glow(389,77,122,46,'green',.74,1);
    if(dram)v+=glow(9,43,126,64,'orange',0,.3)+show(.56,foot(72,'只读取一次','orange',16));
    else v+=glow(193,43,122,64,'violet',.51,.82)+show(.76,foot(254,'第二次命中','green',16));
    return art(v,dram?'0~缓存里还没有这段输入|.24~从显存读取，送往 SM 0|.56~命中缓存时无需再读显存':
      '0~第一次取数时填入缓存|.28~SM 0 使用这段输入|.56~SM 1 也要同一段输入|.76~数据仍在 L2，可直接复用');
  }
  function gemm(){
    const matrix=(x,cols,label,active,c,a)=>cap(x+cols*23-2,label,c,17)+
      many(cols*2,i=>{const xx=x+i%cols*46,yy=35+Math.floor(i/cols)*46;
        const value=cols===3&&c==='green'?'T'+i:label[0]+Math.floor(i/cols)+(i%cols);
        return box(xx,yy,42,41,value,'muted',false,16)+(active(i)?show(a,box(xx,yy,42,41,value,c,true,16)):'' );});
    const v=matrix(12,2,'A　4 × 4',i=>i>=2,'blue',0)+t(137,85,'×',26)+
      matrix(174,3,'B　4 × 6',i=>i%3===1,'violet',.25)+t(342,85,'=',25)+
      matrix(373,3,'C　4 × 6',i=>i===4,'green',.53);
    return art(v,'0~从 A 取第 2 组行|.25~从 B 取第 2 组列|.53~乘加得到 C 的 T4|.78~所有输出合成 4 × 6 的 C');
  }
  function tile(){
    const v=cap(123,'4 行 × 6 列')+many(24,i=>r(29+i%6*32,32+Math.floor(i/6)*23,32,23,'card','line',0))+
      [93,157].map(x=>path(`M${x} 32v92`,'blue',3,'data-anim="reveal .09 .32" pathLength="1" stroke-dasharray="1"')).join('')+
      path('M29 78h192','blue',3,'data-anim="reveal .32 .53" pathLength="1" stroke-dasharray="1"')+
      t(257,86,'→',32,'quiet')+cap(390,'6 个 2 × 2 块','green')+
      many(6,i=>play(box(289+i%3*70,33+Math.floor(i/3)*47,65,42,'T'+i,'green',i===4),'enter',.49+i*.04,.74+i*.04,' 392 79'))+
      show(.68,many(4,i=>r(93+i%2*32,78+Math.floor(i/2)*23,32,23,'green-bg','green',0)))+
      glow(93,78,64,46,'green',.68,1);
    return art(v,'0~一共有 24 个输出元素|.1~每两列分一组|.32~每两行也分一组|.55~2 排 × 3 列 = 6 块|.74~T4 对应左图的 4 个元素');
  }
  function kParts(split){
    const products=Gemm.range(4).map(i=>Gemm.matrices.a[2][i]*Gemm.matrices.b[i][4]);
    const p=Gemm.dot(2,4,2),q=Gemm.dot(2,4,4,2),sum=p+q;
    let v=cap(149,'C[2, 4] 的 4 个乘积','muted',17);
    for(let i=0;i<2;i++){
      const y=35+i*48,c=i?'violet':'blue',a=split?0:i*.35;
      const detail=products.slice(i*2,i*2+2).join(' + ')+' = '+(i?q:p);
      v+=box(11,y,113,38,split?'SM '+i:'第 '+(i+1)+' 轮',c)+
        show(a,box(135,y,131,38,detail,c,true))+
        link(266,y+19,345,78,a+.14,split?.45:i?.66:.3,c);
    }
    v+=cap(426,split?'合并部分和':'同一线程块累加',split?'orange':'green',17)+
      box(345,39,162,77,'','muted')+
      play(t(426,85,split?'等待两份结果':'部分和 '+p,19,'muted'),'interval',0,split?.46:.66)+
      show(split?.46:.66,box(345,39,162,77,p+' + '+q+' = '+sum,split?'orange':'green',true,21));
    return art(v,split?'0~两个 SM 计算同一元素|.2~各算一半 K，得到 4 和 5|.46~归约相加后才能写回 9':
      '0~一个线程块分两轮做完 K|.15~先保留前两项的和 4|.35~再加后两项的和 5|.66~输出元素的最终值为 9');
  }
  function quantize(){
    const x=i=>80+(i-1)*56;
    return art(t(41,33,'2 波',17,'muted')+t(41,82,'1 波',17,'muted')+
      path('M61 27H500M61 76H500','line',1.5,dash)+
      many(8,i=>t(x(i+1),119,i+1,19,i===3?'blue':i===4?'orange':'muted'))+
      path('M68 76H248','blue',3.7,'data-anim="reveal 0 .27" pathLength="1" stroke-dasharray="1"')+
      path('M248 76H276V27H482','orange',3.7,'data-anim="reveal .29 .77" pathLength="1" stroke-dasharray="1"')+
      show(.24,r(242,70,12,12,'blue','none',6)+t(190,61,'4 块正好',17,'blue',650))+
      show(.48,r(298,21,12,12,'orange','none',6)+t(400,57,'5 块要分两波',17,'orange',650)),
      '0~横轴是输出块数|.24~4 块只用一波|.4~再加一块就要多一波|.72~接下来三块能填满第二波');
  }
  function mikpoly(){
    const v=cap(135,'先定横向边界')+
      many(3,i=>box(14+i*83,33,79,42,'T'+i,'blue')+box(14+i*83,79,79,20,'T'+(i+3),'blue',false,15))+
      many(6,i=>show(.32+.035*i,box(14+i*41.5,104,38,23,6+i,'green',false,16)))+
      path('M7 101H266','orange',2.8,'data-anim="reveal .05 .25" pathLength="1" stroke-dasharray="1"')+
      cap(398,'下带的 6 个任务','green')+many(2,i=>t(311,63+45*i,'SM '+(2+i),17)+
        many(3,j=>show(.5+j*.11,box(343+j*57,37+45*i,52,38,6+i+2*j,'green'))));
    return art(v,'0~上方沿用第一种分法|.29~底部横带再分成 6 个任务|.52~SM 2 与 SM 3 各接 3 个');
  }
  function stream(){
    const c=['blue','violet','orange','green'];
    const x=i=>20+20*i;
    let v=many(6,i=>cap(x(i*4)+39,'T'+i,'text')+r(x(i*4),33,77,39,'card','line',4))+
      many(24,i=>show(.025*i,r(x(i)+2,36,14,32,c[Math.floor(i/6)],'none',3),.07))+
      many(4,i=>box(x(i*6),81,116,40,'SM '+i,c[i]));
    for(const j of [1,3])v+=show(.61,path(`M${x(j*6)-2} 27v50`,'red',2.5,dash))+
      glow(x(j*6-2),31,77,43,'red',.66,1);
    return art(v,'0~每个输出有 4 段 K|.22~总共 24 段，每个 SM 拿 6 段|.62~T1 和 T4 各跨了两个 SM|.78~这两块需要合并部分和',7100);
  }
  function hybrid(){
    let v=play(cap(117,'2 块待算','orange'),'interval',0,.35)+show(.35,cap(117,'切成 4 个小块','green'))+
      cap(388,'4 个 SM 一起收尾','green')+
      t(246,88,'→',28,'muted')+
      many(4,i=>box(273+i*60,37,56,36,'SM '+i,'muted',false,16));
    for(let i=0;i<2;i++){
      const x=17+i*101;
      v+=play(box(x,36,96,83,'T'+(i+4),'orange'),'cover',.35,.46)+
        path(`M${x} 77.5h96`,'green',3,'data-anim="cut .18 .35" pathLength="1" stroke-dasharray="1"');
      for(let j=0;j<2;j++){
        const k=i*2+j,name='T'+(4+i)+(j?'b':'a');
        v+=show(.35,box(x,36+j*42,96,41,name,'green'))+
          show(.53,play(box(273+k*60,81,56,38,name,'green',true,17),'slide',.53,.79,
            ' '+(x+48-301-k*60)+' '+(36+j*42+20-100)));
      }
    }
    return art(v,'0~尾部只剩 T4 和 T5|.18~沿行方向各切成两块|.53~4 个小块分给 4 个 SM|.79~每块独立写回，无需合并',6700);
  }
  function throughput(){
    const v=cap(260,'满波用吞吐优先的内核','blue')+many(4,i=>
      box(13+125*i,32,119,32,'SM '+i,'muted',false,17)+many(3,j=>
        show(.07+j*.24,box(13+125*i+40*j,73,37,45,i+4*j,'blue',true,17))));
    return art(v,'0~示例有 12 块输出|.1~第一波由 4 个 SM 并行处理|.36~下一波继续算大块|.62~工作充足时，关注单位时间产出');
  }
  function latency(){
    return art(cap(115,'4 个小块','green')+cap(395,'6 个小块','orange')+
      path('M258 10v113','line',2,dash)+
      many(4,i=>show(.06,box(9+i*55,40,50,37,i,'green',true)))+
      show(.22,foot(115,'一波能算完','green'))+
      many(6,i=>show(i<4?.39:.61,box(288+i%4*54,34+Math.floor(i/4)*33,49,28,i,i<4?'blue':'orange',i>=4,17)))+
      show(.65,foot(395,'多出两块，淘汰','orange')),
      '0~4 个 SM 最多接下 4 个任务|.24~4 块能装进一波|.42~若切得更小，产生 6 个任务|.67~超过一波，排除这个组合');
  }
  function grouped(alongM){
    const order=alongM?'gm':'gn',x=i=>14+i*61;
    let v=cap(132,alongM?'Group-M，组高 2':'Group-N，组宽 2','blue',17)+cap(401,'第 1 波','green')+
      many(8,i=>box(x(i%4),33+Math.floor(i/4)*46,56,41,'·','muted'))+
      many(2,i=>box(300,33+i*46,92,41,'A'+(i+1),'muted')+box(403,33+i*46,92,41,'B'+(i+1),'muted'));
    let rows=new Set(),cols=new Set();
    for(let j=0;j<8;j++){
      const [m,n]=Gemm.coord(j,2,4,order,2),y=33+46*m,tm=.024+j*.1;
      v+=show(tm,box(x(n),y,56,41,j,j<4?'green':'blue',j<4),.07)+glow(x(n),y,56,41,'blue',tm,tm+.14);
      if(j<4){
        if(!rows.has(m))v+=show(tm,box(300,y,92,41,'A'+(m+1),'blue'));
        if(!cols.has(n))v+=show(tm,box(403,33+46*n,92,41,'B'+(n+1),'violet'));
        rows.add(m);cols.add(n);
      }
    }
    return art(v,alongM?'0~标号是计算次序，从 0 开始|.08~先向下，两个任务共用 B1|.32~一波覆盖两行两列|.47~下一波继续按列推进':
      '0~标号是计算次序，从 0 开始|.08~先向右，两个任务共用 A1|.32~一波覆盖两行两列|.47~下一波继续按行推进',6900);
  }
  function reuse(){
    const panel=(x,order,a,b,label,tone)=>{
      const fp=Gemm.footprint({...Gemm.defaults,n:512},order,2,0,4);
      let v=cap(x+112,label,tone,18);
      for(let i=0;i<8;i++){
        const xx=x+(i%4)*57,yy=33+Math.floor(i/4)*29;
        v+=box(xx,yy,52,26,'','muted');
        if(fp.cells.includes(i))v+=show(a,box(xx,yy,52,26,'C'+fp.cells.indexOf(i),tone,true,16));
      }
      const rows=fp.ms.length,cols=fp.ns.length;
      return v+show(b,foot(x+112,rows+' A + '+cols+' B = '+(rows+cols)+' 条带',tone,18));
    };
    return art(panel(12,'row',0,.16,'同排 4 块','blue')+t(260,70,'→',26,'muted')+panel(286,'gn',.37,.58,'按 2 × 2 分组','green'),
      '0~同一排共用 A 的一条行带|.16~4 列还需要 4 条 B 带|.37~分成两行两列|.58~输入从 5 条变成 4 条');
  }
  function kernel(){
    const v=cap(76,'A 子块','blue')+box(18,34,116,88,'128 × 64','blue')+
      t(158,87,'×',25)+cap(249,'B 子块','violet')+
      show(.16,box(182,50,134,56,'64 × 128','violet'))+t(342,87,'→',24)+
      cap(438,'C 累加器','green')+show(.3,box(371,34,134,88,'128 × 128','green'))+
      glow(371,34,134,88,'green',.36,.51)+glow(371,34,134,88,'green',.56,.72)+glow(371,34,134,88,'green',.78,.94);
    return art(v,'0~每轮沿 K 取 64 项|.17~一次读取两块输入|.35~更新同一块 C|.56~沿 K 继续，直到全部累加完');
  }
  function precision(){
    const v=cap(114,'一个 FP16 数','blue')+
      many(16,i=>show(i*.016,r(10+13*i,41,10.5,40,i<8?'blue':'violet','none',2)))+
      show(.22,t(61,111,'1 字节',17,'blue')+t(165,111,'1 字节',17,'violet'))+
      t(245,76,'→',29,'muted')+cap(393,'一条输入带','green')+
      show(.4,box(278,36,230,41,'128 × 1024 × 2 B','green'))+
      show(.65,t(393,112,'= 256 KiB',23,'green',680));
    return art(v,'0~16 个二进制位|.22~8 位是 1 字节，共 2 字节|.4~一条带有 131,072 个数|.65~262,144 字节 = 256 KiB');
  }
  function transposed(){
    const input=[1,2,3,4,5,6];
    let v=cap(70,'存放为 N × K','violet',17)+cap(267,'转置为 K × N','blue',17)+cap(446,'输出 M × N','green',17)+
      t(156,87,'→',28,'muted')+t(370,87,'→',28,'muted');
    for(let j=0;j<6;j++){
      const a=j%2,b=Math.floor(j/2),x=22+a*50,y=32+b*32,xx=197+b*47,yy=36+a*44;
      v+=box(x,y,46,29,input[j],'violet',b===1,17)+
        show(.12,play(box(xx,yy,43,40,input[j],'blue',b===1,17),'slide',.12,.51,' '+(x-xx)+' '+(y-yy)));
    }
    v+=show(.57,many(6,i=>box(387+(i%3)*42,36+Math.floor(i/3)*44,39,40,'',i%3===1?'green':'muted',i%3===1)));
    return art(v,'0~示例取 N = 3，K = 2|.12~把 B 的行与列对调|.51~原来的第 2 行变成第 2 列|.68~与 A 相乘，C 仍有 N 列');
  }
  function bars(key){
    const vals=Gemm.results.H100.variants;
    const config={
      cuBLAS:[['cuBLAS','方法'],[112,100],' μs','1.12×','0~用 cuBLAS 的耗时作基准|.36~相同工作用了 100 μs|.68~112 ÷ 100 = 1.12×'],
      吞吐量:[['方法 A','方法 B'],[10,8],' ms','1.25×','0~同样的工作量|.36~时间从 10 ms 缩短到 8 ms|.68~单位时间产出变为 1.25 倍'],
      延迟:[['候选 A','候选 B'],[10,12],' μs','早 2 μs','0~只测最后一波|.36~B 比 A 多用 2 μs|.68~A 先完成，延迟更低'],
      加速比:[['基线','新方法'],[10,8],' ms','1.25×','0~基线用时 10 ms|.36~新方法用时 8 ms|.68~10 ÷ 8 = 1.25，节省 20% 时间'],
      L1:[['L1','STL'],vals.slice(0,2),'×','加上尾波','0~只用第一级，固定布局|.36~再加上尾波细分|.68~平均加速比从 1.08× 到 1.11×'],
      STL:[['STL','HyTiS'],vals.slice(1),'×','调整布局','0~先固定使用 Group-M 8|.36~再采用自适应布局|.68~平均加速比从 1.11× 到 1.12×']
    };
    const [names,values,unit,result,story]=config[key];
    const table=unit==='×',c=key==='延迟'?'orange':'green';
    let v=cap(190,table?'H100 · 相对 cuBLAS 的平均加速比':'教学算例 · 耗时越短越快','muted',17)+
      many(2,i=>{
        const width=205*values[i]/Math.max(...values),y=38+i*47,a=i*.36;
        return t(49,y+22,names[i],17,'text',630)+r(98,y,205,32,'card','line',5)+
          r(98,y,width,32,i?c:'blue','none',5,`data-anim="grow ${a} ${a+.28} ${width}"`)+
          show(a+.17,t(345,y+22,values[i]+unit,18,'text',660));
      });
    v+=show(.68,box(396,40,119,74,result,key==='延迟'?'blue':'green',false,table?19:23));
    return art(v,story);
  }

  function diagram(key){
    switch(key){
      case 'SM':case 'Wave':case '填充率':return slots(key);
      case 'CTA':return cta();
      case 'Tensor Core':return tensor();
      case 'L2':case 'DRAM':return memory(key);
      case 'GEMM':return gemm();
      case 'Tile':return tile();
      case 'K':case 'Split-K':return kParts(key==='Split-K');
      case '波量化':return quantize();
      case 'MikPoly':return mikpoly();
      case 'Stream-K':return stream();
      case 'HyTiS':return hybrid();
      case 'TO':return throughput();
      case 'LO':return latency();
      case 'Group-M':case 'Group-N':return grouped(key==='Group-M');
      case '微内核':return kernel();
      case 'FP16':return precision();
      case 'NT':return transposed();
      case 'reuse':return reuse();
      default:return bars(key);
    }
  }
  function sketch(key,summary=false){
    const {content,story,duration}=diagram(key);
    const label=key==='reuse'?'单波数据复用':key+' 示意';
    return `<div class="reading-sketch">
      <svg class="mech" viewBox="0 0 520 132" role="img" aria-label="${label}" data-story="${story}" data-duration="${duration}">${content}</svg>
      ${Motion.controls(summary?'重播论文示意':'重播术语示意')}</div>`;
  }
  function overview(i=0){
    const txt=i?'同一波的 4 块排成两行两列，能共用更多输入。':'把尾部两个大块各切成两半，4 个 SM 一起算。';
    return `<div class="paper-brief">
      ${UI.seg([[0,'怎样减少空闲？'],[1,'怎样少搬数据？']],i,'paper-concept','论文的两个问题')}
      <p>${txt}</p>${sketch(i?'reuse':'HyTiS',true)}
    </div>`;
  }
  return {sketch,overview,diagram};
})();
