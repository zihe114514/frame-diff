# 帧差 · MuoniumPlayer vs Dango

在线地址：<https://zihe114514.github.io/frame-diff/>  
仓库：<https://github.com/zihe114514/frame-diff>

性能对照静态单页，纯白简约科技风（无外部字体、无 CDN、无构建步骤），直接双击 `index.html` 打开；`file://` 可完整运行。

## 页面结构（精简版）

1. **Hero**：Vulkan 全功能稳定后，Mu 504.4 vs Dango 124.0，平均帧 4.07×。
2. **结论**：4 个标准场景平均帧 **4 : 0**；MC 先看平均帧，尾帧指标只作补充；全功能差距单列：Automix / 随身分轨 / Skija，Dango 三项全缺。
3. **对线**：4 个场景 × 3 个核心指标（平均帧 / 1% Low / 0.1% Low）实时切换。
4. **全矩阵**：平均帧、1% Low、0.1% Low、P99、最慢帧、>33.3ms 全列；蓝点只标平均帧胜者。
5. **标准样本高亮**：Vulkan 全功能稳定后 504.4 FPS，对 Dango 124.0 是 4.07×；已计入平均帧 4 : 0。
6. **评论区反例 / 截图对线 / 赛博悼词**：对比 R5 5600 + RTX 3060 / 2K / FO 包 / 1.21.1 / 12 区块 / 60 分钟跑图与本页 26.3 同机 30 秒原始捕获；附三张评论截图、逐条回击和可复制回复。
7. **找不同**：两张界面截图并排对照；保留 Dango 公开提交中的“排版参考 MuoniumPlayer”引文、时间线和原始 diff 截图。
8. **音效**：页头总开关 + Hero 五个反应音效按钮（哈哈哈 / 大笑 / wow! / 哎呦我去 / 师欠佳）；滚动进入结论、对线、矩阵、加赛、反例、找不同、帧时间、收尾时各触发一次对应音效。
9. **帧时间心电图**：0.25 秒窗口平均 / P95，可切场景、隐藏选手、悬停读数。
10. **口径**：数据源、公式、主胜负定义、复测说明。
11. **收尾**：一键复制战报。

## 主胜负口径

- **平均帧定胜负**：4 个场景 Mu 4 : 0 Dango。
- Vulkan 全功能标准样本取备注 `Mu vukan 全功能 automix 分轨推理稳定后` 的 504.4 FPS，已计入标准场景与平均帧胜负。
- 1% Low / 0.1% Low / P99 / 最慢帧 / 长帧不参与主胜负，只作补充；原始数值全部保留在矩阵与图表。
- 原版只作参考，不参与 Mu / Dango 胜负。
- 全功能差距：Mu 含 Automix / 随身分轨 / Skija / 自研 shader；Dango 对 automix / skija / demucs / spleeter / 分轨 / 人声分离 / stem separation 检索 0 命中。

## 数据与重建

原始 CapFrameX 捕获位于本目录根下（11 个 `CapFrameX-javaw.exe-*.json`）。全部指标由脚本从 `Runs[0].CaptureData.MsBetweenPresents` 计算：

```powershell
node scripts/analyze-captures.mjs
```

输出：

- `data/benchmarks.json`：完整指标、SHA-256、公开记录时间线、配置原始快照。
- `data/benchmarks.js`：同内容的 `window.BENCHMARK_DATA`，供 `file://` 页面直接加载。

### 指标口径

- 平均帧 = `1000 / mean(frame time)`。
- 1% Low / 0.1% Low = 最慢 1% / 0.1% 帧的平均帧时间取倒数；P99 = 帧时间升序第 99 百分位；长帧 = 帧时间 > 33.333ms；`Dropped` 字段全为 0。
- Vulkan 全功能标准样本为 `Mu vukan 全功能 automix 分轨推理稳定后`（504.4 FPS），对 Dango 全功能 124.0 FPS。

## 找不同 / 参考记录

页面素材位于 `assets/screenshots/`：

- `dango-ui.png`：Dango Music 界面（蓝色液态玻璃）。
- `muonium-ui.png`：MuoniumPlayer 界面（深色扁平）。

评论区截图素材：

- `sorihiko-layout-reference.png`：Sorihiko 评论，承认 B 站看到 MuoniumPlayer 并参考排版；从第一次提交起注释就写“排版参考 MuoniumPlayer”；旧 UI 已全部重写。
- `comment-optimization-argument.png`：评论区“优化烂就是优化烂 / 追着咬 / 网盘赚钱”原图。
- `comment-3060-run.png`：R5 5600 + RTX 3060 跑图原图（无 Muo 487.998，加 Muo 217.289，Dango 389.611；与早期截图 217.689 数字略有差异，以原图为准）。
- `comment-deleted-copy-accusation.jpg`：已删除的“天气风向标”评论留档——称“抄袭圈米大王，不赞助就是半血模组”；作者回复赞助只有高速下载一项功能并反问“请问我抄袭了谁呢？”。
- `comment-weathervane-replies.jpg`：删评后的回复链截图——追问删评与“抄袭”，含作者与多名网友的原始回复。
- `comment-weathervane-bloated.jpg`：天气风向标“这个，那个臃肿的不行”及“今天你删评论了吗”“这又不是我的模组”等回复截图。

