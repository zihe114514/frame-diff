# 数据审计报告：11 份 CapFrameX 捕获、复算脚本与 `benchmarks.json`

- 审计者：data-auditor（共享任务 task-2）
- 审计日期：2026-12-24
- 审计范围：工作区 11 份 `CapFrameX-javaw.exe-*.json`、`scripts/analyze-captures.mjs`、`data/benchmarks.json`、`data/benchmarks.js`、`index.html` 中的字面文案、`assets/capframx-list.png`，以及用于核对“功能描述重叠”的两个 `fabric.mod.json`。
- 技能说明：**无匹配技能**。本会话可用技能目录中没有数据审计/性能数据复算类技能，未加载不相关技能。
- 审计方式：Node.js v26.13.1，未使用 Python；独立解析原始 JSON 的 `Runs[0].CaptureData.MsBetweenPresents`，未导入、未运行 `analyze-captures.mjs`；11 份全部重算，其中 5 份做了逐帧明细抽查。
- 修改范围：只写本文件。未修改网站、脚本、数据文件或原始捕获。

## 0. 结论摘要

1. **核心指标没有发现数字错误。** 11/11 份的平均帧、1% Low、0.1% Low、P99、max、>33.3ms 计数与占比、dropped、帧数、SHA-256、字节数均与 `data/benchmarks.json` 在存储精度内一致。
2. **标准 10 份与加赛 1 份隔离正确。** 10 份标准 = 4 个场景 × Mu/Dango 8 份 + 2 份原版参考；加赛 1 份是 `mu-vk-full-automix`，未进入场景对比与 scoreboard。
3. **9:3 在“4 场景 × 3 核心指标 = 12 格”的定义下正确。** 平均帧 4:0、1% Low 3:1、0.1% Low 2:2；Dango 赢的 3 格全部是 1% Low / 0.1% Low。
4. **主要风险不在算错，而在文案外推。** 最容易被反驳的五点是：
   - “零手填数字”不成立：`index.html`、`SCENARIOS` 文案、`MOD_INFO` 中有大量硬编码数字。
   - “Dango 只在 3 个尾帧格子里赢过”依赖把“尾帧”限定为 1%/0.1% Low；按页面同样展示的 6 项指标统计，Dango 实际领先 8 格（Mu 14 : Dango 8 : 平 2）。
   - “同样的 Vulkan，4 倍”只适用于 Vulkan 仅 HUD；Vulkan 全功能是 3.05 倍，GL 两场景是 1.19 倍 / 1.12 倍。
   - “同一套 Fabric 环境”“11 份原始捕获已核验”超出了原始 JSON 能证明的范围：`Info.ApiInfo` 全为 `unknown`，没有逐次运行的 modlist，只有最终目录快照。
   - 9:3 是 12 个格子的等权计数，不是加权得分；其中 Vulkan 全功能 1% Low 只差 1.8%，单次 30 秒样本不足以把它当作稳健优势。
5. **非阻塞观察：** 审计时工作区没有 `app.js`，但 `index.html` 引用了它。动态渲染、标绿、复制战报文本未核验；本报告只审数据与 HTML 字面文案。

## 1. 输入与方法

### 1.1 输入文件

- 原始捕获：`CapFrameX-javaw.exe-2026-12-24T122708.json` 至 `...T124845.json`，共 11 份。
- 生成脚本：`scripts/analyze-captures.mjs`。
- 数据文件：`data/benchmarks.json`、`data/benchmarks.js`。
- 页面文案：`index.html`。
- 截图：`assets/capframx-list.png`（820×449，用户提供）。
- 功能描述核对：`MuoniumPlayer-26.3-fabric-3.0.0.jar` 内 `fabric.mod.json`；`DangoMusic-1.7.6+26.3-fabric.jar.disabled` 内 `fabric.mod.json`；`research/dango-repo` 的 README 与 26.3 版本 `fabric.mod.json`。

### 1.2 复算口径

全部从 `Runs[0].CaptureData.MsBetweenPresents` 的原始帧时间数组计算：

- 平均帧：`1000 / mean(MsBetweenPresents)`。
- 1% Low：`1000 / mean(最慢 ceil(n × 1%) 帧的帧时间)`。
- 0.1% Low：`1000 / mean(最慢 ceil(n × 0.1%) 帧的帧时间)`。
- P99：升序排序后，在位置 `(n − 1) × 0.99` 做线性插值。
- max：升序最后一个值。
- >33.3ms：严格大于 `33.333` 的帧数；占比 = 计数 / n × 100%。
- dropped：`CaptureData.Dropped` 中 `true` 的个数。
- 帧数：`MsBetweenPresents.length`。

