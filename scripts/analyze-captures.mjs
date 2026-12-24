#!/usr/bin/env node
/**
 * 从工作区里的 CapFrameX JSON 重新生成网站数据。
 * 用法: node scripts/analyze-captures.mjs
 * 不依赖第三方包；不会修改原始捕获文件。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODLIST_DIR = process.env.MODLIST_DIR || 'D:\\MC\\.minecraft\\versions\\26.3-Fabric\\mods';
const BIN_SECONDS = 0.25;
const BIN_COUNT = 120;

const FALLBACK_MODLIST = [
  { name: '[钠] sodium-fabric-0.9.4+mc26.3.jar', active: true, bytes: 1918734 },
  { name: 'DangoMusic-1.7.6+26.3-fabric.jar.disabled', active: false, bytes: 4239241 },
  { name: 'fabric-api-0.166.2+26.3.jar', active: true, bytes: 1797523 },
  { name: 'fabric-language-kotlin-1.14.2+kotlin.2.4.21.jar', active: true, bytes: 8142878 },
  { name: 'Gnetum-4.7.0+26.3-fabric.jar', active: true, bytes: 109614 },
  { name: 'iris-fabric-1.12.3+mc26.3.jar', active: true, bytes: 3233440 },
  { name: 'modmenu-21.0.1.jar', active: true, bytes: 862761 },
  { name: 'MuoniumPlayer-26.3-fabric-3.0.0.jar', active: true, bytes: 32411825 },
  { name: 'placeholder-api-3.2.0+26.3.jar', active: true, bytes: 254959 },
];

const MOD_INFO = {
  mu: {
    id: 'mu',
    short: 'MuoniumPlayer',
    display: 'MuoniumPlayer',
    version: '3.0.0',
    authors: ['心事抱抱', '云杉', 'N0ne', 'eyz2021', 'Chryui (Cherry7593)'],
    license: 'Apache-2.0',
    entrypoint: 'com.muoniumplayer.MuoniumPlayerMod',
    description: 'Minecraft 音乐客户端（3.0.0 jar 元数据）：8 个音源、逐字歌词、Dynamic Island、Automix 无缝切歌、一起听房间。仅客户端。',
    descriptionEn: 'Minecraft music client mod: 8 sources (NetEase/QQ/KuGou/Bilibili/Qishui/YouTube Music/Spotify/GD), word-by-word lyrics, Dynamic Island, Automix crossfade, listen-together rooms. Client-only.',
    features: ['聚合音源', '逐字歌词', 'Dynamic Island', 'Automix 无缝切歌', '随身分轨 / 多音轨', '一起听房间', 'Skija / Skia GUI'],
    icon: 'assets/muonium-icon.png',
    jar: 'MuoniumPlayer-26.3-fabric-3.0.0.jar',
    jarBytes: 32411825,
    zipEntries: 3135,
    projectClasses: 2674,
    projectClassesNote: '非 shadow / repackage 类（团队审计口径）',
    uncompressedBytes: 42656704,
    uncompressedLabel: '42.66 MB',
    enabledInSnapshot: true,
    homepage: 'https://melodifymc.cc.cd/',
    sources: 'https://github.com/zihe114514/MuoniumPlayer-multiversion',
    projectPath: 'E:\\MUSIC',
    uiRenderer: 'Skija / Skia（独立 GUI 渲染层）',
    embeddedSkija: 'skija-shared-0.143.17.jar',
    embeddedSkijaBytes: 389073,
    renderStackNote: 'Skija 是 Java 绑定的 Skia 2D 库；Mu 的 GUI 走独立 Skia 渲染层，同时有 8 个 GLSL core shader + 11 个 SkSL。不是“只靠 Skija”。',
    automix: true,
    stemSeparation: true,
    fullDefinition: '作者定义：所有视觉 + 附加功能全开，包含 Automix 与实时分轨（项目内称“随身分轨 / 多音轨”）',
    captureActual: '捕获配置核对：automix.json 总开关开、engine=FOLIA、performanceMode=false、advancedMode=false；portable_tracks.json enabled=false；hud.json spectrumEnabled=false、worldLyricsSonnet=false、worldLyricsCadenza=false、worldLyricsTextFlash=false。日志显示“推理未全开（…表现模式=关）”。因此备注里的“全功能”是作者定义/测试标签，不等于本批捕获已达到最大负载。',
    featureEvidence: [
      'README.md 第 360–368 行：Automix 无缝切歌；2.6.0 接入智能动态均衡。',
      'README.preview.md 第 168 行：随身分轨，人声 / 鼓 / 贝斯 / 伴奏，六轨模式可拆吉他和钢琴。',
      'docs/更新公告-2.8.1.md 第 13 行：音效工作台「多音轨」给正在听的歌分轨（仅 Windows x64 桌面）。',
      'README.md 第 568 行：Skija / Skia 作为界面渲染后端；fabric.mod.json 内嵌 skija-shared-0.143.17.jar。',
    ],
  },
  dango: {
    id: 'dango',
    short: 'Dango',
    display: 'Dango Music',
    version: '1.7.6',
    authors: ['Sorihiko'],
    license: 'GPL-3.0',
    entrypoint: 'me.sorihiko.dango.fabric.DangoMusicFabric',
    description: '测试 jar（1.7.6）的元数据描述：Minecraft 里的网易云音乐播放器；液态玻璃播放器、3D 歌词、歌曲卡片、Dynamic Island、Listen Together。',
    descriptionEn: 'A NetEase Cloud Music player inside Minecraft: liquid-glass player, 3D lyrics, song card, Dynamic Island and Listen Together.',
    features: ['网易云音乐（1.7.6 元数据）', '液态玻璃播放器', '3D 歌词', '歌曲卡片', 'Dynamic Island', 'Listen Together'],
    icon: 'assets/dango-icon.png',
    jar: 'DangoMusic-1.7.6+26.3-fabric.jar.disabled',
    jarBytes: 4239241,
    zipEntries: 2013,
    projectClasses: 418,
    projectClassesNote: '非 shadow 类（团队审计口径）',
    uncompressedBytes: 9593931,
    uncompressedLabel: '9.59 MB',
    enabledInSnapshot: false,
    homepage: 'https://github.com/Sorihiko/DangoMusic',
    sources: 'https://github.com/Sorihiko/DangoMusic',
    repoVersion: '1.8.0（main，commit a104312，2026-12-06）',
    repoReadmeFeatures: ['网易云 / QQ / 酷狗三音源', '逐字歌词、3D 世界歌词、驾驶舱歌词', 'Song card / 灵动岛', '一起听歌（局域网 / Firebase）', '歌单 / 封面墙 / 歌手页 / 专辑页'],
    repoAbsent: ['Automix', '实时分轨 / 人声分离', 'Skija'],
    stack: 'Kotlin + GLSL 着色器（测试 jar 内 11 个 .frag/.vert，#version 150；GlShader / ShaderManager；另有 VulkanBridge；公开仓库 legacy + modern 共 22 个）',
    shaderFilesInJar: 11,
    shaderFilesInRepo: 22,
    automix: false,
    stemSeparation: false,
    fullDefinition: 'Dango 自己的全部功能全开；其测试 jar 与公开 main 均未发现 Automix、实时分轨或 Skija',
    featureEvidence: [
      'fabric.mod.json（1.7.6）：id=dangomusic，version=1.7.6，author=Sorihiko，license=GPL-3.0。',
      '测试 jar 内 assets/dangomusic/shaders/ 共 11 个 .frag/.vert；含 GlShader、ShaderManager 等类。',
      '公开仓库 main（1.8.0，commit a104312）：README 功能清单未出现 Automix、分轨或 Skija。',
      '公开仓库源码检索 automix / skija / demucs / spleeter / 分轨 / 人声分离 / stem separation：0 处匹配。',
      '公开仓库 legacy + modern 两个版本树各 11 个 .frag/.vert 着色器。',
    ],
  },
  vanilla: {
    id: 'vanilla',
    short: '香草原版',
    display: 'Minecraft 原版',
    version: '26.3',
    authors: ['Mojang Studios'],
    license: '—',
    entrypoint: '—',
    description: '不加载音乐 Mod 的原版参考。GL 捕获备注为“复杂地形”，Vulkan 捕获未标注 HUD / 全功能。',
    features: ['原版参考'],
    icon: null,
    jar: null,
    enabledInSnapshot: null,
  },
};

const SCENARIOS = [
  {
    id: 'gl-hud',
    api: 'gl',
    mode: 'hud',
    label: 'GL · 仅 HUD',
    short: 'GL HUD',
    title: 'OpenGL / 仅 HUD',
    blurb: '只开 HUD 的轻量战场，Dango 三项全丢。',
    vanillaNote: '原版 GL 捕获备注为“复杂地形”，不是严格同条件，只作参考。',
  },
  {
    id: 'gl-full',
    api: 'gl',
    mode: 'full',
    label: 'GL · 全功能',
    short: 'GL 全功能',
    title: 'OpenGL / 全功能',
    blurb: '全功能对局，平均帧 334.8 对 299.3，Dango 边角数据救不了主局。',
    vanillaNote: '原版 GL 捕获备注为“复杂地形”，不是严格同条件，只作参考。',
  },
  {
    id: 'vk-hud',
    api: 'vk',
    mode: 'hud',
    label: 'Vulkan · 仅 HUD',
    short: 'Vulkan HUD',
    title: 'Vulkan / 仅 HUD',
    blurb: '主战场。Mu 511.9 对 Dango 127.6；4.01 倍，三项全收，Dango 的 Vulkan 像没插电。',
    vanillaNote: '原版 Vulkan 捕获未标注 HUD / 全功能，只作参考。',
  },
  {
    id: 'vk-full',
    api: 'vk',
    mode: 'full',
    label: 'Vulkan · 全功能',
    short: 'Vulkan 全功能',
    title: 'Vulkan / 全功能（稳定后）',
    blurb: '全功能对局，标准样本取稳定后。504.4 对 124.0，4.07 倍，Dango 连尾灯都没摸到。',
    vanillaNote: '原版 Vulkan 捕获未标注 HUD / 全功能，只作参考。',
  },
];

const DISPLAY_LABELS = {
  'mu-gl-hud': 'MuoniumPlayer · GL 仅 HUD',
  'mu-gl-full': 'MuoniumPlayer · GL 全功能',
  'dango-gl-hud': 'Dango · GL 仅 HUD',
  'dango-gl-full': 'Dango · GL 全功能',
  'mu-vk-hud': 'MuoniumPlayer · Vulkan 仅 HUD',
  'mu-vk-full': 'MuoniumPlayer · Vulkan 全功能（稳定后标准）',
  'mu-vk-full-warmup': 'MuoniumPlayer · Vulkan 全功能（首轮过程样本）',
  'dango-vk-hud': 'Dango · Vulkan 仅 HUD',
  'dango-vk-full': 'Dango · Vulkan 全功能',
  'vanilla-gl': '香草原版 · GL（复杂地形）',
  'vanilla-vk': '香草原版 · Vulkan',
};

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

function quantileSorted(sorted, p) {
  if (!sorted.length) return null;
  const position = (sorted.length - 1) * p;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function lowFps(frameTimes, fraction) {
  const descending = [...frameTimes].sort((a, b) => b - a);
  const count = Math.max(1, Math.ceil(frameTimes.length * fraction));
  return 1000 / mean(descending.slice(0, count));
}

function classify(comment) {
  const compact = comment.toLowerCase().replace(/\s+/g, '').replaceAll('vukan', 'vulkan');
  const mod = compact.startsWith('香草') ? 'vanilla' : compact.startsWith('dango') ? 'dango' : 'mu';
  const api = compact.includes('vulkan') ? 'vk' : 'gl';
  const isStable = compact.includes('稳定后');
  const isFull = compact.includes('全功能');
  let mode = 'ref';
  if (isStable || isFull || compact.includes('automix')) mode = 'full';
  else if (compact.includes('仅hud') || compact.includes('hud')) mode = 'hud';
  else if (compact.includes('复杂地形')) mode = 'complex';
  const isMuVkFull = mod === 'mu' && api === 'vk' && mode === 'full';
  const isExtra = isMuVkFull && !isStable;
  const id = isMuVkFull
    ? (isStable ? 'mu-vk-full' : 'mu-vk-full-warmup')
    : mod === 'vanilla'
      ? `vanilla-${api}`
      : `${mod}-${api}-${mode}`;
  return { mod, api, mode, isExtra, id };
}

function round(value, digits = 1) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function sensorStat(sensorData, key) {
  const values = sensorData?.[key]?.Values;
  if (!Array.isArray(values) || !values.length) return { mean: null, max: null };
  const numeric = values.filter((value) => Number.isFinite(value));
  if (!numeric.length) return { mean: null, max: null };
  return { mean: mean(numeric), max: Math.max(...numeric) };
}

function readModlist() {
  try {
    const entries = fs.readdirSync(MODLIST_DIR, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(jar|disabled)$/i.test(entry.name))
      .map((entry) => {
        const stat = fs.statSync(path.join(MODLIST_DIR, entry.name));
        return { name: entry.name, active: /\.jar$/i.test(entry.name), bytes: stat.size };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    return { available: true, entries };
  } catch {
    return { available: false, entries: FALLBACK_MODLIST };
  }
}

function localTime(iso) {
  const date = new Date(iso);
  const formatter = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

function analyzeRun(file) {
  const raw = fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/^\uFEFF/, '');
  const json = JSON.parse(raw);
  const info = json.Info;
  const run = json.Runs[0];
  const capture = run.CaptureData;
  const frameTimes = capture.MsBetweenPresents;
  const times = capture.TimeInSeconds;
  if (!Array.isArray(frameTimes) || !frameTimes.length) throw new Error(`${file}: MsBetweenPresents 为空`);
  const sorted = [...frameTimes].sort((a, b) => a - b);
  const frames = frameTimes.length;
  const averageMs = mean(frameTimes);
  const totalFrameSeconds = frameTimes.reduce((sum, value) => sum + value, 0) / 1000;
  const captureSpanSec = times[times.length - 1] - times[0];
  const droppedFrames = (capture.Dropped || []).filter(Boolean).length;
  const over = (threshold) => frameTimes.filter((value) => value > threshold).length;
  const over16Count = over(16.667);
  const over33Count = over(33.333);
  const over50Count = over(50);
  const over100Count = over(100);
  const cls = classify(info.Comment);

  // 0.25s 窗口，给前端画“帧时间心电图”用；窗口内同时保留平均值与 P95。
  const buckets = Array.from({ length: BIN_COUNT }, () => []);
  for (let index = 0; index < frames; index += 1) {
    const bin = Math.min(BIN_COUNT - 1, Math.max(0, Math.floor(times[index] / BIN_SECONDS)));
    buckets[bin].push(frameTimes[index]);
  }
  const series = { t: [], avgMs: [], p95Ms: [], frames: [] };
  buckets.forEach((bucket, index) => {
    series.t.push(round(index * BIN_SECONDS + BIN_SECONDS / 2, 3));
    series.frames.push(bucket.length);
    if (bucket.length) {
      const sortedBucket = [...bucket].sort((a, b) => a - b);
      series.avgMs.push(round(mean(bucket), 3));
      series.p95Ms.push(round(quantileSorted(sortedBucket, 0.95), 3));
    } else {
      series.avgMs.push(null);
      series.p95Ms.push(null);
    }
  });

  const sensorData = run.SensorData2 || {};
  const sensors = {
    cpuLoad: sensorStat(sensorData, '/intelcpu/0/load/0'),
    cpuTemp: sensorStat(sensorData, '/intelcpu/0/temperature/8'),
    cpuPower: sensorStat(sensorData, '/intelcpu/0/power/0'),
    gpuLoad: sensorStat(sensorData, '/gpu-nvidia/0/load/0'),
    gpuTemp: sensorStat(sensorData, '/gpu-nvidia/0/temperature/0'),
    gpuPower: sensorStat(sensorData, '/gpu-nvidia/0/power/0'),
    gpuClock: sensorStat(sensorData, '/gpu-nvidia/0/clock/0'),
    cpuClock: sensorStat(sensorData, '/intelcpu/0/clock/7'),
    ramGame: sensorStat(sensorData, '/ram/data/4'),
  };
  const compactSensors = {};
  for (const [name, stat] of Object.entries(sensors)) {
    compactSensors[`${name}Mean`] = stat.mean === null ? null : round(stat.mean, 2);
    compactSensors[`${name}Max`] = stat.max === null ? null : round(stat.max, 2);
  }

  return {
    id: cls.id,
    file,
    sha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, file))).digest('hex'),
    bytes: fs.statSync(path.join(ROOT, file)).size,
    comment: info.Comment,
    label: DISPLAY_LABELS[cls.id] || info.Comment,
    mod: cls.mod,
    api: cls.api,
    mode: cls.mode,
    isExtra: cls.isExtra,
    createdAt: info.CreationDate,
    localTime: localTime(info.CreationDate),
    frames,
    durationSec: round(captureSpanSec, 3),
    frameSeconds: round(totalFrameSeconds, 3),
    avgFps: round(1000 / averageMs, 2),
    avgMs: round(averageMs, 4),
    minMs: round(sorted[0], 4),
    medianMs: round(quantileSorted(sorted, 0.5), 4),
    p95Ms: round(quantileSorted(sorted, 0.95), 3),
    p99Ms: round(quantileSorted(sorted, 0.99), 3),
    p999Ms: round(quantileSorted(sorted, 0.999), 3),
    maxMs: round(sorted[sorted.length - 1], 3),
    low1Fps: round(lowFps(frameTimes, 0.01), 2),
    low01Fps: round(lowFps(frameTimes, 0.001), 2),
    over16Count,
    over33Count,
    over50Count,
    over100Count,
    over16Pct: round((over16Count / frames) * 100, 3),
    over33Pct: round((over33Count / frames) * 100, 3),
    over50Pct: round((over50Count / frames) * 100, 3),
    over100Pct: round((over100Count / frames) * 100, 3),
    droppedFrames,
    gpuActiveMsMean: round(mean(capture.GpuActive || [0]), 3),
    cpuActiveMsMean: round(mean(capture.CpuActive || [0]), 3),
    sensors: compactSensors,
    series,
  };
}

function compareMetric(muValue, dangoValue, lowerIsBetter = false) {
  const winner = muValue === dangoValue ? 'tie' : (lowerIsBetter ? (muValue < dangoValue ? 'mu' : 'dango') : (muValue > dangoValue ? 'mu' : 'dango'));
  return {
    mu: muValue,
    dango: dangoValue,
    winner,
    deltaPct: dangoValue === 0 ? null : round(((muValue - dangoValue) / dangoValue) * 100, 1),
    ratio: dangoValue === 0 ? null : round(muValue / dangoValue, 2),
    lowerIsBetter,
  };
}

function main() {
  const captureFiles = fs.readdirSync(ROOT)
    .filter((name) => /^CapFrameX-javaw\.exe-.*\.json$/i.test(name))
    .sort();
  if (!captureFiles.length) throw new Error('工作区里没有找到 CapFrameX 捕获 JSON。');

  const runs = captureFiles.map(analyzeRun);
  const byId = Object.fromEntries(runs.map((run) => [run.id, run]));
  const standardRuns = runs.filter((run) => !run.isExtra);
  const extraRuns = runs.filter((run) => run.isExtra);

  const scenarios = SCENARIOS.map((scenario) => {
    const mu = byId[`mu-${scenario.api}-${scenario.mode}`];
    const dango = byId[`dango-${scenario.api}-${scenario.mode}`];
    const vanilla = byId[`vanilla-${scenario.api}`];
    if (!mu || !dango) throw new Error(`场景 ${scenario.id} 缺少 Mu 或 Dango 的捕获。`);
    const comparison = {
      avgFps: compareMetric(mu.avgFps, dango.avgFps),
      low1Fps: compareMetric(mu.low1Fps, dango.low1Fps),
      low01Fps: compareMetric(mu.low01Fps, dango.low01Fps),
      p99Ms: compareMetric(mu.p99Ms, dango.p99Ms, true),
      maxMs: compareMetric(mu.maxMs, dango.maxMs, true),
      over33Count: compareMetric(mu.over33Count, dango.over33Count, true),
    };
    return {
      ...scenario,
      muId: mu.id,
      dangoId: dango.id,
      vanillaId: vanilla?.id || null,
      comparison,
      muToVanillaAvgPct: vanilla ? round((mu.avgFps / vanilla.avgFps - 1) * 100, 1) : null,
    };
  });

  const coreMetrics = ['avgFps', 'low1Fps', 'low01Fps'];
  const scoreboard = {
    perMetric: Object.fromEntries(coreMetrics.map((metric) => [metric, {
      mu: scenarios.filter((scenario) => scenario.comparison[metric].winner === 'mu').length,
      dango: scenarios.filter((scenario) => scenario.comparison[metric].winner === 'dango').length,
    }])),
    total: {
      mu: scenarios.reduce((sum, scenario) => sum + coreMetrics.filter((metric) => scenario.comparison[metric].winner === 'mu').length, 0),
      dango: scenarios.reduce((sum, scenario) => sum + coreMetrics.filter((metric) => scenario.comparison[metric].winner === 'dango').length, 0),
    },
  };

  const modlist = readModlist();
  const firstInfo = JSON.parse(fs.readFileSync(path.join(ROOT, captureFiles[0]), 'utf8').replace(/^\uFEFF/, '')).Info;
  const sortedByTime = [...runs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const totalFrames = runs.reduce((sum, run) => sum + run.frames, 0);
  const totalFrameSeconds = runs.reduce((sum, run) => sum + run.frameSeconds, 0);

  const data = {
    meta: {
      title: '帧差 · MuoniumPlayer vs Dango',
      subtitle: 'Minecraft 26.3 · Fabric · 同一台 i7-10750H + GTX 1650 的性能实测',
      generatedAt: new Date().toISOString(),
      captureTool: `CapFrameX ${firstInfo.AppVersion || '1.9.2.4'}`,
      game: firstInfo.GameName,
      processName: firstInfo.ProcessName,
      minecraftVersion: '26.3',
      loader: 'Fabric',
      capturedOn: sortedByTime[0].localTime.slice(0, 10),
      captureWindow: `${sortedByTime[0].localTime.slice(11)} – ${sortedByTime[sortedByTime.length - 1].localTime.slice(11)}（Asia/Shanghai）`,
      hardware: {
        cpu: firstInfo.Processor,
        gpu: firstInfo.GPU,
        ram: firstInfo.SystemRam,
        os: firstInfo.OS,
        motherboard: firstInfo.Motherboard,
        hags: firstInfo.HAGS,
        gameMode: firstInfo.WinGameMode,
        resizableBar: firstInfo.ResizableBar,
        presentationMode: firstInfo.PresentationMode,
        resolution: firstInfo.ResolutionInfo || null,
        gpuDriver: firstInfo.GPUDriverVersion || 'Unknown',
      },
      modlistPath: MODLIST_DIR,
      modlistAvailableAtBuild: modlist.available,
      modlist: modlist.entries,
      modInfo: MOD_INFO,
      muoniumProjectPath: 'E:\\MUSIC',
      repoAudit: {
        dango: {
          url: 'https://github.com/Sorihiko/DangoMusic',
          mainVersion: '1.8.0',
          commit: 'a104312',
          commitDate: '2026-12-06',
          language: 'Kotlin',
          license: 'GPL-3.0',
          createdAt: '2026-10-14',
          readmeClaims: ['网易云 / QQ / 酷狗三音源', '3D 世界歌词 / 驾驶舱歌词', 'Song card / 灵动岛', '一起听歌'],
          absentKeywords: ['automix', 'skija', 'demucs', 'spleeter', '分轨', '人声分离', 'stem separation'],
          shaderFilesInRepo: 22,
          note: '测试使用的是 1.7.6；GitHub main 已是 1.8.0。两者均未发现 Automix / 实时分轨 / Skija；1.8.0 README 已写三音源，1.7.6 jar 元数据只写网易云。',
        },
        muonium: {
          projectPath: 'E:\\MUSIC',
          version: '3.0.0',
          uiRenderer: 'Skija / Skia',
          embeddedSkija: 'skija-shared-0.143.17.jar',
          automixEntriesInJar: 100,
          stemRelatedEntriesInJar: 38,
          skijaRelatedEntriesInJar: 68,
          note: '功能核对来自 E:\\MUSIC 的 README、README.preview.md、docs 与 26.3 构建 jar；这里只摆功能与提交记录。',
        },
      },
      captureConfigAudit: {
        configPath: 'D:\\MC\\.minecraft\\versions\\26.3-Fabric\\config\\muonium',
        automix: { enabled: true, engine: 'FOLIA', performanceMode: false, advancedMode: false },
        portableTracks: { enabled: false, automatic: true, prefetch: true, six: true },
        hud: {
          spectrumEnabled: false,
          worldLyricsEnabled: true,
          worldLyricsHuiguang: true,
          worldLyricsTransEffects: true,
          worldLyricsSonnet: false,
          worldLyricsCadenza: false,
          worldLyricsTextFlash: false,
        },
        logEvidence: '[Automix/Folia] 推理未全开（desktop，Beat This!=否，HTDemucs…，表现模式=关），缺的那部分退回信号处理',
        note: '本次标记“全功能”的捕获没有把 Automix 表现模式、随身分轨总开关与部分视觉开关全开。因此“全功能”在这里是作者定义 / 测试备注，不是“最大负载已验证”。这一点对 Mu 是保守约束：不能吹“全开还赢”，但也不影响 Dango 没有 Automix / 随身分轨 / Skija 的模块事实。',
      },
      publicRecord: {
        title: '公开 git 历史里的“参考”、删除与功能跟进',
        summary: '以下事件来自 DangoMusic 公开仓库（main / tags）与 MuoniumPlayer 本地仓库/公开提交；时间为 Asia/Shanghai。只摆公开记录。',
        timeline: [
          {
            date: '2026-10-14 14:18',
            side: 'dango',
            title: 'Dango 首个提交：明确写“参考 MuoniumPlayer”',
            body: 'commit 8a194dc 的 MusicScreen.kt 第 45 行写“内置网易云播放器界面（液态玻璃风格，排版参考 MuoniumPlayer）”；第 444 行写“// 几乎铺满屏幕，和 MuoniumPlayer 一样”。',
            links: [
              { label: '8a194dc · MusicScreen.kt L45', url: 'https://github.com/Sorihiko/DangoMusic/blob/8a194dc512cf1232bfebd836b5e2d30a63f2ba21/src/main/kotlin/me/sorihiko/dango/music/MusicScreen.kt#L45' },
              { label: 'L444', url: 'https://github.com/Sorihiko/DangoMusic/blob/8a194dc512cf1232bfebd836b5e2d30a63f2ba21/src/main/kotlin/me/sorihiko/dango/music/MusicScreen.kt#L444' },
            ],
          },
          {
            date: '2026-10-31 22:04:59',
            side: 'mu',
            title: 'MuoniumPlayer 2.3.0 发布：场景声学',
            body: 'commit 3fe0ea0 发布 MuoniumPlayer 2.3.0，新功能包含场景声学（水下音效、空间回声，混响实测空间大小、材质与墙面方位），以及 3D 歌词翻译行动效、Spotify 设备控制、Apple 纯 Java 引擎。',
            links: [{ label: '3fe0ea0 · MuoniumPlayer 2.3.0', url: 'https://github.com/zihe114514/MuoniumPlayer-multiversion/commit/3fe0ea0' }],
          },
          {
            date: '2026-10-31 22:51:13',
            side: 'dango',
            title: '46 分钟后：Dango 提交“ray-traced room reverb”',
            body: 'commit 9d2f2d9 标题为“ray-traced room reverb”，新增 RoomAcoustics.kt、改动 EnvironmentAudio.kt；距离 MuoniumPlayer 2.3.0 的提交 46 分 14 秒。',
            links: [{ label: '9d2f2d9 · ray-traced room reverb', url: 'https://github.com/Sorihiko/DangoMusic/commit/9d2f2d976a4a5055abe259ef7add62d75b7b250a' }],
          },
          {
            date: '2026-11-01 17:35:08',
            side: 'dango',
            title: 'Dango v1.7.2：按真实空间算回声',
            body: 'v1.7.2 更新日志：“环境音效改成按真实空间算回声：测出周围空间的大小、封闭程度和墙的材质，石头房、大洞穴、羊毛房、空地听起来都不一样。” 同版还新增自定义歌词字体、歌词配色（封面主色 / 封面渐变 / 流动彩虹）等。',
            links: [{ label: 'v1.7.2 release', url: 'https://github.com/Sorihiko/DangoMusic/releases/tag/v1.7.2' }],
          },
          {
            date: '2026-11-04 23:17:53',
            side: 'dango',
            title: '1.7.3：删掉“和 MuoniumPlayer 一样”那行',
            body: 'commit 1e82730 的提交信息只有“1.7.3”；diff 删除了 MusicScreen.kt 中的“// 几乎铺满屏幕，和 MuoniumPlayer 一样”，改成默认窗口函数，提交信息没有解释。',
            links: [{ label: '1e82730 · 1.7.3 diff', url: 'https://github.com/Sorihiko/DangoMusic/commit/1e82730e6cbf19301e33cc6901f210bcffe9ea2c' }],
          },
          {
            date: '2026-11-12 19:47:56',
            side: 'dango',
            title: 'README 曾补上“界面参考 MuoniumPlayer”',
            body: 'commit 7d1609d 在 README 增加：“界面参考：播放器排版参考 MuoniumPlayer；歌手页布局参考 SoundCloud-Desktop。”',
            links: [{ label: '7d1609d · README add', url: 'https://github.com/Sorihiko/DangoMusic/commit/7d1609d6b259a6b439542058b3f8f0c5969b6e2b' }],
          },
          {
            date: '2026-12-05 18:47:12',
            side: 'dango',
            title: '类注释里的“排版参考 MuoniumPlayer”被删',
            body: 'commit 9ad901e（redesign the player）把 MusicScreen.kt 类注释中的“排版参考 MuoniumPlayer”删掉。',
            links: [{ label: '9ad901e · redesign', url: 'https://github.com/Sorihiko/DangoMusic/commit/9ad901ed80a6826d55d095c9aa8d15121b66fd4b' }],
          },
          {
            date: '2026-12-05 20:21:41',
            side: 'dango',
            title: 'README 里的“界面参考 MuoniumPlayer”也被删',
            body: 'commit a28f6d4（bump 1.8.0）删除了 README 的“界面参考：播放器排版参考 MuoniumPlayer；歌手页布局参考 SoundCloud-Desktop”。当前 main 的 README 与源码中已检索不到 MuoniumPlayer 字样。',
            links: [{ label: 'a28f6d4 · 1.8.0', url: 'https://github.com/Sorihiko/DangoMusic/commit/a28f6d45e3c965a30ae801639f862934f664c9f7' }],
          },
        ],
        followup: [
          { feature: '场景声学 / 空间回声', mu: '2.3.0 · 2026-10-31 22:04:59 · 空间大小、材质、墙面方位、回声带方向', dango: '9d2f2d9 · 2026-10-31 22:51:13（46 分钟后）· ray-traced room reverb；v1.7.2 次日发布', gap: '46 分钟' },
          { feature: 'Dynamic Island / 灵动岛', mu: '3.0.0 功能清单：Dynamic Island、音乐胶囊', dango: 'README：Dynamic Island；测试 jar 元数据同样列有 Dynamic Island', gap: '功能重合' },
          { feature: '一起听', mu: '3.0.0：一起听房间、IRC、6 位邀请码', dango: 'README：Listen Together；测试 jar 元数据同样列有 Listen Together', gap: '功能重合' },
          { feature: '歌词系统', mu: '逐字歌词、3D 世界歌词、心象、绘光、翻译行动效', dango: 'README：逐字歌词、3D 歌词、驾驶舱歌词；v1.7.2 加自定义字体、封面配色', gap: '功能重合' },
        ],
      },
      methodology: {
        sourceField: 'Runs[0].CaptureData.MsBetweenPresents',
        window: '每份捕获约 30 秒',
        avgFps: '1000 / 平均帧时间',
        low1: '1000 / 最慢 ceil(n × 1%) 帧的平均帧时间',
        low01: '1000 / 最慢 ceil(n × 0.1%) 帧的平均帧时间',
        p99: '帧时间升序第 99 百分位；越小越好',
        over33: '帧时间 > 33.333ms 的帧数与占比；越小越好',
        bins: '帧时间心电图：0.25 秒一个窗口，窗口内取平均与 P95',
        mainComparison: '4 个标准场景 × Mu/Dango；原版只作参考，不参与胜负统计',
        extraRun: '“Vulkan 全功能”标准样本取备注“automix 分轨推理稳定后”的 504.4，已计入标准场景与平均帧 4 : 0',
      },
      totals: {
        captures: runs.length,
        standardCaptures: standardRuns.length,
        extraCaptures: extraRuns.length,
        frames: totalFrames,
        frameSeconds: round(totalFrameSeconds, 1),
      },
    },
    runs,
    scenarios,
    extraRunIds: extraRuns.map((run) => run.id),
    scoreboard,
  };

  fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'data', 'benchmarks.json'), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'data', 'benchmarks.js'), `/* 自动生成，请勿手改；运行 node scripts/analyze-captures.mjs 重新生成 */\nwindow.BENCHMARK_DATA = ${JSON.stringify(data)};\n`, 'utf8');

  console.log(`已分析 ${runs.length} 份捕获（${standardRuns.length} 份标准 + ${extraRuns.length} 份过程样本），共 ${totalFrames} 帧。`);
  for (const scenario of scenarios) {
    const { avgFps, low1Fps, low01Fps } = scenario.comparison;
    console.log(`${scenario.label}: 平均帧 ${avgFps.mu} vs ${avgFps.dango} (${avgFps.deltaPct >= 0 ? '+' : ''}${avgFps.deltaPct}%) | 1% Low ${low1Fps.mu} vs ${low1Fps.dango} | 0.1% Low ${low01Fps.mu} vs ${low01Fps.dango}`);
  }
  console.log(`核心指标胜负：Mu ${scoreboard.total.mu} : ${scoreboard.total.dango} Dango`);
  console.log(`已写入 data/benchmarks.json 与 data/benchmarks.js`);
}

main();
