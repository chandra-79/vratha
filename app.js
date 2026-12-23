/* Counting, the vow's days, recordings and dialogs. The data rules are in practices.js. */
const $ = id => document.getElementById(id);
const el = (tag, text, props = {}) => { const e = document.createElement(tag); if (text != null) e.textContent = text; Object.assign(e, props); return e; };
const whole = t => t.replace(/ (?=[।॥])/g, '\u00a0'); // a verse mark never sits alone on a line
const many = (n, one, more = one + 's') => n.toLocaleString() + ' ' + (n === 1 ? one : more);
const LOCK = 'vratha-practice-write', MALA = 108;
const practiceLock = action => navigator.locks ? navigator.locks.request(LOCK, action) : Promise.resolve().then(action);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const tell = (what, x) => globalThis.Chiku?.hear(what, x); // the helper, once it has loaded

let state = {}, config = NEW_CONFIG, lastRaw, undoEntry = null, saveFailed = false;
let preferences = {};
try { preferences = JSON.parse(localStorage.getItem('vratha_preferences')) || {}; } catch (_) {}
const savePreferences = () => { try { localStorage.setItem('vratha_preferences', JSON.stringify(preferences)); } catch (_) {} };

// ── Dates ──
function todayISO() { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }
function fmtDate(iso, long) { return iso ? new Date(iso + 'T12:00').toLocaleDateString(undefined, long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' }) : ''; }
function validISODate(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v + 'T00:00:00Z')) && dayISO(dayNumber(v)) === v; }

// ── Reading and saving ──
function readState(id = activePractice) {
  const key = practiceStorageKey(id);
  let raw = null; try { raw = localStorage.getItem(key); } catch (_) {}
  if (id === activePractice) lastRaw = raw;
  if (!raw) return {};
  try { const st = JSON.parse(raw); if (st && typeof st === 'object' && !Array.isArray(st)) return tidyState(st); } catch (_) {}
  try { localStorage.setItem(key + '_unreadable', raw); } catch (_) {} // never thrown away
  return {};
}
function saveState() {
  state.practiceId = activePractice; state.updatedAt = Date.now();
  try { const raw = JSON.stringify(state); localStorage.setItem(practiceStorageKey(activePractice), raw); lastRaw = raw; saveFailed = false; }
  catch (_) { saveFailed = true; }
  practiceUpdates?.postMessage({ practiceId: activePractice });
}
function load() { state = readState(); config = getPracticeConfig(state); }
// Picks up changes made in another tab. True when something changed.
function sync() {
  if (saveFailed) return false;
  let raw = null; try { raw = localStorage.getItem(practiceStorageKey(activePractice)); } catch (_) { return false; }
  if (raw === lastRaw) return false;
  load(); return true;
}

const pastConfig = a => validConfig(a.config) ? a.config : OLD_CONFIG;

// ── The vow ──
const day = d => state['d' + d];
const begun = () => { for (let d = 1; d <= config.days; d++) if (day(d)?.date) return true; return false; };
function todayIndex() { const t = todayISO(); for (let d = 1; d <= config.days; d++) if (day(d)?.date === t) return d; return null; }
const isFuture = d => Boolean(day(d)?.date) && day(d).date > todayISO();
const complete = d => dayIsComplete(day(d), config);
function dayStatus(d) {
  if (complete(d)) return 'complete';
  if (dayTotal(day(d)) || day(d)?.temple) return 'partial';
  return day(d)?.date && day(d).date < todayISO() ? 'missed' : 'future';
}
function layOut(start) { // gives every day its date, keeping anything already recorded
  state.config = { ...config };
  for (let d = 1; d <= config.days; d++) { state['d' + d] ??= { marks: NO_MARKS(config.chants), temple: false, date: '' }; day(d).date = addDays(start, d - 1); }
  state.datesFixed = true; state.sharedCountMigrated = true;
}
function missedDays() {
  const t = todayISO(), missed = []; let tail = 0;
  const past = []; for (let d = 1; d <= config.days; d++) if (day(d)?.date && day(d).date < t) past.push(d);
  for (const d of past) if (!complete(d)) missed.push(d);
  for (let i = past.length - 1; i >= 0 && !dayRecorded(day(past[i])); i--) tail++;
  return { missed, first: tail ? past[past.length - tail] : null, tail };
}

// Every change to one day goes through here: one at a time across tabs, with undo and the day's blessing.
async function changeDay(d, mutate, { message = 'Saved', undo = true, celebrate = true } = {}) {
  const id = activePractice, cycle = state.cycleId, goal = JSON.stringify(config);
  return practiceLock(() => {
    if (activePractice !== id) return false;
    sync();
    if (state.cycleId !== cycle || JSON.stringify(config) !== goal) { render(); toast('This vow changed in another tab. Please try again.'); return false; }
    if (!d || !day(d) || isFuture(d)) return false;
    const before = JSON.stringify(day(d)), was = complete(d);
    mutate(day(d));
    const after = JSON.stringify(day(d));
    if (before === after) return false;
    if (undo) undoEntry = { d, before, after, cycle, id };
    saveState(); render(); announce(message);
    if (!was && complete(d)) tell('complete');
    if (celebrate && !was && complete(d)) { let all = true; for (let i = 1; i <= config.days; i++) if (!complete(i)) { all = false; break; } if (all) finish(); else bless(d); }
    return true;
  });
}
async function undoLast() {
  await practiceLock(() => {
    sync(); const u = undoEntry; undoEntry = null;
    if (u && u.id === activePractice && u.cycle === state.cycleId && JSON.stringify(day(u.d)) === u.after) {
      stopAudio(); state['d' + u.d] = JSON.parse(u.before); saveState(); announce('Undone. ' + dayTotal(day(u.d)) + ' chants.');
    } else if (u) toast('That day changed elsewhere. Tap the day below to correct it.');
    render();
  });
}
// Changes to the whole plan can be taken back from the message that follows.
async function changePlan(action, message) {
  const id = activePractice; let before = null, ok = false;
  await practiceLock(() => {
    if (id !== activePractice) return; sync(); stopAudio(); before = JSON.stringify(state);
    if (action() === false) return;
    config = getPracticeConfig(state); undoEntry = null; ok = true; saveState();
  });
  if (!ok) return false;
  const after = lastRaw; render();
  if (message) toast(message, 9000, ['Undo', () => practiceLock(() => {
    if (id !== activePractice) return; sync();
    if (lastRaw !== after) { toast('Something was recorded since, so this was left as it is.'); return; }
    state = JSON.parse(before); config = getPracticeConfig(state); saveState(); render(); toast('Put back as it was.');
  })]);
  return true;
}

// ── Counting ──
let starting = null;
async function count(fromAudio) {
  if (!begun()) { starting ??= changePlan(() => { if (begun()) return false; layOut(todayISO()); }).finally(() => { starting = null; }); await starting; }
  const d = todayIndex(); if (!d) { render(); return false; }
  const ok = await changeDay(d, x => { if (x.date === todayISO()) setDayTotal(x, dayTotal(x) + 1, config.chants); }, { message: '' });
  if (!ok) return false;
  const n = dayTotal(day(d)), goal = n === config.chants, round = n % MALA === 0;
  if (!complete(d)) tell('count');
  if (navigator.vibrate && preferences.haptics) navigator.vibrate(goal ? [80, 80, 80] : round ? [60, 60, 60] : 18);
  if (goal && preferences.chime) bell();
  if (goal) announce(`${n} chants. Today’s goal is reached.`); else if (round) announce(`Mala ${n / MALA} complete`); else if (n % 27 === 0 || fromAudio) announce(String(n));
  if (!calm()) { const h = document.querySelector('.halo'); h.classList.remove('go'); void h.offsetWidth; h.classList.add('go'); }
  if (n === 1) navigator.storage?.persist?.().catch(() => {});
  return true;
}
function bell() {
  try {
    const C = window.AudioContext || window.webkitAudioContext, c = new C(), t = c.currentTime;
    [[528, .13, 2.6], [1056, .05, 1.7], [1584, .025, 1.1]].forEach(([f, v, s]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + s); o.connect(g).connect(c.destination); o.start(t); o.stop(t + s); });
    setTimeout(() => c.close(), 3000);
  } catch (_) {}
}

