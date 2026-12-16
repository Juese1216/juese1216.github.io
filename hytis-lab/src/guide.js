// Reading aids with one consistent 4-SM example.
const Guide=(()=>{
  const {icon,esc,seg}=UI,{terms}=Course;
  const examples={
    SM:['Streaming Multiprocessor','给 4 个 SM 分 6 块。第一轮 4 个都忙，第二轮仅 SM 0 和 SM 1 有活干。','SM 是硬件。图中每一列代表一个 SM。'],
    CTA:['Cooperative Thread Array','在论文的 H100 常驻内核示例里，SM 0 上的一组线程一起算 T0。下一轮这组线程继续接手 T4。','CTA 是一起干活的线程，SM 是让它们运行的硬件。'],
    'Tensor Core':['矩阵乘加单元','用 2 × 2 方阵演示 D = A × B + C。左上角取 A 的第一行和 B 的第一列，算出 1 × 1 + 2 × 2，再加上 C 原有的 1，得到 6。','这里用小数字说明乘加关系。实际 Tensor Core 指令有专门的尺寸要求。'],
    L2:['Level 2 Cache','计算左上角和右上角的两个块时，都要用到 A 的第一条行带。第一个 SM 取来后，另一个有机会在 L2 命中。','能复用的前提是数据还留在缓存里。'],
    DRAM:['Dynamic Random Access Memory','某一段 A 还没有被缓存时，GPU 要从显存取来。相邻任务使用同一段输入，可减少重复读取。','论文用读取字节数观察数据移动，单位和耗时不同。'],
    GEMM:['General Matrix Multiplication','A 有 4 行 4 列，B 有 4 行 6 列，乘积 C 就有 4 行 6 列。C 的任一元素来自 4 个乘积的和。','两个输入共用的维度叫 K，结果的行数和列数分别叫 M 和 N。'],
    Tile:['输出矩阵中的一块','把 4 × 6 的 C 按 2 × 2 切开，竖向分 2 块，横向分 3 块。总共就有 6 个 Tile。','T4 是第 2 行、第 2 列的输出块，编号从 0 开始。'],
    K:['两个输入的共同维度','若 K = 4，每轮处理 2 项，就要做两轮。第一轮的部分和保留下来，直到后两项加完。','图中取第 2 章的 C[2, 4]。同一组线程先算出 4，再加上 5，写回 9。'],
    Wave:['一批可以一起执行的任务','在 4 个 SM、每个 SM 一次接一块的模型下，第一波接收 4 个任务。还有 2 个任务放到下一波。','这是简化的调度模型。真实 SM 可以独立完成任务，并不需要整齐地同时启停。'],
    波量化:['Wave Quantization','4 个 SM 算 4 个块只要一波，多加一个块，就要再开一波。第二波只忙了一个 SM。','即使工作量只增加一点，耗时也可能跳升。'],
    MikPoly:['水平划分的多种模式','先切出底部横带，再为上下两个区域分别选块大小。横带边界预先固定，会限制可以调度的形状。','论文图 3c 的右侧两个 SM 各接手了底部的 3 个小块。'],
    'Split-K':['沿归约维度分摊','仍用 C[2, 4] 举例。两个 SM 分别算出前半段的和 4 和后半段的和 5。它们负责同一个输出元素，必须再把这两份加成 9。','沿 M 或 N 切输出时，每个小块可以独立写回。'],
    'Stream-K':['按 K 迭代量划分','6 个输出块，每块 4 段 K，合起来是 24 段。均分给 4 个 SM，每个 SM 正好处理 6 段。','若分界线穿过输出块，就需要 fixup 来合并对应的部分和。'],
    HyTiS:['Hybrid Tile Scheduling','6 个大块交给 4 个 SM。先计算 4 个大块，再把尾部 2 块各一分为二，让 4 个 SM 都能参与收尾。','同时调整大块的执行顺序，让同一波尽可能共享输入。'],
    TO:['Throughput-Oriented','当有好几百个完整波时，平均每秒能算多少个输出元素最关键。大块可以提高单次加载的数据复用。','TO 是按目标挑出的内核，不能简单地把面积最大的块视为最优。'],
    LO:['Latency-Oriented','尾部只有两个大块，拆成四个较小的输出区，就能让四个 SM 各负责一块。','小块还得装得下一波。若需要 6 个任务而只有 4 个 SM，方案就会被筛掉。'],
    'Group-M':['沿行方向分组','组大小 2 时，先处理第 1 列的前两行，再处理第 2 列的前两行。一波 4 块正好占 2 行 2 列。','这个顺序使相邻任务共享 B 的列带。'],
    'Group-N':['沿列方向分组','组大小 2 时，先处理第 1 行的前两列，再处理下一行的前两列。一波同样覆盖 2 行 2 列。','它与 Group-M 的遍历方向相反。在矩形块上选择方向尤其重要。'],
    微内核:['Micro-kernel','128 × 128 × 64 表示一个输出块有 128 行和 128 列，每一轮从 K 维取 64 项。','微内核负责怎样算好一块。调度负责选哪一种块、先算哪一块。'],
    cuBLAS:['CUDA Basic Linear Algebra Subprograms','同一问题 cuBLAS 用了 112 μs，某方法用了 100 μs，这个例子的加速比就是 1.12×。','论文用 cuBLAS 作为基线。上面的两个时间仅用于演算。'],
    吞吐量:['Throughput','如果两种方法工作相同，分别耗时 10 ms 和 8 ms，后一种的吞吐量是前者的 1.25 倍。','在大部分 SM 都有充足工作时，这项指标尤其重要。'],
    延迟:['Latency','处理最后一批输出，两个候选分别耗时 10 μs 和 12 μs，那么第一个候选能早 2 μs 结束。','调低延迟的例子有时会使用更小的块。'],
    填充率:['调度模型里的槽位比例','第一波 4 / 4，第二波 2 / 4，两波合计 6 / 8 = 75%。切小尾块后，两波都能填满。','从 50% 提升到 100% 描述的是尾波槽位。它没有说明真实运行时间减半。'],
    FP16:['16-bit Floating Point','128 行、1024 列的输入带含 131,072 个数，用 FP16 存放要 262,144 字节，也就是 256 KiB。','本页缓存算例只统计输入 A、B，FP32 累加器单独保存。'],
    L1:['HyTiS (L1)','在 H100 上，只用第一级的版本相对 cuBLAS 的平均加速比为 1.08×。打开两级并固定布局后为 1.11×。','这里的 L1 是对照版本。读图时要留意上下文。'],
    STL:['HyTiS (STL)','固定 Group-M 为 8 的两级版本在 H100 上平均为 1.11×，完整版本为 1.12×。','两组数都相对 cuBLAS。换一种形状，收益也可能不同。'],
    NT:['矩阵乘法的输入布局','举例取 M = 2、N = 3、K = 2。存放的 B 有 3 行 2 列，计算时转成 2 行 3 列，再与 2 × 2 的 A 相乘。结果有 2 行 3 列。','NN 表示两个输入都按原方向参与运算。'],
    加速比:['Speedup','基线耗时 10 ms，改进方法耗时 8 ms，则加速比 = 10 ÷ 8 = 1.25×，耗时降低 20%。','加速比和节省的时间百分比要分别计算。']
  };
  const find=key=>Math.max(0,terms.findIndex(a=>a[0]===key));
  const names=['全部','硬件','计算','调度','实验'];
  const group=i=>i<5?1:[5,6,7,18,23,26].includes(i)?2:i===19||i>=24?4:3;
  const termLink=(key,label)=>`<a href="#/terms/${encodeURIComponent(key)}" data-action="term" data-value="${key}" class="text-btn">${label||key}</a>`;
  function results(s){
    const query=s.q.trim().toLowerCase();
    return terms.map(([key,label,def],i)=>({key,label,def,i})).filter(({key,label,def,i})=>
      (!s.category||group(i)===s.category)&&[key,label,def,...examples[key]].join(' ').toLowerCase().includes(query));
  }
  const entries=(s,hits)=>hits.map(({i,key,label})=>`<a class="term-entry ${i===s.term?'chosen':''}" href="#/terms/${encodeURIComponent(key)}" data-action="choose-term" data-value="${i}" ${i===s.term?'aria-current="page"':''}>
    <strong>${key}</strong><span>${label}</span>${icon('right',16)}</a>`).join('');
  function detail(s,hits){
    if(!hits.length)return `<article class="empty-term"><h2>没有匹配的术语</h2><p>试试“输入”“分块”或“SM”。</p><button class="button" data-action="terms">清除搜索</button></article>`;
    const i=s.term,[key,label,def,chapter,step]=terms[i];
    const [en,example,watch]=examples[key];
    const index=hits.findIndex(it=>it.i===i),next=hits[index+1],prev=hits[index-1];
    return `<article class="term-content"><span class="term-category">${names[group(i)]}　/　${en}</span>
      <h2>${key} <span>${label}</span></h2><p class="definition">${def}</p>
      ${Sketches.sketch(key)}
      <h3>放回论文里看</h3><p>${example}</p>
      <div class="note-line">${icon('bulb',18)}<p>${watch}</p></div>
      <div class="term-steps">${Paper.jump(chapter,step,Course.chapters[chapter].title+' · 第 '+(step+1)+' 步')}
        <div>${prev?termLink(prev.key,'← '+prev.key):''}${next?termLink(next.key,next.key+' →'):''}</div></div>
      </article>`;
  }
  function dictionary(s){
    const hits=results(s);
    return `<div class="dictionary library">
      <div class="sub-page-title"><h1>术语速查 <small>${terms.length} 个概念</small></h1>${Paper.back(s)}</div>
      <div class="dict-layout">
        <section class="card term-list"><label class="search">${icon('search')}<input id="term-search" type="search" placeholder="搜索 SM、分块、缓存…" aria-label="搜索术语" value="${esc(s.q)}" autocomplete="off"></label>
          <div class="term-groups">${seg(names.map((n,i)=>[i,n]),s.category||0,'category','分类浏览')}</div>
          <nav id="term-list" aria-label="术语索引">${entries(s,hits)}</nav>
        </section>
        <section class="card" id="term-info">${detail(s,hits)}</section>
      </div></div>`;
  }
  return {examples,dictionary,detail,entries,results,find};
})();
