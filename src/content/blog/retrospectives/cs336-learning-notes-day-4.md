---
title: "CS336 学习记录与复盘：第四天"
description: "斯坦福 CS336 第四天的学习记录。"
pubDate: 2026-09-30
updatedDate: 2026-12-12
tags: ["CS336", "学习记录", "复盘"]
draft: false
---

## 2026-09-30

### GPU 编程优化与 FlashAttention

今天主要学习了 GPU 的执行方式和优化思路，并在这些基础上理解 FlashAttention。下面按照知识之间的依赖关系重新整理。

#### 1. GPU 与 CPU 的设计目标

CPU 通常使用较少但更复杂的核心，追求单个任务的低延迟，并配有较强的缓存、分支预测和乱序执行能力。GPU 则把更多硬件资源用于并行计算，追求大量相似任务的总体吞吐量。

矩阵乘法包含大量结构相同、彼此可以并行的乘加运算，因此很适合 GPU。NVIDIA GPU 通常把 32 个线程组成一个 warp，让它们共同执行指令。如果同一 warp 内的线程因为数据不同而进入不同的 `if/else` 分支，GPU 需要分别执行各条路径，并暂时屏蔽不走当前路径的线程，这称为分支发散。

这里需要修正的是：并非所有 `if/else` 都会拖慢 GPU。只要同一 warp 内的线程作出相同判断，就不会产生这种分支发散；不同 warp 走不同路径也可以独立执行。

#### 2. 从显存访问到合并读取

GPU 的矩阵计算很快，但数据必须先从显存搬到计算单元附近。显存容量大、访问相对较慢；共享内存和寄存器容量小，却更接近计算单元、速度也更快。因此，GPU 优化的重要目标之一，是减少较慢的显存读写，并让搬进来的数据得到更多次利用。

如果同一 warp 中的相邻线程读取相邻地址，GPU 可以把多个请求合并成较少的内存事务；如果这些线程访问的位置很分散，就可能触发更多次读取。这比单纯要求起始地址“对齐”更完整，通常称为合并内存访问。

#### 3. 矩阵分块与部分结果累加

接下来是矩阵分块。以 `4×4` 矩阵为例，可以把它拆成四个 `2×2` 小块，再以小块为单位搬运和计算。重点不只是一次取得四个数据，而是把输入块搬进共享内存后，让多个线程在许多乘加运算中反复使用它。

对于矩阵乘法 `C = AB`，结果中的一个块需要沿公共维度累加多个输入块的乘积：

```text
Cᵢⱼ += AᵢₖBₖⱼ
```

GPU 会尽量把 `Cᵢⱼ` 的部分和保存在寄存器或共享内存中。每读入一组新的 `Aᵢₖ` 和 `Bₖⱼ`，就把乘积累加到原来的部分和，最后再把完成的结果写回显存。课程所说的“原地构建矩阵”，更准确地理解为复用高速存储中的累加器，并不一定是每一步都直接修改显存里的最终矩阵。

#### 4. 矩阵形状、Tile Quantization 与 Wave Quantization

分块之后，矩阵的行列长度、token 数、batch size 和隐藏维度都会影响硬件利用率。GPU kernel 会把输出划分为固定大小的 tile。如果某个维度不能被 tile 大小整除，边缘仍可能启动一个完整计算块，其中一部分位置没有有效数据，这称为 **tile quantization**。