与 `data/benchmarks.json` 的存储精度对齐比较：平均帧/低帧保留 2 位，P99/max 保留 3 位，占比保留 3 位。

## 2. 原始捕获清单、截图与分类

文件命名规则为 `CapFrameX-javaw.exe-2026-12-24T<HHMMSS>.json`。下表时间戳为文件名中的 `HHMMSS`，本地时间均为 Asia/Shanghai。

| # | 时间戳 | JSON 备注 | 帧数 | 归类 | 截图对应 |
|---:|---|---|---:|---|---|
| 1 | 122708 | 香草GL 复杂地形 | 12278 | `vanilla-gl` | 行/时间一致；备注完整 |
| 2 | 122925 | Mu GL仅HUD | 11745 | `mu-gl-hud` | 行/时间一致；备注完整 |
| 3 | 123100 | MuGL全功能 | 10044 | `mu-gl-full` | 行/时间一致；备注完整 |
| 4 | 123321 | dango GL 仅HUD | 9860 | `dango-gl-hud` | 行/时间一致；备注完整 |
| 5 | 123644 | dango GL全功能 | 8981 | `dango-gl-full` | 行/时间一致；备注完整 |
| 6 | 124204 | dango vulkan 仅HUD | 3827 | `dango-vk-hud` | 行/时间一致；备注截断 |
| 7 | 124257 | dango vulkan 全功能 | 3721 | `dango-vk-full` | 行/时间一致；备注截断 |
| 8 | 124441 | 香草 vulkan | 16219 | `vanilla-vk` | 行/时间一致；备注完整 |
| 9 | 124627 | Mu vulkan HUD | 15359 | `mu-vk-hud` | 行/时间一致；备注完整 |
| 10 | 124740 | Mu vulkan 全功能 | 11363 | `mu-vk-full` | 行/时间一致；备注完整 |
| 11 | 124845 | Mu vukan 全功能 automix 分轨推理稳定后 | 15133 | `mu-vk-full-automix` | 行/时间一致；备注截断 |

### 2.1 与截图的对应关系

- 截图共 11 行，顺序与工作区 JSON 按时间排序一致；11 个时间戳（12:27:08 至 12:48:45）与 `Info.CreationDate` 换算到 Asia/Shanghai 后逐行对应。
- 截图第 1–5、8–10 行的可见备注与 JSON 一致；第 6、7、11 行的备注列被列宽截断，截图中看不到完整后缀，第 11 行的 `automix 分轨推理稳定后` 未在截图中显示。
- **截图没有帧数列**，帧数未与截图核对；帧数来自原始 JSON 的 `MsBetweenPresents.length`。
- 截图的 CPU（Intel Core i7-10750H）、GPU（NVIDIA GeForce GTX 1650）、RAM（16GB (2x8GB) 2667MT/s）列与原始 `Info` 一致。
- 截图是用户提供物，未独立证明采集过程；它能支持“11 行/时间/部分备注对应”，不足以单独证明帧数、mod 加载或 API。

### 2.2 原始文件完整性

- 11 份均只有 1 个 `Runs` 元素；`MsBetweenPresents`、`TimeInSeconds`、`Dropped`、`GpuActive`、`CpuActive` 长度均等于帧数。
- 11 份的帧时间均为有限正数；`TimeInSeconds` 单调不减；未发现 NaN/Infinity。
- 11 份 `Info.Id`、`Info.Hash` 均唯一；`AppVersion` 均为 `1.9.2.4`，`GameName` 均为 `Minecraft`，`ProcessName` 均为 `javaw.exe`。
- CPU、GPU、RAM、OS、主板、HAGS、WinGameMode、ResizableBar、PresentationMode 字段 11 份一致。
- `ResolutionInfo` 为空字符串，`GPUDriverVersion` 为 `Unknown`；页面不应据此声称具体分辨率或驱动版本。
- **`Info.ApiInfo` 在 11 份中全部为 `unknown`**；原始 JSON 没有记录加载的 mod、Minecraft 版本或 Fabric loader。mod/api/mode 分类只能追溯到 `Info.Comment`，不是独立的运行时字段。

### 2.3 分类核对

- `classify()` 对 11 条备注的解析结果与上表一致：`mod` 取 `香草`/`dango`/默认 `mu`，`api` 取 `vulkan`/默认 `gl`，`mode` 取 `全功能`/`仅HUD`/`复杂地形`/`ref`。
- 第 11 条备注中的拼写 `vukan` 被脚本的 `.replaceAll('vukan', 'vulkan')` 修正，`isExtra` 由 `automix` 命中，id 为 `mu-vk-full-automix`。
- **“分类正确”的准确含义是“与备注文本一致”。** 原始 JSON 的 `ApiInfo=unknown`，且没有 mod 列表；GL/Vulkan、Mu/Dango、HUD/全功能的真实加载状态未由捕获文件独立验证。

