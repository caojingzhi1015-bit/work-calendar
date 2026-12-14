/* 工作日程日历 —— 单页应用（无构建、纯静态）
 * 1) 输入年月 → 自动生成「16 日 ~ 次月 15 日」日历
 * 2) 拖入微信导出的 .txt → 自动解析并按日归纳
 * 3) 可接 OpenAI 兼容大模型做高质量归纳（可选）
 * 4) 可从远端 daily.json 同步（WorkBuddy 更新后 push 到 GitHub 即生效）
 */
'use strict';

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const LS_DATA = 'wbcal:data:';
const LS_RAW = 'wbcal:raw:';
const LS_SET = 'wbcal:settings';

// 内置种子数据：2026-11-16 ~ 2026-12-15（由 WorkBuddy 从聊天记录整理）
const SEED_START = '2026-11-16';
const SEED = {
  '2026-11-16': '接账号换绑需求+核算三平台倍数',
  '2026-11-18': '更新最新倍数+确认考勤按30天报',
  '2026-11-20': '提cc+发弹卡邮件+定超享购时间线',
  '2026-11-21': '确认时间线+接5条生日月文案任务',
  '2026-11-22': '写5条生日月文案+出超享购细则表',
  '2026-11-23': '接7天粉丝通+走主持人申请+重交cc',
  '2026-11-24': '盯超享购返链+重提cc+写跨年音频玩法',
  '2026-11-25': '走认证+做去重汇总+筛发博+搜公益素材',
  '2026-11-29': '接连续三天5000粉丝通投放',
  '2026-11-30': '深夜矩阵分发+补短视频号新文案',
  '2026-12-01': '查领域+走cc+接7天8000粉丝通',
  '2026-12-02': '改海报logo+收抽卡物料图+构思歌单',
  '2026-12-03': '按序换12个logo+改投票长图交psd',
  '2026-12-10': '接5天粉丝通+准备继任交接',
  '2026-12-11': '发交接文档+约线上讲解',
  '2026-12-12': '直播转评分发+替换矩阵返链'
};
const SEED_NOTE = {
  '2026-11-16': '晚间接账号手机号/邮箱信息修改的cc需求并求扫码；22点后数小红书89条、抖音86条，复核微博为164条（对方给158）',
  '2026-11-18': '★记工时：「这个月考勤按30天报的！因为上个月没赶上，我下个月继续多报 补上个月没报上的数字」；晚间更新外站倍数：微博66/抖音40/小红书36，微博vs抖音1.65倍、微博vs小红书1.83倍；工作室微博163条',
  '2026-11-20': '群里对齐换绑手机/重置登录名密码需求，按手印无公章说明提cc并提交；发11月28日17:30弹卡邮件并接力认证邮件；两轮倒推超享购时间线（报名11.23 14:00起）；重算倍数并给出微博多发96条、外站隐藏32条；深夜接短视频号分发',
  '2026-11-21': '上午确认超享购时间周一再定；晚间接生日月活动文案任务，要求周一写5条左右，引导活动持续加码与上屏祝福，增加分享方向后再发一波',
  '2026-11-22': '上午重交cc；下午交5条生日月文案（定次日下午16点发）；排11.24 12:00起的超享购时间线；晚交详细细则表并两次复核配图',
  '2026-11-23': '上午核对锦鲤配图与社交状态栏并定时；问钉钉客服话题主持人入口、走特殊申请邮件与ht组邮件；接连续7天8000粉丝通；核对cc修改意见（入网证明/公函新手机号）并两次补交材料；写矩阵与朋友圈文案、维护置顶与协管',
  '2026-11-24': '确认上线后官微跟发+返链；发现公函仍是旧版、新邮箱已注册过微博，群里重新征集邮箱；下午扫码重提cc并确认修改与邮箱更新；晚间产出跨年音频挑战赛活动文案与活动说明（12.28–12.31，保底一条、鼓励加更，微博后台统一发布）',
  '2026-11-25': 'B站与微博全网检索带人像的公益画面，汇总5条链接；按要求录10s左右实际公益画面并发两段视频；另到公司走一单认证、做演出大赏艺人汇总去重表、筛选话题发博10条，并记下邮件申请与抄送人变更、后续同步超话群',
  '2026-11-29': '上午接单，连续3天每天5000粉丝通',
  '2026-11-30': '22:53接分发任务，按值班同学已发内容叉开、用新文案发短视频号；矩阵发满并回收14个账号返链，红人计划/影响力不发',
  '2026-12-01': '扫码登后台核查账号领域为音乐；接连续7天8000粉丝通；中午按新对接人扫码另走一条cc并提交；下午回学校上课',
  '2026-12-02': '接收关联微博主页图、抽卡页背景、卡背与多张卡面；按新logo包替换网易云logo（tme不变）并出海报效果图；晚间构思抽卡歌单，梳理原计划里唱过的5首歌+大合唱共6首',
  '2026-12-03': '新对接人给出12个账号的logo顺序与超话社区logo.psd；晚上改完投票长图，先发效果图确认后导入psd并交付',
  '2026-12-10': '接到继任人选，安排把整理文档先发、线下面对面教学与brief；另接连续5天7000粉丝通；下午到公司',
  '2026-12-11': '已把交接文档发给继任，下午另约时间线上讲一遍',
  '2026-12-12': '直播结束前快速转评，按改文案/加表情/避开指定账号的要求分发；其中一条已发，换成另一账号并回收4条返链'
};

