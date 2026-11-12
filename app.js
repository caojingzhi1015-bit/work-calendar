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

// 内置种子数据：2026-10-16 ~ 2026-11-15（由 WorkBuddy 从聊天记录整理）
const SEED_START = '2026-10-16';
const SEED = {
  '2026-10-16': '接多笔粉丝通+写活动方案文档',
  '2026-10-17': '配多笔粉丝通+晚间两波分发',
  '2026-10-18': '接粉丝通+催中选名单+群内分发',
  '2026-10-19': '核算考勤+写三组活动文案',
  '2026-10-20': '提cc换绑+出盛典验收资料+定弹卡',
  '2026-10-21': '发矩阵返链+做AI艺人领域划转',
  '2026-10-22': '交AI艺人表格+接视频文案改写',
  '2026-10-23': '改文案贴短链+多波分发与转评返链',
  '2026-10-24': '群内分发+写10组转评+接粉丝通',
  '2026-10-25': '接连续五天8000粉丝通投放',
  '2026-10-26': '批量划转领域+写建联话术+算倍数',
  '2026-10-27': '写周年分发文案+更话题页+标进度',
  '2026-10-28': '占主持人+排超享购时间线+出细则表',
  '2026-10-29': '写超享购文案+梳理新场时间线',
  '2026-10-30': '改巡演长图+加logo+压图打包',
  '2026-10-31': '写超享购文案+发申请+深夜分发',
  '2026-11-02': '写彩蛋文案+截图分发+做电子票根页',
  '2026-11-03': '改弹卡格式发邮件+写超享购文案',
  '2026-11-04': '批量下发266份票根与中奖私信',
  '2026-11-05': '排查漏发私信+发生日弹卡邮件',
  '2026-11-06': '预占话题+写生日月文案并分发返链',
  '2026-11-07': '发返链+写空降文案+改图加字',
  '2026-11-08': '接两笔连续粉丝通投放',
  '2026-11-09': '申请栏目主持人+维护置顶与配图',
  '2026-11-10': '写8条彩蛋文案+截图并分发返链',
  '2026-11-11': '做评论区彩蛋图+调透明底打包',
  '2026-11-12': '接连续七天粉丝通+核算考勤天数'
};
const SEED_NOTE = {
  '2026-10-16': '接6档粉丝通；晚上出许愿口袋活动文档，细化分享方向并改截止至10.21 17点',
  '2026-10-17': '4笔粉丝通投放；23点后接群内分发任务',
  '2026-10-18': '催中选名单反馈；1.5万粉丝通临时取消，改2h粉条',
  '2026-10-19': '★记工时：「宝记得 / 算考勤」；下午写官微、官博、朋友圈三组文案，按「镇江站」口径重写',
  '2026-10-20': '手机号换绑提cc，扫码反复未成功至深夜；弹卡定10月31日17:30；出盛典验收资料',
  '2026-10-21': '先发9个官微返链；晚上做AI艺人领域划转、补歌手名单分类',
  '2026-10-22': 'AI艺人名单已贴文档；接三条视频文案改写+贴短链任务',
  '2026-10-23': '上午改文案贴短链发三官微；晚写10组直播回放转评并返链，深夜再一波群分发',
  '2026-10-24': '写10组直播回放转评文案；接连续四天5000粉丝通',
  '2026-10-25': '晚间接单',
  '2026-10-26': 'AI艺人划转列为最高优先级；扫码登综管后台、写建联私信、核算平台倍数、接两笔粉丝通',
  '2026-10-27': '写5组巡演周年分发文案并替换短链、更新高级话题页跳转并截图、标注划转进度、写建联话术',
  '2026-10-28': '前端申请主持人；倒推超享购时间线并出详细细则表',
  '2026-10-29': '写5组超享购文案+朋友圈短版；另梳理彩排open day时间线并与群内对齐',
  '2026-10-30': 'AI/PS换长图、补演出季logo、核对长图文案、紧急压至300k内并打包zip',
  '2026-10-31': '写3组超享购文案（补联合出品）、发主持人特殊申请邮件、出详细细则表、深夜两波分发',
  '2026-11-02': '写两组各5条彩蛋文案、登音乐人官微截图彩蛋、多波分发、写直播回顾转评；另做电子票根网页，批量私信被平台拦截',
  '2026-11-03': '核对弹卡尺寸并改视频格式、发邮件；晚写5组超享购文案；修透明底图',
  '2026-11-04': '20点起三人协同下发，反复核对昵称与票根，22:08发完',
  '2026-11-05': '凌晨排查漏发与被拦截私信、核对uid；下午发生日弹卡邮件',
  '2026-11-06': '提醒报名截止；预占话题+申请主持人；写6条生日月官微文案，多轮改稿后分发返链',
  '2026-11-07': '上午发返链；写超话空降文案并分发；给活动图加字排版；晚间集中分发',
  '2026-11-08': '连续7天1万 + 周一至周三每天3万',
  '2026-11-09': '走两个个人IP栏目主持人特殊申请、催协管、维护置顶与替换配图并截图',
  '2026-11-10': '写8条生日月文案引导主页彩蛋+点赞特效，登音乐人账号截图，分发返链',
  '2026-11-11': '做主页评论区彩蛋图，调红色应援色、透明底108×108，压画质后打包',
  '2026-11-12': '接连续7天粉丝通（前3天2万、后4天1万）；核算上月15至本月15考勤总天数'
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