## 3. 指标复算

下表为从原始 `MsBetweenPresents` 独立重算的结果；11 份全部与 `data/benchmarks.json` 在存储精度内一致，未发现核心指标差异。

| 归类/id | n | 平均帧 | 1% Low | 0.1% Low | P99 ms | max ms | >33.3ms | dropped |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `vanilla-gl` | 12278 | 409.25 | 185.36 | 130.8 | 4.631 | 9.773 | 0 | 0 |
| `mu-gl-hud` | 11745 | 391.49 | 155.2 | 84.3 | 5.122 | 17.142 | 0 | 0 |
| `mu-gl-full` | 10044 | 334.76 | 109.37 | 63.9 | 7.453 | 42.384 | 1 (0.01%) | 0 |
| `dango-gl-hud` | 9860 | 328.63 | 140.78 | 71.97 | 5.625 | 24.769 | 0 | 0 |
| `dango-gl-full` | 8981 | 299.33 | 154.82 | 86.34 | 5.493 | 14.732 | 0 | 0 |
| `dango-vk-hud` | 3827 | 127.55 | 76.35 | 45.76 | 11.215 | 26.154 | 0 | 0 |
| `dango-vk-full` | 3721 | 124.03 | 79.73 | 51.22 | 11.23 | 20.584 | 0 | 0 |
| `vanilla-vk` | 16219 | 540.6 | 189.94 | 135.11 | 4.598 | 16.894 | 0 | 0 |
| `mu-vk-hud` | 15359 | 511.94 | 166.1 | 98.58 | 5.151 | 21.412 | 0 | 0 |
| `mu-vk-full` | 11363 | 378.75 | 81.17 | 24.72 | 7.811 | 124.357 | 4 (0.035%) | 0 |
| `mu-vk-full-automix` | 15133 | 504.39 | 160.31 | 111.67 | 5.551 | 21.721 | 0 | 0 |

### 3.1 逐帧抽查（5 份）

以下均直接由原始数组计算；`k1`/`k01` 为最慢帧计数，`slow1Mean`/`slow01Mean` 为这些帧的平均帧时间。

| 文件 | n | mean ms | k1 | slow1Mean ms | 1% Low | k01 | slow01Mean ms | 0.1% Low | max ms | >33.333 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `...124627.json`（`mu-vk-hud`） | 15359 | 1.953338 | 154 | 6.020467 | 166.10 | 16 | 10.143531 | 98.58 | 21.412 | 0 |
| `...124204.json`（`dango-vk-hud`） | 3827 | 7.840306 | 39 | 13.097995 | 76.35 | 4 | 21.854950 | 45.76 | 26.154 | 0 |
| `...124740.json`（`mu-vk-full`） | 11363 | 2.640260 | 114 | 12.320225 | 81.17 | 12 | 40.454192 | 24.72 | 124.357 | 4 |
| `...124257.json`（`dango-vk-full`） | 3721 | 8.062813 | 38 | 12.541658 | 79.73 | 4 | 19.523500 | 51.22 | 20.584 | 0 |
| `...123644.json`（`dango-gl-full`） | 8981 | 3.340826 | 90 | 6.459260 | 154.82 | 9 | 11.582089 | 86.34 | 14.732 | 0 |

复算说明：

- 1% Low/0.1% Low 是“最慢 ceil(n×p) 帧的帧时间均值取倒数”，不是“最低 p% FPS 的算术平均”，也不应默认等同于 CapFrameX 界面自带的摘要值。页面已写出公式，这是可复现的“本页口径”，但应避免把它写成“CapFrameX 的 1% Low”。
- P99 采用线性插值；若换成最近秩等分位数定义，末位会略有差异。页面应写明插值规则。
- `mu-vk-full` 的 0.1% Low 只由最慢 12 帧决定：其中 4 帧 >33.3ms、3 帧 >50ms、2 帧 >100ms、1 帧 124.357ms。24.72 对 51.22 是真实计算结果，但对少数极端帧高度敏感；不宜把它描述成整段 30 秒都维持的低帧水平。
- `mu-vk-full` 的 1% Low 为 81.17，对 Dango 的 79.73 只高 1.8%；这是 9:3 中最脆弱的“胜格”之一。

### 3.2 dropped

- 11 份的 `Dropped` 数组全部为 `false`，因此 `droppedFrames=0` 正确。
- `Dropped=0` 只说明 CapFrameX 的 dropped 标记未命中；不等于没有卡顿。`mu-vk-full` 在 dropped=0 的同时仍有 4 帧 >33.3ms 和 1 帧 124.357ms。