我记下了一个“多加一些 token，效率反而提高”的例子。复盘时要分清两个维度。以 [nanoGPT 的配置](https://github.com/karpathy/nanoGPT/blob/master/model.py) 为例，代码把 GPT-2 的词表维度从 50,257 补到 50,304，凑成 64 的倍数。这里补的是矩阵的行数，输入文本并没有变长。这样可能让 kernel 更高效，具体能快多少要看矩阵形状和硬件实测。

我最初把对齐简单理解成矩阵长度最好采用 16 或 32 的倍数。实际上没有一套适用于所有情况的固定数字：它取决于数据类型、GPU 架构、Tensor Core 指令、内存布局和 kernel。FP16 矩阵维度通常以 8 个元素的倍数更高效，而具体 kernel 的 tile 可能是 `128×128`、`256×128` 等更大的形状。

课件还举了一个尺寸略微增加、耗时却接近翻倍的例子。我一开始以为用到了第二张 GPU。其实在这个例子里，假设每个 SM 一次处理一个输出 tile，就能看出同一张卡上为什么需要第二轮计算（wave）。

- 矩阵尺寸为 1792 时，按照 `256×128` 分块，共产生 98 个 tile；
- 尺寸增加到 1793 后，需要 120 个 tile；
- 一张 A100 有 108 个 SM，第一轮无法完成全部 120 个 tile；
- 剩余 12 个 tile 必须在同一张 GPU 上再运行一轮。

第二轮只有 12 个 tile，大部分 SM 会空着等这轮结束。这称为 **wave quantization**。实际能同时处理多少个 tile，还取决于具体 kernel 的线程块配置、寄存器和共享内存占用。

真正使用第二张 GPU 是另一种情况。如果模型参数、优化器状态、梯度或激活值无法放进单卡显存，或者希望用更多算力加速训练，才需要进行多卡切分。这时会产生 NVLink、PCIe 等互连上的通信和同步成本。

#### 5. 算子融合与 FlashAttention

普通 Attention 会依次进行矩阵乘法、缩放、Softmax 和另一轮矩阵乘法。如果每一步都作为独立 kernel 执行，中间结果就可能反复写回显存，再由下一步重新读取。算子融合可以把多个步骤放进同一个 kernel，减少 kernel 启动和中间数据搬运。

FlashAttention 综合使用了分块、数据复用和算子融合。它把 Q、K、V 的小块搬入片上高速内存，在块内计算 Attention，并避免把完整的注意力分数矩阵写入显存。它计算的仍是数学上等价的完整 Attention，主要减少的是 HBM 与片上 SRAM 之间的读写。

#### 6. Online Softmax

FlashAttention 逐块计算 Attention 时，不能先保存完整分数矩阵再统一执行 Softmax，因此需要使用 Online Softmax。

我的初步理解是：处理新块时，如果出现了更大的分数，就要更新之前的归一化结果。这看起来可能更慢，因为似乎需要重新寻找并修改所有旧数据。

实际并不会重新遍历旧分数。Online Softmax 只维护当前最大值、指数和以及加权输出等少量汇总状态。新块出现更大值时，它用一个缩放系数修正旧的汇总值，再把新块的数据加入，不需要回头读取所有旧分数。

这种方法增加了少量指数、缩放和乘加运算，却省去了大型中间矩阵的写入和读取。Attention 经常受显存带宽限制，因此多做少量计算，通常比反复搬运大量数据更快。

#### 今天的整体理解

下次遇到 GPU 利用率低，我会先看同一个 warp 里的线程有没有分支发散，再看访存能不能合并、数据搬进来以后能用几次。即使分块能提高复用率，也要检查边缘 tile 和最后一轮 wave 会空出多少位置。FlashAttention 则让我看到，多算几次缩放，能换来少读写一整张注意力矩阵。

#### 参考资料

- [NVIDIA CUDA Programming Guide：SIMT 与分支发散](https://docs.nvidia.com/cuda/cuda-programming-guide/03-advanced/advanced-kernel-programming.html)
- [NVIDIA CUDA Programming Guide：合并全局内存访问](https://docs.nvidia.com/cuda/cuda-programming-guide/02-basics/writing-cuda-kernels.html)
- [NVIDIA Matrix Multiplication Background：矩阵分块、维度对齐与量化效应](https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html)
- [Stanford CS336 第 5 讲，GPU 与分块计算（第 43～48 页）](https://github.com/stanford-cs336/lectures/blob/main/lecture_05.pdf)
- [FlashAttention：具有 IO 感知能力的快速、节省显存的精确 Attention](https://arxiv.org/abs/2205.14135)
