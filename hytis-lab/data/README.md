# HyTiS 论文数值与出处

12 份 CSV 分别记录作者公布的测量、按脚本还原的输入、论文正文与表格数值，以及从 PDF 绘图坐标估读的点。没有运行新的 GPU 测试。读取 `*-plot.csv` 时，请把 `approx` 当作估读值。小数位用于复核转换和绘图，不能据此推断计时精度。

## 原始记录

- [fig5-original.csv](fig5-original.csv) 原样提取自 `hytis_artifacts/adasche/tile_layouts/tmp.csv`，与 Zenodo v1、v2 两个包中的文件逐字节一致。原表第一列无列名，表示原索引。图上的顺序取 CSV 当前行序。
- [fig5-tidy.csv](fig5-tidy.csv) 将 23 个问题按 Row、Column、Group-M、Group-N 展为 92 条。每条含 M、N、K、bM、bN、bK、耗时、显存读写、L2 命中率和是否最少读取。时间单位为 ms。作者的分析代码将字节除以 1024³，因此这里用 GiB 标注。
- 图 5 左轴是对数时间轴。将 92 个散点、23 根右轴柱与蓝线的 23 个点同源表逐一核对，时间绝对偏差低于 0.000001 ms，读量离散度偏差低于 0.00001 个百分点。蓝线取读量最小的布局所对应的耗时。右轴是 `(max − min) / max × 100%`，比较同一个问题的四种 DRAM 读取量。
- 第 1 组为 9216 × 2048 × 2048，块尺寸 256 × 128 × 64。四种布局用时依次为 0.214455、0.258915、0.222607、0.220519 ms。该组行优先的显存读取量最小，为 0.04473 GiB，L2 命中率为 85.79%。

## 按脚本还原表 2 的输入

[table2-workloads.csv](table2-workloads.csv) 给出图 9 和表 3 使用的 4,624 组输入规格。`case_id` 是本清单按脚本顺序编的行号。`series` 标识用例集合，`layout` 区分 NT 和 NN。`M,N,K` 是逻辑矩阵维度，`B_rows,B_columns` 是 B 的存放形状。网页地址 `#/figures/t2?case=4180` 可直接打开相应输入。

| 集合 | 枚举方式 | 含两种布局的条数 |
| --- | --- | ---: |
| `common` | 固定脚本列出的 15 对 N、K。M 依次取 512、576、…、8128。Python 的 `range(512, 8192, 64)` 不包含上界，共 120 个 M。 | 3,600 |
| `grid` | M、N、K 分别取 1,024、2,048、…、8,192，枚举全部 8³ 种组合。 | 1,024 |

脚本先遍历 NT 再遍历 NN。每种布局内，两个集合有 63 个相同的三元组，合计 126 条重复。保留两次出现，在第二处的 `duplicate_of` 标明第一次出现的 `case_id`。例如 NN 下，第 4,180 组与第 2,337 组都是 2048 × 1024 × 4096。按 `layout,M,N,K` 去重后有 4,498 项，只看 `M,N,K` 有 2,249 种形状。这是绘图脚本构造的输入列表，不能用作原始计时或据此断言最终统计如何处理重复值。

两份归档的 `exps-1.0/fig9.py`、`exps-1.0/table3.py`、`adasche/bench_helper.py` 均逐字节一致。前两份文件给出相同的 `NKS` 和 `MNKS`，后一份的 `MultipleBatchBenchHelper` 分别访问两个转置设置。只读取文本和常量，不运行实验包里的程序。

## 论文表格与正文

| 文件 | 口径 |
| --- | --- |
| [table1-paper.csv](table1-paper.csv) | 表 1 五种方法。WQ、AS 两列中 1 代表论文勾选，0 代表未勾选。布局和额外开销按表录入。此处无额外开销指无额外的归约与同步。 |
| [table3-paper.csv](table3-paper.csv) | 表 3 全部 18 行指标。两种 GPU × 三个版本 × 三项指标。每项包含总体均值、低中高三区各自的均值和用例占比。低区 < 0.98，中区 [0.98, 1.02]，高区 > 1.02。 |
| [performance-paper.csv](performance-paper.csv) | §5.2 的四组基线平均加速比与 §5.6 的离线评测和搜索开销。离线耗时按每台设备、每种输入布局统计。 |
| [fig10-paper.csv](fig10-paper.csv) | §5.4 给出的两组固定 N、K 下，波量化明显区和其余区分别相对 cuBLAS、Inductor-Triton 的平均加速比。 |

论文表 2 中的 3,600 组常用形状用例和 1,024 组采样用例合计 4,624 组。图 11 的超参数分析另取样本。不能由汇总统计反推这些用例各自的耗时。

## 从 PDF 图形坐标还原

| 文件 | 内容与限制 |
| --- | --- |
| [fig1-plot.csv](fig1-plot.csv) | H100，N = 1024，K = 4096。横轴内 55 个 M 点、2 条曲线。 |
| [fig9-plot.csv](fig9-plot.csv) | 两种 GPU 各 6 个小提琴图的下端点、中位数、上端点。黑色短横线在 `adasche/exps.py` 中指定为中位数。按 PDF 横轴印刷标签归类。 |
| [fig9-density-contours.csv](fig9-density-contours.csv) | 12 条小提琴轮廓，各 100 个高度。半宽按该方法最宽处归一化，只表示分布形状。不能当作 1,200 次实测。 |
| [fig10-plot.csv](fig10-plot.csv) | H100、NT。两幅子图各取可见的 M = 512 至 8000，步长 64，共 236 组。三列耗时的单位为 ms。`shaded_region` 标出论文着色区。 |
| [fig11-plot.csv](fig11-plot.csv) | 可见绘图区内 ℓ₁ 和 ℓ₂ 各 894、895 个绘图标记，保留同一位置的重叠点。两段数据不可按行号配对，也不能用此数量代替论文报告的样本数。 |

图 9 的 H100 上端点约为 1.99×，A100 约为 2.08×。正文 §5.5 给出 ℓ₁ 的三段阈值 1.20、1.10、1.05 和 ℓ₂ = 1.30。图 11 对应脚本用 `ceil(M/64) × ceil(N/64)` 定义虚拟块数。

## 核验来源

- [SC ’25 论文](https://doi.org/10.1145/3712285.3759771)，Zheng Zhang、Hulin Wang、Hongming Xu、Donglin Yang、Xiaobo Zhou、Dazhao Cheng。按 ACM 版本的页码和坐标核对。
- [HyTiS-aes v1](https://zenodo.org/records/15244192) 和 [v2](https://zenodo.org/records/16674739)，Zenodo 署名 anonymous，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。v1 压缩包 MD5 为 `fbe2eae357753cf95d10035b6ba95978`，v2 为 `ba028ffe10f256d3bc19a7f61263c31a`。比对两个包，v2 增加 `exps-1.0/fig11.py`。两版均未随包提供重画图 9–11 和表 3 所需的完整 `checkpoints` 目录。脚本指明这些文件需由基准测试另行生成。
- [数值复核脚本](../tools/paper_data.py) 从本地论文和 v2 ZIP 再生成 CSV 以及网页数据。程序从 ZIP 读取 CSV 和用例定义，不调用其中的脚本或二进制文件。