## 4. 标准 10 份、加赛 1 份与 9:3

### 4.1 隔离结果

| 口径 | 数量 | 帧数 | 说明 |
|---|---:|---:|---|
| 全部捕获 | 11 | 118,530 | 含加赛 |
| 标准捕获 | 10 | 103,397 | 4 场景 × Mu/Dango 8 份 + 2 份原版参考 |
| 其中：头对头 | 8 | 74,900 | 4 场景 × 2 个被测 Mod |
| 其中：原版参考 | 2 | 28,497 | `vanilla-gl`、`vanilla-vk` |
| 加赛 | 1 | 15,133 | `mu-vk-full-automix` |

- `standardRuns = runs.filter(!isExtra)` 为 10，`extraRuns` 为 1，`extraRunIds` 只有 `["mu-vk-full-automix"]`。
- `scenarios` 取 `mu-vk-full`（标准）与 `dango-vk-full` 对比；加赛 id 独立，未覆盖标准 `mu-vk-full`。
- scoreboard 只遍历 4 个 `scenarios` 的 `avgFps`、`low1Fps`、`low01Fps`；原版与加赛均不进入。
- **原版两行是参考复用：** `vanilla-gl` 同时用于 GL HUD/GL 全功能，`vanilla-vk` 同时用于 Vulkan HUD/Vulkan 全功能；它们不是 4 次独立原版采集。数据层面按场景重复引用；矩阵若按 4 场景展开，会重复展示这两份原版数据，应注明“参考复用”。

### 4.2 scoreboard 核对

| 指标 | Mu | Dango | 平 |
|---|---:|---:|---:|
| 平均帧 | 4 | 0 | 0 |
| 1% Low | 3 | 1 | 0 |
| 0.1% Low | 2 | 2 | 0 |
| **核心合计** | **9** | **3** | **0** |
| P99 | 3 | 1 | 0 |
| 最慢帧 | 2 | 2 | 0 |
| >33.3ms | 0 | 2 | 2 |
| **六项合计** | **14** | **8** | **2** |

- 9:3 是 4 场景 × 3 核心指标的 12 格等权计数，正确。
- Dango 的 3 个核心胜格（Dango / Mu）：
  - GL 全功能 1% Low：154.82 / 109.37。
  - GL 全功能 0.1% Low：86.34 / 63.90。
  - Vulkan 全功能 0.1% Low：51.22 / 24.72。
- Dango 另有 5 个非核心胜格：GL 全功能 P99、max、>33.3ms；Vulkan 全功能 max、>33.3ms。
- 因此“Dango 只在 3 个尾帧格子里赢过”只有在“尾帧 = 1% Low / 0.1% Low”这一狭义口径下成立；按页面同样展示的 6 项指标，Dango 领先 8 格，不是 3 格。该句是当前最容易被页面自身矩阵反驳的文案。
- 9:3 不包含 P99、max、>33.3ms，也不是加权得分；“MUONIUMPLAYER 胜”是按这 12 格计数得出的页面判决，不是对所有指标的加权结论。
- 4 场景 × 6 指标共 24 格；Mu 14、Dango 8、平 2。这个口径同样来自原始数据，且能解释为什么“Dango 只赢 3 格”会让读者觉得与矩阵不符。

## 5. 脚本、数据文件与次要差异

### 5.1 一致性核对

- `data/benchmarks.js` 内嵌的 `window.BENCHMARK_DATA` 与 `data/benchmarks.json` 深度相等。
- 11 份的 SHA-256、字节数均与 `data/benchmarks.json` 一致。
- 11 份的帧数、平均帧、1% Low、0.1% Low、P99、max、>33.3ms 计数/占比、dropped 均与 `data/benchmarks.json` 一致。
- `meta.totals`：11 份、118,530 帧、330 秒（`frameSeconds`）；`330` 是保留 1 位小数的结果，精确合计为 330.026 秒。
- 最终 modlist 快照与 `D:\MC\.minecraft\versions\26.3-Fabric\mods` 当前目录一致：9 个文件，MuoniumPlayer 启用，DangoMusic 为 `.jar.disabled`，文件名与字节数逐项一致。
- 两个 Mod 的 `fabric.mod.json` 与 `MOD_INFO` 的版本、作者、许可证、入口、英文描述、主页/源码链接一致（中文描述为摘要）；Mu 3.0.0、Dango 1.7.6，均为客户端 Mod，均声明 Minecraft 26.3 / Fabric。

### 5.2 次要差异与定义问题（不影响核心结论）