/* 远端同步默认地址：GitHub raw（WorkBuddy 更新后 push 即生效） */
const DEFAULT_SYNC = 'https://raw.githubusercontent.com/caojingzhi1015-bit/work-calendar/main/data/daily.json';

let state = { start: '', end: '', days: {}, raw: {} };
let settings = {
  me: '', api: '', model: 'deepseek-chat', key: '', sync: DEFAULT_SYNC,
  theme: 'light', video: true
};

/* ---------------- 撤销栈（上一步 / 多步回退） ---------------- */
const UNDO_MAX = 40;
let undoStack = [];

/** 在改动前调用，返回本次快照的序号；传 label 用于提示 */
function snapshot(label) {
  undoStack.push({
    label: label || '操作',
    start: state.start,
    days: JSON.parse(JSON.stringify(state.days)),
    raw: JSON.parse(JSON.stringify(state.raw || {}))
  });
  if (undoStack.length > UNDO_MAX) undoStack.shift();
  updateUndoBtn();
  return undoStack.length;
}

function undo() {
  const s = undoStack.pop();
  if (!s) { toast('没有可撤销的操作了'); return; }
  if (s.start && s.start !== state.start) {   // 快照属于别的周期，先切回去
    const mv = s.start.slice(0, 7);
    const p = periodOf(mv);
    $('monthPick').value = mv;
    state.start = fmt(p.s); state.end = fmt(p.e);
  }
  state.days = s.days;
  state.raw = s.raw || {};
  savePeriod(); draw(); updateUndoBtn();
  toast('已退回：' + s.label);
}

function updateUndoBtn() {
  const b = $('btnUndo');
  if (!b) return;
  const n = undoStack.length;
  b.disabled = n === 0;
  b.textContent = n ? `↩ 上一步 ${n}` : '↩ 上一步';
  b.title = n ? `撤销：${undoStack[n - 1].label}（Ctrl/⌘ + Z）` : '没有可撤销的操作';
}

/* ---------------- 基础工具 ---------------- */
const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };
const $ = (id) => document.getElementById(id);

