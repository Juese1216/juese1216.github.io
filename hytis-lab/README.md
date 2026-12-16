# HyTiS Lab · 看懂 GPU 矩阵乘法调度

[![在线体验](https://img.shields.io/badge/Live_Demo-GitHub_Pages-305ff0?style=for-the-badge&logo=github&logoColor=white)](https://juese1216.github.io/hytis-lab/)
[![SC 2025](https://img.shields.io/badge/SC_2025-HyTiS-008975?style=for-the-badge)](https://doi.org/10.1145/3712285.3759771)
[![实验材料](https://img.shields.io/badge/Zenodo-Experiment_Data-165a95?style=for-the-badge&logo=zenodo&logoColor=white)](https://doi.org/10.5281/zenodo.16674739)
![Vanilla JavaScript](https://img.shields.io/badge/Vanilla-JavaScript-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)

**4 个计算单元分 6 块任务，最后一轮怎样让大家都有活干？** 在这台教学 GPU 上，每个流式多处理器（SM）一轮接一块。第一轮算完 4 块，第二轮只剩 T4 和 T5。把它们各自沿行切成两半，4 个 SM 就能分头写回不同的输出区域。

[![同一份输出，统一大块与 HyTiS 的尾波填充率分别为 50% 和 100%。点击打开实验室。](docs/waves.svg)](https://juese1216.github.io/hytis-lab/#/lab)

**[从 GPU 架构开始](https://juese1216.github.io/hytis-lab/#/architecture/1)　·　[动手调度](https://juese1216.github.io/hytis-lab/#/lab)　·　[读实验图表](https://juese1216.github.io/hytis-lab/#/figures/f9)　·　[查术语](https://juese1216.github.io/hytis-lab/#/terms/SM)　·　[论文与资料](https://juese1216.github.io/hytis-lab/#/paper)**

这是对 Zheng Zhang、Hulin Wang、Hongming Xu、Donglin Yang、Xiaobo Zhou 和 Dazhao Cheng 在 SC ’25 发表的 [HyTiS 论文](https://doi.org/10.1145/3712285.3759771) 的独立中文交互解读。用浏览器即可逐步推演通用矩阵乘法（GEMM），无需安装 CUDA 或配备独立显卡。

> 上图的 50% 和 100% 表示最后一轮有任务的 SM 占比。两者计算的输出总量相同，实际提速要看微内核效率、访存和测量结果。

## 两个可以马上验证的问题

**① 哪些尺寸会让最后一轮出现空闲？** 打开[默认实验](https://juese1216.github.io/hytis-lab/#/lab)，点第二波的 SM 3。再把 N 从 384 改成 [512](https://juese1216.github.io/hytis-lab/#/lab?n=512&wave=2)。输出从 6 块变成 8 块，恰好填满两轮。此时还有必要细分吗？

**② 每个 SM 都有任务，就一定省时间吗？** 打开 [L2 估算](https://juese1216.github.io/hytis-lab/#/lab?m=4096&n=4608&k=4096&sm=114&layout=auto&detail=3)，对比行优先、列优先、自动分组。模型估算的满波输入量分别是 400、365、239 MiB。再点「查看分组反例」，观察有限的候选如何错过更省的方案。

## 交互课程

8 章共 45 步，配有随堂测验、28 个术语图解和可拖动的动画进度条。点击章节名直接进入课程。

| 章节 | 试一试 | 对应图表 |
| --- | --- | --- |
| 01 [GPU 架构](https://juese1216.github.io/hytis-lab/#/architecture/1) | 切换到数据流，跟踪输入从显存经过 L2 到达 SM | [图 2](https://juese1216.github.io/hytis-lab/#/figures/f2) |
| 02 [GEMM 矩阵分块](https://juese1216.github.io/hytis-lab/#/gemm/1) | 选 T5，分两轮算出输出元素 C[2, 4] | [矩阵与 GPU](https://juese1216.github.io/hytis-lab/#/figures/f2) |
| 03 [波量化问题](https://juese1216.github.io/hytis-lab/#/waves/1) | 在 4、5、8、9 块之间切换，数一数要开几波 | [图 1](https://juese1216.github.io/hytis-lab/#/figures/f1) |
| 04 [六种调度策略](https://juese1216.github.io/hytis-lab/#/strategies/1) | 比较大块、小块、MikPoly、Split-K、Stream-K、HyTiS 的任务与合并开销 | [图 3](https://juese1216.github.io/hytis-lab/#/figures/f3) |
| 05 [HyTiS 混合调度](https://juese1216.github.io/hytis-lab/#/hytis/1) | 逐一查看 C1–C4，找出哪组尾块放不进一波 | [图 7](https://juese1216.github.io/hytis-lab/#/figures/f7) · [算法 1](https://juese1216.github.io/hytis-lab/#/figures/a1) |
| 06 [L2 缓存局部性](https://juese1216.github.io/hytis-lab/#/cache/1) | 点击不同输出块，找出哪些 SM 可以共享 A 或 B | [图 5](https://juese1216.github.io/hytis-lab/#/figures/f5) · [图 8](https://juese1216.github.io/hytis-lab/#/figures/f8) |
| 07 [微内核与自动调优](https://juese1216.github.io/hytis-lab/#/tuning/1) | 调整吞吐和延迟门槛，跟踪哪些组合进入计时 | [图 6](https://juese1216.github.io/hytis-lab/#/figures/f6) · [图 11](https://juese1216.github.io/hytis-lab/#/figures/f11) |
| 08 [性能评估](https://juese1216.github.io/hytis-lab/#/results/1) | 在 H100 和 A100 间切换，区分分布、中位数和平均值 | [图 9](https://juese1216.github.io/hytis-lab/#/figures/f9) · [表 3](https://juese1216.github.io/hytis-lab/#/figures/t3) |

## 点击预览进入实验

| 计算与存储分层 | 一波内的输入复用 |
| :---: | :---: |
| [![GPU 分层结构图](docs/gpu.svg)](https://juese1216.github.io/hytis-lab/#/architecture/1) | [![C0 的 A 与 B 输入路径](docs/cache.svg)](https://juese1216.github.io/hytis-lab/#/figures/f8) |
| **图 9 · H100 相对 cuBLAS 的加速比分布** | **图 10a · 改变 M 后的耗时阶跃** |
| [![六种方法的加速比分布](docs/speedup.svg)](https://juese1216.github.io/hytis-lab/#/figures/f9) | [![三个实现的执行时间曲线](docs/timing.svg)](https://juese1216.github.io/hytis-lab/#/figures/f10) |

预览由本项目的 SVG 渲染器和教学模型生成。图 9、图 10 的绘图数据来自论文坐标估读。

## 实验与数据来源

论文报告完整 HyTiS 相对 cuBLAS 的平均加速比为 **H100 1.12×、A100 1.06×**。在[表 3](https://juese1216.github.io/hytis-lab/#/figures/t3)切换消融版本，可以分开考察第二级调度与布局选择的作用。

| 材料 | 可以查到什么 |
| --- | --- |
| [图 5 原始记录](data/fig5-original.csv) · [整理表](data/fig5-tidy.csv) | 23 组输入、4 种布局，合计 92 条记录。仅 13 组的最少显存读取与最短耗时落在同一布局。 |
| [表 2 输入清单](data/table2-workloads.csv) · [查看用例 4180](https://juese1216.github.io/hytis-lab/#/figures/t2?case=4180) | 按实验脚本还原的 4,624 条规格，保留 126 个跨集合重复项。清单不含逐项计时。 |
| [论文统计](data/performance-paper.csv) · [消融结果](data/table3-paper.csv) | 按论文正文与表格录入的平均加速比、分区占比、离线与在线搜索开销。 |
| [图 1、9、10、11](data/README.md) | 从 PDF 坐标估读的点及轮廓。保留小数便于核对换算，精度受原图限制。 |

[全部 12 份 CSV 与数据说明](data/) · [论文插图、表格和算法索引](https://juese1216.github.io/hytis-lab/#/paper)

<details>
<summary><b>教学模型如何计算？</b></summary>

- 假定每波每个 SM 负责一个输出块。大块数为 `ceil(M / bM) × ceil(N / bN)`。边界只写有效元素。
- 第一级处理满波，第二级尝试将余下的输出沿 M、N 细分，每个小块仍遍历完整 K。候选不能超过一波，教学模型优先提高尾波填充率。真实 HyTiS 还会对候选微内核做性能测量。
- Group-M 与 Group-N 各自按首波输入量选组大小，再按所有满波的输入总量选择方向。FP16 每波理想输入字节数为 `(不同块行数 × bM + 不同块列数 × bN) × K × 2`。估算忽略跨波复用、替换、边界少读与写回。
- 浏览器没有运行 GPU 基准测试。调度动画的长度和第 7 章的候选计时仅供教学。

</details>

## 本地运行

直接打开本目录的 `index.html` 即可。也可以用 Python 3 启动静态服务。

```sh
git clone --depth 1 https://github.com/Juese1216/juese1216.github.io.git
cd juese1216.github.io/hytis-lab
python -m http.server 5174 --bind 127.0.0.1
```

访问 [本地预览](http://127.0.0.1:5174/)。课程、图表与数据都在本地，查阅外部论文与实验包才需要网络。

### 快捷键

| 操作 | 按键 |
| --- | --- |
| 上一步、下一步或切换图表 | <kbd>←</kbd> / <kbd>→</kbd> |
| 自动播放课程或实验波次 | <kbd>Space</kbd> |
| 暂停或继续图内动画 | <kbd>P</kbd> |
| 课程从头开始 | <kbd>R</kbd> |
| 进入或退出专注模式 | <kbd>F</kbd> / <kbd>Esc</kbd> |
| 打开术语速查 | <kbd>/</kbd> |

右上角的日月按钮切换深浅配色。课程进度和主题保存在当前浏览器，动画遵循系统的减少动态效果设置。

### 测试、离线导出与部署

在本目录中使用 Node.js 22 或更高版本，无需安装 npm 包。

```sh
node --test tests/model.test.cjs tests/render.test.cjs tests/research.test.cjs tests/offline.test.cjs tests/theme.test.cjs tests/public.test.cjs
node export.cjs
node tools/previews.cjs
```

测试包括 1,200 组固定种子参数、分块覆盖与不重叠检查、课程渲染、图表数据、主题切换和离线资源一致性。导出命令生成可单独打开的 `HyTiS-Lab.html`，最后一条命令更新本页预览图。

这个目录可独立托管。使用 GitHub Pages 时，保持 `index.html`、`mark.svg`、`src/` 和 `data/` 的相对位置。所有课程与实验参数都放在 URL 的 `#` 之后，刷新深层链接无需服务器重写。

<details>
<summary><b>项目结构与数值复核</b></summary>

```text
hytis-lab/
├── index.html        网页入口
├── src/              课程、SVG 动画、调度模型、交互图表与样式
├── data/             数值来源说明与 12 份 CSV
├── docs/             README 预览图
├── tests/            Node.js 测试
├── tools/            数据复核与预览图生成
├── export.cjs        单文件离线导出
└── references.bib    研究论文、实验材料与设计参考
```

若要重新提取数值，在已安装 pypdf 的 Python 环境中运行以下命令。需要自行取得论文 ACM 版和 [Zenodo v2 压缩包](https://zenodo.org/records/16674739)。命令会更新 `data/` 下的 CSV 和 `src/evidence.js`。

```sh
python tools/paper_data.py 3712285.3759771.pdf hytis_artifacts.zip
```

</details>

## 原作者、引用与致谢

**研究论文** · Zheng Zhang, Hulin Wang, Hongming Xu, Donglin Yang, Xiaobo Zhou, and Dazhao Cheng. 2025. [*HyTiS: Hybrid Tile Scheduling for GPU GEMM with Enhanced Wave Utilization and Cache Locality*](https://doi.org/10.1145/3712285.3759771). SC ’25, ACM, pp. 1604–1618.

**实验材料** · [*HyTiS-aes* v2](https://doi.org/10.5281/zenodo.16674739)，Zenodo，署名 anonymous，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本项目保留图 5 的原始 CSV，另行整理长表，并依据公开脚本还原输入规格。公开版提供自绘图解和论文定位信息，不分发论文 PDF 或原图截图。

**交互设计与文档参考**

- [Abdullah Bin Saqib（@Abdullah0915）](https://github.com/Abdullah0915) 的 [SimuLab · Interactive Simulations](https://github.com/Abdullah0915/SimuLab-Interactive-Simulations) 启发了分步交互与本页的课程表、预览和快速上手结构。
- Dilum Sanjaya 的 [Algo Lab](https://byte-sized-algorithms.vercel.app/#/big-o/1) 和 [Protocol Explorer](https://protocol-explorer-alpha.vercel.app/) 启发了逐步播放、图解与说明联动的阅读方式。

HyTiS Lab 由 [Juese1216](https://github.com/Juese1216) 维护。课程文字、教学模型和界面独立实现，与上述作者无官方隶属关系。引用研究方法或实验结果时，请引用原论文与相应实验材料。

[查看 BibTeX 引用](references.bib)　·　[回到在线课程](https://juese1216.github.io/hytis-lab/)