1. **`>33.3` 与 `>33.333` 的标签不一致。** 脚本按严格 `>33.333` 计数，页面列名写 `>33.3ms`。当前 11 份中两种阈值计数完全相同（总计 5 帧：`mu-gl-full` 1、`mu-vk-full` 4），所以当前数字没有差异；仍应统一写成 `>33.333ms（严格大于）` 或把阈值改为 33.3，避免后续数据出现边界帧时对不上。
2. **`uncompressedBytes` 是近似/硬编码值，不是 `fabric.mod.json` 字段。** `zipEntries` 与 jar 实际条目数一致（Mu 3135、Dango 2013），`jarBytes` 也一致；但按 `jar tvf` 条目大小求和，Mu 为 42,656,704 字节、Dango 为 9,593,931 字节，`MOD_INFO` 写的是 42,664,000 / 9,595,000（差 7,296 / 1,069 字节）。页面若展示该字段，应标为约数或改为构建时计算；不应把它归为“来自 fabric.mod.json”。
3. **`index.html` 的 P99 初始值 11.22 与 `data.p99Ms` 的 3 位存储值 11.215 存在显示精度差异。** 原始数组精确 P99 为 11.21542，按完整精度四舍五入到 2 位是 11.22，与初始 HTML 一致；但若 `app.js` 对存储字段 11.215 调 `toFixed(2)` 会得到 11.21。该差异来自“完整精度 vs 3 位存储值”，不是 P99 计算错误；建议统一用完整精度或统一舍入。
4. **`meta.hardware.gpuDriver` 为 `Unknown`、`resolution` 为 `null`。** 这是原始 `Info` 的现状，不是脚本遗漏；页面不应暗示已知驱动版本或分辨率。
5. **`ApiInfo=unknown`。** 原始 JSON 未记录 GL/Vulkan，分类完全依赖备注；`Comment` 是作者填写的文本，不是运行时证明。
6. **`app.js` 在审计时缺失。** `index.html` 的初始数字、`data-copy-report`、`chart` 等动态行为未核验；页面当前依赖这些字面量，若脚本补上后仍保留字面量，会出现两套数字来源。

## 6. 事实 / 推断 / 作者方主张的边界

| 类型 | 文案或结论 | 审计判断 |
|---|---|---|
| 事实 | 11 份文件、118,530 帧、各文件 SHA-256/字节数、时间戳、帧数、11 份核心指标 | 可从文件直接核对；本次全部重算一致 |
| 事实 | 10 份标准 + 1 份加赛；加赛未进入 4 场景对比与 scoreboard | 脚本与数据均如此，已核对 |
| 事实 | 4 场景 × 3 核心指标 9:3；平均帧 4:0；Dango 赢 3 个核心尾帧格 | 在 12 格定义下正确 |
| 事实 | 六项指标 24 格：Mu 14、Dango 8、平 2；Dango 另有 5 个非核心胜格 | 可从 `scenarios.comparison` 直接计数 |
| 事实 | Vulkan 仅 HUD：Mu 511.94 / Dango 127.55，平均帧 4.01 倍；1%/0.1% Low 2.18/2.15 倍 | 数值正确；仅限该场景 |
| 事实 | GL 仅 HUD：Mu 平均帧 391.49（比 Dango 高 19.1%）、1% Low 155.2、0.1% Low 84.3，三项均高于 Dango | “三项全收”和 19.1% 正确 |
| 事实 | Vulkan 仅 HUD：Mu 的 P99 5.151 < 11.215、max 21.412 < 26.154、>33.3ms 0 = 0 | “尾帧也全面领先”在该场景成立（>33.3ms 为平） |
| 事实 | Vulkan 全功能：Mu 378.75 / Dango 124.03，平均帧 3.05 倍；0.1% Low 24.72 对 51.22；Mu max 124.357ms | 数值正确；0.1% Low 对 12 帧敏感 |
| 事实 | 原版 Vulkan 参考 540.6 FPS；原版 GL 复杂地形 409.25 FPS | 数值正确；不是同条件对比，且原版 Vulkan 未标注 HUD/全功能 |
| 事实 | 两个 Mod 的 `fabric.mod.json` 都写了 Dynamic Island；Dango 写 Listen Together，Mu 写 listen-together rooms；均面向 26.3 / Fabric 客户端 | 已核对 jar 内元数据；这只能证明功能描述重叠 |
| 推断 | “Mu 整体更强”“MUONIUMPLAYER 胜” | 是基于 9:3 等权计数的页面判决；换场景或把 P99/max/>33.3ms 计入，结果变为 14:8:2，不宜当作无条件结论 |
| 推断 | “同样的 Vulkan，4 倍差距” | 只对 Vulkan 仅 HUD 成立；Vulkan 全功能 3.05 倍，GL 仅 HUD 1.19 倍、GL 全功能 1.12 倍 |
| 推断 | “Dango 只在 3 个尾帧格子里赢过” | 仅在“尾帧=1%/0.1% Low”的狭义口径成立；按页面六项指标为 8 格，按“尾帧+P99+max”为 6 格 |
| 推断 | “处刑”/“4.01× 会”的总体语气 | 只适用于 Vulkan 仅 HUD 的平均帧和尾帧；GL 两场景差距明显较小，Vulkan 全功能 Dango 拿下 0.1% Low、max、>33.3ms |
| 作者方主张 | “Dango 抄袭 MuoniumPlayer” | 页面已明确标为作者方主张；性能数据不足以判定代码/著作权层面的抄袭，需代码同一性与法律认定 |
| 作者方主张 | “同一套 Fabric 环境” | 最终快照支持“同一台机器、同一套基础环境”；原始 JSON 没有逐次 modlist，切换 jar 的过程未独立验证 |
| 作者方主张 | “11 份原始捕获已核验” | 可核验的是文件内部一致性与复算结果；采集过程、文件未被编辑、每次 mod/API 状态未独立证明 |
| 作者方主张 | “零手填数字” | 不成立：HTML、脚本场景文案、`MOD_INFO` 中存在硬编码数字；只有 `runs`/`scenarios`/scoreboard 的指标是脚本计算 |
| 作者方主张 | “主战场” | 是编辑选择，不是数据结论；4 个场景均展示，但标题与结论偏向 Vulkan 仅 HUD |
| 作者方主张 | “4 倍差距” | 4.01 倍是比值，不是“多出 4 倍”；相对增幅是 +301.4%。建议写成“4.01 倍（+301.4%）”以免“快 4 倍”的歧义 |
| 作者方主张 | “原版参考 540.6 FPS” | 数值真实，但 Mu 511.94 低于原版；不足以据此说 Mu 是绝对最快。原版不是严格同条件，只能作参考 |