// ── Drawing the page ──
let beadKey = '', beads = [], artKey = '';
function drawMala() {
  const size = Math.min(config.chants, MALA), key = activePractice + size;
  if (key !== beadKey) {
    beadKey = key;
    const R = 184, gap = size > 60 ? .1 : .15, step = size > 1 ? (Math.PI * 2 - gap * 2) / (size - 1) : 0, r = Math.min(10.5, step ? R * step * .44 : 10.5);
    let s = `<circle class="thread" cx="200" cy="200" r="${R}"/>`;
    for (let i = 0; i < size; i++) { const a = size > 1 ? gap + i * step : Math.PI; s += `<circle class="bead" cx="${(200 + Math.sin(a) * R).toFixed(1)}" cy="${(200 - Math.cos(a) * R).toFixed(1)}" r="${r.toFixed(1)}"/>`; }
    $('malaArt').innerHTML = `<svg viewBox="-4 -4 408 408" aria-hidden="true"><defs><radialGradient id="beadOff" cx=".35" cy=".3" r=".8"><stop offset="0" class="b1"/><stop offset="1" class="b2"/></radialGradient><radialGradient id="beadOn" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffdf2"/><stop offset=".45" class="b3"/><stop offset="1" class="b4"/></radialGradient><radialGradient id="beadGuru" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a86"/><stop offset=".45" stop-color="#cf2a1c"/><stop offset="1" stop-color="#6d0c10"/></radialGradient></defs>${s}<path class="tassel" d="M200 27v23M195.500 28l-4.500 21M204.500 28l4.500 21M192 28l-7 17M208 28l7 17"/><rect class="cap" x="191" y="24" width="18" height="6" rx="3"/><circle class="guru" cx="200" cy="15" r="12"/></svg><span class="face"></span><span class="halo"></span>`;
    beads = [...$('malaArt').querySelectorAll('.bead')]; artKey = '';
  }
  const art = activePractice + (coverURL || '');
  if (art !== artKey) { artKey = art; const f = document.querySelector('.face'); f.replaceChildren(); if (coverURL) f.append(el('img', null, { src: coverURL, alt: '' })); else f.innerHTML = medallion(activePractice); }
}
function lightBeads(n) {
  const size = beads.length, lit = n >= config.chants && config.chants <= MALA ? size : n && n % size === 0 ? size : n % size;
  beads.forEach((b, i) => { b.classList.toggle('on', i < lit); b.classList.toggle('now', i === lit - 1); });
}
function setText(id, text) { const e = $(id); if (e.textContent !== text) e.textContent = text; }
const SCRIPTS = [['sa', 'देवनागरी (Sanskrit)'], ['te', 'తెలుగు (Telugu)'], ['kn', 'ಕನ್ನಡ (Kannada)'], ['ta', 'தமிழ் (Tamil)'], ['ml', 'മലയാളം (Malayalam)'], ['gu', 'ગુજરાતી (Gujarati)'], ['bn', 'বাংলা (Bengali)'], ['or', 'ଓଡ଼ିଆ (Odia)'], ['en', 'Plain English letters'], ['la', 'Roman with sound marks']];
const script = () => SCRIPTS.some(([k]) => k === preferences.script) ? preferences.script : 'sa';
const LANG = { en: 'sa-Latn', la: 'sa-Latn' };

