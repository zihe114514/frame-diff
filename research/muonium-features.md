# MuoniumPlayer / Dango 功能、技术栈与体积证据核对

- 审计者：music-auditor（Agent Teams，共享任务 `task-1`）
- 日期：2026-12-24
- 范围：`E:\MUSIC` 项目文档与 26.3 共享源码；`D:\MC\.minecraft\versions\26.3-Fabric\mods` 中的两个 jar；同实例 `config\muonium` 与 12-24 捕获时段日志（只读）。
- 技能：**无匹配技能**。本会话可用技能目录（diagnose-windows-sandbox-acl、dsh-doc、ig5-*、office*、official-plugins、personalized-pages）中没有 Minecraft Mod 功能/资源包静态核对类技能；未加载不相关技能。
- 只读声明：未修改 `E:\MUSIC`、两个 jar、网站文件或测试数据；只写本文件。未执行任何 jar。

## 0. 结论摘要

1. **“全功能”不是项目内定义的状态或预设。** 在 26.3 主源码、`muonium-common` 主源码、`docs`、`README.md`、`README.preview.md` 中检索字面 `全功能`，命中均为 0。它是测试/网站侧口径。
2. **测试实例的持久化配置和捕获时段日志都不支持“所有视觉与附加功能全开”。** `automix.json` 的 `performanceMode` 为 `false`；捕获前日志由项目自己打印 `[Automix/Folia] 推理未全开（... 表现模式=关），缺的那部分退回信号处理`。`portable_tracks.json` 的 `enabled` 为 `false`。`hud.json` 中 `spectrumEnabled`、`worldLyricsSonnet`、`worldLyricsCadenza`、`worldLyricsTextFlash` 等也为 `false`。
3. **Automix 存在且默认开启，但测试时只到“总开关开 + Folia 引擎”这一层。** `performanceMode=false` 会门控 HTDemucs 分轨分析（`FoliaTrackProfiler.hasStemModel()`）；缺的这部分退回 DSP。把它写成“Automix 全开”与日志不符。
4. **“实时分轨”是网站/测试侧术语，项目自己从未这样叫。** 项目使用“随身分轨 / 随身多音轨 / 多音轨 / 边听边分”；默认总开关关闭；仅 Windows x64；模型与运行时需下载；源文件须本地或完整落盘；推理是分块异步，不是直播式实时分离。
5. **Skija 证据成立，但不是“Skija 全家桶”。** jar 只内嵌 `skija-shared-0.143.17.jar`（389,073 bytes，300 entries，Java 绑定层），没有 native `skija.dll`；Windows native 由 `runtimeOnly`/运行时组件提供。Mu 同时还有 8 个 GLSL core shader 和 11 个 SkSL 文件，所以“Skija 对 GLSL”只是 GUI 层的对比，不是全部渲染栈。
6. **Dango 1.7.6 测试 jar 的 GLSL 路线成立。** `assets/dangomusic/shaders/` 有 11 个 `.frag/.vert`，全部 `#version 150`；`GlShader` 调用 `glCreateShader/glShaderSource/glCompileShader/glLinkProgram`。jar 内另有 `VulkanBridge`，不宜把“GLSL 路线”写成“没有 Vulkan 适配”。
7. **Dango 测试 jar 未发现 Automix、分轨、Skija。** 按精确词边界扫描：`automix`、`demucs`、`htdemucs`、`stem`、`stems`、`skija`、`skia`、`crossfade`、`beat_this`、`onnx`、`spleeter` 均为 0 个条目；无嵌套 jar。
8. **体积差真实，但要按口径说。** 32,411,825 vs 4,239,241 bytes（7.646×）；解压后 42,656,704 vs 9,593,931 bytes（4.446×）；条目数 3,135 vs 2,013（1.557×）。Mu 的 8 个嵌套 jar 合计 11,092,169 bytes（解压口径），Skija shared 只占整包 1.2%。严格说 7.646× 未到 10× 数量级，“不是一个量级”是修辞。

---

## 1. 输入、哈希与复核命令

### 1.1 输入文件

| 对象 | 路径 | 关键值 |
|---|---|---|
| MuoniumPlayer 3.0.0 | `D:\MC\.minecraft\versions\26.3-Fabric\mods\MuoniumPlayer-26.3-fabric-3.0.0.jar` | 32,411,825 bytes；3,135 entries；解压 42,656,704 bytes；SHA-256 `dbc0823c0ae1d3742670c123c6d65def960c61d2fd6d4e1ae25dc1d0b5c65623` |
| DangoMusic 1.7.6 | `D:\MC\.minecraft\versions\26.3-Fabric\mods\DangoMusic-1.7.6+26.3-fabric.jar.disabled` | 4,239,241 bytes；2,013 entries；解压 9,593,931 bytes；SHA-256 `f2c062a1e3c2ee22cec82f4e5906f3c62386c346dae284b6be4610618b483287` |
| Muonium 实例配置 | `D:\MC\.minecraft\versions\26.3-Fabric\config\muonium\` | `automix.json`、`portable_tracks.json`、`hud.json` 等 |
| 捕获时段日志 | `D:\MC\.minecraft\versions\26.3-Fabric\logs\` | `2026-12-24-3.log.gz`、`latest.log` 等 |
| 网站侧“全功能”口径 | `D:\桌面\性能测试\data\benchmarks.json` | 第 115 行、第 170 行；`app.js` 第 110、249 行 |

### 1.2 核心复核命令

```powershell
# 文件哈希
Get-FileHash -LiteralPath 'D:\MC\.minecraft\versions\26.3-Fabric\mods\MuoniumPlayer-26.3-fabric-3.0.0.jar' -Algorithm SHA256