## 7. 最容易被反驳的文案点（按风险排序）

1. **“11 份原始捕获已核验 · 零手填数字”**（`index.html:41`）
   - 风险：字面绝对化，且可被逐条举出反例。`index.html` 有 118,530、4.01×、166.1、76.3、98.6、45.8、5.15、11.22、+301.4%、540.6、9:3、19.1% 等字面数字；`SCENARIOS` 文案有 511.9、127.5、4.01、3.05、24.7、51.2、124.4；`MOD_INFO` 有 jarBytes/zipEntries/uncompressedBytes。
   - 建议：改成“11 份捕获已逐项复算；核心指标由脚本从原始帧时间生成”，并把文案数字改为从数据渲染，或明确标注为“示例/已核对”。
2. **“Dango 只在 3 个尾帧格子里赢过，本页一格没藏”**（`index.html:354`）
   - 风险：页面矩阵同时展示 P99、max、>33.3ms；Dango 在这些列还赢 5 格。读者按矩阵数绿点会得到 8 格（六项指标），与“3 格”冲突。
   - 建议：写成“在 12 个核心指标格中 Dango 赢 3 格，均为 1%/0.1% Low；P99/最慢帧/>33.3ms 另有 5 个领先格，矩阵已列”。若坚持“尾帧=1%/0.1% Low”，必须在该句前明确定义。
3. **“同样的 Vulkan，4 倍的差距”**（`index.html:42`）
   - 风险：Vulkan 全功能是 3.05 倍，GL 两场景是 1.19/1.12 倍；把“Vulkan 仅 HUD”的 4.01 倍写成“同样的 Vulkan”会被指为挑场景。
   - 建议：标题直接写“Vulkan 仅 HUD，4.01 倍”，或在同一视觉层级标注“仅 HUD / 4 场景之一”。
4. **“同一套 Fabric 环境”**（`index.html:43`）
   - 风险：最终快照只有 Mu 启用、Dango 禁用；原始 JSON 没有逐次 modlist，`ApiInfo=unknown`。读者会问 Dango 测试时 Mu 是否也加载、基础 mod 是否完全一致。
   - 建议：改成“同一台机器、同一套基础 Fabric 环境，测试时替换被测 jar；仅保留最终 modlist 快照，未保存逐次运行日志”。若可能，补每次运行的 modlist 截图/日志。
5. **“9:3 / MUONIUMPLAYER 胜”**（`index.html:52`、`:362`）
   - 风险：9:3 是 12 格等权计数，不是加权得分；其中 Vulkan 全功能 1% Low 仅 +1.8%，本批为单次 30 秒样本，未提供重复与置信区间。把它写成“胜”会被追问显著性。
   - 建议：保留“核心指标 9:3（12 格计数）”，补一句“单次 30 秒样本，本批未提供重复实验/显著性检验；小差距格不构成稳健优势”。