公开提交记录：

- Dango 初始提交 `8a194dc512cf1232bfebd836b5e2d30a63f2ba21`（2026-10-14）：`MusicScreen.kt` L45 写“内置网易云播放器界面（液态玻璃风格，排版参考 MuoniumPlayer）”；L444 写“几乎铺满屏幕，和 MuoniumPlayer 一样”。
- `1e82730e6cbf19301e33cc6901f210bcffe9ea2c`（2026-11-04，1.7.3）：删除 L444 注释；原始 diff 截图在 `assets/evidence/dango-1e82730-diff.png`。
- 2026-12-05：删除类注释；随后 `1.8.0` 移除 README 致谢。
- 完整公开记录、截图与版本时间线见 `data/benchmarks.json` 的 `meta.publicRecord`；`research/dango-repo/` 保留公开仓库历史克隆。

## 评论区反例的依据

评论数据：R5 5600 + RTX 3060 12G，2K，FO 优化包，1.21.1 Fabric，12 区块，60 分钟自动跑图；无 Muo 487.998，加 Muo 217.289，Dango 389.611。

页面回应要点：

- 机器、分辨率、整合包、MC 版本、时长、区块数均与本页 26.3 同机 30 秒捕获不同，不构成同条件对照。
- 按评论自己的数字，Dango 389.611 比无 Muo 的 487.998 低 20.2%，连无 Muo 基线都没跑过。
- Dango 没有 Automix、随身分轨、Skija GUI 这套；Mu 32.41 MB 对 Dango 4.24 MB。
- 要比就同 MC 版本、同整合包、同分辨率、同区块、同 HUD/全功能配置，各交 30 秒原始 JSON。

## 体量 / 技术栈

- Mu：32.41 MB，解压 42.66 MB，3,135 条目，非 shadow 项目类 2,674；Skija GUI + 自研 shader（内嵌 `skija-shared-0.143.17.jar` 389,073 B，占 jar 1.2%；另有 8 个 GLSL core shader + 11 个 SkSL）。
- Dango：4.24 MB，解压 9.59 MB，2,013 条目，非 shadow 项目类 418；Kotlin + GLSL 界面 shader（测试 jar 11 个 `.frag/.vert`，另有 `VulkanBridge`）。
- 比率：文件 7.65×、解压 4.45×、项目类约 6.4×。

## 音效

素材位于 `assets/sounds/`：

- `laugh.mp3` ← 哈哈哈
- `big-laugh.mp3` ← 大笑
- `wow.mp3` ← wow!
- `oh-my.mp3` ← 哎呦我去
- `shiqianjia.mp3` ← 师欠佳
- `music.mp3` ← `D:\下载\music.mp3`（约 2 分 44 秒，BGM 歌单）
- `music2.mp3` ← `D:\下载\music2.mp3`（约 1 分 34 秒，BGM 歌单）

交互：

- 页头 `#sound-toggle` 为总开关，状态写入 `localStorage`（`frame-diff-sfx`）。
- Hero 五个反应按钮可手动触发对应音效。
- 全站按钮点击音：任意按钮、链接、折叠标题、开关和曲线切换点击时都会触发短促点击音；五个反应按钮例外，直接播放各自片段。
- 背景音乐：首次交互解锁音频后自动在 `music.mp3` / `music2.mp3` 中随机选曲，曲终从剩余曲目抽下一首（两首时轮换、不连续重复）；静音时暂停，重新开启继续；音量低于对白音效。
- 滚动进入区块时各触发一次：结论→哈哈哈，对线→哎呦我去，全矩阵→师欠佳，标准样本高亮→wow!，评论区反例→大笑，找不同→师欠佳，帧时间→哎呦我去，口径→师欠佳，收尾→大笑。
- 浏览器自动播放策略下，首次点击/触摸/按键后解锁音频；首次滚动到区块时若尚未解锁，会挂起该区块音效，在首次手势后补播。
- 版面密度已压紧：区块留白、卡片内边距、标题间距和移动端 padding 统一收紧。

## 视觉验收

无头浏览器验收脚本（Edge 或 Chrome）：

```powershell
node scripts/verify-site.mjs
```

会在 `verification/` 输出桌面 / 移动端截图，并检查交互（切换场景与指标、矩阵隐藏原版、图表切 P95、复制战报回退、找不同素材、截图对线素材、移动端无横向溢出）。

## 团队审计材料

- `research/muonium-features.md`：Muonium 全功能、Skija、分轨运行时、Dango GLSL 与体积证据。
- `research/data-audit.md`：11 份捕获独立复算与口径边界。
- `research/dango-repo/`：Dango 公开仓库克隆（含 tags 历史），仅作证据用，不属于页面运行依赖。
