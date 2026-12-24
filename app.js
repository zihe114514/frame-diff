/* 帧差 · 精简版：只打性能对照，数据来自 data/benchmarks.js */
(() => {
  'use strict';

  const DATA = window.BENCHMARK_DATA;
  if (!DATA) {
    document.body.insertAdjacentHTML('afterbegin', '<div class="wrap noscript">数据文件 data/benchmarks.js 没有加载成功。</div>');
    return;
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const runById = Object.fromEntries(DATA.runs.map((run) => [run.id, run]));
  const scenarioById = Object.fromEntries(DATA.scenarios.map((scenario) => [scenario.id, scenario]));
  const COLORS = { mu: '#2563eb', dango: '#ff6a3d', vanilla: '#94a3b8' };
  const MOD_NAMES = { mu: 'MuoniumPlayer', dango: 'Dango', vanilla: '原版参考' };
  const METRIC_LABELS = { avgFps: '平均帧', low1Fps: '1% Low', low01Fps: '0.1% Low' };
  const EXTRA_METRICS = { p99Ms: 'P99', maxMs: '最慢帧', over33Count: '>33.3ms' };

  const state = {
    duelScenario: 'vk-hud',
    duelMetric: 'avgFps',
    chartScenario: 'vk-hud',
    chartMetric: 'avgMs',
    chartVisible: { mu: true, dango: true, vanilla: true },
  };

  const fmt = (value, digits = 1) => Number(value).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const fmtInt = (value) => Number(value).toLocaleString('en-US');
  const pct = (value, digits = 1) => `${value >= 0 ? '+' : ''}${fmt(value, digits)}%`;
  const ratio = (value, digits = 2) => `${fmt(value, digits)}×`;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
  const formatMB = (bytes) => `${(bytes / 1e6).toFixed(2)} MB`;
  const winnerOf = (muValue, dangoValue, lowerIsBetter = false) => {
    if (muValue === dangoValue) return 'tie';
    if (lowerIsBetter) return muValue < dangoValue ? 'mu' : 'dango';
    return muValue > dangoValue ? 'mu' : 'dango';
  };
  const advantagePct = (winner, muValue, dangoValue) => {
    if (winner === 'mu') return ((muValue / dangoValue) - 1) * 100;
    if (winner === 'dango') return ((dangoValue / muValue) - 1) * 100;
    return 0;
  };

  function animateBars(root) {
    const bars = $$('[data-width]', root);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        bars.forEach((bar) => {
          bar.style.width = `${bar.dataset.width}%`;
        });
      });
    });
  }

  function modIcon(mod) {
    if (mod === 'mu') return '<span class="player-badge"><img src="assets/muonium-icon.png" alt=""></span>';
    if (mod === 'dango') return '<span class="player-badge"><img src="assets/dango-icon.png" alt=""></span>';
    return '<span class="player-badge vanilla" aria-hidden="true">原</span>';
  }

  /* ---------------- Hero ---------------- */

  function renderHero() {
    const scenario = scenarioById['vk-full'];
    const mu = runById[scenario.muId];
    const dango = runById[scenario.dangoId];
    const vanilla = runById[scenario.vanillaId];
    const comp = scenario.comparison.avgFps;
    const max = Math.max(mu.avgFps, dango.avgFps, vanilla.avgFps);

    $('#hero-ratio').textContent = ratio(comp.ratio);
    $('#hero-l1-mu').textContent = fmt(mu.low1Fps);
    $('#hero-l1-dango').textContent = fmt(dango.low1Fps);
    $('#hero-l1-ratio').textContent = ratio(scenario.comparison.low1Fps.ratio);
    $('#hero-l01-mu').textContent = fmt(mu.low01Fps);
    $('#hero-l01-dango').textContent = fmt(dango.low01Fps);
    $('#hero-l01-ratio').textContent = ratio(scenario.comparison.low01Fps.ratio);
    $('#hero-p99-mu').textContent = fmt(mu.p99Ms, 2);
    $('#hero-p99-dango').textContent = fmt(dango.p99Ms, 2);
    $('#hero-delta').textContent = `Mu 领先 Dango ${pct(comp.deltaPct)}`;
    $('#hero-vanilla-avg').textContent = fmt(vanilla.avgFps);
    $('#hero-frames').textContent = fmtInt(DATA.meta.totals.frames);

    const bars = [
      { key: 'mu', name: 'MuoniumPlayer', sub: '全功能 · 稳定后', value: mu.avgFps },
      { key: 'dango', name: 'Dango', sub: '全功能', value: dango.avgFps },
      { key: 'vanilla', name: '香草原版', sub: '参考', value: vanilla.avgFps },
    ];
    $('#hero-bars').innerHTML = bars.map((bar) => `
      <div class="hbar ${bar.key}">
        <div class="hbar-head">
          <span class="hbar-name"><i class="mod-dot" style="--dot:${COLORS[bar.key]}"></i>${bar.name}<span class="hbar-sub">${bar.sub}</span></span>
          <span class="hbar-value">${fmt(bar.value)} FPS</span>
        </div>
        <div class="hbar-track"><div class="hbar-fill" data-width="${(bar.value / max * 100).toFixed(2)}"></div></div>
      </div>
    `).join('');
    animateBars($('#hero-bars'));
  }

  /* ---------------- Verdict ---------------- */

  const VERDICT_COPY = {
    'gl-hud': '<strong>391.5 对 328.6，Mu 平均帧多 19.1%。</strong>三项全收。Dango 最体面的一集，还是被按着打。',
    'gl-full': '<strong>334.8 对 299.3，Mu 平均帧多 11.8%。</strong>MC 先看平均帧，这局还是 Mu 的；边角数据翻不了身。',
    'vk-hud': '<strong>511.9 对 127.6，4.01 倍。</strong>三项全收，P99 5.15ms 对 11.22ms。Dango 这 Vulkan 跑得像没插电。',
    'vk-full': '<strong>504.4 对 124.0，4.07 倍。</strong>平均帧继续碾压；稳定后样本直接进标准组，Dango 连 Mu 的尾灯都没摸到。',
  };
  const VERDICT_BADGE = {
    'gl-hud': 'Mu 平均帧胜',
    'gl-full': 'Mu 平均帧胜',
    'vk-hud': '4.01× · 三项全收',
    'vk-full': '4.07× · 平均帧碾压',
  };

  function renderVerdict() {
    $('#verdict-grid').innerHTML = DATA.scenarios.map((scenario) => {
      const mu = runById[scenario.muId];
      const dango = runById[scenario.dangoId];
      const comp = scenario.comparison;
      const tone = scenario.id === 'gl-full' || scenario.id === 'vk-full' ? 'mixed' : 'mu';
      return `
        <article class="verdict-card ${tone}">
          <div class="verdict-top">
            <span class="verdict-scene">${scenario.label}</span>
            <span class="verdict-badge">${VERDICT_BADGE[scenario.id]}</span>
          </div>
          <div class="verdict-main">
            <span class="verdict-ratio">${ratio(comp.avgFps.ratio)}</span>
            <div class="verdict-values">
              <p class="label">平均帧</p>
              <p class="nums"><b>${fmt(mu.avgFps)}</b><i>vs</i><em>${fmt(dango.avgFps)}</em><i>FPS</i></p>
            </div>
          </div>
          <p class="verdict-copy">${VERDICT_COPY[scenario.id]}</p>
        </article>
      `;
    }).join('');

    const mu = DATA.meta.modInfo.mu;
    const dango = DATA.meta.modInfo.dango;
    const fileRatio = mu.jarBytes / dango.jarBytes;
    const uncompressedRatio = mu.uncompressedBytes / dango.uncompressedBytes;
    const classRatio = mu.projectClasses / dango.projectClasses;
    $('#size-strip').innerHTML = `
      <div class="roast-strip-head">
        <div>
          <p class="section-kicker">SIZE &amp; STACK</p>
          <strong>体量差 ${ratio(fileRatio)}，Vulkan 帧数差 ${ratio(scenarioById['vk-full'].comparison.avgFps.ratio)}。</strong>
          <span>小身板没跑过快身板，轻量优化的锦旗先别领。</span>
        </div>
        <span class="chip chip-muted">按十进制 MB</span>
      </div>
      <div class="roast-strip-grid">
        <div><span>文件体积</span><b>${formatMB(mu.jarBytes)} <i>vs</i> ${formatMB(dango.jarBytes)}</b><small>${ratio(fileRatio)}</small></div>
        <div><span>解压体积</span><b>${formatMB(mu.uncompressedBytes)} <i>vs</i> ${formatMB(dango.uncompressedBytes)}</b><small>${ratio(uncompressedRatio)}</small></div>
        <div><span>项目类</span><b>${fmtInt(mu.projectClasses)} <i>vs</i> ${fmtInt(dango.projectClasses)}</b><small>约 ${ratio(classRatio, 1)}</small></div>
        <div><span>界面渲染</span><b>Skija GUI <i>vs</i> GLSL</b><small>不是一层的东西</small></div>
      </div>
      <p class="roast-strip-note"><strong>Skija 只占 Mu jar 的 1.2%</strong>（389,073 B / 300 条目），Mu 另有 8 个 GLSL core shader + 11 个 SkSL，不是“Skija 全家桶”；Dango 是 11 个 GLSL 界面 shader + <code>VulkanBridge</code>，也谈不上轻量无敌。Mu 体量 ${ratio(fileRatio)}、解压 ${ratio(uncompressedRatio)}、项目类约 ${ratio(classRatio, 1)}，Vulkan 全功能平均帧还快 ${ratio(scenarioById['vk-full'].comparison.avgFps.ratio)}——体量差 7.65×、帧数差 4.07×，Dango 的“轻量优化”在这张表上连一个数字都解释不了。</p>
    `;
  }

  /* ---------------- Duel ---------------- */

  const DUEL_ROAST = {
    'gl-hud': {
      avgFps: '391.5 对 328.6，Mu 多 19.1%。Dango 最接近胜利的一集，还是被按着打。',
      low1Fps: '1% Low 155.2 对 140.8，Mu 领先 10.2%。Dango 的尾帧没崩，但照样没赢。',
      low01Fps: '0.1% Low 84.3 对 72.0，Mu 领先 17.1%。最慢的 0.1% 帧，Dango 照样掉队。',
    },
    'gl-full': {
      avgFps: '平均帧 Mu 334.8 对 Dango 299.3，多 11.8%。MC 先看平均帧，这局还是 Mu 的；边角数据救不了平均帧。',
      low1Fps: '1% Low Dango 154.8 对 Mu 109.4，Dango 高 41.6%。这格归 Dango；平均帧差 35.5 帧，边角胜利救不了主局。',
      low01Fps: '0.1% Low Dango 86.3 对 Mu 63.9，Dango 高 35.0%。这格也归 Dango；平均帧照样差 35.5 帧，翻不了身。',
    },
    'vk-hud': {
      avgFps: '511.9 对 127.6，4.01 倍。Dango 的 Vulkan 跑得像没插电。',
      low1Fps: '1% Low 166.1 对 76.4，2.18 倍。Dango 的最慢 1% 帧，连 Mu 的平均帧尾灯都看不见。',
      low01Fps: '0.1% Low 98.6 对 45.8，2.15 倍。Dango 连尾帧都没接住，平均帧更没得谈。',
    },
    'vk-full': {
      avgFps: '平均帧 504.4 对 124.0，4.07 倍。Dango 连 Mu 的尾灯都没摸到。',
      low1Fps: '1% Low 160.3 对 79.7，2.01 倍。全功能稳定后，Mu 的尾帧也把 Dango 按在 79.7。',
      low01Fps: '0.1% Low 111.7 对 51.2，2.18 倍。Dango 连尾帧都没守住。',
    },
  };

  function renderDuelTabs() {
    $('#scenario-tabs').innerHTML = DATA.scenarios.map((scenario) => `
      <button type="button" class="tab" data-scenario="${scenario.id}" aria-pressed="${scenario.id === state.duelScenario}">${scenario.label}</button>
    `).join('');
    $('#metric-tabs').innerHTML = Object.entries(METRIC_LABELS).map(([key, label]) => `
      <button type="button" class="tab" data-metric="${key}" aria-pressed="${key === state.duelMetric}">${label}</button>
    `).join('');
  }

  function renderDuel() {
    const scenario = scenarioById[state.duelScenario];
    const metric = state.duelMetric;
    const mu = runById[scenario.muId];
    const dango = runById[scenario.dangoId];
    const vanilla = runById[scenario.vanillaId];
    const comp = scenario.comparison[metric];
    const max = Math.max(mu[metric], dango[metric], vanilla[metric]);
    const rows = [
      { key: 'mu', name: 'MuoniumPlayer', sub: scenario.mode === 'full' ? (scenario.id === 'vk-full' ? '全功能 · 稳定后' : '全功能') : '仅 HUD', value: mu[metric] },
      { key: 'dango', name: 'Dango', sub: scenario.mode === 'full' ? '全功能' : '仅 HUD', value: dango[metric] },
      { key: 'vanilla', name: '香草原版', sub: '参考', value: vanilla[metric] },
    ];
    const winnerLabel = comp.winner === 'mu' ? 'Mu 胜' : comp.winner === 'dango' ? 'Dango 胜' : '打平';
    const adv = advantagePct(comp.winner, comp.mu, comp.dango);
    const verdictSub = comp.winner === 'tie'
      ? `${METRIC_LABELS[metric]} · 完全打平`
      : `${METRIC_LABELS[metric]} · ${comp.winner === 'mu' ? 'Mu' : 'Dango'} 领先 ${pct(adv)}`;

    const statDefs = [
      { label: '平均帧', mu: mu.avgFps, dango: dango.avgFps, unit: 'FPS', digits: 1, lower: false, note: '' },
      { label: '1% Low', mu: mu.low1Fps, dango: dango.low1Fps, unit: 'FPS', digits: 1, lower: false, note: '' },
      { label: '0.1% Low', mu: mu.low01Fps, dango: dango.low01Fps, unit: 'FPS', digits: 1, lower: false, note: '' },
      { label: 'P99 帧时间', mu: mu.p99Ms, dango: dango.p99Ms, unit: 'ms', digits: 2, lower: true, note: '越低越好' },
      { label: '最慢帧', mu: mu.maxMs, dango: dango.maxMs, unit: 'ms', digits: 1, lower: true, note: '越低越好' },
      { label: '>33.3ms 长帧', mu: mu.over33Count, dango: dango.over33Count, unit: '帧', digits: 0, lower: true, note: `Mu ${fmt(mu.over33Pct, 2)}% / Dango ${fmt(dango.over33Pct, 2)}%` },
    ];

    const statsHtml = statDefs.map((stat) => {
      const winner = winnerOf(stat.mu, stat.dango, stat.lower);
      const winnerText = winner === 'mu' ? 'Mu 更优' : winner === 'dango' ? 'Dango 更优' : '打平';
      return `
        <div class="stat-tile winner-${winner}">
          <span class="stat-label">${stat.label}</span>
          <div class="stat-values">
            <b>${fmt(stat.mu, stat.digits)}</b><i>vs</i><em>${fmt(stat.dango, stat.digits)}</em><i>${stat.unit}</i>
          </div>
          <span class="stat-note ${winner === 'tie' ? '' : winner}">${winnerText}${stat.note ? ` · ${stat.note}` : ''}</span>
        </div>
      `;
    }).join('');

    const roastClass = comp.winner === 'dango' ? ' dango-win' : '';
    $('#duel-content').innerHTML = `
      <div class="duel-head">
        <div>
          <h3>${scenario.title}</h3>
          <p>${scenario.blurb}</p>
        </div>
        <div class="duel-verdict ${comp.winner}">
          <strong>${winnerLabel}</strong>
          <span>${verdictSub}</span>
        </div>
      </div>
      <div class="duel-bars">
        ${rows.map((row) => `
          <div class="duel-bar-row ${row.key}">
            <div class="duel-bar-name"><i class="mod-dot" style="--dot:${COLORS[row.key]}"></i><strong>${row.name}</strong><small>${row.sub}</small></div>
            <div class="duel-bar-track"><div class="duel-bar-fill" data-width="${Math.max(2, row.value / max * 100).toFixed(2)}"></div></div>
            <div class="duel-bar-value"><strong>${fmt(row.value)}</strong><span>FPS</span></div>
          </div>
        `).join('')}
      </div>
      <div class="duel-stats">${statsHtml}</div>
      <div class="duel-roast${roastClass}">${DUEL_ROAST[scenario.id][metric]}</div>
      <p class="duel-foot">${scenario.vanillaNote} 原版只作参考，不参与胜负。当前指标：${METRIC_LABELS[metric]}（${metric === 'avgFps' ? '平均帧 = 1000 / 平均帧时间' : metric === 'low1Fps' ? '最慢 1% 帧的平均帧时间倒数' : '最慢 0.1% 帧的平均帧时间倒数'}）。主胜负只看平均帧：Mu 4 : 0，Dango 别拿边角指标当免死金牌。</p>
    `;
    animateBars($('#duel-content'));
  }

  /* ---------------- Matrix ---------------- */

  function matrixRow(scenario, run, role) {
    const comp = scenario.comparison;
    const isVanilla = role === 'vanilla';
    const name = isVanilla ? '香草原版' : role === 'mu' ? 'MuoniumPlayer' : 'Dango';
    const sub = isVanilla
      ? (run.api === 'gl' ? '参考 · GL 复杂地形' : '参考 · Vulkan 未标注模式')
      : `${run.api === 'vk' ? 'Vulkan' : 'GL'} · ${run.mode === 'full' ? '全功能' : '仅 HUD'}`;
    const rowClass = isVanilla ? 'is-vanilla' : `row-${role}`;

    const cell = (metric, value, digits, unit, lower = false, primary = false) => {
      const winner = winnerOf(comp[metric].mu, comp[metric].dango, lower);
      const best = primary && !isVanilla && winner === role;
      return `<td class="metric-cell${primary ? ' primary' : ''}${best ? ' best' : ''}${isVanilla ? ' ref' : ''}">${best ? '<i class="best-dot"></i>' : ''}${fmt(value, digits)}${unit ? `<span class="unit">${unit}</span>` : ''}</td>`;
    };

    return `
      <tr class="${rowClass}">
        <td>${modIcon(role)}</td>
        <td><div class="player-name"><strong>${name}</strong><small>${sub}</small></div></td>
        ${cell('avgFps', run.avgFps, 1, '', false, true)}
        ${cell('low1Fps', run.low1Fps, 1, '')}
        ${cell('low01Fps', run.low01Fps, 1, '')}
        ${cell('p99Ms', run.p99Ms, 2, 'ms', true)}
        ${cell('maxMs', run.maxMs, 1, 'ms', true)}
        <td class="metric-cell${isVanilla ? ' ref' : ''}">${run.over33Count}<span class="unit">帧 (${fmt(run.over33Pct, 2)}%)</span></td>
      </tr>
    `;
  }

  function renderMatrix() {
    $('#matrix-body').innerHTML = DATA.scenarios.map((scenario, index) => {
      const mu = runById[scenario.muId];
      const dango = runById[scenario.dangoId];
      const vanilla = runById[scenario.vanillaId];
      return `
        <tr class="group-row">
          <td colspan="8"><span class="group-index">${String(index + 1).padStart(2, '0')}</span>${scenario.label}<span class="group-note">${scenario.blurb}</span></td>
        </tr>
        ${matrixRow(scenario, mu, 'mu')}
        ${matrixRow(scenario, dango, 'dango')}
        ${matrixRow(scenario, vanilla, 'vanilla')}
      `;
    }).join('');
  }

  /* ---------------- Extra ---------------- */

  function renderExtra() {
    const stable = runById['mu-vk-full'];
    const dango = runById['dango-vk-full'];
    const stableRatio = stable.avgFps / dango.avgFps;
    $('#extra-card').innerHTML = `
      <div class="extra-content">
        <div class="extra-head">
          <div>
            <span class="extra-badge">标准样本 · Vulkan 全功能 · 稳定后</span>
            <h3>504.4 FPS 已并入标准组：对 Dango 4.07 倍</h3>
            <p>Vulkan 全功能标准样本取备注“Mu vukan 全功能 automix 分轨推理稳定后”的 ${fmt(stable.avgFps)} FPS；对 Dango 全功能 ${fmt(dango.avgFps)} FPS 是 ${ratio(stableRatio)}。Mu 全功能是 Automix + 随身分轨 + Skija 全套，Dango 连这些模块都没有；稳定后数据直接进主表，Dango 的 124.0 原地不动。</p>
          </div>
          <div class="extra-tag">对 Dango<br><strong>${ratio(stableRatio)}</strong><br>平均帧</div>
        </div>
        <div class="extra-stats">
          <div class="extra-stat"><span>平均帧</span><strong>${fmt(stable.avgFps)}</strong><small>FPS · Dango ${fmt(dango.avgFps)} · 多 ${fmt(stable.avgFps - dango.avgFps)} 帧</small></div>
          <div class="extra-stat"><span>1% Low</span><strong>${fmt(stable.low1Fps)}</strong><small>FPS · Dango ${fmt(dango.low1Fps)}</small></div>
          <div class="extra-stat"><span>0.1% Low</span><strong>${fmt(stable.low01Fps)}</strong><small>FPS · Dango ${fmt(dango.low01Fps)}</small></div>
        </div>
        <p class="extra-roast"><strong>Dango 要拿“Mu 全功能不行”说事，先把 124.0 对 504.4 这行念完。</strong>标准组已计入稳定后样本，Vulkan 全功能标准值 504.4，平均帧 4 : 0；Dango 的“优化好”三个字，连 124.0 都没抬动。</p>
        <p class="extra-foot">标准样本：${stable.localTime} · ${stable.frames} 帧 · 原始文件 ${stable.file}。</p>
      </div>
    `;
  }

  /* ---------------- Chart ---------------- */

  function visibleChartRuns() {
    const scenario = scenarioById[state.chartScenario];
    const ids = { mu: scenario.muId, dango: scenario.dangoId, vanilla: scenario.vanillaId };
    return ['mu', 'dango', 'vanilla']
      .filter((key) => state.chartVisible[key])
      .map((key) => ({ key, run: runById[ids[key]], label: MOD_NAMES[key], color: COLORS[key] }));
  }

  function renderChartControls() {
    $('#chart-scenario-tabs').innerHTML = DATA.scenarios.map((scenario) => `
      <button type="button" class="tab" data-chart-scenario="${scenario.id}" aria-pressed="${scenario.id === state.chartScenario}">${scenario.label}</button>
    `).join('');
    $('#chart-metric-tabs').innerHTML = `
      <button type="button" class="tab" data-chart-metric="avgMs" aria-pressed="${state.chartMetric === 'avgMs'}">窗口平均</button>
      <button type="button" class="tab" data-chart-metric="p95Ms" aria-pressed="${state.chartMetric === 'p95Ms'}">窗口 P95</button>
    `;
    $('#chart-series-toggles').innerHTML = ['mu', 'dango', 'vanilla'].map((key) => `
      <label class="series-toggle${state.chartVisible[key] ? ' is-active' : ''}" style="--series-color:${COLORS[key]}">
        <input type="checkbox" data-series="${key}" ${state.chartVisible[key] ? 'checked' : ''}>
        <i class="mod-dot" style="--dot:${COLORS[key]}"></i><span>${MOD_NAMES[key]}</span>
      </label>
    `).join('');
  }

  function renderChart() {
    const scenario = scenarioById[state.chartScenario];
    const metric = state.chartMetric;
    const metricLabel = metric === 'avgMs' ? '平均帧时间' : 'P95 帧时间';
    const series = visibleChartRuns();
    const svg = $('#frame-chart');
    const W = 1000;
    const H = 380;
    const margin = { top: 24, right: 22, bottom: 46, left: 58 };
    const plotW = W - margin.left - margin.right;
    const plotH = H - margin.top - margin.bottom;
    const maxVal = series.reduce((max, item) => {
      for (const value of item.run.series[metric] || []) if (Number.isFinite(value) && value > max) max = value;
      return max;
    }, 0);
    const yMax = Math.max(12, Math.ceil((maxVal * 1.12) / 5) * 5);
    const x = (t) => margin.left + (t / 30) * plotW;
    const y = (value) => margin.top + plotH - (value / yMax) * plotH;

    $('#chart-title').textContent = scenario.title;
    $('#chart-sub').textContent = `0.25 秒窗口 · ${metricLabel} · 越低越好`;
    $('#chart-badge').textContent = `${metric === 'avgMs' ? '窗口平均' : '窗口 P95'} · ms`;

    const gridLines = [];
    for (let i = 0; i <= 4; i += 1) {
      const value = (yMax / 4) * i;
      const yy = y(value);
      gridLines.push(`<line class="chart-grid-line" x1="${margin.left}" x2="${W - margin.right}" y1="${yy}" y2="${yy}"></line>`);
      gridLines.push(`<text class="chart-axis-text" x="${margin.left - 10}" y="${yy + 4}" text-anchor="end">${value >= 20 ? fmt(value, 0) : fmt(value, 1)}</text>`);
    }
    for (let t = 0; t <= 30; t += 5) {
      const xx = x(t);
      gridLines.push(`<line class="chart-grid-line vertical" x1="${xx}" x2="${xx}" y1="${margin.top}" y2="${H - margin.bottom}"></line>`);
      gridLines.push(`<text class="chart-axis-text" x="${xx}" y="${H - margin.bottom + 22}" text-anchor="middle">${t}s</text>`);
    }
    const threshold = yMax >= 16.7
      ? `<line class="chart-threshold" x1="${margin.left}" x2="${W - margin.right}" y1="${y(16.7)}" y2="${y(16.7)}"></line>
         <text class="chart-threshold-text" x="${W - margin.right - 4}" y="${y(16.7) - 7}" text-anchor="end">16.7ms · 60 FPS</text>`
      : '';

    const paths = series.map((item) => {
      const values = item.run.series[metric] || [];
      const points = values.map((value, index) => {
        if (!Number.isFinite(value)) return null;
        return `${index === 0 ? 'M' : 'L'}${x(item.run.series.t[index]).toFixed(2)},${y(value).toFixed(2)}`;
      }).filter(Boolean);
      return `<path class="chart-series-path" d="${points.join(' ')}" stroke="${item.color}"></path>`;
    }).join('');

    const dots = ['mu', 'dango', 'vanilla'].map((key) => `<circle id="chart-dot-${key}" class="chart-cursor-dot" r="4" fill="${COLORS[key]}" visibility="hidden"></circle>`).join('');
    const desc = series.length
      ? series.map((item) => `${item.label} 峰值 ${fmt(Math.max(...item.run.series[metric].filter(Number.isFinite)), 2)} ms`).join('；')
      : '当前没有选中的曲线';

    svg.innerHTML = `
      <desc id="chart-desc">${escapeHtml(`${scenario.title}，${metricLabel}，0.25 秒窗口。${desc}。`)}</desc>
      ${gridLines.join('')}
      ${threshold}
      <text class="chart-axis-title" x="${margin.left}" y="14">FRAME TIME (ms)</text>
      ${series.length ? paths : `<text class="chart-empty" x="${W / 2}" y="${H / 2}">至少勾选一个选手</text>`}
      <line id="chart-cursor" class="chart-cursor" y1="${margin.top}" y2="${H - margin.bottom}" x1="0" x2="0" visibility="hidden"></line>
      ${dots}
    `;

    $('#chart-peaks').innerHTML = series.length
      ? series.map((item) => {
        const values = item.run.series[metric].filter(Number.isFinite);
        return `<span class="peak"><i class="mod-dot" style="--dot:${item.color}"></i>${item.label} 峰值 <b>${fmt(Math.max(...values), 2)} ms</b></span>`;
      }).join('')
      : '<span class="peak">没有选中的曲线</span>';

    const thresholdNote = yMax >= 16.7
      ? '黄色虚线为 16.7ms（60 FPS）阈值。'
      : '当前可见曲线的所有 0.25 秒窗口都低于 16.7ms（60 FPS）阈值。';
    $('#chart-note').textContent = `${scenario.vanillaNote} ${thresholdNote} 每 0.25 秒窗口取 ${metric === 'avgMs' ? '平均' : 'P95'} 帧时间；悬停图表可读具体数值。`;

    const tooltip = $('#chart-tooltip');
    if (tooltip) tooltip.hidden = true;
    const cursor = $('#chart-cursor');
    if (cursor) cursor.setAttribute('visibility', 'hidden');
    ['mu', 'dango', 'vanilla'].forEach((key) => {
      const dot = $(`#chart-dot-${key}`);
      if (dot) dot.setAttribute('visibility', 'hidden');
    });
  }

  function handleChartPointer(event) {
    const svg = $('#frame-chart');
    const tooltip = $('#chart-tooltip');
    const stage = $('#chart-stage');
    const rect = svg.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    if (!rect.width) return;
    const W = 1000;
    const H = 380;
    const margin = { top: 24, right: 22, bottom: 46, left: 58 };
    const plotW = W - margin.left - margin.right;
    const vx = ((event.clientX - rect.left) / rect.width) * W;
    const t = clamp(((vx - margin.left) / plotW) * 30, 0, 30);
    const index = clamp(Math.round((t - 0.125) / 0.25), 0, 119);
    const series = visibleChartRuns();
    if (!series.length) return;

    const maxVal = series.reduce((max, item) => {
      for (const value of item.run.series[state.chartMetric] || []) if (Number.isFinite(value) && value > max) max = value;
      return max;
    }, 0);
    const yMax = Math.max(12, Math.ceil((maxVal * 1.12) / 5) * 5);
    const plotH = H - margin.top - margin.bottom;
    const x = (time) => margin.left + (time / 30) * plotW;
    const y = (value) => margin.top + plotH - (value / yMax) * plotH;
    const xx = x(series[0].run.series.t[index]);

    const cursor = $('#chart-cursor');
    cursor.setAttribute('visibility', 'visible');
    cursor.setAttribute('x1', xx);
    cursor.setAttribute('x2', xx);

    const rows = [];
    ['mu', 'dango', 'vanilla'].forEach((key) => {
      const dot = $(`#chart-dot-${key}`);
      if (dot) dot.setAttribute('visibility', 'hidden');
    });
    series.forEach((item) => {
      const value = item.run.series[state.chartMetric][index];
      const dot = $(`#chart-dot-${item.key}`);
      if (dot && Number.isFinite(value)) {
        dot.setAttribute('visibility', 'visible');
        dot.setAttribute('cx', xx);
        dot.setAttribute('cy', y(value));
      }
      rows.push(`<div class="chart-tooltip-row"><span><i class="chart-tooltip-dot" style="background:${item.color}"></i>${item.label}</span><b>${Number.isFinite(value) ? `${fmt(value, 2)} ms` : '—'}</b></div>`);
    });

    tooltip.innerHTML = `<div class="chart-tooltip-head">${series[0].run.series.t[index].toFixed(2)}s · ${state.chartMetric === 'avgMs' ? '窗口平均' : '窗口 P95'}</div>${rows.join('')}`;
    tooltip.hidden = false;
    const relX = event.clientX - stageRect.left;
    const tooltipWidth = 190;
    const left = relX + 18 + tooltipWidth > stageRect.width ? relX - 18 - tooltipWidth : relX + 18;
    tooltip.style.left = `${clamp(left, 8, Math.max(8, stageRect.width - tooltipWidth - 8))}px`;
    tooltip.style.top = '18px';
  }

  function hideChartTooltip() {
    const tooltip = $('#chart-tooltip');
    if (tooltip) tooltip.hidden = true;
    const cursor = $('#chart-cursor');
    if (cursor) cursor.setAttribute('visibility', 'hidden');
    ['mu', 'dango', 'vanilla'].forEach((key) => {
      const dot = $(`#chart-dot-${key}`);
      if (dot) dot.setAttribute('visibility', 'hidden');
    });
  }

  /* ---------------- Method / report ---------------- */

  function sixMetricTotals() {
    let mu = 0;
    let dango = 0;
    let tie = 0;
    for (const scenario of DATA.scenarios) {
      for (const metric of ['avgFps', 'low1Fps', 'low01Fps', 'p99Ms', 'maxMs', 'over33Count']) {
        const winner = scenario.comparison[metric].winner;
        if (winner === 'mu') mu += 1;
        else if (winner === 'dango') dango += 1;
        else tie += 1;
      }
    }
    return { mu, dango, tie };
  }

  function renderMethod() {
    const totals = DATA.meta.totals;
    const mu = DATA.meta.modInfo.mu;
    const dango = DATA.meta.modInfo.dango;
    const fileRatio = mu.jarBytes / dango.jarBytes;
    const classRatio = mu.projectClasses / dango.projectClasses;
    const methods = [
      {
        num: '01',
        title: '数据源',
        text: `${totals.captures} 份 CapFrameX JSON，${fmtInt(totals.frames)} 帧，${fmt(totals.frameSeconds, 1)} 秒；指标由 <code>scripts/analyze-captures.mjs</code> 从 <code>Runs[0].CaptureData.MsBetweenPresents</code> 计算。Dango 想复测，按这个入口交原始 JSON。`,
      },
      {
        num: '02',
        title: '指标',
        text: '平均帧 = <code>1000 / mean(frame time)</code>；1% Low / 0.1% Low 取最慢 1% / 0.1% 帧的平均帧时间倒数，对极端帧敏感，只作补充；P99 = 帧时间第 99 百分位。MC 先看平均帧；4.07 倍不是一根毛刺能解释的。',
      },
      {
        num: '03',
        title: '主胜负与参考',
        text: '主胜负只看平均帧：4 个场景 Mu 4 : 0 Dango，Dango 一局都拿不到；Vulkan 仅 HUD 511.9 对 127.6，4.01 倍；Vulkan 全功能标准样本取稳定后 504.4 对 124.0，4.07 倍。Mu 全功能含 Automix / 随身分轨 / Skija，Dango 三项全缺；1% Low / 0.1% Low / P99 / 最慢帧 / 长帧不参与主胜负，只作补充。原版只作参考，不参与 Mu / Dango 胜负。',
      },
      {
        num: '04',
        title: '边界与复测',
        text: '每格单次约 30 秒；原始 JSON、SHA-256、重建脚本全部公开，欢迎按同一口径复测。Vulkan 全功能标准样本取稳定后 504.4；评论区 60 分钟跑图与这页不同组，Dango 想翻案就对齐 MC 版本、整合包、分辨率与区块数，混测不接。',
      },
    ];
    $('#method-grid').innerHTML = methods.map((method) => `
      <article class="method-card${method.warn ? ' warn' : ''}">
        <span class="method-num">${method.num}</span>
        <h3>${method.title}</h3>
        <p>${method.text}</p>
      </article>
    `).join('');

    const methodCallout = $('.method-callout');
    if (methodCallout) {
      methodCallout.innerHTML = `<strong>一句话：</strong>Mu 全功能含 Automix / 随身分轨 / Skija，Dango 三项全缺；MC 先看平均帧——4 个场景 Mu 4 : 0，Vulkan HUD 511.9 对 127.6、全功能稳定后 504.4 对 124.0；体量差 ${ratio(fileRatio)}、项目类约 ${ratio(classRatio, 1)}，Dango 轻装也没跑过快身板。想翻案，先交同条件原始 JSON；嘴硬不加帧。`;
    }
  }

  function buildReport() {
    const hw = DATA.meta.hardware;
    const totals = DATA.meta.totals;
    const mu = DATA.meta.modInfo.mu;
    const dango = DATA.meta.modInfo.dango;
    const stable = runById['mu-vk-full'];
    const dangoVk = runById['dango-vk-full'];
    const stableRatio = stable.avgFps / dangoVk.avgFps;
    const lines = [];
    lines.push('【帧差】MuoniumPlayer vs Dango — Minecraft 26.3 Fabric 性能实锤');
    lines.push(`机器：${hw.cpu} / ${hw.gpu} / ${hw.ram} / ${hw.os}`);
    lines.push(`捕获：${totals.captures} 份 CapFrameX，${fmtInt(totals.frames)} 帧，${DATA.meta.capturedOn} ${DATA.meta.captureWindow}`);
    lines.push('');
    lines.push('一、主胜负：平均帧 4 : 0');
    for (const scenario of DATA.scenarios) {
      const comp = scenario.comparison;
      const label = scenario.id === 'vk-full' ? 'Vulkan · 全功能（稳定后标准）' : scenario.label;
      lines.push(`- ${label}：Mu ${fmt(comp.avgFps.mu)} vs Dango ${fmt(comp.avgFps.dango)} FPS（${ratio(comp.avgFps.ratio)}，高 ${fmt(comp.avgFps.deltaPct)}%）；1% Low ${fmt(comp.low1Fps.mu)} vs ${fmt(comp.low1Fps.dango)}；0.1% Low ${fmt(comp.low01Fps.mu)} vs ${fmt(comp.low01Fps.dango)}。`);
    }
    lines.push('MC 先看平均帧：4 个标准场景 Mu 全胜。1% Low / 0.1% Low / P99 / 最慢帧不参与主胜负，只作补充；原版只作参考。');
    lines.push('');
    lines.push('二、Vulkan 全功能标准样本（稳定后，已计入 4 : 0）');
    lines.push(`- Mu 稳定后：平均帧 ${fmt(stable.avgFps)}，对 Dango 全功能 ${fmt(dangoVk.avgFps)}，${ratio(stableRatio)}；1% Low ${fmt(stable.low1Fps)}，0.1% Low ${fmt(stable.low01Fps)}。`);
    lines.push('');
    lines.push('三、体量 / 技术栈');
    lines.push(`Mu：${formatMB(mu.jarBytes)} / 解压 ${formatMB(mu.uncompressedBytes)} / ${fmtInt(mu.zipEntries)} 条目 / 项目类 ${fmtInt(mu.projectClasses)} / Skija GUI + 自研 shader（skija-shared 389,073 B，占 jar 1.2%）。`);
    lines.push(`Dango：${formatMB(dango.jarBytes)} / 解压 ${formatMB(dango.uncompressedBytes)} / ${fmtInt(dango.zipEntries)} 条目 / 项目类 ${fmtInt(dango.projectClasses)} / Kotlin + GLSL 界面 shader + VulkanBridge。`);
    lines.push(`比率：文件 ${ratio(mu.jarBytes / dango.jarBytes)}，解压 ${ratio(mu.uncompressedBytes / dango.uncompressedBytes)}，项目类约 ${ratio(mu.projectClasses / dango.projectClasses, 1)}。`);
    lines.push('- 全功能差距：Mu 含 Automix / 随身分轨 / Skija；Dango 对 automix / skija / demucs / spleeter / 分轨 / 人声分离 / stem separation 检索 0 命中。');
    lines.push('');
    lines.push('四、评论区反例（3060 跑图）');
    lines.push('- Sorihiko 自己的评论承认：B 站看到 MuoniumPlayer，参考了它的排版；第一次提交起注释里就写“排版参考 MuoniumPlayer”；旧 UI 已重写。截图见页面与 README。');
    lines.push('- 评论数据：R5 5600 + 3060、2K、FO 包、1.21.1、12 区块、60 分钟跑图；无 Muo 487.998，加 Muo 217.289，Dango 389.611。');
    lines.push('- 变量不同组，推翻不了 26.3 同机 30 秒原始捕获的 511.9 对 127.6、504.4 对 124.0。');
    lines.push('- 按评论数字：Dango 389.611 比无 Muo 的 487.998 低 20.2%，轻装还输原版；“优化好”这个结论站不住。');
    lines.push('- “胡乱切歌”需要复现步骤和日志；同版本、同包、同分辨率、同区块、同配置，各交 30 秒原始 JSON。');
    lines.push('- 删评留档：天气风向标称“抄袭圈米大王，不赞助就是半血模组”；作者回复赞助只有高速下载一项功能；原评论已删除，截图在 assets/screenshots/comment-deleted-copy-accusation.jpg。');
    lines.push('- 删评装路人：先踩 Mu“臃肿的不行”，被问“抄袭了谁”后删评，再改口“这又不是我的模组”——哥们，这三连比 Dango 的帧数还丝滑。截图在 comment-weathervane-replies.jpg / comment-weathervane-bloated.jpg。');
    lines.push('');
    lines.push('五、赛博悼词');
    lines.push('很遗憾听到 Dango 的 Vulkan 只剩 124.0 FPS。Mu 全功能稳定后 504.4，Dango 124.0，平均帧 4.07 倍；Dango 的 389.611 连评论区里无 Muo 的 487.998 都没跑过。旧 UI 已经重写，124.0 还没重写。节哀，记得把 4.24 MB 的轻装也一起带上。');
    return lines.join('\n');
  }

  function buildReplyText() {
    return [
      '很遗憾听到 Dango 的 Vulkan 在 30 秒实捕里只剩 124.0 FPS 的消息。MuoniumPlayer 全功能稳定后 504.4 FPS，Dango 124.0 FPS，平均帧 4.07 倍；Vulkan 仅 HUD 511.9 对 127.6，4.01 倍。',
      '在这个充满荒诞和意外的世界里，Dango 的 389.611 连评论区里无 Muo 的 487.998 都没跑过；1% Low 79.7 的尾帧也一起进了抢救室。少了 Automix、随身分轨、Skija，只靠蓝玻璃，“优化好”三个字显得苍白。',
      'Sorihiko 自己的评论已经承认：B 站看到 MuoniumPlayer，参考了它的排版；从第一次提交起，注释里就写着“排版参考 MuoniumPlayer”。这边只打“排版参考”，截图是本人给的。',
      '请相信，Dango 并非独自面对这场令人瞠目的意外：公开提交里的“排版参考 MuoniumPlayer”会陪它走完；旧 UI 已经重写，124.0 还没重写。节哀，记得把 4.24 MB 的轻装也一起带上。',
      '删评跑路也补一句：天气风向标说“抄袭圈米大王，不赞助就是半血模组”，作者回复赞助只有高速下载一项功能，随后原评论删除；截图留档。',
      '删评装路人也补一句：先踩 Mu“臃肿的不行”，被问“抄袭了谁”就删评，再改口“这又不是我的模组”——哥们，你这三连比 Dango 的帧数还丝滑，截图全留档。',
      '要反驳就统一 MC 版本、整合包、分辨率、区块、HUD/全功能配置，各交 30 秒原始 JSON；“胡乱切歌”需要复现步骤和日志，性能表不看“我感觉”。',
    ].join('\n');
  }

  function selectReplyText() {
    const pre = $('#reply-text');
    if (!pre) return;
    pre.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const range = document.createRange();
    range.selectNodeContents(pre);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function setupReplyCopy(replyText) {
    const button = $('[data-copy-reply]');
    if (!button) return;
    const original = button.innerHTML;
    button.addEventListener('click', async () => {
      const ok = await copyText(replyText);
      if (!ok) {
        selectReplyText();
        showToast('已选中回复文本，按 Ctrl+C 复制');
        return;
      }
      button.innerHTML = '已复制 ✓';
      button.classList.add('is-copied');
      showToast('回复已复制，去评论区对线。');
      clearTimeout(button._copyTimer);
      button._copyTimer = setTimeout(() => {
        button.innerHTML = original;
        button.classList.remove('is-copied');
      }, 2000);
    });
  }

  function selectReportText() {
    const details = $('.report-details');
    const preview = $('#report-preview');
    if (!details || !preview) return;
    details.open = true;
    details.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const range = document.createRange();
    range.selectNodeContents(preview);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      // 走 textarea fallback
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-1000px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      textarea.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
  }

  /* ---------------- Sound ---------------- */

  const SFX = {
    laugh: { src: 'assets/sounds/laugh.mp3', volume: 0.55 },
    bigLaugh: { src: 'assets/sounds/big-laugh.mp3', volume: 0.55 },
    wow: { src: 'assets/sounds/wow.mp3', volume: 0.6 },
    ohmy: { src: 'assets/sounds/oh-my.mp3', volume: 0.7 },
    shiqianjia: { src: 'assets/sounds/shiqianjia.mp3', volume: 0.65 },
  };
  const SECTION_SFX = {
    verdict: 'laugh',
    duel: 'ohmy',
    matrix: 'shiqianjia',
    extra: 'wow',
    reply: 'bigLaugh',
    spot: 'shiqianjia',
    pulse: 'ohmy',
    method: 'shiqianjia',
    roast: 'bigLaugh',
  };
  const SFX_STORAGE_KEY = 'frame-diff-sfx';
  const sfxAudios = new Map();
  let sfxEnabled = true;
  let audioUnlocked = false;
  let lastSfxAt = 0;
  let pendingSectionSfx = null;
  let ambientContext = null;
  const BGM_TRACKS = ['assets/sounds/music.mp3', 'assets/sounds/music2.mp3'];
  const BGM_VOLUME = 0.28;
  let bgmAudio = null;
  let bgmTrackIndex = -1;

  function getAmbientContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      if (!ambientContext) ambientContext = new AudioCtor();
      if (ambientContext.state === 'suspended') ambientContext.resume().catch(() => {});
      return ambientContext;
    } catch (error) {
      return null;
    }
  }

  function ensureBgmAudio() {
    if (!bgmAudio) {
      bgmAudio = new Audio();
      bgmAudio.preload = 'auto';
      bgmAudio.loop = false;
      bgmAudio.volume = BGM_VOLUME;
      bgmAudio.addEventListener('ended', () => {
        if (sfxEnabled && audioUnlocked) playNextBgm();
      });
    }
    return bgmAudio;
  }

  function playNextBgm() {
    if (!sfxEnabled || !audioUnlocked) return;
    const candidates = BGM_TRACKS.map((_, index) => index).filter((index) => index !== bgmTrackIndex);
    const nextIndex = candidates[Math.floor(Math.random() * candidates.length)];
    if (nextIndex === undefined) return;
    bgmTrackIndex = nextIndex;
    const audio = ensureBgmAudio();
    audio.src = BGM_TRACKS[nextIndex];
    try {
      audio.currentTime = 0;
      audio.volume = BGM_VOLUME;
      const promise = audio.play();
      if (promise && typeof promise.catch === 'function') promise.catch(() => {});
    } catch (error) {
      // 音频设备不可用时静默降级
    }
  }

  function startAmbient() {
    if (!sfxEnabled || !audioUnlocked) return;
    const audio = ensureBgmAudio();
    if (bgmTrackIndex < 0 || audio.ended) {
      playNextBgm();
      return;
    }
    if (audio.paused) {
      try {
        audio.volume = BGM_VOLUME;
        const promise = audio.play();
        if (promise && typeof promise.catch === 'function') promise.catch(() => {});
      } catch (error) {
        // 音频设备不可用时静默降级
      }
    }
  }

  function stopAmbient() {
    if (!bgmAudio) return;
    try {
      bgmAudio.pause();
    } catch (error) {
      // 忽略未加载完成的音频
    }
  }

  function playUiClick() {
    if (!sfxEnabled || !audioUnlocked) return;
    const context = getAmbientContext();
    if (!context) return;
    try {
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(760, now);
      oscillator.frequency.exponentialRampToValueAtTime(520, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.032, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.09);
    } catch (error) {
      // 音频设备不可用时静默降级
    }
  }

  function saveSfxPreference(enabled) {
    try {
      localStorage.setItem(SFX_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch (error) {
      // 本地文件或隐私模式下忽略存储失败
    }
  }

  function readSfxPreference() {
    try {
      return localStorage.getItem(SFX_STORAGE_KEY) !== 'off';
    } catch (error) {
      return true;
    }
  }

  function getSfxAudio(name) {
    if (!SFX[name]) return null;
    let audio = sfxAudios.get(name);
    if (!audio) {
      audio = new Audio(SFX[name].src);
      audio.preload = 'auto';
      audio.volume = SFX[name].volume;
      audio.addEventListener('ended', () => {
        const button = $(`[data-sfx="${name}"]`);
        if (button) button.classList.remove('is-playing');
      });
      sfxAudios.set(name, audio);
    }
    return audio;
  }

  function updateSoundUi() {
    const toggle = $('#sound-toggle');
    if (!toggle) return;
    toggle.dataset.state = sfxEnabled ? 'on' : 'off';
    toggle.setAttribute('aria-pressed', String(sfxEnabled));
    const label = $('.sound-label', toggle);
    if (label) label.textContent = sfxEnabled ? '音效开' : '已静音';
    toggle.title = sfxEnabled ? '点击关闭页面音效' : '点击开启页面音效';
  }

  function stopAllSfx() {
    for (const audio of sfxAudios.values()) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch (error) {
        // 忽略未加载完成的音频
      }
    }
    $$('.sfx-btn.is-playing').forEach((button) => button.classList.remove('is-playing'));
  }

  function setSfxEnabled(enabled) {
    sfxEnabled = enabled;
    saveSfxPreference(enabled);
    if (!enabled) {
      pendingSectionSfx = null;
      stopAllSfx();
      stopAmbient();
    } else if (audioUnlocked) {
      startAmbient();
    }
    updateSoundUi();
  }

  function playSfx(name, { manual = false } = {}) {
    if (!SFX[name]) return false;
    if (!sfxEnabled) {
      if (!manual) return false;
      setSfxEnabled(true);
    }
    const now = performance.now();
    if (!manual && now - lastSfxAt < 650) return false;
    if (!manual && !audioUnlocked) return false;
    lastSfxAt = now;
    audioUnlocked = true;
    startAmbient();
    for (const [key, audio] of sfxAudios) {
      if (key !== name) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch (error) {
          // 忽略未加载完成的音频
        }
      }
    }
    const audio = getSfxAudio(name);
    if (!audio) return false;
    try {
      audio.currentTime = 0;
      audio.volume = SFX[name].volume;
      const promise = audio.play();
      if (promise && typeof promise.catch === 'function') promise.catch(() => {});
    } catch (error) {
      return false;
    }
    const button = $(`[data-sfx="${name}"]`);
    if (manual && button) {
      button.classList.add('is-playing');
      clearTimeout(button._sfxTimer);
      button._sfxTimer = setTimeout(() => button.classList.remove('is-playing'), 900);
    }
    return true;
  }

  function unlockSfxAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    if (sfxEnabled) startAmbient();
    if (pendingSectionSfx && sfxEnabled) {
      const name = pendingSectionSfx;
      pendingSectionSfx = null;
      playSfx(name);
    }
  }

  function setupSound() {
    sfxEnabled = readSfxPreference();
    pendingSectionSfx = sfxEnabled ? 'wow' : null;
    updateSoundUi();
    for (const name of Object.keys(SFX)) getSfxAudio(name);
    const bgm = ensureBgmAudio();
    if (!bgm.src) {
      bgm.src = BGM_TRACKS[0];
      bgm.load();
    }

    const toggle = $('#sound-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        const next = !sfxEnabled;
        setSfxEnabled(next);
        audioUnlocked = true;
        if (next) {
          startAmbient();
          playSfx('wow', { manual: true });
          showToast('音效已开启');
        } else {
          showToast('音效已关闭');
        }
      });
    }

    $$('.sfx-btn').forEach((button) => {
      button.addEventListener('click', () => {
        audioUnlocked = true;
        playSfx(button.dataset.sfx, { manual: true });
      });
    });

    ['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
      window.addEventListener(eventName, unlockSfxAudio, { passive: true, capture: true });
    });

    document.addEventListener('click', (event) => {
      const target = event.target.closest('button, a, summary, .switch, .series-toggle');
      if (!target || target.matches('[data-sfx]')) return;
      if (!sfxEnabled) return;
      audioUnlocked = true;
      playUiClick();
    }, true);

    const sections = Object.keys(SECTION_SFX)
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!('IntersectionObserver' in window) || !sections.length) return;

    const played = new Set();
    const sfxObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        if (played.has(id)) return;
        played.add(id);
        const name = SECTION_SFX[id];
        if (!name || !sfxEnabled) return;
        if (!audioUnlocked) {
          pendingSectionSfx = name;
          return;
        }
        playSfx(name);
      });
    }, { threshold: 0, rootMargin: '-18% 0px -64% 0px' });
    sections.forEach((section) => sfxObserver.observe(section));
  }

  function setupCopyButtons(reportText) {
    $$('[data-copy-report]').forEach((button) => {
      const original = button.innerHTML;
      button.addEventListener('click', async () => {
        const ok = await copyText(reportText);
        if (!ok) {
          selectReportText();
          showToast('已展开并选中战报文本，按 Ctrl+C 复制');
          return;
        }
        button.innerHTML = '<span>已复制 ✓</span>';
        button.classList.add('is-copied');
        showToast('战报已复制，去对线吧。');
        clearTimeout(button._copyTimer);
        button._copyTimer = setTimeout(() => {
          button.innerHTML = original;
          button.classList.remove('is-copied');
        }, 2000);
      });
    });
  }

  function init() {
    renderHero();
    renderVerdict();
    renderDuelTabs();
    renderDuel();
    renderMatrix();
    renderExtra();
    renderChartControls();
    renderChart();
    renderMethod();

    const reportText = buildReport();
    const replyText = buildReplyText();
    $('#report-preview').textContent = reportText;
    $('#reply-text').textContent = replyText;
    $('#generated-at').textContent = DATA.meta.capturedOn;
    $('#generated-at').setAttribute('datetime', DATA.meta.capturedOn);
    $('#footer-frames').textContent = fmtInt(DATA.meta.totals.frames);
    setupCopyButtons(reportText);
    setupReplyCopy(replyText);
    setupSound();

    $('#scenario-tabs').addEventListener('click', (event) => {
      const button = event.target.closest('[data-scenario]');
      if (!button) return;
      state.duelScenario = button.dataset.scenario;
      renderDuelTabs();
      renderDuel();
    });
    $('#metric-tabs').addEventListener('click', (event) => {
      const button = event.target.closest('[data-metric]');
      if (!button) return;
      state.duelMetric = button.dataset.metric;
      renderDuelTabs();
      renderDuel();
    });

    const vanillaToggle = $('#toggle-vanilla');
    vanillaToggle.addEventListener('change', () => {
      $('#matrix-table').classList.toggle('hide-vanilla', !vanillaToggle.checked);
    });

    $('#chart-scenario-tabs').addEventListener('click', (event) => {
      const button = event.target.closest('[data-chart-scenario]');
      if (!button) return;
      state.chartScenario = button.dataset.chartScenario;
      renderChartControls();
      renderChart();
    });
    $('#chart-metric-tabs').addEventListener('click', (event) => {
      const button = event.target.closest('[data-chart-metric]');
      if (!button) return;
      state.chartMetric = button.dataset.chartMetric;
      renderChartControls();
      renderChart();
    });
    $('#chart-series-toggles').addEventListener('change', (event) => {
      const input = event.target.closest('[data-series]');
      if (!input) return;
      state.chartVisible[input.dataset.series] = input.checked;
      const label = input.closest('.series-toggle');
      if (label) label.classList.toggle('is-active', input.checked);
      renderChart();
    });
    const svg = $('#frame-chart');
    svg.addEventListener('pointermove', handleChartPointer);
    svg.addEventListener('pointerleave', hideChartTooltip);
    svg.addEventListener('pointercancel', hideChartTooltip);

    const revealElements = $$('.reveal');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      revealElements.forEach((element) => observer.observe(element));
    } else {
      revealElements.forEach((element) => element.classList.add('in-view'));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