function render() {
  const p = PRACTICES[activePractice], d = todayIndex(), x = d && day(d), n = x ? dayTotal(x) : 0, started = begun(), first = day(1)?.date;
  drawMala(); lightBeads(n);
  setText('practiceName', p.name);
  setText('count', n.toLocaleString());
  setText('goal', n > config.chants ? `today, ${n - config.chants} more than your goal of ${config.chants}` : `of ${config.chants}`);
  setText('when', d ? `Day ${d} of ${config.days}, ${fmtDate(todayISO())}` : started ? (first > todayISO() ? `Begins ${fmtDate(first, true)}` : `${config.days} days, ended`) : 'Not begun yet');
  const rounds = Math.ceil(config.chants / MALA), waiting = x && n >= config.chants && config.templeRequired && !x.temple;
  setText('hint', !started ? 'Say the mantra once, then tap the beads. Your first tap begins today.' : !d ? '' : waiting ? 'All said. Record your temple visit to complete the day.' : n >= config.chants ? 'Today is complete. You can keep going if you wish.' : config.chants > MALA ? `Mala ${Math.floor(n / MALA) + 1} of ${rounds}, bead ${n % MALA} of ${MALA}` : n ? '' : 'Say it once, tap once.');
  $('mala').disabled = started && !d;
  $('mala').setAttribute('aria-label', p.name + ' beads. Count one chant');
  $('undo').disabled = !undoEntry;
  const ask = $('stageAsk'); ask.replaceChildren();
  const button = (text, act, main, tip) => { const b = el('button', text, { type: 'button', className: main ? 'main' : '' }); b.dataset.act = act; b.dataset.tip = tip; ask.append(b); };
  if (!started) { { button('Choose a vow', 'begin', false, 'Ready-made lengths, or your own. Tapping the beads also works.'); if (globalThis.Chiku?.invited()) button('First steps', 'intro', false, 'Four short steps. You can leave at any of them.'); } }
  else if (waiting) { button('Record temple visit', 'temple', true, 'The last thing today needs.'); }
  else if (!d && first > todayISO()) { button('Begin today instead', 'today', true, 'Moves every day of the vow so today is the first.'); }
  else if (!d) { button('Begin another vow', 'next', true, 'Keeps the finished vow and starts at day one.'); }

  const block = $('todayBlock'); block.hidden = !d;
  if (d) {
    $('temple').setAttribute('aria-pressed', String(x.temple));
    setText('templeNote', x.temple ? 'Recorded today. Tap to remove.' : config.templeRequired ? 'Needed to complete the day' : 'Record it if you went');
    if (noteFor !== activePractice + d + state.cycleId && !noteTimer) { noteFor = activePractice + d + state.cycleId; $('dailyNote').value = x.note || ''; setText('noteState', ''); }
  }
  renderDays(d); renderProgress(); renderNotices(d, started);
  $('listen').hidden = !audioReady; renderAudio(); tell('render');
}
function renderDays(today) {
  const box = $('days'); let done = 0, temples = 0;
  if (box.children.length !== config.days) box.replaceChildren(...Array.from({ length: config.days }, (_, i) => { const b = el('button', null, { type: 'button', className: 'day' }); b.dataset.day = i + 1; b.append(el('span', i + 1)); return b; }));
  for (let d = 1; d <= config.days; d++) {
    const b = box.children[d - 1], x = day(d), n = dayTotal(x), s = dayStatus(d);
    if (s === 'complete') done++; if (x?.temple) temples++;
    if (b.dataset.s !== s) b.dataset.s = s;
    b.style.setProperty('--part', Math.min(100, n / config.chants * 100) + '%');
    b.disabled = !x?.date || isFuture(d);
    b.setAttribute('aria-label', `Day ${d}, ${x?.date ? fmtDate(x.date) + ', ' : ''}${{ complete: 'complete', partial: 'started', missed: 'missed', future: d === today ? 'today' : 'to come' }[s]}, ${many(n, 'chant')}${x?.temple ? ', temple visited' : ''}`);
    if (d === today) b.setAttribute('aria-current', 'date'); else b.removeAttribute('aria-current');
  }
  setText('journeyTitle', `Your ${many(config.days, 'day')}`);
  setText('journeySummary', `${done} complete${temples ? `, ${many(temples, 'temple visit')}` : ''}. Tap a day to correct it.`);
}
function tallies() {
  const now = Array.from({ length: config.days }, (_, i) => day(i + 1)).filter(Boolean), past = (state.archives || []).flatMap(a => Object.values(a.days));
  const total = [...now, ...past].reduce((s, x) => s + dayTotal(x), 0), dates = new Set();
  for (const x of now) if (x.date && dayIsComplete(x, config)) dates.add(dayNumber(x.date));
  for (const a of state.archives || []) { const c = pastConfig(a); for (const x of Object.values(a.days)) if (x.date && dayIsComplete(x, c)) dates.add(dayNumber(x.date)); }
  let t = dayNumber(todayISO()), streak = 0, best = 0, run = 0, prev = null; if (!dates.has(t)) t--;
  while (dates.has(t)) { streak++; t--; }
  for (const n of [...dates].sort((a, b) => a - b)) { run = n === prev + 1 && prev !== null ? run + 1 : 1; prev = n; best = Math.max(best, run); }
  return { total, streak, best, done: now.filter(x => dayIsComplete(x, config)).length, temples: now.filter(x => x.temple).length, cycle: now.reduce((s, x) => s + dayTotal(x), 0) };
}
function sums(box, rows) { box.replaceChildren(...rows.map(([label, value]) => { const g = el('div'); g.append(el('dt', label), el('dd', value.toLocaleString())); return g; })); }
const STONES = [[108, '108'], [1008, '1,008'], [10008, '10,008'], [100000, 'one lakh'], [1000000, 'ten lakh'], [10000000, 'one crore']];
function renderProgress() {
  const t = tallies();
  sums($('sums'), [['Chants in all', t.total], ['Days in a row', t.streak], ['Longest run', t.best], ['Malas of 108', Math.floor(t.total / MALA)]]);
  const next = STONES.find(([n]) => t.total < n);
  setText('nextStone', next ? `On the way to ${next[1]}:` : 'One crore reached.'); setText('nextStoneLeft', next ? `${(next[0] - t.total).toLocaleString()} to go` : '');
  $('stoneFill').style.width = next ? t.total / next[0] * 100 + '%' : '100%';
  const base = dayNumber(todayISO()), said = []; const by = {}; for (let d = 1; d <= config.days; d++) if (day(d)?.date) by[day(d).date] = dayTotal(day(d));
  $('week').replaceChildren(...Array.from({ length: 7 }, (_, i) => { const iso = dayISO(base - 6 + i), n = by[iso] || 0, g = el('span'), bar = el('i'), name = new Date(iso + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' }); bar.style.setProperty('--h', Math.min(100, n / config.chants * 100) + '%'); g.append(el('b', n), bar, name); said.push(`${name} ${n}`); return g; }));
  $('week').setAttribute('aria-label', 'Chants in the last seven days: ' + said.join(', '));
}
function notice(title, text, actions) {
  const s = el('section', null, { className: 'notice' }), row = el('div', null, { className: 'row' });
  actions.forEach(([label, run, tip], i) => { const b = el('button', label, { type: 'button', className: i ? '' : 'main', onclick: run }); b.dataset.tip = tip; row.append(b); });
  s.append(el('h2', title), el('p', text), row); return s;
}
let noticeKey = '';
function renderNotices(d, started) {
  const list = [], m = started ? missedDays() : { missed: [] }, open = m.missed.filter(i => !(state.missedSeen >= day(i).date)), last = day(config.days)?.date, t = tallies();
  const over = started && !d && last && last < todayISO();
  const key = JSON.stringify([activePractice, state.cycleId, d, open, m.first, over, saveFailed, state.lastBackup, state.backupLater, t.done >= 3, d && dayTotal(day(d)) > 0, config]);
  if (key === noticeKey) return; noticeKey = key;
  if (saveFailed) list.push(notice('Your progress is not being saved', 'This browser is out of space or is in a private window. Save a copy now so nothing is lost.', [['Save a copy', () => act('backup'), 'A file you can bring back later.']]));
  if (open.length) {
    const acts = [['I said them, let me fill them in', () => openDay(open[0]), 'Opens the first missed day. Type what you said.']];
    if (m.first && (!d || !dayRecorded(day(d)))) acts.push([`Pick up at day ${m.first} today`, () => pickUp(m.first), 'Moves the remaining days so today is next. Nothing is lost.']);
    if (config.days + open.length <= 365) acts.push([`Add ${many(open.length, 'day')} at the end`, () => addAtEnd(open.length), 'Your vow ends a little later and keeps its full length.']);
    acts.push(['Begin again from day 1', () => openPlan('next'), 'Keeps this vow in the list and starts fresh.'], ['Leave it and carry on', () => changePlan(() => { state.missedSeen = addDays(todayISO(), -1); }), 'Leaves those days as they are. I stop asking.']);
    list.push(notice(open.length === 1 ? `Day ${open[0]} was not completed` : `${open.length} days were not completed`, 'It happens to everyone. How would you like to go on?', acts));
  } else if (over) list.push(notice(`Your ${many(config.days, 'day')} have ended`, `${t.done} of ${config.days} days complete, ${many(t.cycle, 'chant')} said.`, [['See the summary', finish, 'Every chant and day of this vow on one page.'], ['Begin another vow', () => openPlan('next'), 'Keeps the finished vow and starts at day one.']]));
  const asked = [state.lastBackup?.slice(0, 10), state.backupLater].filter(Boolean).sort().at(-1);
  if (!saveFailed && t.done >= 3 && (!asked || dayNumber(todayISO()) - dayNumber(asked) >= 21)) list.push(notice('Keep a copy of your progress', 'It lives only in this browser. A copy takes a second and can be brought back on any phone.', [['Save a copy', () => act('backup-all'), 'Every practice in one file. It takes a second.'], ['Not now', () => changePlan(() => { state.backupLater = todayISO(); }), 'I ask again in three weeks.']]));
  $('notices').replaceChildren(...list);
}
const pickUp = f => changePlan(() => { const by = dayNumber(todayISO()) - dayNumber(day(f).date); for (let i = f; i <= config.days; i++) if (day(i).date) day(i).date = addDays(day(i).date, by); }, `Today is day ${f}.`);
const addAtEnd = k => changePlan(() => {
  const from = config.days, last = day(from).date, start = !todayIndex() && last < todayISO() ? addDays(todayISO(), -1) : last;
  state.config = { ...config, days: from + k }; for (let i = 1; i <= k; i++) state['d' + (from + i)] = { marks: NO_MARKS(config.chants), temple: false, date: addDays(start, i) };
  state.missedSeen = addDays(todayISO(), -1);
}, `${many(k, 'day')} added at the end.`);

// ── Messages ──
function announce(text) { if (text) $('live').textContent = text; }
let toastTimer;
function toast(text, ms = 3500, action) {
  const t = $('toast'), b = t.querySelector('button'); clearTimeout(toastTimer); hideToast();
  t.firstElementChild.textContent = text; b.hidden = !action; if (action) { b.textContent = action[0]; b.onclick = () => { hideToast(); action[1](); }; }
  t.hidden = false; const top = [...document.querySelectorAll('dialog[open]')].at(-1); (top || document.body).append(t);
  toastTimer = setTimeout(hideToast, ms);
}
function hideToast() { $('toast').hidden = true; }
const showToast = toast; // used by custom-practices.js
function ask(title, text, options) {
  return new Promise(done => {
    $('askTitle').textContent = title; $('askText').textContent = text; let answer = null;
    $('askRow').replaceChildren(...options.map(([label, value, cls = '']) => el('button', label, { type: 'button', className: cls, onclick: () => { answer = value; $('askDialog').close(); } })));
    $('askDialog').addEventListener('close', () => done(answer), { once: true }); $('askDialog').showModal();
  });
}
function openDialog(id) { const x = $(id); if (!x.open) x.showModal(); x.scrollTop = 0; }
document.querySelectorAll('dialog').forEach(x => {
  x.addEventListener('click', e => { if (e.target === x && !['customDialog', 'askDialog'].includes(x.id)) { const r = x.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) x.close(); } });
  x.addEventListener('close', () => { if (x.contains($('toast'))) document.body.append($('toast')); });
});

// ── The day's note ──
let noteFor = '', noteTimer = null, noteTarget = null;
async function saveNote() {
  if (!noteTimer) return; clearTimeout(noteTimer); noteTimer = null;
  const text = $('dailyNote').value, { d, id } = noteTarget; if (id !== activePractice) return;
  await changeDay(d, x => { if (text) x.note = text; else delete x.note; }, { message: '', undo: false, celebrate: false }); setText('noteState', saveFailed ? 'Could not save' : 'Saved');
}
$('dailyNote').addEventListener('input', () => { noteTarget ??= {}; noteTarget = { d: noteTimer ? noteTarget.d : todayIndex(), id: activePractice }; clearTimeout(noteTimer); noteTimer = setTimeout(saveNote, 700); setText('noteState', ''); });
$('dailyNote').addEventListener('blur', saveNote);

// ── Beginning, changing and ending a vow ──
const VOWS = [[7, 21, 'A first week'], [9, 108, 'Navaratri', 'nine nights'], [21, 21, '21 days'], [40, 108, '40 days'], [41, 108, 'Mandala', '41 days'], [48, 21, 'Mandala', '48 days'], [108, 108, '108 days'], [365, 108, 'A whole year']];
let planMode = 'begin';
function openPlan(mode) {
  document.querySelectorAll('dialog[open]').forEach(x => x.close());
  planMode = mode; const change = mode === 'change', p = PRACTICES[activePractice];
  $('planTitle').textContent = change ? 'Change the goal' : mode === 'next' ? 'Begin another vow' : 'Begin a vow';
  $('planIntro').textContent = change ? `${p.name}. Everything you have recorded is kept.` : mode === 'next' ? `${p.name}. The present one is kept under Earlier vows in Settings.` : `${p.name}. Choose one, or set your own.`;
  $('planSubmit').textContent = change ? 'Save' : 'Begin'; $('planStartRow').hidden = change; document.querySelector('.vows').hidden = change;
  $('planChants').value = config.chants; $('planDays').value = config.days; $('planTemple').checked = config.templeRequired; $('planStart').value = todayISO(); $('planError').textContent = '';
  const list = activePractice === 'subrahmanya' ? [[6, 108, 'Skanda Shashti', 'six days'], ...VOWS] : activePractice === 'ganga' ? [[48, 1, 'Before each bath', '48 days'], ...VOWS] : VOWS;
  $('vows').replaceChildren(...list.map(([days, chants, name, sub]) => { const b = el('button', name, { type: 'button', onclick: () => { $('planDays').value = days; $('planChants').value = chants; planSum(); } }); b.dataset.plan = days + 'x' + chants; b.append(el('small', `${sub ? sub + ', ' : ''}${chants} a day`)); return b; }));
  planSum(); openDialog('planDialog');
}
function planSum() {
  const c = +$('planChants').value, n = +$('planDays').value, s = $('planStart').value, ok = validConfig({ chants: c, days: n, templeRequired: true });
  $('planSum').textContent = ok ? `${(c * n).toLocaleString()} chants in ${many(n, 'day')}${planMode !== 'change' && validISODate(s) ? `, ending ${fmtDate(addDays(s, n - 1), true)}` : ''}.` : 'Choose 1 to 1,008 chants and 1 to 365 days.';
  document.querySelectorAll('#vows button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.plan === n + 'x' + c)));
}
$('planForm').addEventListener('input', planSum);
$('planForm').addEventListener('submit', async e => {
  e.preventDefault();
  const next = { chants: +$('planChants').value, days: +$('planDays').value, templeRequired: $('planTemple').checked }, start = $('planStart').value;
  const fail = text => { $('planError').textContent = text; return false; };
  if (!validConfig(next)) return fail('Choose 1 to 1,008 chants and 1 to 365 days.');
  if (planMode !== 'change' && !validISODate(start)) return fail('Choose the first day.');
  const ok = await changePlan(() => {
    if (planMode === 'change') {
      for (let d = next.days + 1; d <= config.days; d++) if (dayRecorded(day(d))) return fail(`Day ${d} already has something recorded. Keep at least ${d} days, or begin a new vow.`);
      for (let d = next.days + 1; d <= config.days; d++) delete state['d' + d];
      for (let d = 1; d <= next.days; d++) { const x = day(d); if (x) setDayTotal(x, dayTotal(x), next.chants); else state['d' + d] = { marks: NO_MARKS(next.chants), temple: false, date: day(d - 1)?.date ? addDays(day(d - 1).date, 1) : '' }; }
      state.config = next;
    } else {
      if (planMode === 'next') archive();
      state.config = config = next; for (let d = 1; d <= 365; d++) { if (d > next.days && !dayRecorded(day(d))) delete state['d' + d]; else if (day(d)) setDayTotal(day(d), dayTotal(day(d)), next.chants); }
      layOut(start);
    }
  }, planMode === 'change' ? 'Goal changed.' : start > todayISO() ? `Your vow begins on ${fmtDate(start)}.` : 'Your vow has begun.');
  if (ok) { $('planDialog').close(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }
});
function archive() {
  let any = false; const days = {};
  for (let d = 1; d <= config.days; d++) { days['d' + d] = structuredClone(day(d) ?? { marks: NO_MARKS(config.chants), temple: false, date: '' }); any ||= dayRecorded(day(d)); }
  const archives = [...(state.archives || [])]; if (any) archives.push({ id: String(Date.now()), endedAt: new Date().toISOString(), config: { ...config }, days });
  state = { archives, cycleId: String(Date.now()), lastBackup: state.lastBackup, backupLater: state.backupLater, sharedCountMigrated: true };
}

// ── One day ──
let editing = null;
function openDay(d) {
  if (!day(d) || isFuture(d)) return; const x = day(d); editing = d;
  $('dayTitle').textContent = `Day ${d}`; $('dayWhen').textContent = fmtDate(x.date, true); $('dayChants').value = dayTotal(x); $('dayFill').textContent = `All ${config.chants}`;
  $('dayTemple').checked = x.temple; $('dayNote').value = x.note || ''; $('dayDate').value = x.date; openDialog('dayDialog');
}
$('dayForm').addEventListener('submit', async e => {
  e.preventDefault(); const d = editing, n = +$('dayChants').value, temple = $('dayTemple').checked, note = $('dayNote').value, date = $('dayDate').value, move = $('dayShift').checked;
  if (!Number.isInteger(n) || n < 0) return;
  if (!validISODate(date)) { toast('Choose a date for this day.'); return; }
  stopAudio(); const was = day(d).date;
  if (date !== was) {
    const by = dayNumber(date) - dayNumber(was), clash = []; for (let i = 1; i <= config.days; i++) if (i !== d && (!move || i < d) && day(i).date === date) clash.push(i);
    if (clash.length) { toast(`Day ${clash[0]} already has that date.`); return; }
    await changePlan(() => { for (let i = d; i <= (move ? config.days : d); i++) if (day(i).date) day(i).date = addDays(day(i).date, by); }, null);
  }
  if (isFuture(d)) { $('dayDialog').close(); render(); toast(`Day ${d} is now on ${fmtDate(date)}.`); return; }
  $('dayDialog').close();
  await changeDay(d, x => { if (n !== dayTotal(x)) setDayTotal(x, n, config.chants); x.temple = temple; if (note) x.note = note; else delete x.note; }, { message: `Day ${d} saved` });
  noteFor = ''; render();
});

// ── The day's verse, and the end of a vow ──
const artURL = () => coverURL || 'data:image/svg+xml,' + encodeURIComponent(medallion(activePractice));
function bless(d) {
  const [ref, sa, en] = GITA_VERSES[(d - 1) % GITA_VERSES.length], n = config.days - Array.from({ length: config.days }, (_, i) => complete(i + 1)).filter(Boolean).length;
  $('blessArt').replaceChildren(el('img', null, { src: artURL(), alt: '' })); $('blessTitle').textContent = `Day ${d} is complete`;
  $('blessLine').textContent = `${many(dayTotal(day(d)), 'chant')} said. ${n === 1 ? 'One day' : n + ' days'} left.`;
  $('blessSa').textContent = whole(sa); $('blessEn').textContent = en; $('blessRef').textContent = `Bhagavad Gita ${ref}`; $('blessRef').href = `https://gita-learner.chandralanka.com/#${ref}`;
  stopAudio(); openDialog('blessDialog');
}
function finish() {
  const t = tallies(), all = t.done === config.days; stopAudio(); setFocus(false);
  $('finishArt').replaceChildren(el('img', null, { src: artURL(), alt: '' }));
  $('finishTitle').textContent = all ? 'Your vow is complete' : 'Your vow has ended'; $('finishLine').textContent = all ? `Every one of your ${many(config.days, 'day')} with ${PRACTICES[activePractice].name}, kept.` : `${t.done} of ${config.days} days complete with ${PRACTICES[activePractice].name}. Every chant still counts.`;
  sums($('finishSums'), [['Chants', t.cycle], ['Days complete', t.done], ['Longest run', t.best], ['Temple visits', t.temples]]); openDialog('finishDialog');
}

// ── Full screen counting ──
let wakeLock = null, inFocus = false;
async function setFocus(on) {
  if (on === inFocus) return; inFocus = on; document.body.classList.toggle('focus', on); $('leaveFocus').hidden = !on;
  tell('focus');
  if (on) { scrollTo(0, 0); $('mala').focus({ preventScroll: true }); keepAwake(); } else { wakeLock?.release().catch(() => {}); wakeLock = null; $('focus').focus({ preventScroll: true }); }
}
async function keepAwake() { try { const w = await navigator.wakeLock?.request('screen'); if (inFocus || audioRun) wakeLock = w; else w?.release(); } catch (_) {} }
document.addEventListener('keydown', e => {
  if (!inFocus || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') { e.preventDefault(); setFocus(false); }
  else if (e.key === 'Backspace') { e.preventDefault(); if (!e.repeat) undoLast(); }
  else if (e.code === 'Space' && !e.target.closest('button,a')) { e.preventDefault(); if (!e.repeat) count(); }
});

// ── Recordings: one full playing counts one chant ──
const player = $('player'); let audioReady = true, audioRun = null, gapTimer = null, rescued = null;
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('vratha-playback') : null; if (channel) channel.onmessage = () => stopAudio();
function chosenRecording() { const p = PRACTICES[activePractice]; return p.custom ? customAudioURL : $('audioVersion').value === '2' && p.audio2 ? p.audio2 : p.audio; }
function setRecording() { stopAudio(); if (rescued) URL.revokeObjectURL(rescued); rescued = null; const src = chosenRecording(); if (src) player.src = src; else player.removeAttribute('src'); }
function renderAudio() {
  const on = Boolean(audioRun); $('listen').lastElementChild.textContent = on ? 'Pause' : 'Listen'; $('listen').querySelector('path').setAttribute('d', on ? 'M8 5v14M16 5v14' : 'M7 5v14l12-7Z'); $('play').textContent = on ? 'Pause' : 'Play and count'; tell('audio');
}
function stopAudio() { audioRun = null; clearTimeout(gapTimer); player.pause(); renderAudio(); if (!inFocus) { wakeLock?.release().catch(() => {}); wakeLock = null; } }
async function playAudio() {
  if (audioRun) return stopAudio();
  if (!begun()) { await changePlan(() => { layOut(todayISO()); }); }
  if (!todayIndex()) { toast('There is no day of your vow today.'); return; }
  if (!player.getAttribute('src')) setRecording();
  const run = audioRun = { id: activePractice, date: todayISO(), cycle: state.cycleId }; channel?.postMessage('playing'); renderAudio(); keepAwake();
  if (navigator.mediaSession) { navigator.mediaSession.metadata = new MediaMetadata({ title: PRACTICES[run.id].title, artist: 'Vratha', artwork: [{ src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' }] }); navigator.mediaSession.setActionHandler('pause', stopAudio); navigator.mediaSession.setActionHandler('play', () => { if (!audioRun) playAudio(); }); }
  if (player.ended) player.currentTime = 0;
  await start(run);
}
async function start(run) {
  player.playbackRate = Number($('audioSpeed').value) || 1;
  try { await player.play(); } catch (error) { if (audioRun === run && error.name !== 'AbortError' && error.name !== 'NotSupportedError' && !player.error) { stopAudio(); toast('Tap Listen once more to play.'); } }
}
player.addEventListener('error', async () => { // fetch the whole file and carry on from it
  const run = audioRun, src = chosenRecording(); if (!run) return;
  if (rescued || !src || src.startsWith('blob:')) { stopAudio(); tell('stuck', 'sound'); toast('This recording cannot be played here. Counting by hand still works.'); return; }
  try { const at = player.currentTime, r = await fetch(src); if (!r.ok) throw 0; rescued = URL.createObjectURL(await r.blob()); if (audioRun !== run) return; player.src = rescued; player.currentTime = at || 0; await start(run); }
  catch (_) { if (audioRun === run) { stopAudio(); tell('stuck', 'sound'); toast('The recording could not be loaded. Check your connection and try again.'); } }
});
player.addEventListener('ended', async () => {
  const run = audioRun; if (!run) return;
  if (run.id !== activePractice || run.date !== todayISO() || run.cycle !== state.cycleId) return stopAudio();
  await count(true);
  if (audioRun !== run) return;
  if ($('stopAfter').checked || dayTotal(day(todayIndex())) === config.chants) return stopAudio();
  gapTimer = setTimeout(() => { if (audioRun === run) { player.currentTime = 0; start(run); } }, Number($('audioGap').value) * 1000);
});
for (const [id, key] of [['audioSpeed', 'speed'], ['audioGap', 'gap'], ['audioVersion', 'version']]) $(id).addEventListener('change', () => { preferences[key] = $(id).value; savePreferences(); if (id === 'audioVersion') setRecording(); player.playbackRate = Number($('audioSpeed').value) || 1; });
$('completionSound').addEventListener('change', e => { preferences.chime = e.target.checked; savePreferences(); if (e.target.checked) bell(); });
$('hapticFeedback').addEventListener('change', e => { preferences.haptics = e.target.checked; savePreferences(); if (e.target.checked) navigator.vibrate?.(40); });

// ── Reading ──
function renderReader() {
  const p = PRACTICES[activePractice], box = $('readerText'), s = script(); box.replaceChildren(); $('readerTitle').textContent = p.title; $('script').closest('label').hidden = Boolean(p.custom);
  const parts = p.custom ? [[null, p.en]] : s === 'en' && activePractice !== 'ganapati' ? [[null, p.en]] : MANTRAS[activePractice][s];
  for (const [title, text] of parts) { if (title) box.append(el('h3', title, { lang: LANG[s] || s })); if (text) box.append(el('p', whole(text), { className: 'verse', lang: p.custom ? '' : LANG[s] || s, dir: p.custom ? 'auto' : 'ltr' })); }
  if (p.meaning) box.append(el('h3', p.custom ? 'Intention' : 'Meaning'), el('p', p.meaning, { dir: 'auto' }));
  if (p.names) { const list = el('ol', null, { className: 'names' }); p.names.forEach(([, roman, sense], i) => { const li = el('li'), b = el('b', s === 'en' ? roman : MANTRAS[activePractice].names[s][i], { lang: LANG[s] || s }); li.append(b, el('span', s === 'en' || s === 'la' ? sense : `${roman}. ${sense}`)); list.append(li); }); box.append(el('h3', 'The names one by one'), list); }
  if (p.how) box.append(el('h3', 'How it is recited'), ...p.how.map(t => el('p', t, { className: 'how' })));
  if (p.sheet) { const { title, ...pic } = p.sheet; box.append(el('h3', title), el('img', null, { ...pic, loading: 'lazy', className: 'sheet' })); }
  if (activePractice === 'ganapati') { box.append(el('h3', 'The original Telugu sheet'), el('img', null, { src: 'assets/manthram-telugu.webp', width: 1646, height: 1280, loading: 'lazy', className: 'sheet', alt: 'The three Ganapati prayers in Telugu, as given on the original sheet' })); }
  if (p.source) { const s = el('small', 'Text compared with '), link = (h, t) => el('a', t, { href: h, target: '_blank', rel: 'noopener' }); s.append(link(p.source, new URL(p.source).hostname.replace('www.', ''))); if (p.source2) s.append(' and ', link(p.source2, 'its page for the second prayer')); p.more?.forEach(([h, t], i) => s.append(i === p.more.length - 1 ? ' and ' : ', ', link(h, t))); s.append('.'); s.dataset.tip = 'The page this text was compared with.'; box.append(s); }
  renderReaderAttachments();
}
function setReading(size) { size = Math.min(36, Math.max(16, Number(size) || 22)); preferences.readingSize = size; document.documentElement.style.setProperty('--read', size + 'px'); $('readingSize').value = size; savePreferences(); }
$('script').append(...SCRIPTS.map(([k, name]) => new Option(name, k)));
$('script').addEventListener('change', e => { preferences.script = e.target.value; savePreferences(); renderReader(); renderMantra(); });
$('readingSize').addEventListener('input', e => setReading(e.target.value));
function renderMantra() {
  const p = PRACTICES[activePractice], s = script(), box = $('mantra'), roman = $('mantraRoman'), gan = activePractice === 'ganapati';
  if (p.custom) { box.textContent = p.en.length > 260 ? p.en.slice(0, 240).trimEnd() + ' …' : p.en; box.lang = ''; box.dir = 'auto'; roman.textContent = ''; return; }
  box.dir = 'ltr'; const text = gan ? MANTRAS.ganapati[s][2][1] : s === 'en' ? p.en : MANTRAS[activePractice][s][0][1];
  box.textContent = whole(text); box.lang = LANG[s] || s; roman.textContent = gan ? 'The closing mantra. Read opens all three prayers.' : s === 'en' || s === 'la' ? '' : p.en;
}

// ── Changing practice ──
function dress() {
  const [deep, light] = COLOURS[activePractice] || COLOURS.custom, root = document.documentElement;
  root.style.setProperty('--deep', deep); root.style.setProperty('--light', light); paintBar(); document.title = PRACTICES[activePractice].name + ' · Vratha';
}
function paintBar() { document.querySelector('meta[name=theme-color]').content = blend((COLOURS[activePractice] || COLOURS.custom)[0], '#0e0704', .5); }
function configurePractice() {
  const p = PRACTICES[activePractice]; dress(); $('editCustom').hidden = !p.custom; $('versionRow').hidden = !p.audio2;
  $('audioVersion').value = p.audio2 && preferences.version === '2' ? '2' : '1'; audioReady = !p.custom;
  $('listenHint').textContent = p.custom ? 'Your own recording. Each time it finishes, one chant is counted.' : p.audio2 ? 'Each time the recording finishes, one chant is counted. It stops at your goal.' : 'A computer voice, as a guide to pronunciation. Each time it finishes, one chant is counted.';
  configurePracticeMedia(); if (!p.custom) setRecording(); renderMantra();
}
async function switchPractice(id) {
  if (!Object.hasOwn(PRACTICES, id)) return;
  await saveNote(); stopAudio();
  await practiceLock(() => { activePractice = id; try { sessionStorage.setItem('vratha_active_practice', id); localStorage.setItem('vratha_last_practice', id); } catch (_) {} undoEntry = null; noteFor = ''; saveFailed = false; load(); });
  configurePractice(); render();
  try { const u = new URL(location.href); if (id === 'ganapati' || PRACTICES[id].custom) u.searchParams.delete('practice'); else u.searchParams.set('practice', id); history.replaceState(null, '', u); } catch (_) {}
  announce(PRACTICES[id].name + ' chosen');
}
function openChooser() {
  $('gallery').replaceChildren(...Object.entries(PRACTICES).map(([id, p]) => {
    const st = id === activePractice ? state : readState(id), c = getPracticeConfig(st); let done = 0, any = false; for (let d = 1; d <= c.days; d++) { if (dayIsComplete(st['d' + d], c)) done++; any ||= Boolean(st['d' + d]?.date); }
    const b = el('button', null, { type: 'button', onclick: async () => { $('chooserDialog').close(); await switchPractice(id); scrollTo(0, 0); } }), disc = el('span', null, { className: 'disc' });
    disc.append(el('img', null, { src: 'data:image/svg+xml,' + encodeURIComponent(medallion(id)), alt: '' })); if (id === activePractice) b.setAttribute('aria-current', 'true'); b.append(disc, el('b', p.name), el('small', any ? `${done} of ${c.days} days` : 'Not begun'));
    if (p.custom) mediaStore(id).then(m => { if (m?.cover) { const u = URL.createObjectURL(m.cover.blob); disc.replaceChildren(el('img', null, { src: u, alt: '', onload: () => URL.revokeObjectURL(u) })); } }).catch(() => {});
    return b;
  })); openDialog('chooserDialog');
}

// ── Copies ──
function validDay(x, chants) { return Boolean(x && typeof x === 'object' && Array.isArray(x.marks) && x.marks.length === chants && x.marks.every(v => typeof v === 'boolean') && typeof x.temple === 'boolean' && typeof x.date === 'string' && (!x.date || validISODate(x.date)) && (x.extra === undefined || (Number.isInteger(x.extra) && x.extra > 0 && x.extra <= 1e6)) && (x.note === undefined || (typeof x.note === 'string' && x.note.length <= 2000))); }
function validBackup(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  if (data.customPractice !== undefined && (!validCustomPractice(data.customPractice) || data.practiceId !== data.customPractice.id)) return false;
  if (data.practiceId !== undefined && !Object.hasOwn(PRACTICES, data.practiceId) && !data.customPractice) return false;
  for (const [k, ok] of [['datesFixed', v => typeof v === 'boolean'], ['cycleId', v => typeof v === 'string' && v.length <= 100], ['updatedAt', v => Number.isSafeInteger(v) && v >= 0], ['lastBackup', v => typeof v === 'string' && Number.isFinite(Date.parse(v))], ['config', validConfig], ['missedSeen', validISODate], ['backupLater', validISODate]]) if (data[k] !== undefined && !ok(data[k])) return false;
  const c = getPracticeConfig(data), keys = Object.keys(data).filter(k => /^d\d+$/.test(k));
  if (!keys.length && !data.archives?.length && !data.customPractice) return false;
  if (keys.some(k => +k.slice(1) < 1 || +k.slice(1) > c.days || !validDay(data[k], c.chants))) return false;
  return data.archives === undefined || (Array.isArray(data.archives) && data.archives.every(a => { if (!a || typeof a.endedAt !== 'string' || !a.days || (a.config !== undefined && !validConfig(a.config))) return false; const g = pastConfig(a); return Array.from({ length: g.days }, (_, i) => a.days['d' + (i + 1)]).every(x => validDay(x, g.chants)); }));
}
function downloadFile(name, content, type) { const url = URL.createObjectURL(new Blob([content], { type })), a = el('a', null, { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
async function backup(everything) {
  await saveNote(); const ids = everything ? Object.keys(PRACTICES).filter(id => { const s = id === activePractice ? state : readState(id); return hasDays(s) || s.archives?.length || PRACTICES[id].custom; }) : [activePractice], out = [];
  if (!ids.length || (!everything && !hasDays(state) && !state.archives?.length && !PRACTICES[activePractice].custom)) { toast('There is nothing to save yet.'); return; }
  try { for (const id of ids) out.push(await portablePracticeBackup(id === activePractice ? state : readState(id), id)); } catch (e) { toast('The copy could not be made. ' + e.message, 6000); return; }
  downloadFile(`vratha-${everything ? 'everything' : activePractice}-${todayISO()}.json`, JSON.stringify(everything ? { vratha: 1, savedAt: new Date().toISOString(), practices: out } : out[0]), 'application/json');
  await practiceLock(() => { sync(); state.lastBackup = new Date().toISOString(); saveState(); render(); }); settingsText(); toast('Copy saved to your downloads.');
}
$('importFile').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    if (file.size > 400 * 1024 * 1024) throw new Error('This file is too large.');
    let data; try { data = JSON.parse(await file.text()); } catch (_) { throw new Error('This is not a file saved by Vratha.'); }
    const list = Array.isArray(data?.practices) ? data.practices : [data]; if (!list.length || list.some(x => !validBackup(x))) throw new Error('This is not a file saved by Vratha, or it is damaged. Nothing was changed.');
    const names = list.map(x => x.customPractice?.name || PRACTICES[x.practiceId || 'ganapati'].name), clash = list.filter(x => { try { const s = JSON.parse(localStorage.getItem(practiceStorageKey(x.practiceId || 'ganapati'))); return s && (Object.keys(s).some(k => /^d\d+$/.test(k) && dayRecorded(s[k])) || s.archives?.length); } catch (_) { return false; } });
    if (clash.length && !await ask('Replace what is here?', `This copy holds ${names.join(', ')}. What this browser now has for ${clash.map(x => x.customPractice?.name || PRACTICES[x.practiceId || 'ganapati'].name).join(', ')} will be replaced.`, [['Replace', true, 'main'], ['Keep what is here', false]])) return;
    for (const x of list) await restorePracticeBackup(x);
    document.querySelectorAll('dialog[open]').forEach(x => x.close()); refreshCustomRegistry(); saveFailed = false; await switchPractice(list.length === 1 ? list[0].practiceId || 'ganapati' : activePractice); toast(`Brought back: ${names.join(', ')}.`, 5000);
  } catch (error) { tell('stuck', 'file'); toast(error.message, 7000); }
});
async function reset() {
  const name = PRACTICES[activePractice].name; if (!await ask(`Erase ${name}?`, 'Its counts, notes and earlier vows will be removed from this browser. This cannot be undone.', [['Save a copy first', 'copy', 'main'], ['Erase', true, 'danger'], ['Keep it', false]]).then(a => a === 'copy' ? backup(false).then(() => false) : a)) return;
  stopAudio(); await practiceLock(() => { state = { sharedCountMigrated: true }; config = getPracticeConfig(state); undoEntry = null; noteFor = ''; saveState(); }); $('settingsDialog').close(); render(); toast(`${name} was erased.`);
}
function settingsText() {
  $('settingsPlan').textContent = `${PRACTICES[activePractice].name}: ${many(config.chants, 'chant')} a day for ${many(config.days, 'day')}${config.templeRequired ? ', with a temple visit' : ''}.`;
  $('lastBackup').textContent = state.lastBackup ? `Last copy: ${new Date(state.lastBackup).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}.` : 'No copy saved yet.';
  const past = state.archives || []; $('pastSection').hidden = !past.length;
  $('archiveList').replaceChildren(...[...past].reverse().map(a => { const g = pastConfig(a), xs = Object.values(a.days), box = el('details', null, { className: 'past' }); box.append(el('summary', `${fmtDate(a.days.d1?.date) || 'No date'}: ${xs.filter(x => dayIsComplete(x, g)).length} of ${g.days} days, ${many(xs.reduce((s, x) => s + dayTotal(x), 0), 'chant')}`)); xs.forEach((x, i) => { if (dayRecorded(x)) box.append(el('p', `Day ${i + 1}, ${fmtDate(x.date)}: ${dayTotal(x)} of ${g.chants}${x.temple ? ', temple' : ''}${x.note ? '. ' + x.note : ''}`)); }); return box; }));
}
function remind() {
  const time = $('reminderTime').value; if (!/^\d{2}:\d{2}$/.test(time)) { toast('Choose a time.'); return; }
  const today = todayISO(), first = day(1)?.date, from = first > today ? first : today, last = day(config.days)?.date; if (last && last < today) { toast('This vow has ended. Begin a new one first.'); return; }
  const text = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'), name = text(PRACTICES[activePractice].name), n = last ? dayNumber(last) - dayNumber(from) + 1 : config.days;
  const fold = l => { const out = []; let cur = ''; for (const c of l) { if (new TextEncoder().encode(cur + c).length > 73) { out.push(cur); cur = ' '; } cur += c; } out.push(cur); return out.join('\r\n'); };
  downloadFile('vratha-reminder.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vratha//Daily Practice//EN', 'BEGIN:VEVENT', `UID:${crypto.randomUUID()}@vratha.chandralanka.com`, 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ''), `DTSTART:${from.replace(/-/g, '')}T${time.replace(':', '')}00`, 'DURATION:PT15M', `RRULE:FREQ=DAILY;COUNT=${n}`, `SUMMARY:${name}: ${config.chants} chants`, 'URL:https://vratha.chandralanka.com/', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:Time for ${name}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n', 'text/calendar;charset=utf-8');
  toast('Open the downloaded file to add it to your calendar.', 5000);
}

// ── A picture to share ──
async function shareCard() {
  const W = 1080, H = 1350, c = el('canvas', null, { width: W, height: H }), g = c.getContext('2d'), [deep, light] = COLOURS[activePractice] || COLOURS.custom, t = tallies(), name = PRACTICES[activePractice].name;
  const img = new Image(); img.src = coverURL || 'data:image/svg+xml,' + encodeURIComponent(medallion(activePractice).replace('viewBox=', 'width="800" height="800" viewBox='));
  await Promise.all([img.decode().catch(() => {}), document.fonts.load('60px Show', 'A').catch(() => {}), document.fonts.load('600 40px UI', 'A').catch(() => {})]);
  const bg = g.createRadialGradient(540, 430, 60, 540, 560, 900); bg.addColorStop(0, blend(deep, light, .84)); bg.addColorStop(1, blend(deep, '#0e0704', .4)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const disc = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); }, d = todayIndex(), n = d ? dayTotal(day(d)) : 0;
  const size = Math.min(config.chants, MALA), lit = d && n < config.chants ? n % size : size, R = 372, cy = 450;
  for (let i = 0; i < size; i++) { const a = .14 + i * (Math.PI * 2 - .28) / Math.max(1, size - 1); disc(540 + Math.sin(a) * R, cy - Math.cos(a) * R, Math.min(19, R * 2.7 / size), i < lit ? light : blend(deep, '#0e0704', .5)); }
  disc(540, cy - R, 22, '#d2321f'); g.save(); g.beginPath(); g.arc(540, cy, 300, 0, 7); g.clip(); if (img.naturalWidth) { const s = 600 / Math.min(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s; g.drawImage(img, 540 - w / 2, cy - h / 2, w, h); } g.restore();
  g.textAlign = 'center'; const line = (text, y, font, fill) => { g.font = font; g.fillStyle = fill; g.fillText(text, 540, y, 960); };
  line(name, 945, '92px Show, Georgia, serif', '#fff4e2'); line(d ? `Day ${d} of ${config.days}` : `${t.done} of ${config.days} days`, 1012, '600 44px UI, sans-serif', blend(light, '#ffffff', .6));
  [[t.done, 'days complete'], [t.streak, 'days in a row'], [t.total.toLocaleString(), 'chants in all']].forEach(([v, l], i) => { const x = 220 + i * 320; g.font = '92px Show, Georgia, serif'; g.fillStyle = light; g.fillText(v, x, 1160, 290); g.font = '34px UI, sans-serif'; g.fillStyle = '#fff4e2'; g.fillText(l, x, 1212); });
  line('vratha.chandralanka.com', 1300, '34px UI, sans-serif', blend(light, '#ffffff', .6));
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], `vratha-${activePractice.startsWith('custom') ? 'my-practice' : activePractice}-${todayISO()}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  downloadFile(file.name, blob, 'image/png'); toast('Picture saved to your downloads.');
}

// ── Light and dark, shared with chandralanka.com ──
function themeButton() { $('themeButton').setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? 'Use light colours' : 'Use dark colours'); }
function toggleTheme() {
  const m = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = m; themeButton();
  try { localStorage.setItem('vratha_theme', m); } catch (_) {}
  document.cookie = `mode=${m}; Max-Age=31536000; Path=/; SameSite=Lax${location.hostname.endsWith('chandralanka.com') ? '; Domain=chandralanka.com; Secure' : ''}`;
}

// ── Every button ──
const ACTS = {
  count: () => count(), undo: undoLast, theme: toggleTheme, chooser: openChooser, focus: () => setFocus(!inFocus), begin: () => openPlan('begin'), next: () => openPlan('next'), change: () => openPlan(begun() ? 'change' : 'begin'),
  today: () => changePlan(() => { const by = dayNumber(todayISO()) - dayNumber(day(1).date); for (let d = 1; d <= config.days; d++) if (day(d).date) day(d).date = addDays(day(d).date, by); }, 'Your vow begins today.'),
  temple: () => changeDay(todayIndex(), x => { x.temple = !x.temple; }, { message: 'Temple visit updated' }),
  listen: () => audioRun ? stopAudio() : openDialog('listenDialog'), play: playAudio, read: () => { renderReader(); openDialog('readerDialog'); },
  settings: () => { settingsText(); openDialog('settingsDialog'); }, help: () => openDialog('helpDialog'), close: b => b.closest('dialog').close(), fill: () => { $('dayChants').value = Math.max(+$('dayChants').value, config.chants); },
  card: shareCard, backup: () => backup(false), 'backup-all': () => backup(true), restore: () => $('importFile').click(), remind, reset,
  custom: () => { $('chooserDialog').close(); openCustomEditor(); }, 'edit-custom': () => { $('settingsDialog').close(); openCustomEditor(true); }, 'delete-custom': deleteCustomPractice,
  share: async () => { const url = 'https://vratha.chandralanka.com/' + (activePractice === 'ganapati' || PRACTICES[activePractice].custom ? '' : '?practice=' + activePractice); try { if (navigator.share) await navigator.share({ title: 'Vratha', text: 'A quiet way to keep a daily naam jaap', url }); else { await navigator.clipboard.writeText(url); toast('Link copied.'); } } catch (e) { if (e.name !== 'AbortError') toast(url, 8000); } },
};
function act(name, from) { return ACTS[name]?.(from); }
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b); const d = e.target.closest('.day'); if (d) openDay(+d.dataset.day); });

// ── Staying in step ──
const refresh = () => { if (sync()) { if (audioRun) stopAudio(); noteFor = noteTimer ? noteFor : ''; } render(); };
if (practiceUpdates) practiceUpdates.onmessage = e => { if (e.data?.practiceId === activePractice) refresh(); };
addEventListener('storage', e => { if (e.key === null || e.key === practiceStorageKey(activePractice)) refresh(); });
let shownDay = todayISO(); const newDay = () => { if (shownDay !== todayISO()) { shownDay = todayISO(); undoEntry = null; if (audioRun) stopAudio(); saveNote().then(() => { noteFor = ''; render(); }); } };
setInterval(newDay, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNote(); else { newDay(); refresh(); if (inFocus || audioRun) keepAwake(); } });
addEventListener('pagehide', saveNote);

// ── Opening ──
$('completionSound').checked = Boolean(preferences.chime); $('hapticFeedback').checked = Boolean(preferences.haptics); $('hapticRow').hidden = !navigator.vibrate;
$('audioSpeed').value = ['0.75', '1', '1.25'].includes(preferences.speed) ? preferences.speed : '1'; $('audioGap').value = ['0', '2', '5', '10'].includes(preferences.gap) ? preferences.gap : '0'; $('script').value = script(); setReading(preferences.readingSize || 22);
load();
if (activePractice === 'ganapati' && !state.sharedCountMigrated && hasDays(state)) { // counts kept by the very first audio player
  try { const old = JSON.parse(localStorage.getItem('vratha_audio_counts_v1')), d = todayIndex(); if (d && old?.date === todayISO() && Array.isArray(old.counts)) setDayTotal(day(d), Math.max(dayTotal(day(d)), ...old.counts.filter(Number.isInteger)), config.chants); } catch (_) {}
  state.sharedCountMigrated = true; saveState();
}
themeButton(); configurePractice(); render();

// The helper comes last, when the page is ready and idle.
addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => document.body.append(el('script', null, { src: 'chiku.js?v=12' }))));

// Kept for use without a connection. A new version waits until nothing is playing.
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', async () => {
  try {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }), go = () => { if (reg.waiting && !audioRun) reg.waiting.postMessage('take-over'); };
    go(); reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', go));
    await navigator.serviceWorker.ready; if (!navigator.connection?.saveData) setTimeout(() => reg.active?.postMessage('keep-recordings'), 4000);
  } catch (_) {}
});