6. **“Mu 511.9 FPS” vs “原版参考 540.6 FPS”**（`index.html:93`、`:354`）
   - 风险：Mu 在 Vulkan 仅 HUD 低于原版参考；GL 原版复杂地形 409.25 也高于 Mu GL HUD 391.49（条件不同）。如果标题让人以为 Mu 是全场最快，会被原版数字反打。
   - 建议：明确“Mu 仅对 Dango 的对比获胜；原版为不同条件参考，且 Mu 平均帧低于原版 Vulkan 参考”。保留原版数字，不藏。
7. **“0.1% Low 24.7 对 51.2”**（`scripts/analyze-captures.mjs:126`）
   - 风险：Mu 的 0.1% Low 由最慢 12 帧决定，含 1 帧 124.357ms、2 帧 >100ms、3 帧 >50ms、4 帧 >33.3ms；把它当成整段体验的稳定低帧会被质疑。
   - 建议：保留数字，同时标注“最慢 12 帧 / 4 帧 >33.3ms / 1 帧 124.4ms”，并说明对极端帧敏感。
8. **“Dango 127.5 FPS”**（`index.html:354`）
   - 风险：这是 Vulkan 仅 HUD 的平均帧；Dango 在 GL 仅 HUD 为 328.63，GL 全功能 299.33。把 127.5 说成 Dango 的普遍水平会被场景数据反驳。
   - 建议：所有 127.5 都带“Vulkan 仅 HUD”限定；GL 场景同时列出。
9. **“4 倍”与“+301.4%”**（`index.html:42`、`:92`）
   - 风险：4.01 倍是比值，+301.4% 是相对增幅；中文“快 4 倍”常被理解为 5 倍。页面同时给了两个数字，但标题只写“4 倍”，仍有歧义。
   - 建议：统一写“4.01 倍（比 Dango 高 301.4%）”，避免“快 4 倍”的表述。
10. **P99 显示 11.22**（`index.html:87`）
    - 风险：`data.p99Ms` 存的是 11.215（3 位），原始数组精确 P99 是 11.21542；完整精度 2 位是 11.22，初始 HTML 正确。若 `app.js` 直接对 11.215 做 `toFixed(2)` 会显示 11.21。差异很小，但“零手填”叙事下会被抓。
    - 建议：统一用完整精度或统一舍入函数，由数据渲染。

## 8. 网站必须保留的“口径与边界”清单

### 8.1 必须保留的数据口径

- 数据源：`Runs[0].CaptureData.MsBetweenPresents`；11 份原始 JSON 全部公开；SHA-256 与字节数随数据提供。
- 平均帧：`1000 / mean(MsBetweenPresents)`。
- 1% Low：`1000 / mean(最慢 ceil(n×1%) 帧)`；0.1% Low 同理取 `ceil(n×0.1%)`。注明这是“本页口径”，不应默认等同于 CapFrameX 界面摘要或“最低 p% FPS 的算术平均”。
- P99：升序帧时间的 99% 分位，线性插值 `(n−1)×0.99`；注明插值规则。
- max：最大帧时间。
- >33.3ms：严格 `>33.333ms` 的帧数与占比；页面列名若写 `>33.3ms`，注明实际阈值。
- dropped：`CaptureData.Dropped` 中 `true` 的个数；注明 dropped=0 不等于无卡顿。
- 帧时间心电图：0.25 秒窗口，120 个窗口，窗口内平均与 P95；窗口边界按 `floor(TimeInSeconds/0.25)`。
- 每份约 30 秒；总计 118,530 帧；标准 10 份 103,397 帧；加赛 15,133 帧；头对头 8 份 74,900 帧。

### 8.2 必须保留的样本边界

- 4 个标准场景 × Mu/Dango；2 份原版参考不参与胜负；原版 GL 为“复杂地形”，原版 Vulkan 未标注 HUD/全功能，均不是严格同条件。
- 加赛 `mu-vk-full-automix` 是“automix 分轨推理稳定后”的独立条件，单独展示，不进入 4 场景对比与 scoreboard。
- 原版 GL/VK 各只有 1 份，却在 GL HUD/全功能、Vulkan HUD/全功能中复用；矩阵重复的是同一份参考数据，不是 4 次独立采集。
- 本批记录中每条件 1 次 30 秒捕获；未提供重复实验、顺序随机化、盲测、置信区间或显著性检验。9:3 是描述性计数；小差距格（如 1.8%）不作为稳健优势。
- 9:3 = 4 场景 × 3 核心指标的 12 格等权计数；不是加权综合得分。六项指标口径为 Mu 14 : Dango 8 : 平 2；页面应同时给出，避免“只赢 3 格”的误读。
- 平均帧 4:0 只对 Dango；原版 Vulkan 540.6 FPS 高于 Mu 511.94 FPS，不应写成 Mu 绝对最快。

