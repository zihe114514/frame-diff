#!/usr/bin/env node
/**
 * 可选的本地验收脚本：无第三方依赖，使用 Edge headless + CDP。
 * 用法: node scripts/verify-site.mjs
 * 只读取/截图，不修改网站内容；截图写入 verification/。
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'verification');
fs.mkdirSync(OUT, { recursive: true });

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const browserPath = EDGE_CANDIDATES.find((candidate) => fs.existsSync(candidate));
if (!browserPath) throw new Error('没有找到 Edge / Chrome，可跳过此脚本。');

const port = 9377;
const profile = path.join(process.env.TEMP || ROOT, `framecourt-verify-${Date.now()}`);
const fileUrl = pathToFileURL(path.join(ROOT, 'index.html')).href;
const browser = spawn(browserPath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--disable-extensions', '--mute-audio',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1440,1200',
  'about:blank',
], { stdio: 'ignore' });

async function waitForPort() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (response.ok) return response.json();
    } catch { /* retry */ }
    await sleep(200);
  }
  throw new Error('等待浏览器调试端口超时');
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.events = new Map();
  }
  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(`${message.error.message} (${JSON.stringify(message.error.data || '')})`));
        else pending.resolve(message.result);
      } else if (message.method) {
        for (const handler of this.events.get(message.method) || []) handler(message.params);
      }
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, handler) {
    if (!this.events.has(method)) this.events.set(method, []);
    this.events.get(method).push(handler);
  }
  async evaluate(expression, awaitPromise = true) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Runtime.evaluate 异常');
    return result.result.value;
  }
  async screenshot(name) {
    const result = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(result.data, 'base64'));
  }
  async scrollTo(selector) {
    await this.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 74), behavior: 'instant' }); return el.getBoundingClientRect().top; })()`);
    await sleep(900);
  }
}

try {
  const targets = await waitForPort();
  const pageTarget = targets.find((target) => target.type === 'page') || targets[0];
  const cdp = new CDP(pageTarget.webSocketDebuggerUrl);
  await cdp.open();
  const errors = [];
  cdp.on('Runtime.exceptionThrown', (event) => errors.push(event.exceptionDetails?.text || 'exception'));
  cdp.on('Log.entryAdded', (entry) => { if (entry.level === 'error') errors.push(entry.text); });
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Page.navigate', { url: fileUrl });
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    await sleep(250);
    ready = await cdp.evaluate(`Boolean(document.querySelector('#verdict')) && Boolean(document.querySelector('.verdict-card'))`);
    if (ready) break;
  }
  if (!ready) throw new Error(`页面没有完成渲染：${fileUrl}`);
  await sleep(500);

  const initial = await cdp.evaluate(`(() => ({
    title: document.title,
    heroRatio: document.querySelector('#hero-ratio')?.textContent,
    heroFrames: document.querySelector('#hero-frames')?.textContent,
    verdictCards: document.querySelectorAll('.verdict-card').length,
    matrixRows: document.querySelectorAll('#matrix-body tr').length,
    methodCards: document.querySelectorAll('#method-grid .method-card').length,
    spotImages: document.querySelectorAll('.spot-frame img').length,
    receiptImages: document.querySelectorAll('.shot-card img').length,
    comebackImages: document.querySelectorAll('.comeback-shots img').length,
    featureGap: Boolean(document.querySelector('.feature-gap')),
    soundToggle: Boolean(document.querySelector('#sound-toggle')),
    sfxButtons: document.querySelectorAll('.sfx-btn').length,
    chartPaths: document.querySelectorAll('#frame-chart path.chart-series-path').length,
    reportLength: document.querySelector('#report-preview')?.textContent.length,
    bodyScrollHeight: document.body.scrollHeight,
    bodyScrollWidth: document.body.scrollWidth,
    viewportWidth: window.innerWidth,
    overflowX: document.body.scrollWidth > window.innerWidth,
  }))()`);
  console.log('INITIAL', JSON.stringify(initial));
  const reportCheck = await cdp.evaluate(`(() => {
    const text = document.querySelector('#report-preview')?.textContent || '';
    return {
      length: text.length,
      hasAverageWin: text.includes('平均帧 4 : 0'),
      hasCommentReply: text.includes('四、评论区反例'),
      hasSize: text.includes('三、体量 / 技术栈'),
      hasStableStandard: text.includes('504.4'),
      hasLawsuitLanguage: /法院|法律|代码同一性/.test(text),
      hasDeletedComment: text.includes('删评留档'),
    };
  })()`);
  console.log('REPORT_CHECK', JSON.stringify(reportCheck));

  await cdp.evaluate(`document.querySelector('.btn-copy').click()`);
  await sleep(450);
  const copyState = await cdp.evaluate(`(() => ({
    toast: document.querySelector('#toast')?.textContent,
    toastVisible: document.querySelector('#toast')?.classList.contains('is-visible'),
    buttonText: document.querySelector('.btn-copy')?.textContent.replace(/\\s+/g, ' ').trim(),
    detailsOpen: document.querySelector('.report-details')?.open,
    selectedLength: window.getSelection()?.toString().length || 0,
  }))()`);
  console.log('COPY_STATE', JSON.stringify(copyState));
  await sleep(2800);

  await cdp.evaluate(`document.querySelector('[data-copy-reply]').click()`);
  await sleep(450);
  const replyCopyState = await cdp.evaluate(`(() => ({
    toast: document.querySelector('#toast')?.textContent,
    buttonText: document.querySelector('[data-copy-reply]')?.textContent.replace(/\\s+/g, ' ').trim(),
    selectedLength: window.getSelection()?.toString().length || 0,
    replyLength: document.querySelector('#reply-text')?.textContent.length || 0,
  }))()`);
  console.log('REPLY_COPY_STATE', JSON.stringify(replyCopyState));
  await cdp.evaluate(`window.getSelection()?.removeAllRanges(); document.querySelector('.report-details')?.removeAttribute('open');`);
  await sleep(2800);

  for (const [name, selector] of [
    ['top', '#top'], ['verdict', '#verdict'], ['size-strip', '#size-strip'], ['feature-gap', '.feature-gap'], ['duel', '#duel'],
    ['matrix', '#matrix'], ['extra', '#extra'], ['reply', '#reply'], ['obit', '.obit'], ['shots', '.shots-block'], ['shot-4', '.shot-card:nth-child(4)'], ['comeback', '.comeback'], ['spot', '#spot'], ['spot-record', '.spot-record'], ['pulse', '#pulse'],
    ['method', '#method'], ['roast', '#roast'],
  ]) {
    await cdp.scrollTo(selector);
    await cdp.screenshot(name);
  }

  // 交互：切到 GL 全功能 + 1% Low，应显示 Dango 胜
  await cdp.scrollTo('#duel');
  await cdp.evaluate(`document.querySelector('#scenario-tabs [data-scenario="gl-full"]').click()`);
  await sleep(250);
  await cdp.evaluate(`document.querySelector('#metric-tabs [data-metric="low1Fps"]').click()`);
  await sleep(700);
  const duelDango = await cdp.evaluate(`(() => ({
    title: document.querySelector('#duel-content h3')?.textContent,
    verdict: document.querySelector('#duel-content .duel-verdict')?.textContent.replace(/\\s+/g, ' ').trim(),
    roast: document.querySelector('#duel-content .duel-roast')?.textContent.trim(),
    className: document.querySelector('#duel-content .duel-roast')?.className,
    bars: [...document.querySelectorAll('#duel-content .duel-bar-row')].map((row) => row.querySelector('.duel-bar-value')?.textContent.trim()),
  }))()`);
  console.log('DUEL_GL_FULL_LOW1', JSON.stringify(duelDango));
  await cdp.screenshot('duel-gl-full-low1');

  // 交互：矩阵隐藏原版
  const matrixToggle = await cdp.evaluate(`(() => {
    const input = document.querySelector('#toggle-vanilla');
    input.click();
    return { checked: input.checked, hidden: document.querySelector('#matrix-table').classList.contains('hide-vanilla') };
  })()`);
  console.log('MATRIX_TOGGLE', JSON.stringify(matrixToggle));

  // 交互：图表切到 GL 全功能 + P95，隐藏原版
  await cdp.scrollTo('#pulse');
  await cdp.evaluate(`document.querySelector('#chart-scenario-tabs [data-chart-scenario="gl-full"]').click()`);
  await cdp.evaluate(`document.querySelector('#chart-metric-tabs [data-chart-metric="p95Ms"]').click()`);
  await cdp.evaluate(`document.querySelector('#chart-series-toggles [data-series="vanilla"]').click()`);
  await sleep(700);
  const chartState = await cdp.evaluate(`(() => ({
    title: document.querySelector('#chart-title')?.textContent,
    sub: document.querySelector('#chart-sub')?.textContent,
    badge: document.querySelector('#chart-badge')?.textContent,
    paths: document.querySelectorAll('#frame-chart path.chart-series-path').length,
    peaks: document.querySelector('#chart-peaks')?.textContent.replace(/\\s+/g, ' ').trim(),
    note: document.querySelector('#chart-note')?.textContent,
  }))()`);
  console.log('CHART_GL_FULL_P95', JSON.stringify(chartState));
  await cdp.screenshot('pulse-gl-full-p95');

  // 移动端视口
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp.evaluate(`window.scrollTo(0, 0)`);
  await sleep(600);
  const mobile = await cdp.evaluate(`(() => ({ width: window.innerWidth, scrollWidth: document.body.scrollWidth, overflowX: document.body.scrollWidth > window.innerWidth }))()`);
  console.log('MOBILE', JSON.stringify(mobile));
  await cdp.screenshot('mobile-top');
  await cdp.scrollTo('#verdict');
  await cdp.screenshot('mobile-verdict');
  await cdp.scrollTo('#size-strip');
  await cdp.screenshot('mobile-size-strip');
  await cdp.scrollTo('.feature-gap');
  await cdp.screenshot('mobile-feature-gap');
  await cdp.scrollTo('#matrix');
  await cdp.screenshot('mobile-matrix');
  await cdp.scrollTo('#reply');
  await cdp.screenshot('mobile-reply');
  await cdp.scrollTo('.obit');
  await cdp.screenshot('mobile-obit');
  await cdp.scrollTo('.shots-block');
  await cdp.screenshot('mobile-shots');
  await cdp.scrollTo('.comeback');
  await cdp.screenshot('mobile-comeback');
  await cdp.scrollTo('#spot');
  await cdp.screenshot('mobile-spot');
  await cdp.scrollTo('#method');
  await cdp.screenshot('mobile-method');

  const soundTest = await cdp.evaluate(`(() => {
    const toggle = document.querySelector('#sound-toggle');
    const label = toggle?.querySelector('.sound-label');
    const before = { state: toggle?.dataset.state, label: label?.textContent };
    toggle?.click();
    const off = { state: toggle?.dataset.state, label: label?.textContent };
    toggle?.click();
    const on = { state: toggle?.dataset.state, label: label?.textContent };
    const laughButton = document.querySelector('[data-sfx="laugh"]');
    laughButton?.click();
    return {
      before,
      off,
      on,
      playing: laughButton?.classList.contains('is-playing'),
      audioCount: document.querySelectorAll('audio').length,
    };
  })()`);
  console.log('SOUND_TEST', JSON.stringify(soundTest));
  await sleep(900);

  console.log('ERRORS', JSON.stringify(errors));
  console.log('DONE', OUT);
} finally {
  browser.kill();
}
