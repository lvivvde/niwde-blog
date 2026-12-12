---
title: "CS336 学习记录与复盘：第六天"
description: "斯坦福 CS336 第六天的学习记录。"
pubDate: 2026-10-03
updatedDate: 2026-12-12
tags: ["CS336", "学习记录", "复盘"]
draft: false
---

## 2026-10-03

### 4D 并行与专家并行

#### 今天学到的内容与我的理解

这节课主要学习了大模型训练中的多种并行方式，包括数据并行、FSDP、张量并行、流水线并行，以及 MoE 使用的专家并行。课程把多种方案组合起来讲解了所谓的 4D 并行。

我目前的初步理解是：单张 GPU 放不下模型或训练速度不够时，就需要从不同方向拆分计算和存储。有的方案拆分训练数据，有的拆分模型内部的矩阵，有的按模型层数切分，还有的把不同专家放到不同 GPU 上。

#### AI 的整理与纠偏

“几维并行”表示同时沿几个相互独立的方向切分训练任务。不同资料对 4D 的具体命名可能略有差别，因此更重要的是理解每种方案到底切分了什么。

| 并行方式 | 切分对象 | 主要通信 | 主要目的 |
| --- | --- | --- | --- |
| 数据并行（DP/DDP） | batch 中的训练样本 | 同步梯度，常用 all-reduce | 增加训练吞吐量 |
| 全分片数据并行（FSDP 全分片模式 / ZeRO-3） | 参数、梯度、优化器状态 | all-gather、reduce-scatter | 降低每张 GPU 的显存占用 |
| 张量并行（TP） | 一层内部的矩阵或隐藏维度 | 频繁交换激活值和部分结果 | 拆分单层计算与参数 |
| 流水线并行（PP） | 模型的不同层 | 在阶段之间传递激活值和梯度 | 拆分模型深度 |
| 序列并行（SP，按 Megatron 的叫法） | 沿序列切分归一化、Dropout 等部分的激活 | 配合 TP 做 all-gather 和 reduce-scatter | 减少重复保存的激活 |
| 上下文并行（CP） | 沿序列切分输入和各层激活 | 注意力计算时跨卡交换 K、V 等数据 | 支持更长的上下文 |
| 专家并行（EP） | MoE 中的专家 | 根据路由结果执行 all-to-all | 分散大量专家参数与计算 |

**FSDP 属于数据并行体系。** 普通 DDP 让每张卡保留完整模型，各自处理不同样本。ZeRO 则逐步减少每张卡重复保存的训练状态。第 1 阶段分片优化器状态，第 2 阶段再分片梯度，第 3 阶段才进一步分片模型参数。FSDP 的全分片模式和 ZeRO-3 在这一点上类似，计算到某个模块时临时收集所需参数，反向时再把梯度分散到各张卡。

**张量并行切分的是同一层。** 例如一个很大的矩阵乘法可以按行或列拆到多张 GPU，每张卡计算一部分，再合并结果。它在一层之内频繁通信，因此通常需要 NVLink、NVSwitch 等高速互连。

**流水线并行切分的是模型深度。** 例如前几层放在 GPU 0，后几层放在 GPU 1。数据会像流水线一样依次经过各个阶段。为了减少某张 GPU 等待其他阶段的空闲时间，通常还要把 batch 拆成多个 micro-batch，但仍可能出现 pipeline bubble。

**专家并行针对 MoE。** 不同专家可以分布在不同 GPU 上，路由器先决定每个 token 应该进入哪些专家，再通过 all-to-all 把 token 的隐藏向量发送到相应设备。专家计算完成后，还要把结果送回原来的 token 位置。它节省了单卡保存全部专家参数的压力，同时带来了较高的跨卡通信成本。

**看 4D 并行时，我先看每一维的设备分组。** 例如 32 张卡可以分成 `2 路数据并行 × 2 个流水线阶段 × 4 路张量并行 × 2 路上下文并行`。这是一个可能的组合。按 Megatron 的定义，配合 TP 使用的 SP 可以直接复用已有的设备组，不能见到一个新缩写就多乘一遍卡数。MoE 还要考虑专家放在哪些设备上。

可以先用一句话记忆这些区别：

```text
数据并行切 batch，张量并行切宽度，流水线并行切深度，
SP 切部分激活，CP 分担长上下文，专家并行切专家，FSDP 分片模型状态。
```

#### 参考资料

- [Stanford CS336 Lecture 7：并行基础](https://github.com/stanford-cs336/lectures/blob/main/lecture_07.py)
- [Stanford CS336 Lecture 8：大模型并行训练](https://github.com/stanford-cs336/lectures/blob/main/lecture_08.pdf)
- [DeepSpeed 的 ZeRO 三个阶段](https://deepspeed.readthedocs.io/en/latest/zero3.html)
- [Megatron Core 对 SP 与 CP 的区分](https://docs.nvidia.com/megatron-core/developer-guide/latest/user-guide/features/context_parallel.html)