function periodOf(monthVal) {
  const [y, m] = monthVal.split('-').map(Number);
  return { s: new Date(y, m - 1, 16), e: new Date(y, m, 15) };
}
function currentMonthVal() {
  const now = new Date();
  return now.getDate() >= 16
    ? `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
    : (() => { const p = new Date(now.getFullYear(), now.getMonth() - 1, 1); return `${p.getFullYear()}-${pad(p.getMonth() + 1)}`; })();
}
function toast(msg, undoFn) {
  const t = $('toast');
  t.textContent = '';
  t.appendChild(document.createTextNode(msg));
  if (typeof undoFn === 'function') {
    const b = document.createElement('button');
    b.className = 'undo'; b.textContent = '撤销';
    b.onclick = () => { undoFn(); t.classList.remove('show'); };
    t.appendChild(b);
  }
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), undoFn ? 5000 : 2200);
}

/* ---------------- 外观（主题 / 动态背景） ---------------- */
function applyLook() {
  const theme = settings.theme === 'dark' ? 'dark' : 'light';
  settings.theme = theme;
  document.documentElement.dataset.theme = theme;
  document.body.classList.toggle('novideo', !settings.video);

  document.querySelectorAll('#themeSeg .segbtn').forEach((b) => {
    b.classList.toggle('on', b.dataset.theme === theme);
  });
  const vb = $('btnVideo');
  if (vb) {
    vb.textContent = settings.video ? '◐ 背景' : '◌ 背景';
    vb.classList.toggle('on', !!settings.video);
  }
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f7f9fc' : '#003561');
}

/* ---------------- 存储 ---------------- */
function loadPeriod(start) {
  try {
    const d = JSON.parse(localStorage.getItem(LS_DATA + start) || 'null');
    const r = JSON.parse(localStorage.getItem(LS_RAW + start) || 'null');
    if (d) { state.days = d; state.raw = r || {}; return true; }
  } catch (e) { /* ignore */ }
  state.days = {}; state.raw = {};
  return false;
}
function savePeriod() {
  try {
    localStorage.setItem(LS_DATA + state.start, JSON.stringify(state.days));
    localStorage.setItem(LS_RAW + state.start, JSON.stringify(state.raw));
  } catch (e) { toast('本地存储写入失败'); }
}
function loadSettings() {
  try { Object.assign(settings, JSON.parse(localStorage.getItem(LS_SET) || '{}')); } catch (e) { }
}
function saveSettings() { localStorage.setItem(LS_SET, JSON.stringify(settings)); }

/* ---------------- 渲染 ---------------- */
function render() {
  const { s, e } = periodOf($('monthPick').value);
  state.start = fmt(s); state.end = fmt(e);
  if (!loadPeriod(state.start)) {
    if (state.start === SEED_START) {
      Object.keys(SEED).forEach((k) => { state.days[k] = { text: SEED[k], work: true, note: SEED_NOTE[k] || '' }; });
    } else {
      tryRemote();
    }
  }
  draw();
}

let lastDrawn = null;
function draw() {
  const grid = $('grid');
  // 换周期时做入场动画，同周期内重绘不再抖
  const stagger = lastDrawn !== state.start;
  lastDrawn = state.start;
  grid.innerHTML = '';
  const today = fmt(new Date());
  const s = new Date(state.start + 'T00:00:00');
  const e = new Date(state.end + 'T00:00:00');
  const cells = [];
  for (let d = new Date(s.getTime()); d <= e; d = addDays(d, 1)) cells.push(new Date(d.getTime()));

  let row = null;
  cells.forEach((d, i) => {
    if (i % 7 === 0) { row = document.createElement('div'); row.className = 'week'; grid.appendChild(row); }
    const k = fmt(d);
    if (k < state.start || k > state.end) { const v = document.createElement('div'); v.className = 'cell void'; row.appendChild(v); return; }
    const rec = state.days[k] || {};
    const text = (rec.text || '').trim();
    const wd = d.getDay();
    const div = document.createElement('div');
    div.className = 'cell' + (wd === 0 || wd === 6 ? ' we' : '')
      + (text ? ' filled' : '') + (k === today ? ' todaybox' : '');
    div.dataset.date = k;
    if (rec.note) div.title = rec.note;
    if (stagger) { div.style.animation = `fade-rise .5s cubic-bezier(.22,.8,.28,1) ${Math.min(i, 20) * 16}ms both`; }
    const label = d.getDate() === 1 ? `${d.getMonth() + 1}月1日` : String(d.getDate());
    div.innerHTML = `<div class="dhead"><span class="dnum${k === today ? ' today' : ''}">${label}</span>`
      + `<span class="wd">${WEEK[wd]}</span></div>`
      + (text
        ? `<div class="ev${String(rec.note || '').includes('★') ? ' star' : ''}">${escapeHtml(text)}</div>`
        : `<div class="ev empty">—</div>`)
      + (text ? `<span class="delx" data-del="${k}" title="删除这天">×</span>` : '');
    attachCell(div, k, !!text);
    row.appendChild(div);
  });

  // 统计：出勤 = 有内容的天数（手动新增也要计入，不依赖「记工时」是否勾选）
  let filled = 0, last = state.start;
  Object.keys(state.days).sort().forEach((k) => {
    const r = state.days[k];
    if (String(r.text || '').trim()) { filled++; last = k; }
  });
  $('statWork').textContent = filled;
  $('statRange').textContent = `${state.start.replace(/-/g, '.')} – ${last.replace(/-/g, '.')}`;
  $('statSub').textContent = `共 ${cells.length} 天 · 已记录 ${filled} 天`;
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/* ---------------- 单元格交互：点击编辑 / 长按删除 ---------------- */
const LONG_MS = 480;

function attachCell(el, date, hasText) {
  let timer = null, fired = false, moved = false, sx = 0, sy = 0;

  const start = (e) => {
    if (e.button === 2) return;              // 右键不处理
    fired = false; moved = false;
    sx = e.clientX || 0; sy = e.clientY || 0;
    if (hasText) el.classList.add('pressing');
    clearTimeout(timer);
    timer = setTimeout(() => {
      fired = true;
      el.classList.remove('pressing');
      if (navigator.vibrate) { try { navigator.vibrate(18); } catch (x) { } }
      askDelete(date);
    }, LONG_MS);
  };
  const cancel = () => { clearTimeout(timer); el.classList.remove('pressing'); };

  el.addEventListener('pointerdown', start);
  el.addEventListener('pointermove', (e) => {
    if (Math.abs((e.clientX || 0) - sx) > 10 || Math.abs((e.clientY || 0) - sy) > 10) { moved = true; cancel(); }
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, cancel));
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (hasText) askDelete(date); });
  el.addEventListener('click', (e) => {
    if (e.target && e.target.dataset && e.target.dataset.del) return;   // 点小叉
    if (fired) { fired = false; return; }                               // 长按后不弹编辑
    openEditor(date);
  });
  const x = el.querySelector('.delx');
  if (x) x.addEventListener('click', (e) => { e.stopPropagation(); askDelete(date); });
}

/* 删除确认 */
let pendingDel = null;
function askDelete(date) {
  const rec = state.days[date];
  const text = String((rec && rec.text) || '').trim();
  if (!text) { toast('这天本来就是空的'); return; }
  pendingDel = date;
  const d = new Date(date + 'T00:00:00');
  $('dcTitle').textContent = `删除 ${d.getMonth() + 1} 月 ${d.getDate()} 日？`;
  $('dcVal').textContent = text;
  $('delcfm').classList.add('show');
}
$('dcNo').onclick = () => { $('delcfm').classList.remove('show'); pendingDel = null; };
$('dcYes').onclick = () => {
  const date = pendingDel;
  $('delcfm').classList.remove('show'); pendingDel = null;
  if (!date || !state.days[date]) return;
  doDelete(date);
};
$('delcfm').addEventListener('click', (e) => { if (e.target === $('delcfm')) $('delcfm').classList.remove('show'); });

function doDelete(date) {
  const d = new Date(date + 'T00:00:00');
  const mark = snapshot(`删除 ${d.getMonth() + 1}月${d.getDate()}日`);
  delete state.days[date];
  if (state.raw && state.raw[date]) delete state.raw[date];
  savePeriod(); draw();
  toast(`已删除 ${d.getMonth() + 1}月${d.getDate()}日`, () => {
    if (undoStack.length === mark) undo();
  });
}

/* ---------------- 编辑单日 ---------------- */
let editing = null;
function openEditor(date) {
  editing = date;
  const r = state.days[date] || {};
  $('edTitle').textContent = `${date}（${WEEK[new Date(date + 'T00:00:00').getDay()]}）`;
  $('edText').value = r.text || '';
  $('edWork').checked = !!r.work;
  $('edNote').value = r.note || '';
  const msgs = state.raw[date] || [];
  $('edRaw').textContent = msgs.length
    ? msgs.slice(0, 40).map((m) => `${m.time} ${m.sender}：${m.text}`).join('\n')
    : '（这天没有导入聊天记录原文）';
  $('editor').classList.add('show');
}
$('edCancel').onclick = () => $('editor').classList.remove('show');
$('edSave').onclick = () => {
  if (!editing) return;
  const t = $('edText').value.trim();
  snapshot(`编辑 ${editing.slice(5).replace('-', '/')}`);
  if (t) state.days[editing] = { text: t, work: $('edWork').checked, note: $('edNote').value.trim() };
  else delete state.days[editing];
  savePeriod(); draw(); $('editor').classList.remove('show');
  toast('已保存');
};
$('edDel').onclick = () => {
  if (!editing) return;
  const date = editing;
  $('editor').classList.remove('show');
  askDelete(date);
};

/* ---------------- 微信 txt 解析 ---------------- */
const RE_DATE = /^\s*(\d{4})年(\d{1,2})月(\d{1,2})日\s+(\d{1,2}):(\d{2})/;
function parseWechat(txt) {
  const lines = txt.replace(/^﻿/, '').split(/\r?\n/);
  const out = {};
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(RE_DATE);
    if (!m) continue;
    const date = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    const sender = (lines[i - 1] || '').trim() || '?';
    const time = `${pad(m[4])}:${m[5]}`;
    const buf = [];
    let j = i + 1;
    while (j < lines.length && !RE_DATE.test(lines[j])) { const t = lines[j].trim(); if (t) buf.push(t); j++; }
    const text = buf.join(' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    (out[date] = out[date] || []).push({ sender, time, text });
    i = j - 1;
  }
  return out;
}

const ACTION = /整理|分发|邮件|配置|粉丝通|粉条|物料|图包|视频|cut|剪|填|写|提|排查|维护|对接|筛选|做|核对|统计|申请|弹卡|话题页|海报|录屏|排期|值守|投放|替换|梳理|改|检查|发送|下载|上传|跟进|预约|发布|置顶|加|确认/;
const WORKHIT = /(工时|记上|算上|工作时长|值守|值班|考勤|记得算|工作天数|算工作|你该工作|记录工作)/;

function guessSummary(msgs, me) {
  if (!msgs || !msgs.length) return '';
  let who = me;
  if (!who) {
    const cnt = {};
    msgs.forEach((m) => { cnt[m.sender] = (cnt[m.sender] || 0) + 1; });
    who = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  }
  let best = '', score = -1;
  msgs.forEach((m) => {
    if (me && m.sender !== me) return;
    let t = m.text.replace(/https?:\/\/\S+/g, '').replace(/\[[^\]]{1,8}\]/g, '').trim();
    if (/^#/.test(t) || t.length < 4) return;
    let s = 0;
    if (ACTION.test(t)) s += 2;
    if (t.length >= 6 && t.length <= 30) s += 1;
    if (s > score) { score = s; best = t; }
  });
  if (!best) {
    const any = msgs.map((m) => m.text).find((t) => t && t.length > 4 && !/^#/.test(t) && !/^https?:/.test(t));
    best = any || '';
  }
  return best.slice(0, 20);
}
function workNoteOf(msgs) {
  const hit = msgs.find((m) => WORKHIT.test(m.text));
  return hit ? hit.text.replace(/\s+/g, ' ').slice(0, 40) : '';
}

/* ---------------- 文件导入 ---------------- */
let pending = null;   // {byDate, file}

function onFile(file) {
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    const txt = String(rd.result || '');
    if (/\.json$/i.test(file.name) || txt.trim().startsWith('{')) {
      try {
        const j = JSON.parse(txt);
        const days = j.days || j;
        if (days && typeof days === 'object') {
          snapshot('导入 daily.json');
          Object.keys(days).forEach((k) => {
            const v = days[k];
            state.days[k] = (typeof v === 'string') ? { text: v, work: !!v, note: '' } : v;
          });
          savePeriod(); draw(); toast('已导入 JSON 数据');
          return;
        }
      } catch (e) { toast('JSON 解析失败'); return; }
    }
    const byDate = parseWechat(txt);
    const keys = Object.keys(byDate);
    if (!keys.length) { toast('没解析到聊天记录，确认是否为微信导出的 txt'); return; }
    pending = { byDate };
    showPreview(byDate);
  };
  rd.readAsText(file, 'utf-8');
}

function showPreview(byDate) {
  const dates = Object.keys(byDate).sort().filter((d) => d >= state.start && d <= state.end);
  const box = $('pvList'); box.innerHTML = '';
  if (!dates.length) { toast('该文件的日期不落在当前周期内'); }
  dates.forEach((d) => {
    const msgs = byDate[d];
    const g = guessSummary(msgs, settings.me);
    const row = document.createElement('div'); row.className = 'pvrow';
    row.innerHTML = `<div class="d">${d.slice(5)}<div class="cnt">${msgs.length} 条</div></div>`
      + `<div><input type="text" data-d="${d}" value="${escapeHtml(g)}" maxlength="40"></div>`;
    box.appendChild(row);
  });
  $('pvMeta').textContent = `共解析 ${Object.keys(byDate).length} 天，其中 ${dates.length} 天落在当前周期（${state.start} ~ ${state.end}）。确认后填入日历。`;
  $('preview').classList.add('show');
}

$('pvCancel').onclick = () => { pending = null; $('preview').classList.remove('show'); };
$('pvGuess').onclick = () => {
  document.querySelectorAll('#pvList input').forEach((inp) => {
    const d = inp.dataset.d;
    inp.value = guessSummary(pending.byDate[d], settings.me).slice(0, 20);
  });
};
$('pvApply').onclick = () => {
  if (!pending) return;
  snapshot('导入聊天记录并填入');
  document.querySelectorAll('#pvList input').forEach((inp) => {
    const d = inp.dataset.d;
    const t = inp.value.trim();
    if (!t) return;
    const msgs = pending.byDate[d] || [];
    const note = workNoteOf(msgs);
    state.days[d] = { text: t.slice(0, 20), work: true, note: note ? (WORKHIT.test(note) && !note.startsWith('★') ? '★记工时：' + note : note) : '' };
  });
  Object.keys(pending.byDate).forEach((d) => {
    if (d >= state.start && d <= state.end) state.raw[d] = pending.byDate[d];
  });
  savePeriod(); draw();
  $('preview').classList.remove('show'); pending = null;
  toast('已填入日历');
};

/* ---------------- AI 归纳 ---------------- */
async function aiOne(date, msgs) {
  const body = msgs.slice(0, 60).map((m) => `${m.time} ${m.sender}：${m.text}`).join('\n').slice(0, 3500);
  const prompt = `下面是某人在工作中一天的微信聊天记录。请用不超过 20 个汉字，概括"我"这一天主要做了什么工作。
要求：
1. 只输出一句话，不要引号、不要句号、不要日期、不要解释
2. 不要出现任何人名、艺人名、明星名，只写动作和事物，例如"做大屏物料包：图+视频+GIF"
3. 用中文，20 字以内

聊天记录：
${body}`;
  const r = await fetch(settings.api, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.key },
    body: JSON.stringify({ model: settings.model, messages: [{ role: 'user', content: prompt }], temperature: 0.3 })
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  let t = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
  t = t.replace(/^["'“”「]|["'“”」]$/g, '').replace(/[。.！!]$/, '').trim();
  return t.slice(0, 20);
}

async function runAI() {
  const dates = Object.keys(state.raw).sort().filter((d) => d >= state.start && d <= state.end);
  if (!dates.length) { toast('先导入聊天记录，再进行 AI 归纳'); return; }
  if (!settings.api || !settings.key) { toast('请先在设置里填 AI 接口地址和 Key'); $('settings').classList.add('show'); return; }
  const btn = $('btnAI'); btn.disabled = true;
  snapshot('AI 归纳');
  let done = 0, fail = 0;
  const queue = dates.slice();
  async function worker() {
    while (queue.length) {
      const d = queue.shift();
      try {
        const t = await aiOne(d, state.raw[d] || []);
        if (t) {
          const note = workNoteOf(state.raw[d] || []);
          state.days[d] = { text: t, work: true, note: note ? '★记工时：' + note : (state.days[d] && state.days[d].note) || '' };
        }
      } catch (e) { fail++; }
      done++;
      btn.textContent = `AI ${done}/${dates.length}`;
      if (done % 3 === 0) { savePeriod(); draw(); }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  savePeriod(); draw(); updateUndoBtn();
  btn.disabled = false; btn.textContent = 'AI 归纳';
  toast(fail ? `完成，${fail} 天失败（检查 Key / 网络）` : `已用 AI 归纳 ${dates.length} 天`);
}

/* ---------------- 同步 / 导出 ---------------- */
async function tryRemote() {
  const url = settings.sync || DEFAULT_SYNC;
  try {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now());
    if (!r.ok) return;
    const j = await r.json();
    const days = j.days || j;
    const st = (j.meta && j.meta.start) || Object.keys(days).sort()[0];
    if (st !== state.start) return;
    Object.keys(days).forEach((k) => {
      const v = days[k];
      state.days[k] = (typeof v === 'string') ? { text: v, work: !!v, note: '' } : v;
    });
    savePeriod(); draw();
    stampSync();
    $('syncState').textContent = '已从远端同步';
  } catch (e) { /* file:// 或离线时静默 */ }
}

function stampSync() {
  const n = new Date();
  $('syncState').textContent = `上次同步 ${pad(n.getHours())}:${pad(n.getMinutes())}`;
}

async function doSync() {
  if (!settings.sync) settings.sync = DEFAULT_SYNC;
  try {
    const r = await fetch(settings.sync + (settings.sync.includes('?') ? '&' : '?') + 't=' + Date.now());
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const days = j.days || j;
    const st = (j.meta && j.meta.start) || Object.keys(days).sort()[0];
    if (st !== state.start) { toast(`远端是 ${st} 的数据，与当前周期不一致`); return; }
    snapshot('同步远端数据');
    Object.keys(days).forEach((k) => {
      const v = days[k];
      state.days[k] = (typeof v === 'string') ? { text: v, work: !!v, note: '' } : v;
    });
    savePeriod(); draw(); stampSync(); toast('同步完成');
  } catch (e) { toast('同步失败：' + e.message); }
}

function doExport() {
  const payload = { meta: { start: state.start, end: state.end, title: '工作日程日历' }, days: state.days };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `daily_${state.start}_${state.end}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('已导出 daily.json');
}