### 8.3 必须保留的证据边界

- 原始 JSON 只证明帧时间序列与硬件 `Info`；`Info.ApiInfo` 全为 `unknown`，没有 mod 列表、Minecraft 版本、Fabric loader 字段。
- mod/api/mode 分类来自 `Info.Comment`；GL/Vulkan、Mu/Dango、HUD/全功能是否真实加载，未由捕获文件独立证明。需要逐次运行日志/截图才能补强。
- 最终 modlist 快照与当前目录一致：9 个文件，Mu 启用，Dango 为 `.jar.disabled`。这只证明最终快照；测试时“替换 jar 切换”的过程未逐次留证。
- 11 份的 CPU/GPU/RAM/OS/主板一致；GPU 驱动为 `Unknown`，分辨率为空；不应声称具体驱动版本或分辨率。
- Minecraft 26.3 / Fabric 来自两个 jar 的 `fabric.mod.json` 与 modlist 路径，不是 CapFrameX `Info` 的直接字段。
- 截图只有 11 行、时间、部分备注、CPU/GPU/RAM；没有帧数列，第 6/7/11 行备注截断，不足以单独证明帧数、automix 后缀或采集过程。
- “Dango 抄袭 MuoniumPlayer”是作者方主张；可核实的是两个 `fabric.mod.json` 都写了 Dynamic Island、Dango 写 Listen Together、Mu 写 listen-together rooms，均面向 26.3 / Fabric 客户端。代码同一性/著作权判定不在性能数据范围。
- “零手填数字”应删除或改写；核心指标是脚本计算，叙事数字与 `MOD_INFO` 仍有硬编码。
- “4 倍”只适用于 Vulkan 仅 HUD；Vulkan 全功能 3.05 倍，GL 两场景 1.19/1.12 倍。
- “Dango 只在 3 个尾帧格子”必须限定“尾帧=1%/0.1% Low”；否则按页面六项指标为 8 格。
- `>33.3ms` 与 `>33.333` 的阈值、P99 插值、1%/0.1% Low 公式应写在页面上，而不是只写在数据文件里。
- 页面若保留 `index.html` 初始数字，应标注“JS 加载前的静态回退值”，并确保与数据渲染结果一致；当前 `app.js` 缺失，动态行为未核验。

## 9. 审计限制

- 本任务只做数据审计，未改网站、脚本、数据文件；未运行会覆盖 `data/benchmarks.json` 的生成脚本。
- 未取得每次运行的 modlist、Fabric 日志、Minecraft 版本输出、GPU 驱动/分辨率信息，也未取得截图之外的采集过程证据。
- 本批材料未提供重复实验；本审计未计算置信区间或显著性；所有“稳健性”判断只基于单次 30 秒样本的描述性统计。
- `app.js` 在审计时不存在，动态渲染、标绿规则、复制战报文本、图表交互未核验。
- 本报告中的“事实”指文件内容与可复算结果；“推断”指基于这些结果的解释；“作者方主张”指采集设置、编辑判断或法律/抄袭指控。三者不应混写。

## 10. 关键文件与行号

- 数据源字段：`scripts/analyze-captures.mjs:224`（`MsBetweenPresents`）。
- 1%/0.1% Low：`scripts/analyze-captures.mjs:155-159`。
- P99 插值：`scripts/analyze-captures.mjs:147-153`。
- dropped：`scripts/analyze-captures.mjs:232`。
- >33.333 阈值：`scripts/analyze-captures.mjs:235`。
- 标准/加赛分离：`scripts/analyze-captures.mjs:340-342`。
- scoreboard 只取核心三项：`scripts/analyze-captures.mjs:366-376`。
- “零手填数字”：`index.html:41`。
- “同样的 Vulkan，4 倍”：`index.html:42`。
- “同一套 Fabric 环境”：`index.html:43`。
- 9:3 / 平均帧 4:0：`index.html:52`、`index.html:362`。
- “Dango 只在 3 个尾帧格子里赢过”：`index.html:354`。
- 原版 540.6：`index.html:93`。
- P99 11.22：`index.html:87`。
- 场景文案中的硬编码数字：`scripts/analyze-captures.mjs:116`、`:126`。
- 数据文件：`data/benchmarks.json`；页面实际加载：`data/benchmarks.js`（与 JSON 深度相等）。
