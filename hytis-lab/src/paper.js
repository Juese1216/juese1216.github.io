// The offline export replaces the asset marker with local data URLs.
// No full paper, executable artifact or personal path is shipped.
const Paper=(()=>{
  const {icon,btn,pad,esc,seg,tag}=UI;
  const embedded={/*offlineAssets*/};
  const asset=path=>embedded[path]||path;
  const doi='https://doi.org/10.1145/3712285.3759771';
  const zen='https://doi.org/10.5281/zenodo.16674739';
  const title='HyTiS: Hybrid Tile Scheduling for GPU GEMM with Enhanced Wave Utilization and Cache Locality';
  const authors='Zheng Zhang, Hulin Wang, Hongming Xu, Donglin Yang, Xiaobo Zhou, Dazhao Cheng';
  const item=(label,name,page,chapter,step,ask,guide,fact,files=[])=>({label,name,page,chapter,step,ask,guide,fact,files});
  const items={
    f1:item('图 1','耗时突增',2,2,4,'多算 64 行，为什么会慢这么多？','在 H100 上固定 N 和 K。先找 M = 1792，再向右移动一个数据点。行数只增加约 3.6%，cuBLAS 耗时却从约 44 μs 升至 68 μs。','遇到新的一波，部分 SM 可能无事可做。折线来自论文坐标，具体跳变也受内核和设备影响。',['fig1-plot']),
    f2:item('图 2','矩阵与 GPU',3,1,5,'一块输出由谁计算？','先在 C 里找编号 1，再看它对应的 A 行块与 B 列块。沿箭头看到 SM 1，它在第一波计算任务 1，第二波再计算任务 5。','4 个 SM 是教学模型。图下方的 L2 由这些 SM 共享，每个 SM 还拥有自己的寄存器和共享内存。'),
    f3:item('图 3','六种调度策略',4,3,0,'切得更细，代价在哪里？','从下往上读时间。大块留下空槽，小块全部细分。MikPoly 的边界固定，Split-K 和 Stream-K 引入额外合并。HyTiS 只细分末尾的输出区域。','斜线表示同一输出的不同 K 段。横向切开的矩形表示两处不同的输出。只有前者要合并部分和。'),
    f4:item('图 4','四种遍历顺序',4,5,2,'先算哪几块会影响读多少数据吗？','依次查看行优先、列优先、Group-M 和 Group-N。图中数字是派发次序。沿编号圈出同一波，数它跨越了几行、几列。','相同行号可复用 A，相同列号可复用 B。目标是让同一波内需要搬运的不同输入尽可能少。'),
    f5:item('图 5','四种布局实测',4,5,5,'最省显存读取的布局也最快吗？','每组选取相同的矩阵和微内核，只改变布局。蓝线对应读取最少时的耗时，柱高为四种读取量的极差除以最大值。左侧是对数轴。','23 组里有 13 组读得最少且耗时最短。表中绿色值分别标出两项最小值。数据出自两个公开版本相同的 tmp.csv。',['fig5-original','fig5-tidy']),
    f6:item('图 6','HyTiS 系统总览',5,6,0,'调度前，作者准备了什么？','上半部分离线测试两类微内核，下半部分对指定矩阵先排满波、再排尾波。右下角布局选择回到第一级。','TO 追求吞吐，LO 追求低延迟。两者组合后还要计时。作者会缓存选择结果，方便以后遇到同一种形状时复用。'),
    f7:item('图 7','两级候选筛选',6,4,3,'两项局部最优可以直接拼起来吗？','沿上方路线看 C1。最快的大块留下的区域若用最小块覆盖，需要 6 个任务。图中只有 4 个 SM，第二级放不下。','C2、C3、C4 分别需要 3、4、2 个小块。课程用 320 × 256 的等比例示例解释几何关系，数值是教学设定。'),
    f8:item('图 8','L2 输入复用',7,5,4,'4 个 SM 发出 8 次请求，实际涉及几份输入？','跟随连线。C0、C1 共用 A1，C0、C2 共用 B1。这一波只涉及两条 A 行带和两条 B 列带。','先按首波输入量 V₁ 定各方向的组大小，再按总输入量 Vtot 比较方向。模型只估计每波不同输入的总大小。'),
    f9:item('图 9','加速比分布',9,7,0,'收益集中在哪里？','把 1× 看作与 cuBLAS 持平。轮廓越宽，数据在附近越密集。短横线是中位数。点击某列，可以比较分布两端和中间位置。','完整 HyTiS 相对 cuBLAS 的平均加速比为 H100 1.12×、A100 1.06×。轮廓数据由 PDF 估读，不能还原单次实验。',['fig9-plot','fig9-density-contours','performance-paper']),
    f10:item('图 10','阶跃与耗时',10,7,4,'遇到明显的波量化，HyTiS 有多大帮助？','在 H100 的 NT 布局下，分别固定两组 N 和 K。橙色带为论文标出的波量化明显区。越低越快。拖动滑块看每个 M 的三种耗时。','对比 cuBLAS，两个着色区集合的平均加速比分别为 1.10× 和 1.16×。图中单点取自绘图坐标，区间均值按 §5.4 录入。',['fig10-plot','fig10-paper']),
    f11:item('图 11','筛选阈值',10,6,5,'要留下多少候选？','作者抽样 1,000 个问题，先用较宽的 L₁ = 1.3、L₂ = 1.4 搜索。纵轴是保留最佳组合所需的最小阈值。横轴用 64 × 64 的虚拟块数衡量规模。','橙线是最终采用的门槛。ℓ₁ 随规模增大收紧，ℓ₂ 取 1.30。两图可见标记数不同，不能按位置配对。',['fig11-plot']),
    t1:item('表 1','方法比较',4,3,5,'HyTiS 与其他方法相比改变了哪一步？','按原表比较五种方法。先看能否缓解波量化，再看是否自动调度、如何选布局，以及同一个输出是否需要跨块累加。','表中“无”指没有额外的归约和同步。HyTiS 仍需离线评测和在线选型。实测表现见图 9。',['table1-paper']),
    t2:item('表 2','实验用例',8,7,0,'4,624 组输入是怎样选出来的？','按图 9 和表 3 的脚本枚举。常用形状有 120 种 M、15 对 N 和 K、2 种布局，共 3,600 组。网格采样再加 8³ × 2 = 1,024 组。','两类用例有 126 组重合。清单保留重复项，标明相同输入对应的编号。公开包可以还原输入规格，未提供全部逐项耗时。',['table2-workloads','performance-paper']),
    t3:item('表 3','消融与分区统计',9,7,2,'两级调度和自适应布局各做了什么？','L1 仅用第一级。STL 引入第二级，但固定 Group-M 的组大小为 8。完整 HyTiS 还会自动挑布局。切换指标，比较同一 GPU 上的三个版本。','条形长度是用例占比。下方逐格列出区内均值和占比。每项都有自己的分区，三个指标的百分比不能互换。',['table3-paper']),
    a1:item('算法 1','线程块执行流程',7,4,5,'是谁在两个阶段之间传递任务？','从主函数的调优和偏移函数开始，再看每个驻留线程块的工作。任务号从 pid 开始，每轮完成后加 SM 数，直至大块做完。','第二级只让有任务的线程块接手尾部。课程按第 4 节的说明以 LO 处理尾块，演示省略实际 Triton 代码中的访存细节。')
  };
  const groups=[['实验图表',['f1','f5','f9','f10','f11','t3']],['原理图解',['f2','f3','f4','f6','f7','f8']],['表格与算法',['t1','t2','a1']]];
  const allIds=groups.flatMap(([_,v])=>v);
  const valid=id=>Object.hasOwn(items,id);
  const recordNames={
    'fig1-plot':'图 1 · 55 组点值','fig5-original':'图 5 · 作者原始表','fig5-tidy':'图 5 · 92 条记录',
    'fig9-plot':'图 9 · 端点与中位数','fig9-density-contours':'图 9 · 12 条轮廓','fig10-plot':'图 10 · 236 组耗时',
    'fig10-paper':'图 10 · 区间均值','fig11-plot':'图 11 · 散点坐标','table1-paper':'表 1 · 五种方法',
    'table2-workloads':'表 2 · 4,624 组输入','table3-paper':'表 3 · 全部 18 行','performance-paper':'基线与搜索开销'
  };
  const related=s=>[
    ['f2'],['f2'],['f3','f3','f3','f3','f1'],['f3'],['f3','f6','f3','f7','f3','a1'],
    ['f4','f4','f4','f8','f8','f5'],['f6','f6','f6','f6','f7','f11'],['f9','f9','t3','t3','f10']
  ][s.chapter][s.step]||['f2','f2','f3','f3','f7','f8','f6','f9'][s.chapter];
  const downloads=ids=>ids.map(id=>`<a class="download" href="${asset('data/'+id+'.csv')}" download="${id}.csv" title="下载 ${id}.csv">${icon('down',15)}${recordNames[id]}<small>CSV</small></a>`).join('');
  const jump=(i,k,name)=>`<a class="button" data-action="jump" data-value="${i},${k}" href="#/${Course.chapters[i].id}/${k+1}">${icon('book',16)}${name}</a>`;
  const reference=(id,name,cls='text-btn')=>`<a class="${cls}" data-action="figure" data-value="${id}" href="#/figures/${id}">${name}</a>`;
  const back=(s,def='返回课程')=>`<button class="back-study text-btn" data-action="back-study">${icon('left',16)}${s.origin?.label||def}</button>`;
  const link=(href,txt,ic='link',cls='button')=>`<a class="${cls}" href="${href}" target="_blank" rel="noreferrer">${icon(ic,16)}${txt}</a>`;
  function nav(s){
    return `<div class="nav-title"><strong>论文图表</strong>${btn('drawer','close','关闭图表目录','','drawer-x')}</div>
      <nav class="outline fig-index" aria-label="论文图表目录">${groups.map(([title,list])=>`<section><h2>${title}</h2>${list.map(id=>`<a href="#/figures/${id}" class="chapter ${id===s.figure?'active':''}" ${id===s.figure?'aria-current="page"':''} data-action="figure" data-value="${id}"><span>${items[id].label}</span>${items[id].name}</a>`).join('')}</section>`).join('')}</nav>`;
  }
  const repo='https://github.com/Juese1216/juese1216.github.io/tree/main/hytis-lab';
  function citation(id){
    const d=items[id];
    const note=id==='f5'?'依照实验包中的 23 组原始记录重绘，四种布局共 92 次测量。'
      :id==='t2'?'依照公开脚本列出输入尺寸和布局。清单中未包含逐项计时。'
      :id==='t1'||id==='t3'?'根据论文表格中的项目和数值重新编排。'
      :['f1','f9','f10','f11'].includes(id)?'从论文的绘图坐标估读并重绘。请以论文报告的统计值为准。'
      :'根据论文方法重新设计的教学示意，动画速度不代表实测耗时。';
    return `<article class="citation">
      <div class="cite-locator">SC ’25　/　p. ${1603+d.page}　/　${d.label}</div>
      <h2>${d.name}</h2><p>${note}</p>
      <div class="cite-publication"><h3 lang="en">${title}</h3>
        <p lang="en">${authors}</p><p>SC ’25 · ACM · 2025 · pp. 1604–1618</p>
        <p>DOI　10.1145/3712285.3759771</p></div>
      <div class="cite-links">${link(doi,'在 ACM 查看原文','paper','button primary')}
        ${link(repo.replace('/tree/','/blob/')+'/references.bib','BibTeX','code')}
        ${['f5','t2'].includes(id)?link(zen,'实验材料','link'):''}</div>
      <p>打开论文后，前往 PDF 第 ${d.page} 页查找${d.label}。切回左上方的${Charts.ids.includes(id)?'交互图表':'动态演示'}即可继续探索。</p></article>`;
  }
  // A figure has its own interactive state so it cannot change the current lesson.
  const defaultView=(id,sample)=>({
    mode:0,tile:1,round:0,cell:0,pid:2,keep:0,case7:0,node:0,job:0,
    cacheShape:0,cacheWave:0,groupN:0,nt:0,strategy:0,layoutMode:2,phase:null,task:null,
    ...(id==='t2'?Mechanisms.workloadAt(sample):{})
  });
  function live(id,p=defaultView(id)){
    const view=(chapter,step)=>Scenes.render({...p,chapter,step});
    let out;
    switch(id){
      case 'f2':out=view(1,5);break;
      case 'f3':
        out=view(3,p.strategy);
        out.controls=seg(Mechanisms.names.map((n,i)=>[i,n]),p.strategy,'strategy','选择调度策略');
        break;
      case 'f4':
        out=view(5,p.layoutMode);
        out.controls=seg([[0,'行优先'],[1,'列优先'],[2,'分组'],[3,'自动']],p.layoutMode,'layoutMode','选择布局')+(p.layoutMode===2?out.controls:'');
        break;
      case 'f6':out=view(6,0);break;
      case 'f7':out=view(4,3);break;
      case 'f8':out=view(5,4);break;
      case 'a1':out=view(4,5);break;
      case 't1':out=Mechanisms.methods();break;
      case 't2':{
        out=Mechanisms.workloads(p);
        const sampler=Mechanisms.sampleControls(p);
        out.controls+=sampler.controls;out.footer+=sampler.footer;break;
      }
      default:throw new Error('Unknown figure '+id);
    }
    return `<div class="live-figure"><div class="live-tools">${out.controls||''}</div>${out.html}${out.footer||''}</div>`;
  }
  const focusButton=on=>btn('focus',on?'small':'full',on?'退出图表专注模式（Esc）':'放大图表（F）','','atlas-focus');
  function figure(s){
    const id=s.figure,d=items[id],index=allIds.indexOf(id);
    const interactive=Charts.ids.includes(id);
    const mobile=`<select class="figure-picker" aria-label="选择论文图表" data-input="figure-choice">${groups.map(([g,ids])=>`<optgroup label="${g}">${ids.map(k=>`<option value="${k}" ${k===id?'selected':''}>${items[k].label}　${items[k].name}</option>`).join('')}</optgroup>`).join('')}</select>`;
    return `<div class="atlas">
      <div class="sub-page-title"><div><h1>${d.label}　${d.name}</h1>${mobile}</div><div class="atlas-back">${back(s)}<span class="vline"></span>${btn('fig-prev','left','上一张图表',index===0?'disabled':'')}${btn('fig-next','right','下一张图表',index===allIds.length-1?'disabled':'')}${focusButton(s.focus)}</div></div>
      <div class="atlas-grid"><section class="card figure-area">
        <div class="figure-header">${seg([[0,interactive?'交互图表':'动态演示',interactive?'chart':'play'],[1,'论文出处','paper']],s.tab,'fig-tab','查看方式')}
        ${tag(s.tab?'PDF 第 '+d.page+' 页':id==='t2'?'脚本还原':id==='t1'||id==='t3'?'论文表值':!interactive?'原理示意':id==='f5'?'原始记录':'图形估读',!s.tab&&interactive&&id!=='f5'&&id!=='t3'?'orange':'green')}</div>
        ${s.tab?citation(id):interactive?Charts.chart(id,s):live(id,s.figureDemo)}
      </section>
      <aside class="figure-note"><article class="card learn-fact"><h2>${d.ask}</h2><p>${d.guide}</p>
        <div class="note-line">${icon('bulb',18)}<p>${d.fact}</p></div>
        ${jump(d.chapter,d.step,'去第 '+(d.chapter+1)+' 章看演示')}</article>
        ${d.files.length?`<section class="card downloads"><h3>下载数据</h3>${downloads(d.files)}</section>`:''}
        <button class="text-btn" data-action="paper">${icon('paper',16)}查阅论文、实验包与数据说明</button>
      </aside></div></div>`;
  }
  function page(s){
    const catalogue=Object.entries(items).map(([id,d])=>reference(id,`<span>${d.label}</span><b>${d.name}</b><small>p. ${1603+d.page}</small>${icon('right',15)}`,'paper-index-item')).join('');
    return `<div class="library">
      <div class="sub-page-title"><h1>论文与资料</h1>${back(s)}</div>
      <article class="card paper-banner">
        <div class="paper-info">${tag('SC 2025 · GPU 计算')}<h2>${title}</h2>
          <p>${authors}</p><p>SC ’25　·　pp. 1604–1618　·　10.1145/3712285.3759771</p>
          <div class="actions">${link(doi,'论文原文','paper','button primary')}${link(zen,'实验代码 v2','code')}${reference('f9',icon('chart',16)+'实验图表','button')}
          </div>
        </div>
        ${Sketches.overview(s.paperConcept)}
      </article>
      <section class="resource-section"><h2>图表与算法 <span>11 幅图　3 张表　1 个算法</span></h2><div class="paper-index card">${catalogue}</div></section>
      <section class="resource-section"><h2>实验数据 <span>${Object.keys(recordNames).length} 份 CSV，按来源区分</span></h2>
        <div class="source-classes">
          ${[['green','公开实验包','图 5 来自作者的原始记录。表 2 按脚本列出用例的输入尺寸和布局，不含耗时。',['fig5-original','fig5-tidy','table2-workloads']],
             ['blue','论文正文与表格','按论文录入方法对照、区间均值与用例比例。',['table1-paper','table3-paper','performance-paper','fig10-paper']],
             ['orange','图中坐标估读','根据 PDF 绘图坐标和坐标轴换算。小数位用于复核，不能推断原始计时精度。',['fig1-plot','fig9-plot','fig9-density-contours','fig10-plot','fig11-plot']]
          ].map(([co,name,desc,files])=>`<article class="card downloads">${tag(name,co)}<p>${desc}</p>${downloads(files)}</article>`).join('')}
        </div>
      </section>
      <section class="resource-section"><h2>怎样复核这些结果</h2>
        <div class="paper-more card"><div><h3>实验条件</h3><p>H100 PCIe 80 GB 与 A100 PCIe 40 GB。作者使用 PyTorch 2.3、CUDA 12.6、CUTLASS 3.4 和 Triton 3.2.0。FP16 输入，FP32 累加，覆盖 NN、NT 布局。</p>
        <p>论文表 2 共 4,624 组用例。离线评测单种布局分别约 19 和 36 分钟，在线搜索平均 14 和 16 个候选，最多 66 和 77 个。</p></div>
        <div><h3>公开材料</h3><p>在 <code>adasche/tile_layouts/tmp.csv</code> 中查图 5。对照 <code>adasche/exps.py</code> 和 <code>exps-1.0/</code> 里的绘图脚本理解统计口径。两版公开包均未附完整的 checkpoints，无法逐项还原全部用例耗时。</p>
        <div class="actions">${link('https://zenodo.org/records/15244192','Zenodo v1')}${link('https://zenodo.org/records/16674739','Zenodo v2')}</div></div>
        <div><h3>演示口径</h3><p>交互课程和调度实验室在本地模拟块的覆盖、先后次序和槽位填充率。时间轴是示意，未执行 CUDA。教学样本和测量数据已分别标明。</p>
        <p>图 3 的编号用于比较六种方法。实验室用 T4a、T4b 等名称标记母块，并按列排小块。小块覆盖同一片输出区域。</p></div></div>
      </section>
      <footer class="credit-area">
        <p>HyTiS 由 Zheng Zhang 等六位作者提出。本项目为独立教学解读，交互图解按论文方法和数值重新绘制。HyTiS-aes 实验材料在 Zenodo 上署名 anonymous，采用 <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。本站将数据整理为便于查阅的表格，将调度逻辑改写为教学模型。</p>
        <p>交互设计参考 Dilum Sanjaya 的 <a href="https://byte-sized-algorithms.vercel.app/#/big-o/1" target="_blank" rel="noreferrer">Algo Lab</a>、<a href="https://protocol-explorer-alpha.vercel.app/" target="_blank" rel="noreferrer">Protocol Explorer</a>，以及 Abdullah Bin Saqib 的 <a href="https://github.com/Abdullah0915/SimuLab-Interactive-Simulations" target="_blank" rel="noreferrer">SimuLab</a>。课程与界面由本项目独立实现。</p>
        <p>${link(repo,"项目源码与引用","code","text-btn")}　·　${link(repo+"/data","数据说明","chart","text-btn")}</p>
      </footer></div>`;
  }
  return {items,allIds,valid,nav,figure,live,defaultView,page,related,reference,back,jump,asset,title,authors,recordNames,downloads,focusButton};
})();