/* ---------------- 一键导出截图（Canvas 绘制，离线可用） ---------------- */
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function wrapText(ctx, text, maxW) {
  const lines = []; let line = '';
  for (const ch of String(text)) {
    if (ctx.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; }
    else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}
function captureShot() {
  const cv = document.createElement('canvas');
  const ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) { toast('当前环境不支持截图'); return; }
  const light = (document.documentElement.dataset.theme || 'light') === 'light';
  const C = light
    ? { page: '#f5f7fb', card: 'rgba(16,32,64,.04)', cardLine: 'rgba(16,32,64,.07)',
        cardFill: 'rgba(27,102,214,.09)', cardFillLine: 'rgba(27,102,214,.30)',
        fg: '#1a2230', muted: '#6b7484', pri: '#1b66d6',
        evBg: 'rgba(46,110,220,.14)', evInk: '#14509f', starBg: 'rgba(46,110,220,.26)',
        red: '#e0413f' }
    : { page: '#04263f', card: 'rgba(255,255,255,.05)', cardLine: 'rgba(255,255,255,.10)',
        cardFill: 'rgba(127,178,255,.14)', cardFillLine: 'rgba(127,178,255,.32)',
        fg: '#eef3f9', muted: '#9fb0c8', pri: '#7fb2ff',
        evBg: 'rgba(120,175,255,.22)', evInk: '#dcebff', starBg: 'rgba(120,175,255,.40)',
        red: '#ff6b6b' };
  const F = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif';

  const s = new Date(state.start + 'T00:00:00');
  const e = new Date(state.end + 'T00:00:00');
  const cells = [];
  for (let d = new Date(s.getTime()); d <= e; d = addDays(d, 1)) cells.push(new Date(d.getTime()));
  const cols = 7, rowsN = Math.ceil(cells.length / cols);
  const pad = 34, gap = 12, cellW = 168, cellH = 132;
  const W = pad * 2 + cols * cellW + (cols - 1) * gap;
  const bannerH = 84;
  // 与 draw() 口径一致：出勤 = 有内容的天数
  let filled = 0;
  Object.keys(state.days).sort().forEach((k) => {
    const r = state.days[k];
    if (String(r.text || '').trim()) filled++;
  });
  const work = filled;
  const H = pad + bannerH + 18 + rowsN * (cellH + gap) + pad;
  const dpr = Math.min(2, window.devicePixelRatio || 1) * 2;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = C.page; ctx.fillRect(0, 0, W, H);

  // 顶部出勤横幅
  let y = pad;
  roundRect(ctx, pad, y, W - pad * 2, bannerH, 22);
  ctx.fillStyle = light ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.06)';
  ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = C.cardLine; ctx.stroke();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = C.muted; ctx.font = '600 30px ' + F;
  ctx.fillText('出勤', pad + 30, y + bannerH / 2);
  const aw = ctx.measureText('出勤 ').width;
  ctx.fillStyle = C.pri; ctx.font = '700 48px ' + F;
  ctx.fillText(String(work), pad + 30 + aw, y + bannerH / 2 + 2);
  const nw = ctx.measureText(String(work)).width;
  ctx.fillStyle = C.muted; ctx.font = '600 22px ' + F;
  ctx.fillText(' 天', pad + 30 + aw + nw, y + bannerH / 2 + 2);
  ctx.textAlign = 'right'; ctx.fillStyle = C.muted; ctx.font = '500 18px ' + F;
  ctx.fillText(`${state.start.replace(/-/g, '.')} – ${state.end.replace(/-/g, '.')}`, W - pad - 30, y + bannerH / 2);
  y += bannerH + 18;

  const today = fmt(new Date());
  cells.forEach((d, i) => {
    const x = pad + (i % cols) * (cellW + gap);
    const cy = y + Math.floor(i / cols) * (cellH + gap);
    const k = fmt(d), rec = state.days[k] || {}, text = String(rec.text || '').trim();
    const wd = d.getDay(), isToday = k === today, isStar = String(rec.note || '').includes('★');
    roundRect(ctx, x, cy, cellW, cellH, 16);
    ctx.fillStyle = text ? C.cardFill : C.card; ctx.fill();
    ctx.lineWidth = isToday ? 2.4 : 1.4;
    ctx.strokeStyle = isToday ? C.red : (text ? C.cardFillLine : C.cardLine); ctx.stroke();

    // 日期 + 星期
    const label = d.getDate() === 1 ? `${d.getMonth() + 1}月1日` : String(d.getDate());
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    let numX = x + 15;
    if (isToday) {
      ctx.font = '700 20px ' + F; const tw = ctx.measureText(label).width;
      roundRect(ctx, x + 12, cy + 12, tw + 18, 26, 13);
      ctx.fillStyle = C.red; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(label, x + 21, cy + 30);
      numX = x + 12 + tw + 22;
    } else {
      ctx.font = '600 22px ' + F; ctx.fillStyle = C.fg; ctx.fillText(label, x + 15, cy + 32);
      numX = x + 15 + ctx.measureText(label).width + 8;
    }
    ctx.font = '500 12px ' + F; ctx.fillStyle = C.muted; ctx.fillText(WEEK[wd], numX, cy + 30);

    // 当日事项
    ctx.textBaseline = 'middle';
    if (text) {
      ctx.font = '500 13px ' + F;
      wrapText(ctx, text, cellW - 30).slice(0, 3).forEach((ln, idx) => {
        const lw = ctx.measureText(ln).width;
        const ey = cy + 56 + idx * 26;
        roundRect(ctx, x + 14, ey - 12, Math.min(lw + 18, cellW - 28), 22, 11);
        ctx.fillStyle = isStar ? C.starBg : C.evBg; ctx.fill();
        ctx.fillStyle = C.evInk; ctx.fillText(ln, x + 23, ey);
      });
    } else {
      ctx.font = '500 13px ' + F; ctx.fillStyle = C.muted; ctx.globalAlpha = .5;
      ctx.fillText('—', x + 15, cy + 62); ctx.globalAlpha = 1;
    }
  });

  cv.toBlob((blob) => {
    if (!blob) { toast('截图生成失败'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `工作日历_${state.start}_${state.end}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('已导出日历截图');
  }, 'image/png');
}

/* ---------------- 交互绑定 ---------------- */
function bind() {
  $('monthPick').value = currentMonthVal();
  $('monthPick').addEventListener('change', () => { render(); });

  $('btnDrop').onclick = () => $('fileInput').click();
  $('dropzone').onclick = (e) => { if (e.target !== $('fileInput')) $('fileInput').click(); };
  $('fileInput').addEventListener('change', (e) => onFile(e.target.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => $('dropzone').addEventListener(ev, (e) => {
    e.preventDefault(); $('dropzone').classList.add('over');
  }));
  ['dragleave', 'drop'].forEach((ev) => $('dropzone').addEventListener(ev, (e) => {
    e.preventDefault(); $('dropzone').classList.remove('over');
  }));
  $('dropzone').addEventListener('drop', (e) => { if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
  });

  $('btnAI').onclick = runAI;
  $('btnSync').onclick = doSync;
  $('btnExport').onclick = doExport;
  $('btnShot').onclick = captureShot;

  $('btnUndo').onclick = undo;
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && !e.shiftKey) {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;  // 输入框里交回浏览器
      e.preventDefault(); undo();
    }
  });

  document.querySelectorAll('#themeSeg .segbtn').forEach((b) => {
    b.onclick = () => { settings.theme = b.dataset.theme; saveSettings(); applyLook(); };
  });
  $('btnVideo').onclick = () => {
    settings.video = !settings.video;
    saveSettings(); applyLook();
    toast(settings.video ? '动态背景已开' : '动态背景已关');
  };

  $('btnSettings').onclick = () => {
    $('setMe').value = settings.me; $('setApi').value = settings.api;
    $('setModel').value = settings.model; $('setKey').value = settings.key;
    $('setSync').value = settings.sync || DEFAULT_SYNC; $('settings').classList.add('show');
  };
  $('setSave').onclick = () => {
    settings.me = $('setMe').value.trim(); settings.api = $('setApi').value.trim();
    settings.model = $('setModel').value.trim() || 'deepseek-chat';
    settings.key = $('setKey').value.trim(); settings.sync = $('setSync').value.trim();
    saveSettings(); $('settings').classList.remove('show'); toast('设置已保存');
  };
  $('setClear').onclick = () => {
    if (!confirm('清空当前周期的全部内容？（之后还能用「上一步」退回）')) return;
    snapshot('清空周期');
    state.days = {}; state.raw = {}; savePeriod(); draw();
    $('settings').classList.remove('show'); toast('已清空');
  };
  document.querySelectorAll('.modal').forEach((m) => {
    m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('show'); });
  });
}

/* ---------------- 启动 ---------------- */
loadSettings();
applyLook();
bind();
render();
updateUndoBtn();