# 条目数、解压体积、嵌套 jar（只读 zip，不执行）
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::OpenRead('D:\MC\.minecraft\versions\26.3-Fabric\mods\MuoniumPlayer-26.3-fabric-3.0.0.jar')
$z.Entries.Count
($z.Entries | Measure-Object Length -Sum).Sum
$z.Entries | Where-Object { $_.FullName -like 'META-INF/jars/*.jar' }
$z.Dispose()

# 字面检索“全功能”
Select-String -LiteralPath 'E:\MUSIC\README.md','E:\MUSIC\README.preview.md' -Pattern '全功能' -SimpleMatch

# 日志按 GBK 解码（日志为 GBK 字节）
$fs = [IO.File]::OpenRead('D:\MC\.minecraft\versions\26.3-Fabric\logs\2026-12-24-3.log.gz')
$gz = New-Object IO.Compression.GZipStream($fs, [IO.Compression.CompressionMode]::Decompress)
$ms = New-Object IO.MemoryStream
$gz.CopyTo($ms); $gz.Close(); $fs.Close()
[Text.Encoding]::GetEncoding(936).GetString($ms.ToArray())
```

---

## 2. “全功能”核对：项目口径 vs 测试实例实际状态

### 2.1 作者方口径

`data/benchmarks.json` 第 115 行把 Mu 的“全功能”定义为：

> 所有视觉与附加功能全开，包含 Automix 与实时分轨（项目内称“随身分轨 / 多音轨”）

同一文件第 116–121 行给出的证据是 README 第 360–368 行、`README.preview.md` 第 168 行、`docs/更新公告-2.8.1.md` 第 13 行、README 第 568 行。`app.js` 第 249 行进一步写“由 `automix/inference` 下的 ONNX 分轨推理实现”。

这些是**作者方/测试方主张**；下面用项目文件和测试实例快照逐项核对。

### 2.2 项目内没有名为“全功能”的预设

在以下范围检索字面 `全功能`，均为 0 处：

- `E:\MUSIC\26.3\src\main`
- `E:\MUSIC\26.3\fabric\src\main`
- `E:\MUSIC\muonium-common\src\main`
- `E:\MUSIC\docs`
- `E:\MUSIC\README.md`
- `E:\MUSIC\README.preview.md`

`README.md` 第 9 行确有英文 `A full-featured in-game music player`，但这是产品宣传语，不是可开关的模式、预设或配置文件。项目里没有“点一下进入全功能”的入口。

### 2.3 同一实例的配置快照（捕获前，均早于 12-24 捕获窗口）

| 文件 | mtime | 关键内容 | 含义 |
|---|---|---|---|
| `config\muonium\automix.json` | 2026-12-15 00:57:08 | `"enabled":true,"engine":"FOLIA","performanceMode":false,"advancedMode":false,"learnedEq":true` | Automix 总开关开、Folia 引擎；表现模式关、进阶模式关 |
| `config\muonium\portable_tracks.json` | 2026-12-23 19:54:55 | `{"enabled":false,"automatic":true,"prefetch":true,"six":true}` | 随身分轨总开关关；自动/预分/六轨偏好已设 |
| `config\muonium\hud.json` | 2026-12-21 21:29:49 | 第 146 行 `"spectrumEnabled": false`；第 113 行 `"worldLyricsCadenza": false`；第 115 行 `"worldLyricsSonnet": false`；第 112 行 `"worldLyricsTextFlash": false`；第 164 行 `"islandAuxiliaryNotices": false` | 频谱、部分歌词视觉/通知项未开 |

这些文件位于同一 26.3-Fabric 实例；捕获窗口为 2026-12-24 12:27:08–12:48:45。配置 mtime 均早于捕获，且项目设置改动会落盘（`AutomixSettings.setPerformanceModeEnabled` 调用 `saveLocked()`；`PortableTracks.toggle()` 调用 `saveSettings()`；HUD 频谱开关调用 `saveNow()`）。因此，现有快照与“所有视觉与附加功能全开”不一致。

### 2.4 捕获时段的日志反证

`2026-12-24-3.log.gz` 在 12:29:45、12:30:06、12:30:13 连续打印；`latest.log` 第 264–269 行在 12:47:10、12:47:20、12:47:30 再次打印：

```text
[Automix/Folia] 推理未全开（desktop · Beat This!=有 · HTDemucs 六轨=有 · 运行时=就绪 · 表现模式=关），缺的那部分退回信号处理: ...
```

这三项前置条件（权重、运行组件、表现模式）正是项目自己的判定口径：

- `muonium-common\src\main\java\com\muoniumplayer\automix\model\FoliaModelManager.java:258-275`：`inferenceReadiness()` 输出 `Beat This!`、`HTDemucs`、运行时、`表现模式=开/关`；注释写明三者任一不满足就静默退回信号处理。
- `muonium-common\src\main\java\com\muoniumplayer\automix\analysis\FoliaTrackProfiler.java:294-297`：`hasStemModel()` 要求 `AutomixSettings.isPerformanceModeEnabled()` 为真。
- `muonium-common\src\main\java\com\muoniumplayer\automix\config\AutomixSettings.java:137`：`performanceMode` 默认 `false`；第 215 行注释称其为“更激进的 build-up/音轨分离手势”。

因此，测试实例的状态是：

- Automix **总开关开着**，Folia 引擎，动态 EQ 开着；
- 但 `performanceMode=false`，HTDemucs 分轨分析没有参与 Automix，日志自己写“推理未全开”；
- `portable_tracks.json` 的 `enabled=false`，用户侧的“随身分轨/多音轨”总开关关着；
- 按 `PortableTracks|StemSession|PortableStem|多音轨` 检索 12-24 捕获日志，未发现随身分轨会话；日志里的 HTDemucs 只出现在 `[Automix/Folia]` 分析行。

### 2.5 结论

`data/benchmarks.json` 第 115 行的“全功能 = 所有视觉与附加功能全开，包含 Automix 与实时分轨”**没有得到测试实例配置与捕获日志的支持**。至少：

- “Automix 全开”不成立：总开关开，但表现模式关，项目自己的日志写“推理未全开”；
- “实时分轨全开”不成立：随身分轨总开关 `enabled=false`，捕获日志无随身分轨会话；
- “所有视觉全开”不成立：`hud.json` 中频谱与多项歌词视觉/通知项为 `false`。

如果测试者在 12-24 捕获时临时改过设置，需要补测试当时的截图、逐项开关或未落盘的证据；现有配置和日志指向相反状态。网站若保留“全功能”标题，建议改为可核实的描述，例如“Automix 总开关开、Folia 引擎；表现模式关；随身分轨关”，或先补齐测试时证据。

---

## 3. MuoniumPlayer 功能核对

### 3.1 Automix（项目内称“无缝切歌 / 智能混音”）

**入口与开关**

- `muonium-common\src\main\java\com\muoniumplayer\core\screens\hud\PlaybackHudSection.java:31-44`：`播放设置` 分类下的 `无缝切换` 组；总开关文案“无缝切换”；`处理方案` 可选“原版智能淡化 / 智能混音”。
- `AutomixSettings.java:21-24`：`Engine.LEGACY("原版智能淡化")`、`Engine.FOLIA("智能混音")`；第 49 行默认引擎 `FOLIA`；第 130 行 `enabled` 默认 `true`。
- 配置文件：`config\muonium\automix.json`（`ConfigPaths.java:242`）。
- `README.md:360-368`：章节标题“Automix 无缝切歌”，说明找鼓点/人声位置、低音/人声/节奏/音高处理、智能动态均衡、低配回退。
- `README.preview.md:153`：`AUTOMIX` 分析鼓点、人声和音高；动态均衡在过渡时调节相互遮盖的频段。

**实际能力（源码/文档）**

| 能力 | 证据 |
|---|---|
| 双 deck 交叠；关闭智能混音后仍有短纯交叠 | `AutomixSettings.java:13-16` 类注释 |
| Beat This! 节拍栅格 + HTDemucs 人声/分轨分析 | `AutomixModelStep.java:20-31`；`FoliaTrackProfiler.java:88-109`；`README.preview.md:191`（AUTOMIX 与六轨分离共用模型） |
| 小节对齐、低频交换、节奏锁定、去人声淡入、音高跳跃、跳过前奏 | `PlaybackHudSection.java:94-108`；`AutomixSettings.java:130-136` |
| 智能动态 EQ、过渡动画、切点标记、模型推理状态 | `PlaybackHudSection.java:51-58,59-86`；`AutomixSettings.java:145-147,174` |
| 表现模式（更激进 build-up/音轨分离手势） | `AutomixSettings.java:215-230`；默认 `false` |
| 进阶模式（队列一键排列 + 出场侧人声让路） | `AutomixSettings.java:138-144`；UI `PlaybackHudSection.java:45-50`；默认 `false` |
| 缺模型/缺运行时/表现模式关时退回信号处理 | `FoliaModelManager.java:258-275`；`FoliaTrackProfiler.java:289-297` |

**准确命名**：项目正式文档用 `Automix` / `AUTOMIX` / “无缝切歌”；UI 用“无缝切换”“智能混音”。`Automix` 是功能名，`Folia` 是默认分析引擎名；两者不是同义词。

### 3.2 随身分轨（网站称“实时分轨”）

**准确命名与入口**

- 项目术语：`随身分轨`（`README.preview.md:168`）、`随身听分轨`（`docs\更新说明-2.8.1.md:13`）、`随身多音轨`（`EffectsWorkbench.java:1510`）、`多音轨`（`docs\实现约定-音效工作台与图形EQ.md:5`）、`边听边分`（`PortableTracks.java:234`；`docs\更新说明-2.8.1.md:16`）。
- Mu 的 `fabric.mod.json` description 只列 8 sources、逐字歌词、Dynamic Island、Automix、listen-together，没有列分轨；分轨证据来自 `README.preview.md`、`docs` 和源码。
- 在 `E:\MUSIC` 的 26.3 主源码、`muonium-common` 主源码、`docs`、`README.md`、`README.preview.md` 中检索字面 `实时分轨`，均为 0 处。**“实时分轨”是网站/测试侧术语，不是项目命名。**
- 入口：音效工作台“多音轨”页；`EffectsWorkbench.java:1508-1510` 在不支持平台显示“此设备已禁用随身多音轨”；`EffectsWorkbench.java:1552` 显示“六轨混音/四轨混音/双声道预听”；第 1583–1609 行是分轨设置与提示。
- 开关：`播放时自动分轨`（`EffectsWorkbench.java:1593-1597`）、`智能预分下一首`（第 1601–1605 行）；配置 `config\muonium\portable_tracks.json`（`ConfigPaths.java:268`）。

**实际能力与边界**

- 四轨：人声、鼓、贝斯、伴奏；六轨：再拆吉他、钢琴（`README.preview.md:168`；`docs\更新说明-2.8.1.md:14`；`EffectsWorkbench.java:1587-1588`）。
- 仅 Windows x64：`FoliaModelManager.java:387-389` 在非支持平台抛“随身多音轨仅适用于 Windows x64”；`EffectsWorkbench.java:1509-1510`。
- 模型/运行时需下载，不随模组分发：`docs\实现约定-AUTOMIX音频线程.md:151`；`EffectsWorkbench.java:1609-1610` 显示“六轨模型约 130 MiB…运行组件约 34 MiB，音频只在本机处理”；`FoliaModelManager.java:29-35` 的模型大小分别为 Beat This! 83,077,778、HTDemucs 108,644,650、HTDemucs 六轨 136,428,532 bytes。
- 默认总开关关闭：`PortableTrackSettings.java:46-50` 无配置时返回 `enabled=false`；`docs\实现约定-AUTOMIX音频线程.md:160` 明确“首次总开关关闭，打开后默认自动分轨”。
- 源文件须本地或完整落盘；纯内存播放跳过：`PortableTracks.java:329-338`、第 443–445 行；`docs\实现约定-AUTOMIX音频线程.md:141,161`。
- 分块异步推理：`docs\实现约定-AUTOMIX音频线程.md:141-146`（窗口、断点、逐窗推理、未就绪回退原曲）、第 153–156 行（StemSession、单模型进程、预分下一首）、第 176–178 行（首段发布时间/缓存预热）。这是“边听边分”，不是直播式实时分离。
- 桌面 Windows x64 用 Python 子进程 + HTDemucs；ONNX 是 Android 路径：`FoliaStemSeparator.java:33-34` 注释“安卓走进程内 ONNX Runtime，桌面走 Python 子进程”；`FoliaModelManager.java:36-41` 注释“ONNX Runtime 的 Java 运行时——安卓专用（桌面保持 Python 路线）”。`app.js:249` 的“ONNX 分轨推理”对 Windows 桌面测试不准确。

**结论**：功能真实存在；但“实时分轨”是外包装术语，项目自己叫“随身分轨/边听边分”；默认关闭、仅 Windows x64、模型/运行时需下载、分块异步、未就绪回退原曲。测试实例的 `portable_tracks.json` 还是 `enabled=false`。

### 3.3 “所有视觉与附加功能”在项目里具体指什么

项目没有一份“全功能预设”清单；下面是从 README 当前章节与 2.8.1 文档可核实的视觉/附加功能。它们是“如果全开，理论上应包含”的范围，**不等于测试时实际全开**。

| 类别 | 功能/名称 | 证据 |
|---|---|---|
| UI/主题 | 液态玻璃、通透效果、15 套主题、字体切换、封面取色、模板预设、HUD 编辑器、SPlayer 界面 | `README.md:386-406`；`README.preview.md:187-190`；`docs\更新说明-2.8.1.md:7-11` |
| 灵动岛 | Dynamic Island、8 种形态、音乐胶囊、搜索、进度、频谱、跟唱揭示 | `README.md:344-354` |
| 歌词 | 逐字歌词、十种全屏排版、心象/绘光、3D 世界歌词、HDR bloom、字形阴影/发光、桌面歌词、HUD 歌词 | `README.md:271-298,338-342,399-414`；`README.preview.md:156-163` |
| 画面/角色 | 卡点运镜、陀螺模式、节拍角色动画 | `README.md:327-332,356-358` |
| 音效 | ViPER 蝰蛇、JamesDSP、场景声学、HRTF/世界音响、四箱/六箱演唱会舞台 | `README.md:190-211,283-290,311-326`；`README.preview.md:165-170` |
| 播放/附加 | 10 个聚合音源、自动换源、电台/播客、一起听/IRC、语音广播、SMTC、播放记忆、环境选曲、中文输入、触屏手势 | `README.md:122-187,212-234,299-306,370-405` |
| 渲染 | Direct3D 12（实验性）、Vulkan 适配、Skija/Skia GUI | `README.md:98,568`；`docs\更新说明-2.8.1.md:27-29` |

说明：`README.md:122` 写“10 个聚合音源”，但 jar 的 `fabric.mod.json` 仍写“8 sources”。这是项目自身的口径差异；网站引用“8 个音源”时应注明是 jar 元数据口径。

---

## 4. Skija 证据与渲染栈

### 4.1 内嵌证据

Mu 的 `fabric.mod.json`（jar 条目 `fabric.mod.json`）在 `jars` 中列出 8 个嵌套 jar，其中：

```json
{"file":"META-INF/jars/skija-shared-0.143.17.jar"}
```

`26.3\fabric\build.gradle:185-192` 写：

```gradle
//   skija-shared        纯 Java 绑定层（0.4 MB）
//   types               Rect / RRect / Point 等值类型，skija-shared 的编译期依赖
implementation include('io.github.humbleui:skija-shared:0.143.17')
implementation include('io.github.humbleui:types:0.2.0')
runtimeOnly 'io.github.humbleui:skija-windows-x64:0.143.17'
```

`26.3\build.gradle:69-83` 还定义了 `skijaVersion = '0.143.17'` 和各平台 `skijaCompanion` 包。README 第 568 行写“界面渲染后端 —— 整套 GUI 走独立 Skia 渲染层”。

### 4.2 jar 条目与引用

- 嵌套 jar `META-INF/jars/skija-shared-0.143.17.jar`：389,073 bytes；300 entries；解压 802,475 bytes。
- 包名是 `io.github.humbleui.skija`，含 `Canvas`、`Surface`、`Shader`、`Paint`、`Font`、`TextLine`、`Image` 等类。
- 外层 jar 中 112 个条目出现 `io/github/humbleui/skija/Canvas`，108 个条目出现 `SkijaGfx`，275 个条目出现 `skija`（字符串/类名/资源）。
- jar 内未发现 `skija.dll`、`libskija.so`、`libskija.dylib` 等 native 条目；`skija-windows-x64` 是 `runtimeOnly`，不是 `include`。
- 因此“Skija 全家桶”不准确：内嵌的是 389,073 bytes 的 Java 绑定层（占整包 1.2%），native 由运行时组件/下载管理提供。

### 4.3 技术差异（有依据的对比）

- **Skija**：JVM 到 Skia 的绑定，提供 Canvas/Surface/Text/Shader 等 2D 绘图 API；Skia 是 2D 图形库，SkSL 是其着色语言，可通过 `RuntimeEffect` 使用。Mu 的 jar 有 11 个 `.sksl` 文件（`shaders/fluid/*.sksl`、`shaders/folia/*.sksl`），外层类中 23 个条目出现 `RuntimeEffect`。
- **GLSL**：OpenGL 着色语言；Dango 的 `.frag/.vert` 由 `GlShader` 编译/链接（`glCreateShader/glShaderSource/glCompileShader/glLinkProgram`），由 OpenGL 驱动执行。
- Mu 不是“只有 Skija”：除 Skija/SkSL 外，jar 还有 8 个 Minecraft core GLSL shader（`assets/muonium/shaders/core/*.fsh|*.vsh`；6 个 `#version 330`、2 个 `#version 150`），以及 `com/muoniumplayer/compat/d3d12/*`、`com/muoniumplayer/compat/vulkan/SkijaVulkanLayer.class` 等兼容层。
- Dango 也不是“只有 GLSL”：jar 有 `me/sorihiko/dango/modern/VulkanBridge.class`（18,706 bytes）和 `ModernGl.class`（5,414 bytes）；其 Vulkan 适配是桥接层，shader 源仍是 GLSL。

**更准确的写法**：Mu 的 GUI 走 Skija/Skia 2D 层（另有 GLSL core shader 和 SkSL）；Dango 的 GUI 走直接 OpenGL + GLSL shader 管线（另有 Vulkan 桥接）。把“Skija”和“GLSL”当成互斥的整套技术栈，是类别不对等。

---

## 5. Dango 1.7.6 测试 jar 核对

### 5.1 元数据

`fabric.mod.json`（jar 条目）：

```json
{
  "id": "dangomusic",
  "version": "1.7.6",
  "name": "Dango Music",
  "description": "A NetEase Cloud Music player inside Minecraft: liquid-glass player, 3D lyrics, song card, Dynamic Island and Listen Together.",
  "authors": ["Sorihiko"],
  "license": "GPL-3.0",
  "environment": "client",
  "entrypoints": { "client": ["me.sorihiko.dango.fabric.DangoMusicFabric"] },
  "depends": { "fabricloader": ">=0.19.0", "fabric-api": "*", "minecraft": "26.3", "java": ">=25" }
}
```

元数据自述功能：液态玻璃播放器、3D 歌词、歌曲卡片、Dynamic Island、Listen Together。**没有** Automix、分轨、Skija。

### 5.2 GLSL 证据

- `assets/dangomusic/shaders/` 共 11 个 `.frag/.vert`，全部首行 `#version 150`：

```text
quad.frag / quad.vert
ui/font.frag / ui/font.vert
ui/glass_blur.frag
ui/glass.frag / ui/glass.vert
ui/image.frag / ui/image.vert
ui/shape.frag / ui/shape.vert
```

- `ui/glass.frag:1-6` 首行 `#version 150`，注释“OpenGL 3.2 core 版本”；`quad.vert:1-11` 是标准 `in vec2 a_Pos/a_UV` + `gl_Position`。
- 类条目：`me/sorihiko/dango/shader/GlShader.class`（8,793 bytes）、`ShaderManager.class`（5,842 bytes）、`impls/ui/GlassShader.class`、`GlassBlurShader.class`、`FontShader.class`、`ShapeShader.class` 等。
- 字符串扫描：`glCreateShader`、`glShaderSource`、`glCompileShader`、`glLinkProgram` 各在 3 个类中出现（`GlShader`、`lyrics/DeepGlow`、`modern/Fixed`）；`glUseProgram` 在 5 个类中出现。
- 因此“Dango 的 UI 是 GLSL 着色器路线”有直接证据。

### 5.3 未发现项

按精确词边界扫描 2,013 个条目（不区分大小写；`stem`/`skia` 等加词边界，避免 `system` 误报）：

| 关键词 | 命中条目数 | 说明 |
|---|---:|---|
| `automix` | 0 | 无类名/字符串 |
| `demucs` / `htdemucs` | 0 / 0 | 无模型/分轨 |
| `beat_this` | 0 | 无节拍模型 |
| `stem` / `stems` | 0 / 0 | 无分轨 |
| `skija` / `skia` | 0 / 0 | 无 Skija |
| `crossfade` | 0 | 无交叉淡化 |
| `onnx` | 0 | 无 ONNX |
| `spleeter` | 0 | 无 Spleeter |
| `vocal` | 2 | 仅 `assets/dangomusic/lang/zh_cn.tsv` 与 `music/EqPresets.class` |
| `separat*` | 13 | 主要在许可证、`Theme`、Kotlin 影子类；不是分离功能 |
| 中文 `分轨` / `实时分轨` / `人声分离` / `无缝切歌` / `智能混音` | 0 / 0 / 0 / 0 / 0 | 中文词同样未命中；`混音` 仅 1 条，位于 `lyrics/LyricsProvider.class`，不足以当作功能证据 |

- 无嵌套 jar（`*.jar` 条目 0 个）；无 `skija-shared`。
- 存在 `me/sorihiko/dango/music/SoundStretcher.class`（变速）和 `EnvironmentAudio.class`（环境音效），但它们不是 Automix 或分轨。
- 结论：**Dango 1.7.6 测试 jar 未发现 Automix、实时分轨/人声分离、Skija。** 这是“未发现”，不是对作者意图的推断；功能缺失也不等于代码同一性结论。

### 5.4 其他口径提醒

- 元数据只写“NetEase Cloud Music”，但 jar 里存在 `KugouCatalog`、`KugouGateway`、`QqAppChannel`、`QqRenewal` 等类。若网站写“Dango 只有网易云”，与 jar 内容不符；写“1.7.6 元数据只写网易云”是准确的。
- Mu 与 Dango 的 `fabric.mod.json` 都自述 Dynamic Island / listen-together（Mu 为 `listen-together rooms`，Dango 为 `Listen Together`）。这是功能描述重合，不是代码同一性证据。
- 网站称“公开仓库 main 1.8.0 也没有 Automix/分轨/Skija”；本任务只核对 1.7.6 jar，公开仓库部分未在本报告核实。

---

## 6. 体积、条目与代码量对比

### 6.1 总表

| 指标 | MuoniumPlayer 3.0.0 | DangoMusic 1.7.6 | 倍数/备注 |
|---|---:|---:|---:|
| 文件 bytes | 32,411,825 | 4,239,241 | **7.646×** |
| 解压 bytes | 42,656,704 | 9,593,931 | **4.446×** |
| zip entries（含目录） | 3,135 | 2,013 | **1.557×** |
| `.class` 条目 | 2,800 | 1,823 | 1.536× |
| 非 shadow/repackage 类 | 2,674 | 418 | **6.397×** |
| 资源条目（非 class/非目录） | 131 | 51 | 2.569× |
| 嵌套 jar | 8 个，合计 11,092,169 bytes | 0 | — |

### 6.2 解释

- Mu 的 8 个嵌套 jar（按外层条目的 `Length`）：`MuoniumIRC.jar` 4,966,769；`jna-5.17.0.jar` 2,005,249；`jna-platform-5.17.0.jar` 1,399,886；`rhino-relocated-1.7.15.jar` 1,403,472；`core-3.5.3.jar` 612,591；`skija-shared-0.143.17.jar` 389,073；`gson-2.11.0.jar` 298,672；`types-0.2.0.jar` 16,457。合计 11,092,169 bytes（解压口径）；压缩后合计 10,336,465 bytes，约占 32.4 MB 文件的 31.9%。
- Skija shared 只占 389,073 / 32,411,825 = **1.2%**；把 32.4 MB 的体积差主要归因于 Skija 不准确。大头是 IRC、JNA、Rhino 等嵌套依赖。
- Dango 的 1,823 个 `.class` 中，1,405 个位于 `me/sorihiko/dango/shadow/kotlin/**`（Kotlin 标准库影子类），非 shadow 类 418 个。其 4.24 MB 里也包含这批影子类；做“项目代码量”对比时应剔除。
- Mu 的 2,800 个 `.class` 中，126 个位于 `repackage/**`；非 shadow/repackage 类 2,674 个。嵌套 jar 内的类未计入这 2,800 个，因此 Mu 的实际代码量还要更大。
- 严格数量级：文件大小 7.646×、解压 4.446×，都不到 10×；“不是一个量级”是修辞。更稳妥的写法是“文件约 7.6 倍、解压后约 4.4 倍；按项目类约 6.4 倍”。
- 语言：Mu 26.3 相关主源码（`muonium-common\src\main` + `26.3\src\main` + `26.3\fabric\src\main`）共 1,282 个 `.java`、0 个 `.kt`；Dango jar 含 1,405 个 `shadow/kotlin` 类。网站“Dango 是 Kotlin + GLSL”有依据；Mu 的 26.3 主源码是 Java。

---

## 7. 可直接用于网站的有证据嘲讽点（事实与主张分开）

> 以下只陈述功能/技术栈/体积差异；功能重合与“排版参考”不等于代码同一性，抄袭认定需要代码同一性比对与法律判断。

1. **“全功能”是标题，不是配置状态。**
   - 事实：项目源码/文档检索 `全功能` 为 0；测试实例 `automix.json` 的 `performanceMode=false`，`portable_tracks.json` 的 `enabled=false`；捕获前日志自己打印“推理未全开（… 表现模式=关）”。
   - 可用文案：“全功能？设置文件里写着 `performanceMode:false`、`portable_tracks.enabled:false`，日志还自己承认‘推理未全开’。这不是全开，是 Automix 总开关开着而已。”
   - 主张边界：“所有视觉与附加功能全开”是作者方定义；现有快照与日志不支持。

2. **项目自己没叫过“实时分轨”。**
   - 事实：`实时分轨` 在项目 26.3 源码/文档/README 中 0 处；项目叫“随身分轨/随身多音轨/多音轨/边听边分”；默认总开关关闭、仅 Windows x64、模型/运行时需下载、分块异步、未就绪回退原曲。
   - 可用文案：“‘实时分轨’是网站替项目起的名字。项目自己叫‘边听边分’，默认还关着；真要叫实时，先把总开关和 Windows x64 限制写清楚。”
   - 主张边界：“实时”是测试方术语；项目文档没有承诺直播式实时分离。

3. **Skija 对 GLSL 是拿 UI 库对 shader 语言。**
   - 事实：Mu 内嵌 389 KB 的 `skija-shared`（无 native），同时有 8 个 GLSL core shader + 11 个 SkSL；Dango 有 11 个 GLSL + `VulkanBridge`。
   - 可用文案：“拿 Skija（2D UI 库）对 GLSL（着色语言），像拿画布对颜料。Mu 自己也有 8 个 GLSL shader；Dango 也有 VulkanBridge。要比就比 GUI 渲染层，别把两层的词混成一套。”
   - 主张边界：Skija 是 Mu GUI 的主渲染层，这一点有证据；把它说成 Mu 唯一渲染技术不准确。

4. **32.4 MB 里 Skija 只占 1.2%，体积差主要不是 Skija。**
   - 事实：Mu 文件 32,411,825 bytes、8 个嵌套 jar 合计 11,092,169 bytes（解压口径）、Skija shared 389,073 bytes；Dango 4,239,241 bytes、0 嵌套 jar、1,405 个 Kotlin 影子类。
   - 可用文案：“32.4 MB 对 4.24 MB，确实是 7.65 倍；但 Skija 只占 0.39 MB（1.2%），大头是 IRC/JNA/Rhino 等 8 个嵌套 jar。按条目只有 1.56 倍，按项目类 2674 对 418；要比就比同口径。”
   - 主张边界：“体积更大”有证据；“体积差全是 Skija/全功能造成”不准确。

5. **Dango 测试 jar 里连 Automix/Skija 的字样都没有。**
   - 事实：`automix`、`demucs`、`stem`、`stems`、`skija`、`skia`、`crossfade`、`beat_this`、`onnx`、`spleeter` 均 0 个条目；11 个 GLSL `#version 150`；0 个嵌套 jar。
   - 可用文案：“Dango 1.7.6 的 2,013 个条目里，automix/skija/demucs/stem 全是 0；这不是‘差不多’，是功能集不同。它有 11 个 GLSL shader，走的是另一条 UI 路线。”
   - 主张边界：“未发现”只针对该 jar 的静态扫描；不推断作者意图，也不据此认定抄袭。

6. **“ONNX 分轨”在 Windows 桌面测试里是写错运行时。**
   - 事实：`FoliaStemSeparator.java:33-34` 明确“安卓走进程内 ONNX Runtime，桌面走 Python 子进程”；`FoliaModelManager.java:36-41` 明确 ONNX Runtime 是“安卓专用（桌面保持 Python 路线）”。
   - 可用文案：“Windows 测试机上跑的是 Python 子进程 + HTDemucs，网站写成 ONNX 分轨；Android 才是 ONNX。连运行时都写错，技术细节先对齐。”
   - 主张边界：桌面 Windows x64 路径为 Python；Android 路径为 ONNX；其他平台/未来版本未核实。

7. **“8 个音源”是 jar 元数据口径，README 当前写 10 个。**
   - 事实：Mu `fabric.mod.json` 的 description 写“8 sources”；`README.md:122` 写“10 个聚合音源，一个播放器”，表格列了 10 家 + LX 脚本。
   - 可用文案：“连音源数都没对齐：jar 元数据写 8，README 当前写 10。网站引用 8 时最好注明‘按 3.0.0 jar 元数据’，否则会被 README 打脸。”
   - 主张边界：这是项目内部口径差异，不是功能有无的结论。

---

## 8. 未核实项与限制

- **未执行 jar**：全部为 zip 条目、类名字符串、shader 文本、源码/文档的静态核对；Dango 未反编译，Mu 未运行。功能“未发现”基于精确词边界扫描，不是语义级穷尽证明。
- **未核实公开仓库**：Dango 公开 main 1.8.0、Mu 公开仓库历史、Git 提交时间线均未在本报告核对；本报告只对两个测试 jar 与 `E:\MUSIC` 26.3 源码负责。
- **测试时开关**：配置与日志是同一实例、捕获窗口前后的快照；如果测试者用未落盘的临时状态或事后恢复文件，需要补充截图/逐项记录。现有证据指向“未全开”。
- **“全功能”不是项目预设**：项目没有该模式的入口/配置；网站定义属于测试方口径。
- **“实时”术语**：项目没有使用“实时分轨”；“边听边分”是分块异步推理。是否有其他版本/其他平台提供直播式实时分离，本报告未核实。
- **Dango 元数据与 jar 内容差异**：元数据只写网易云，但 jar 含酷狗/QQ 相关类；本报告只指出差异，未验证这些类的实际可用性。
- **网站文件**：未修改 `index.html`、`app.js`、`styles.css`、`data/*`、`scripts/*`。

---

## 9. 关键证据索引

- `E:\MUSIC\README.md:9,98,122,340-368,399-414,568`
- `E:\MUSIC\README.preview.md:153-170,187-191`
- `E:\MUSIC\docs\更新说明-2.8.1.md:13-16,27-29`
- `E:\MUSIC\docs\更新公告-2.8.1.md:13,38-39`
- `E:\MUSIC\docs\实现约定-AUTOMIX音频线程.md:127,134-136,141-146,151-161,176-178`
- `E:\MUSIC\docs\实现约定-音效工作台与图形EQ.md:3-8`
- `E:\MUSIC\muonium-common\src\main\java\com\muoniumplayer\automix\config\AutomixSettings.java:13-16,21-49,130-146,215-230,365-379`
- `E:\MUSIC\muonium-common\src\main\java\com\muoniumplayer\automix\analysis\FoliaTrackProfiler.java:88-109,289-297`
- `E:\MUSIC\muonium-common\src\main\java\com\muoniumplayer\automix\model\FoliaModelManager.java:29-41,258-275,387-389`
- `E:\MUSIC\muonium-common\src\main\java\com\muoniumplayer\automix\inference\FoliaStemSeparator.java:33-34`
- `E:\MUSIC\muonium-common\src\main\java\com\muoniumplayer\core\ncm\music\acoustics\PortableTracks.java:21,70-85,117,192-207,229-255,329-350,430-462`
- `E:\MUSIC\muonium-common\src\main\java\com\muoniumplayer\core\ncm\music\acoustics\PortableTrackSettings.java:17,46-50`
- `E:\MUSIC\muonium-common\src\main\java\com\muoniumplayer\core\screens\ncm\effects\EffectsWorkbench.java:1508-1510,1552,1583-1609`
- `E:\MUSIC\muonium-common\src\main\java\com\muoniumplayer\core\screens\hud\PlaybackHudSection.java:31-58,94-108`
- `E:\MUSIC\26.3\fabric\build.gradle:185-192`
- `E:\MUSIC\26.3\build.gradle:69-83`
- jar 条目：`fabric.mod.json`、`META-INF/jars/skija-shared-0.143.17.jar`、`com/muoniumplayer/core/ncm/music/acoustics/PortableTracks.class`、`com/muoniumplayer/automix/inference/StemSession.class`、`assets/dangomusic/shaders/ui/glass.frag`、`me/sorihiko/dango/shader/GlShader.class`
- 测试实例：`D:\MC\.minecraft\versions\26.3-Fabric\config\muonium\automix.json`、`portable_tracks.json`、`hud.json`；`logs\2026-12-24-3.log.gz`、`logs\latest.log:264-269`
