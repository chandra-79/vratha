/* Counting, the vow's days, recordings and dialogs. The data rules are in practices.js. */
const $ = id => document.getElementById(id);
const el = (tag, text, props = {}) => { const e = document.createElement(tag); if (text != null) e.textContent = text; Object.assign(e, props); return e; };
const whole = t => t.replace(/ (?=[।॥])/g, '\u00a0'); // a verse mark never sits alone on a line
const many = (n, one, more = one + 's') => n.toLocaleString() + ' ' + (n === 1 ? one : more);
const LOCK = 'vratha-practice-write', MALA = 108;
const practiceLock = action => navigator.locks ? navigator.locks.request(LOCK, action) : Promise.resolve().then(action);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const tell = (what, x) => globalThis.Chiku?.hear(what, x); // the helper, once it has loaded

let state = {}, config = NEW_CONFIG, lastRaw, undos = [], saveFailed = false;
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
  if (erased) return;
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
    if (undo) { undos.push({ d, before, after, cycle, id }); if (undos.length > 40) undos.shift(); }
    saveState(); render(); announce(message);
    if (!was && complete(d)) tell('complete');
    if (celebrate && !was && complete(d)) { let all = true; for (let i = 1; i <= config.days; i++) if (!complete(i)) { all = false; break; } if (all) finish(); else bless(d); }
    return true;
  });
}
async function undoLast() {
  await practiceLock(() => {
    sync(); const u = undos.pop();
    if (u && u.id === activePractice && u.cycle === state.cycleId && JSON.stringify(day(u.d)) === u.after) {
      stopAudio(); state['d' + u.d] = JSON.parse(u.before); saveState(); announce('Undone. ' + dayTotal(day(u.d)) + ' chants.');
    } else if (u) { undos = []; toast('That day changed elsewhere. Tap the day below to correct it.'); }
    render();
  });
}
// Changes to the whole plan can be taken back from the message that follows.
async function changePlan(action, message) {
  const id = activePractice; let before = null, ok = false;
  await practiceLock(() => {
    if (id !== activePractice) return; sync(); stopAudio(); before = JSON.stringify(state);
    if (action() === false) return;
    config = getPracticeConfig(state); undos = []; ok = true; saveState();
  });
  if (!ok) return false;
  const after = lastRaw; render();
  if (message) toast(message, 9000, ['Undo', () => practiceLock(() => {
    if (id !== activePractice) return; sync();
    if (lastRaw !== after) { toast('Something was recorded since, so this was left as it is.'); return; }
    state = JSON.parse(before); config = getPracticeConfig(state); noteFor = ''; saveState(); render(); if ($('settingsDialog').open) settingsText(); toast('Put back as it was.');
  })]);
  return true;
}

// ── Counting ──
let starting = null;
const sayBegun = () => toast(`Begun: ${many(config.chants, 'chant')} a day for ${many(config.days, 'day')}.`, 9000, ['Change', () => act('change')]);
async function count(fromAudio) {
  if (!begun()) { starting ??= changePlan(() => { if (begun()) return false; layOut(todayISO()); }).then(ok => { if (ok) sayBegun(); }).finally(() => { starting = null; }); await starting; }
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
    // The guru bead takes a place of its own, so every neighbour on the thread is the same distance apart. In a long mala it is smaller, to fit.
    const R = 184, step = Math.PI * 2 / (size + 1), room = R * step, r = Math.min(10.5, room * .42), guru = Math.min(12, room - r - .6), trim = Math.max(.62, guru / 12);
    let s = `<circle class="thread" cx="200" cy="200" r="${R}"/>`;
    for (let i = 0; i < size; i++) { const a = (i + 1) * step; s += `<circle class="bead" cx="${(200 + Math.sin(a) * R).toFixed(2)}" cy="${(200 - Math.cos(a) * R).toFixed(2)}" r="${r.toFixed(1)}"/>`; }
    $('malaArt').innerHTML = `<svg viewBox="-4 -4 408 408" aria-hidden="true"><defs><radialGradient id="beadOff" cx=".35" cy=".3" r=".8"><stop offset="0" class="b1"/><stop offset="1" class="b2"/></radialGradient><radialGradient id="beadOn" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffdf2"/><stop offset=".45" class="b3"/><stop offset="1" class="b4"/></radialGradient><radialGradient id="beadGuru" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a86"/><stop offset=".45" stop-color="#cf2a1c"/><stop offset="1" stop-color="#6d0c10"/></radialGradient></defs>${s}<g transform="translate(200 16) scale(${trim.toFixed(3)}) translate(-200 -16)"><path class="tassel" d="M200 27v23M195.500 28l-4.500 21M204.500 28l4.500 21M192 28l-7 17M208 28l7 17"/><rect class="cap" x="191" y="24" width="18" height="6" rx="3"/></g><circle class="guru" cx="200" cy="16" r="${guru.toFixed(1)}"/></svg><span class="face"></span><span class="halo"></span>`;
    beads = [...$('malaArt').querySelectorAll('.bead')]; artKey = '';
  }
  const art = activePractice + (coverURL || '');
  if (art !== artKey) { artKey = art; const f = document.querySelector('.face'); f.replaceChildren(); f.append(el('img', null, { src: artURL(), alt: '' })); }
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
  setText('when', d ? `Day ${d} of ${config.days}, ${fmtDate(todayISO())}` : started ? (first > todayISO() ? `Begins ${fmtDate(first, true)}` : `${many(config.days, 'day')}, ended`) : 'Not begun yet');
  const rounds = Math.ceil(config.chants / MALA), waiting = x && n >= config.chants && config.templeRequired && !x.temple;
  setText('hint', !started ? 'Say the mantra once, then tap the beads. Your first tap begins today.' : !d ? '' : waiting ? 'All said. Record your temple visit to complete the day.' : n >= config.chants ? 'Today is complete. You can keep going if you wish.' : config.chants > MALA ? `Mala ${Math.floor(n / MALA) + 1} of ${rounds}, bead ${n % MALA} of ${MALA}` : n ? '' : 'Say it once, tap once.');
  $('mala').disabled = started && !d;
  $('mala').setAttribute('aria-label', p.name + ' beads. Count one chant');
  $('undo').disabled = !undos.length;
  const ask = $('stageAsk'); ask.replaceChildren();
  const button = (text, act, main, tip) => { const b = el('button', text, { type: 'button', className: main ? 'main' : '' }); b.dataset.act = act; b.dataset.tip = tip; ask.append(b); };
  if (!started) { { button('Choose a vow', 'begin', false, 'Ready-made lengths, or your own. Tapping the beads also works.'); button('Bring my progress here', 'move', false, 'From another phone or browser, by file or by code.'); if (globalThis.Chiku?.invited()) button('First steps', 'intro', false, 'Four short steps. You can leave at any of them.'); } }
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
  setText('journeyTitle', config.days === 1 ? 'Your day' : `Your ${config.days} days`);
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
function renderProgress() {
  const t = tallies();
  sums($('sums'), [['Chants in all', t.total], ['Days in a row', t.streak], ['Longest run', t.best], ['Full malas', Math.floor(t.total / MALA)]]);
  const whole = config.chants * config.days, part = Math.min(whole, t.cycle);
  setText('vowPart', `This vow: ${t.cycle.toLocaleString()} of ${many(whole, 'chant')}`); setText('vowLeft', part < whole ? `${(whole - part).toLocaleString()} to go` : 'All said');
  $('vowFill').style.width = part / whole * 100 + '%';
  const base = dayNumber(todayISO()), said = [], by = {};
  // The days of earlier rounds count too, as they do in the sums above.
  for (const x of [...Array.from({ length: config.days }, (_, i) => day(i + 1)), ...(state.archives || []).flatMap(a => Object.values(a.days))]) if (x?.date) by[x.date] = (by[x.date] || 0) + dayTotal(x);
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
    if (validConfig({ ...config, days: config.days + open.length })) acts.push([`Add ${many(open.length, 'day')} at the end`, () => addAtEnd(open.length), 'Your vow ends a little later and keeps its full length.']);
    acts.push(['Begin again from day 1', () => openPlan('next'), 'Keeps this vow in the list and starts fresh.'], ['Leave it and carry on', () => changePlan(() => { state.missedSeen = addDays(todayISO(), -1); }), 'Leaves those days as they are. I stop asking.']);
    list.push(notice(open.length === 1 ? `Day ${open[0]} was not completed` : `${open.length} days were not completed`, 'It happens to everyone. How would you like to go on?', acts));
  } else if (over) list.push(notice(config.days === 1 ? 'Your day has ended' : `Your ${config.days} days have ended`, `${t.done} of ${many(config.days, 'day')} complete, ${many(t.cycle, 'chant')} said.`, [['See the summary', finish, 'Every chant and day of this vow on one page.'], ['Begin another vow', () => openPlan('next'), 'Keeps the finished vow and starts at day one.']]));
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
// Words chosen by dragging can end outside a dialog, and that is no click outside it. half: a form someone has begun to fill in.
let pressedOn = null, half = null;
document.addEventListener('pointerdown', e => { pressedOn = e.target; }, true);
document.addEventListener('input', e => { half = e.target.closest('#dayDialog, #planDialog') || half; });
document.querySelectorAll('dialog').forEach(x => {
  x.addEventListener('click', e => { if (e.target === x && pressedOn === x && half !== x && !['customDialog', 'askDialog'].includes(x.id)) { const r = x.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) x.close(); } });
  x.addEventListener('close', () => { if (half === x) half = null; if (x.contains($('toast'))) document.body.append($('toast')); });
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
  $('planTitle').textContent = change ? 'Change this vow' : mode === 'next' ? 'Begin another vow' : 'Begin a vow';
  $('planIntro').textContent = change ? `${p.name}. Everything you have recorded is kept.` : mode === 'next' ? `${p.name}. The present one moves to Earlier vows in Settings.` : `${p.name}. Choose one, or set your own.`;
  $('planSubmit').textContent = change ? 'Save' : 'Begin'; 
  $('planChants').value = config.chants; $('planDays').value = config.days; $('planTemple').checked = config.templeRequired; $('planStart').value = change ? day(1).date : todayISO(); $('planError').textContent = '';
  const list = activePractice === 'subrahmanya' ? [[6, 108, 'Skanda Shashti', 'six days'], ...VOWS] : activePractice === 'ganga' ? [[48, 1, 'Before each bath', '48 days'], ...VOWS] : VOWS;
  $('vows').replaceChildren(...list.map(([days, chants, name, sub]) => { const b = el('button', name, { type: 'button', onclick: () => { $('planDays').value = days; $('planChants').value = chants; planSum(); } }); b.dataset.plan = days + 'x' + chants; b.append(el('small', `${sub ? sub + ', ' : ''}${chants} a day`)); return b; }));
  planSum(); openDialog('planDialog');
}
const planLimit = (c, n) => !Number.isInteger(n) || n < 1 || n > 365 ? 'Choose 1 to 365 days.' : !Number.isInteger(c) || c < 1 || c > 10008 ? 'Choose 1 to 10,008 chants a day.' : `That is more than one vow can hold. With ${c.toLocaleString()} a day, choose up to ${Math.floor(MOST / c)} days.`;
// Days that were moved keep their own dates, so the end is read from them where they exist. One moved past the last day has its date for itself.
const lastDate = n => { let last = ''; for (let d = 1; d <= n; d++) if (day(d)?.date > last) last = day(d).date; return last; };
function planEnd(start, n) {
  if (planMode !== 'change') return addDays(start, n - 1);
  const by = dayNumber(start) - dayNumber(day(1).date), last = Math.min(n, config.days); return addDays(lastDate(last), by + n - last);
}
function planSum() {
  const c = +$('planChants').value, n = +$('planDays').value, s = $('planStart').value, ok = validConfig({ chants: c, days: n, templeRequired: true });
  $('planSum').textContent = ok ? `${many(c * n, 'chant')} in ${many(n, 'day')}${validISODate(s) ? `, ending ${fmtDate(planEnd(s, n), true)}` : ''}.` : planLimit(c, n);
  document.querySelectorAll('#vows button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.plan === n + 'x' + c)));
}
$('planForm').addEventListener('input', planSum);
$('planForm').addEventListener('submit', async e => {
  e.preventDefault();
  const next = { chants: +$('planChants').value, days: +$('planDays').value, templeRequired: $('planTemple').checked }, start = $('planStart').value;
  const fail = text => { $('planError').textContent = text; return false; };
  if (!validConfig(next)) return fail(planLimit(next.chants, next.days));
  if (!validISODate(start)) return fail('Choose the first day.');
  if (planMode === 'change') return reshape(next, start, fail);
  const ok = await changePlan(() => {
    if (planMode === 'next') archive(); else if (begun()) return fail('This vow was begun in another tab. Close this and look again.');
    for (let d = 1; d <= 365; d++) { if (d > next.days) delete state['d' + d]; else if (day(d)) setDayTotal(day(d), dayTotal(day(d)), next.chants); }
    config = next; layOut(start);
  }, start > todayISO() ? `Your vow begins on ${fmtDate(start)}.` : 'Your vow has begun.');
  if (ok) planDone();
});
function planDone() { $('planDialog').close(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }
// A vow already under way can become shorter or longer, move its first day or change its goal. Nothing said is lost.
async function reshape(next, start, fail) {
  const by = dayNumber(start) - dayNumber(day(1).date), beyond = [];
  for (let d = 1; d <= config.days; d++) if (dayRecorded(day(d))) {
    if (addDays(day(d).date, by) > todayISO()) return fail(`Day ${d} already has something recorded and would fall after today. Choose an earlier first day.`);
    if (d > next.days) beyond.push(d);
  }
  if (beyond.length) {
    const how = await ask(`Make it ${many(next.days, 'day')}?`, `You have already recorded ${beyond.length === 1 ? `day ${beyond[0]}` : `${beyond.length} days after day ${next.days}`}. Nothing you said is lost, whichever you choose.`, [[`Start ${many(next.days, 'new day')} today`, 'new', 'main'], [`Shorten this vow to ${many(next.days, 'day')}`, 'cut'], ['Leave it as it is', null]]);
    if (!how) return;
    if (how === 'new') { if (await changePlan(() => { archive(); config = next; layOut(todayISO()); }, 'A new vow begins today. The one before is under Earlier vows.')) planDone(); return; }
  }
  const ok = await changePlan(() => {
    const over = []; for (let d = next.days + 1; d <= config.days; d++) { if (dayRecorded(day(d))) over.push(day(d)); }
    if (over.length) { const from = beyond[0], days = {}; let n = 0; for (let d = from; d <= config.days; d++) { if (d > beyond.at(-1)) break; days['d' + ++n] = structuredClone(day(d)); } state.archives = [...(state.archives || []), { id: String(Date.now()), endedAt: new Date().toISOString(), config: { ...config, days: n }, days }]; }
    for (let d = next.days + 1; d <= config.days; d++) delete state['d' + d];
    for (let d = 1; d <= next.days; d++) {
      const x = day(d); if (!x) { state['d' + d] = { marks: NO_MARKS(next.chants), temple: false, date: addDays(lastDate(d - 1), 1) }; continue; }
      const kept = dayIsComplete(x, config) && x.date < todayISO(); setDayTotal(x, dayTotal(x), next.chants); if (kept && !dayIsComplete(x, next)) x.done = true;
      if (x.date) x.date = addDays(x.date, by);
    }
    state.config = next;
  }, 'Your vow has been changed.');
  if (ok) planDone();
}
function archive() {
  let any = false; const days = {};
  for (let d = 1; d <= config.days; d++) { days['d' + d] = structuredClone(day(d) ?? { marks: NO_MARKS(config.chants), temple: false, date: '' }); any ||= dayRecorded(day(d)); }
  const archives = [...(state.archives || [])]; if (any) archives.push({ id: String(Date.now()), endedAt: new Date().toISOString(), config: { ...config }, days });
  state = { archives, cycleId: String(Date.now()), lastBackup: state.lastBackup, backupLater: state.backupLater, sharedCountMigrated: true };
}

// ── One day ──
let editing = null, editedIn = '';
function openDay(d) {
  if (!day(d) || isFuture(d)) return; const x = day(d); editing = d; editedIn = activePractice;
  $('dayTitle').textContent = `Day ${d}`; $('dayWhen').textContent = fmtDate(x.date, true); $('dayChants').value = dayTotal(x); $('dayFill').textContent = `All ${config.chants}`;
  $('dayTemple').checked = x.temple; $('dayNote').value = x.note || ''; $('dayDate').value = x.date; openDialog('dayDialog');
}
$('dayForm').addEventListener('submit', async e => {
  e.preventDefault(); const d = editing, n = +$('dayChants').value, temple = $('dayTemple').checked, note = $('dayNote').value, date = $('dayDate').value, move = $('dayShift').checked;
  if (!Number.isInteger(n) || n < 0) return;
  // The practice was changed, or the vow erased in another tab, while this was open: it would be saved in the wrong place.
  if (editedIn !== activePractice || !day(d)) { $('dayDialog').close(); render(); toast('Something changed meanwhile, so nothing was saved. Open the day again.', 6000); return; }
  if (!validISODate(date)) { toast('Choose a date for this day.'); return; }
  stopAudio(); const was = day(d).date;
  if (date !== was) {
    const by = dayNumber(date) - dayNumber(was), clash = [], moving = i => i === d || (move && i > d), taken = new Set();
    for (let i = 1; i <= config.days; i++) if (moving(i) && day(i).date) taken.add(addDays(day(i).date, by));
    for (let i = 1; i <= config.days; i++) if (!moving(i) && taken.has(day(i).date)) clash.push(i);
    // What was said stays where it can be seen: a day with something recorded never moves past today.
    for (let i = 1; i <= config.days; i++) if (moving(i) && day(i).date && addDays(day(i).date, by) > todayISO() && (dayRecorded(day(i)) || (i === d && (n || temple || note)))) { toast(`Day ${i} has something recorded and would fall after today. Choose an earlier date.`, 6000); return; }
    if (clash.length) { toast(`Day ${clash[0]} already has that date.`); return; }
    await changePlan(() => { for (let i = d; i <= (move ? config.days : d); i++) if (day(i).date) day(i).date = addDays(day(i).date, by); }, null);
  }
  if (isFuture(d)) { $('dayDialog').close(); render(); toast(`Day ${d} is now on ${fmtDate(date)}.`); return; }
  $('dayDialog').close();
  await changeDay(d, x => { if (n !== dayTotal(x)) setDayTotal(x, n, config.chants); x.temple = temple; if (note) x.note = note; else delete x.note; }, { message: `Day ${d} saved` });
  noteFor = ''; render();
});

// ── The day's verse, and the end of a vow ──
const artURL = () => coverURL || painting(activePractice);
function bless(d) {
  const [ref, sa, en] = GITA_VERSES[(d - 1) % GITA_VERSES.length], n = config.days - Array.from({ length: config.days }, (_, i) => complete(i + 1)).filter(Boolean).length;
  $('blessArt').replaceChildren(el('img', null, { src: artURL(), alt: '' })); $('blessTitle').textContent = `Day ${d} is complete`;
  $('blessLine').textContent = `${many(dayTotal(day(d)), 'chant')} said. ${n === 1 ? 'One day' : n + ' days'} left.`;
  $('blessSa').textContent = whole(sa); $('blessEn').textContent = en; $('blessRef').textContent = `Bhagavad Gita ${ref}`; $('blessRef').href = `https://gita-learner.chandralanka.com/#${ref}`;
  if (audioRun?.counts) stopAudio(); openDialog('blessDialog');
}
function finish() {
  const t = tallies(), all = t.done === config.days; stopAudio(); setFocus(false);
  $('finishArt').replaceChildren(el('img', null, { src: artURL(), alt: '' }));
  $('finishTitle').textContent = all ? 'Your vow is complete' : 'Your vow has ended'; $('finishLine').textContent = all ? `${config.days === 1 ? 'Your day' : `Every one of your ${config.days} days`} with ${PRACTICES[activePractice].name}, kept.` : `${t.done} of ${many(config.days, 'day')} complete with ${PRACTICES[activePractice].name}. Every chant still counts.`;
  sums($('finishSums'), [['Chants', t.cycle], ['Days complete', t.done], ['Longest run', t.best], ['Temple visits', t.temples]]); openDialog('finishDialog');
}

// ── Full screen counting ──
let wakeLock = null, inFocus = false;
async function setFocus(on) {
  if (on === inFocus) return; inFocus = on; document.body.classList.toggle('focus', on); $('leaveFocus').hidden = !on;
  tell('focus');
  if (on) { scrollTo(0, 0); $('mala').focus({ preventScroll: true }); keepAwake(); } else { if (!sounding()) letSleep(); $('focus').focus({ preventScroll: true }); }
}
// One hold on the screen at a time, so that letting go of it always lets the screen sleep.
async function keepAwake() { if (wakeLock && !wakeLock.released) return; try { const w = await navigator.wakeLock?.request('screen'); if ((inFocus || sounding()) && (!wakeLock || wakeLock.released)) wakeLock = w; else w?.release().catch(() => {}); } catch (_) {} }
function letSleep() { wakeLock?.release().catch(() => {}); wakeLock = null; }
$('mala').addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }); // a key held down is one chant
document.addEventListener('keydown', e => {
  if (!inFocus || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') { e.preventDefault(); setFocus(false); }
  else if (e.key === 'Backspace') { e.preventDefault(); if (!e.repeat) undoLast(); }
  else if (e.code === 'Space' && !e.target.closest('button,a')) { e.preventDefault(); if (!e.repeat) count(); }
});

// ── Recordings: one full playing counts one chant ──
let voiceNow = null; // { url, seconds, marks }: the person's own recording for this practice. The rest is in voice.js.
const voices = new Set(), usesVoice = () => Boolean(voiceNow && preferences.mine?.[activePractice]);
const player = $('player'); let audioReady = true, audioRun = null, gapTimer = null, rescued = null;
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('vratha-playback') : null; if (channel) channel.onmessage = () => stopAudio();
function chosenRecording() { const p = PRACTICES[activePractice]; if (voiceNow && (usesVoice() || (p.custom && !customAudioURL))) return voiceNow.url; return p.custom ? customAudioURL : preferences.version === '2' && p.audio2 ? p.audio2 : p.audio; }
function setRecording() { stopAudio(); if (rescued) URL.revokeObjectURL(rescued); rescued = null; const src = chosenRecording(); if (src) player.src = src; else player.removeAttribute('src'); }
// Held means something outside stopped the sound: a phone call, headphones pulled out, another app.
const sounding = () => Boolean(audioRun) && !audioRun.held;
function renderAudio() {
  const on = sounding(); $('listen').lastElementChild.textContent = on ? 'Pause' : 'Listen'; $('listen').querySelector('path').setAttribute('d', on ? 'M8 5v14M16 5v14' : 'M7 5v14l12-7Z'); $('play').textContent = on ? 'Pause' : $('countPlays').checked ? 'Play and count' : 'Play in the background'; globalThis.alongState?.(); tell('audio');
}
function stopAudio() { audioRun = null; clearTimeout(gapTimer); player.pause(); renderAudio(); if (!inFocus) letSleep(); }
async function playAudio() {
  if (sounding()) return stopAudio();
  const counts = $('countPlays').checked;
  if (counts && !begun() && await changePlan(() => { layOut(todayISO()); })) sayBegun();
  if (counts && !todayIndex()) { toast('There is no day of your vow today. Turn off counting to listen anyway.', 5000); return; }
  if (!player.getAttribute('src')) setRecording();
  const run = audioRun = { counts, id: activePractice, date: todayISO(), cycle: state.cycleId }; channel?.postMessage('playing'); renderAudio(); keepAwake();
  if (navigator.mediaSession) { navigator.mediaSession.metadata = new MediaMetadata({ title: PRACTICES[run.id].title, artist: 'Vratha', artwork: [{ src: 'assets/icon-512-square.png', sizes: '512x512', type: 'image/png' }] }); navigator.mediaSession.setActionHandler('pause', stopAudio); navigator.mediaSession.setActionHandler('play', () => { if (!sounding()) playAudio(); }); }
  if (player.ended) player.currentTime = 0;
  await start(run);
}
// Without counting it repeats by itself, which goes on playing with the screen locked.
const setLoop = () => { player.loop = Boolean(audioRun && !audioRun.counts && $('audioGap').value === '0' && !$('stopAfter').checked); };
async function start(run) {
  setLoop();
  player.playbackRate = Number($('audioSpeed').value) || 1;
  try { await player.play(); run.going = true; } catch (error) { if (audioRun === run && error.name !== 'AbortError' && error.name !== 'NotSupportedError' && !player.error) { stopAudio(); toast('Tap Listen once more to play.'); } }
}
player.addEventListener('error', async () => { // fetch the whole file and carry on from it
  const run = audioRun, src = chosenRecording(); if (!run) return;
  if (rescued || !src || src.startsWith('blob:')) { stopAudio(); tell('stuck', 'sound'); toast('This recording cannot be played here. Counting by hand still works.'); return; }
  try { const at = player.currentTime, r = await fetch(src); if (!r.ok) throw 0; rescued = URL.createObjectURL(await r.blob()); if (audioRun !== run) return; player.src = rescued; player.currentTime = at || 0; await start(run); }
  catch (_) { if (audioRun === run) { stopAudio(); tell('stuck', 'sound'); toast('The recording could not be loaded. Check your connection and try again.'); } }
});
player.addEventListener('pause', () => { if (!audioRun?.going || !player.paused || player.ended || player.error) return; audioRun.held = true; renderAudio(); if (!inFocus) letSleep(); });
player.addEventListener('playing', () => { if (audioRun?.held) { audioRun.held = false; renderAudio(); keepAwake(); } }); // the system may carry on by itself after a call
player.addEventListener('ended', async () => {
  const run = audioRun; if (!run) return;
  if (run.counts && (run.id !== activePractice || run.date !== todayISO() || run.cycle !== state.cycleId)) return stopAudio();
  if (run.counts) await count(true);
  if (audioRun !== run) return;
  if ($('stopAfter').checked || (run.counts && dayTotal(day(todayIndex())) === config.chants)) return stopAudio();
  gapTimer = setTimeout(() => { if (audioRun === run) { player.currentTime = 0; start(run); } }, Number($('audioGap').value) * 1000);
});
for (const [id, key] of [['audioSpeed', 'speed'], ['audioGap', 'gap'], ['audioVersion', 'version']]) $(id).addEventListener('change', () => { if (id === 'audioVersion') { const me = $(id).value === 'me'; if (me) (preferences.mine ??= {})[activePractice] = true; else { if (preferences.mine) delete preferences.mine[activePractice]; preferences.version = $(id).value; } savePreferences(); setRecording(); hintVoice(); } else { preferences[key] = $(id).value; savePreferences(); setLoop(); } player.playbackRate = Number($('audioSpeed').value) || 1; });
$('stopAfter').addEventListener('change', setLoop);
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
  if (p.painting) box.append(el('h3', 'The painting'), el('img', null, { src: painting(activePractice, 'whole'), width: 1024, height: 1024, loading: 'lazy', className: 'sheet', alt: p.painting }), el('small', 'Made with an image model, then checked by eye.'));
  if (p.source) { const s = el('small', 'Text compared with '), link = (h, t) => el('a', t, { href: h, target: '_blank', rel: 'noopener' }); s.append(link(p.source, new URL(p.source).hostname.replace('www.', ''))); if (p.source2) s.append(' and ', link(p.source2, 'its page for the second prayer')); p.more?.forEach(([h, t], i) => s.append(i === p.more.length - 1 ? ' and ' : ', ', link(h, t))); s.append('.'); s.dataset.tip = 'The page this text was compared with.'; box.append(s); }
  renderReaderAttachments();
}
function setReading(size, keep = true) { size = Math.min(36, Math.max(16, Number(size) || 22)); if (keep) preferences.readingSize = size; document.documentElement.style.setProperty('--read', size + 'px'); $('readingSize').value = size; if (keep) savePreferences(); }
$('script').append(...SCRIPTS.map(([k, name]) => new Option(name, k)));
$('script').addEventListener('change', e => { preferences.script = e.target.value; savePreferences(); renderReader(); renderMantra(); });
$('readingSize').addEventListener('input', e => setReading(e.target.value));
function renderMantra() {
  const p = PRACTICES[activePractice], s = script(), box = $('mantra'), roman = $('mantraRoman'), gan = activePractice === 'ganapati';
  if (p.custom) { box.textContent = p.en.length > 260 ? p.en.slice(0, 240).replace(/[\ud800-\udbff]$/, '').trimEnd() + ' …' : p.en; box.lang = ''; box.dir = 'auto'; roman.textContent = ''; return; }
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
  const p = PRACTICES[activePractice]; dress(); $('editCustom').hidden = !p.custom; audioReady = !p.custom;
  configurePracticeMedia(); if (!p.custom) setRecording(); globalThis.loadVoice?.(); renderMantra(); renderTiles();
}
async function switchPractice(id) {
  if (!Object.hasOwn(PRACTICES, id)) return;
  await saveNote(); stopAudio();
  await practiceLock(() => { activePractice = id; try { sessionStorage.setItem('vratha_active_practice', id); localStorage.setItem('vratha_last_practice', id); } catch (_) {} undos = []; noteFor = ''; saveFailed = false; load(); });
  configurePractice(); render();
  try { const u = new URL(location.href); if (id === 'ganapati' || PRACTICES[id].custom) u.searchParams.delete('practice'); else u.searchParams.set('practice', id); history.replaceState(null, '', u); } catch (_) {}
  announce(PRACTICES[id].name + ' chosen');
}
// One way of drawing a practice, for the list at the top and the tiles at the bottom.
function practiceCard(id, cut, pick) {
  const p = PRACTICES[id], st = id === activePractice ? state : readState(id), c = getPracticeConfig(st); let done = 0, any = false;
  for (let d = 1; d <= c.days; d++) { if (dayIsComplete(st['d' + d], c)) done++; any ||= Boolean(st['d' + d]?.date); }
  const b = el('button', null, { type: 'button', onclick: () => pick(id) }), disc = el('span', null, { className: 'disc' }), size = cut === 'small' ? {} : { width: 880, height: 880, loading: 'lazy' };
  disc.append(el('img', null, { ...size, src: painting(id, cut), alt: '' })); b.append(disc, el('b', p.name), el('small', any ? `${done} of ${many(c.days, 'day')}` : 'Not begun'));
  if (p.custom) mediaStore(id).then(m => { if (m?.cover) { const u = URL.createObjectURL(m.cover.blob); disc.replaceChildren(el('img', null, { src: u, alt: '', onload: () => URL.revokeObjectURL(u) })); } }).catch(() => {});
  return b;
}
function openChooser() {
  $('gallery').replaceChildren(...Object.keys(PRACTICES).map(id => { const b = practiceCard(id, 'small', async id => { $('chooserDialog').close(); await switchPractice(id); scrollTo(0, 0); }); if (id === activePractice) b.setAttribute('aria-current', 'true'); return b; }));
  openDialog('chooserDialog');
}
function renderTiles() {
  $('tiles').replaceChildren(...Object.keys(PRACTICES).filter(id => id !== activePractice).map(id => practiceCard(id, 'round', async id => { await switchPractice(id); scrollTo(0, 0); $('mala').focus({ preventScroll: true }); })));
}

// ── Copies ──
function validDay(x, chants) { return Boolean(x && typeof x === 'object' && Array.isArray(x.marks) && x.marks.length === chants && x.marks.every(v => typeof v === 'boolean') && typeof x.temple === 'boolean' && typeof x.date === 'string' && (!x.date || validISODate(x.date)) && (x.extra === undefined || (Number.isInteger(x.extra) && x.extra > 0 && x.extra <= 1e6)) && (x.note === undefined || (typeof x.note === 'string' && x.note.length <= 2000))); }
function validBackup(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  if (data.customPractice !== undefined && (!validCustomPractice(data.customPractice) || data.practiceId !== data.customPractice.id)) return false;
  if (data.practiceId !== undefined && !Object.hasOwn(PRACTICES, data.practiceId) && !data.customPractice) return false;
  for (const [k, ok] of [['datesFixed', v => typeof v === 'boolean'], ['cycleId', v => typeof v === 'string' && v.length <= 100], ['updatedAt', v => Number.isSafeInteger(v) && v >= 0], ['lastBackup', v => typeof v === 'string' && Number.isFinite(Date.parse(v))], ['config', validConfig], ['missedSeen', validISODate], ['backupLater', validISODate]]) if (data[k] !== undefined && !ok(data[k])) return false;
  const c = getPracticeConfig(data), keys = Object.keys(data).filter(k => /^d\d+$/.test(k));
  if (!keys.length && !data.archives?.length && !data.customPractice && !data.voice) return false;
  if (data.customPractice && data.media === undefined && !data.customPractice.en) return false;
  if (keys.some(k => +k.slice(1) < 1 || +k.slice(1) > c.days || !validDay(data[k], c.chants))) return false;
  return data.archives === undefined || (Array.isArray(data.archives) && data.archives.every(a => { if (!a || typeof a.endedAt !== 'string' || !a.days || (a.config !== undefined && !validConfig(a.config))) return false; const g = pastConfig(a); return Array.from({ length: g.days }, (_, i) => a.days['d' + (i + 1)]).every(x => validDay(x, g.chants)); }));
}
function downloadFile(name, content, type) { const url = URL.createObjectURL(new Blob([content], { type })), a = el('a', null, { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
async function gather(everything, files = true) {
  const ids = (everything ? Object.keys(PRACTICES) : [activePractice]).filter(id => { if (!files && PRACTICES[id].custom && !PRACTICES[id].en) return false; const s = id === activePractice ? state : readState(id); return hasDays(s) || s.archives?.length || PRACTICES[id].custom || (files && voices.has(id)); });
  const practices = []; for (const id of ids) practices.push(await portablePracticeBackup(id === activePractice ? state : readState(id), id, files));
  return { ids, practices };
}
async function backup(everything) {
  await saveNote(); let out;
  try { out = await gather(everything); } catch (e) { toast('The copy could not be made. ' + e.message, 6000); return; }
  if (!out.ids.length) { toast('There is nothing to save yet.'); return; }
  const name = `vratha-${everything ? 'everything' : activePractice.startsWith('custom') ? 'my-practice' : activePractice}-${todayISO()}.json`, text = JSON.stringify(everything ? { vratha: 1, savedAt: new Date().toISOString(), practices: out.practices, preferences } : out.practices[0]), file = new File([text], name, { type: 'application/json' });
  let sent = false; if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); sent = true; } catch (e) { if (e.name === 'AbortError') return; } }
  if (!sent) downloadFile(name, text, 'application/json');
  await practiceLock(() => { sync(); state.lastBackup = new Date().toISOString(); saveState(); render(); }); settingsText(); toast(sent ? 'Copy saved.' : 'Copy saved to your downloads.');
}
$('importFile').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    if (file.size > 400 * 1024 * 1024) throw new Error('This file is too large.');
    let data; try { data = JSON.parse(await file.text()); } catch (_) { throw new Error('This is not a file saved by Vratha.'); }
    await bringIn(data);
  } catch (error) { tell('stuck', 'file'); toast(error.message, 7000); }
});
async function bringIn(data) {
    const list = Array.isArray(data?.practices) ? data.practices : [data]; if (!list.length || list.some(x => !validBackup(x))) throw new Error('This is not a file saved by Vratha, or it is damaged. Nothing was changed.');
    const names = list.map(x => x.customPractice?.name || PRACTICES[x.practiceId || 'ganapati'].name), clash = list.filter(x => { try { const s = JSON.parse(localStorage.getItem(practiceStorageKey(x.practiceId || 'ganapati'))); return s && (Object.keys(s).some(k => /^d\d+$/.test(k) && dayRecorded(s[k])) || s.archives?.length); } catch (_) { return false; } });
    const name = x => x.customPractice?.name || PRACTICES[x.practiceId || 'ganapati'].name;
    const how = clash.length ? await ask('Both have progress', `The copy holds ${names.join(', ')}. This browser already has something for ${clash.map(name).join(', ')}. Combining keeps the larger count for each day of the same vow, and files a different vow under Earlier vows.`, [['Combine both', 'join', 'main'], ['Use only the copy', 'swap'], ['Keep what is here', null]]) : 'swap';
    if (!how) return;
    await saveNote(); stopAudio();
    const before = list.map(x => { const k = practiceStorageKey(x.practiceId || 'ganapati'); return [k, localStorage.getItem(k)]; });
    for (const x of list) await restorePracticeBackup(x, how === 'join' && clash.includes(x));
    if (data.preferences && typeof data.preferences === 'object') { for (const k of ['script', 'readingSize', 'chime', 'haptics', 'speed', 'gap', 'version', 'countPlays']) if (preferences[k] === undefined && ['string', 'number', 'boolean'].includes(typeof data.preferences[k])) preferences[k] = data.preferences[k]; savePreferences(); usePreferences(); }
    document.querySelectorAll('dialog[open]').forEach(x => x.close()); refreshCustomRegistry(); saveFailed = false; noteFor = '';
    await switchPractice(list.some(x => (x.practiceId || 'ganapati') === activePractice) ? activePractice : list[0].practiceId || 'ganapati');
    const after = before.map(([k]) => localStorage.getItem(k));
    toast(`${how === 'join' ? 'Combined' : 'Brought in'}: ${names.join(', ')}.`, 12000, list.some(x => x.customPractice) ? undefined : ['Undo', () => practiceLock(() => {
      if (before.some(([k], i) => localStorage.getItem(k) !== after[i])) { toast('Something was recorded since, so this was left as it is.'); return; }
      for (const [k, v] of before) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
      load(); undos = []; noteFor = ''; render(); renderTiles(); toast('Put back as it was.');
    })]);
}
// Two records of one practice become one. The same vow keeps the larger count of each day; a different vow goes under Earlier vows once.
function combine(mine, theirs) {
  const daysOf = s => { const c = getPracticeConfig(s), out = {}; for (let d = 1; d <= c.days; d++) out['d' + d] = s['d' + d] ?? { marks: NO_MARKS(c.chants), temple: false, date: '' }; return out; };
  const key = (days, c) => [days.d1?.date, c.chants, c.days].join(), said = days => Object.values(days).some(dayRecorded);
  const both = (a, b, c, theirs) => { const out = structuredClone(a); for (const k of Object.keys(out)) { const x = out[k], y = b[k]; if (!y) continue; const done = dayIsComplete(x, c) || dayIsComplete(y, theirs); if (dayTotal(y) > dayTotal(x)) setDayTotal(x, dayTotal(y), c.chants); x.temple ||= y.temple; if (done && !dayIsComplete(x, c)) x.done = true; if (y.note && !x.note?.includes(y.note)) x.note = (x.note ? x.note + '\n' + y.note : y.note).slice(0, 2000); } return out; };
  const [top, low] = (theirs.updatedAt || 0) > (mine.updatedAt || 0) && said(daysOf(theirs)) || !said(daysOf(mine)) ? [theirs, mine] : [mine, theirs];
  const out = structuredClone(top), c = getPracticeConfig(top), here = daysOf(top), k = key(here, c);
  const filed = s => (s.archives || []).map(a => ({ id: a.id || String(Date.parse(a.endedAt)), endedAt: a.endedAt, config: pastConfig(a), days: structuredClone(a.days) }));
  // Two vows begun on one day are both kept: each vow of one record meets at most one of the other.
  const past = filed(top), rest = filed(low), met = new Set(); let hereMet = false;
  const meet = (a, same) => { const x = past.find(b => !met.has(b) && key(b.days, b.config) === key(a.days, a.config) && same(b)); if (x) { x.days = both(x.days, a.days, x.config, a.config); met.add(x); } return Boolean(x); };
  const join = a => { if (hereMet || key(a.days, a.config) !== k) return false; Object.assign(out, both(here, a.days, c, a.config)); return hereMet = true; };
  const apart = rest.filter(a => !meet(a, b => b.id === a.id));
  if (said(daysOf(low))) { const a = { id: 'v' + Date.now(), endedAt: new Date().toISOString(), config: { ...getPracticeConfig(low) }, days: structuredClone(daysOf(low)) }; if (!join(a)) apart.push(a); }
  for (const a of apart) if (!meet(a, () => true) && !join(a)) { past.push(a); met.add(a); }
  if (hasDays(top)) out.config = { ...c };
  out.archives = past.sort((a, b) => Date.parse(a.endedAt) - Date.parse(b.endedAt)); const taken = new Set(); for (const a of out.archives) { while (taken.has(a.id)) a.id += '+'; taken.add(a.id); }
  if (mine.lastBackup) out.lastBackup = mine.lastBackup; return out;
}
// ── The same copy as text, for moving between browsers without a file. It is squeezed, never sent anywhere.
const shrink = st => JSON.parse(JSON.stringify(st, (k, v) => k === 'marks' && Array.isArray(v) ? v.filter(Boolean).length : v));
const grow = (st, c = getPracticeConfig(st)) => {
  const fix = (x, n) => { if (x && Number.isInteger(x.marks) && x.marks >= 0 && x.marks <= n) x.marks = Array.from({ length: n }, (_, i) => i < x.marks); };
  for (const k of Object.keys(st)) if (/^d\d+$/.test(k)) fix(st[k], c.chants);
  if (Array.isArray(st.archives)) for (const a of st.archives) for (const x of Object.values(a?.days || {})) fix(x, pastConfig(a).chants); return st;
};
const through = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
const mark = b => { let n = 7; for (const x of b) n = (n * 31 + x) % 1679616; return n.toString(36).padStart(4, '0'); };
async function makeCode() {
  await saveNote(); const { ids, practices } = await gather(true, false); if (!ids.length) return null;
  let bytes = new TextEncoder().encode(JSON.stringify({ vratha: 1, savedAt: new Date().toISOString(), practices: practices.map(shrink), preferences })), kind = 'T';
  if (globalThis.CompressionStream) { bytes = await through(bytes, new CompressionStream('deflate')); kind = 'Z'; }
  let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return `VRATHA-${kind}${mark(bytes)}-${btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}-END`;
}
async function readCode(text) {
  const t = text.replace(/[\s\u200b\ufeff]+/g, ''), m = /VRATHA-([TZ])([0-9a-z]{4})-([\w-]+)-END/.exec(t);
  if (!m) throw new Error(/VRATHA-/.test(t) ? 'Part of the code is missing. Copy all of it, from VRATHA to END.' : 'This is not a code from Vratha. It starts with VRATHA and finishes with END.');
  let bytes; try { bytes = Uint8Array.from(atob(m[3].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); } catch (_) { bytes = null; }
  if (!bytes || mark(bytes) !== m[2]) throw new Error('Part of the code is missing or changed. Copy all of it again.');
  if (m[1] === 'Z') { if (!globalThis.DecompressionStream) throw new Error('This browser is too old to read a code. Use a saved file instead.'); bytes = await through(bytes, new DecompressionStream('deflate')); }
  const data = JSON.parse(new TextDecoder().decode(bytes)); if (Array.isArray(data?.practices)) data.practices.forEach(x => x && grow(x)); return data;
}
async function openMove() {
  document.querySelectorAll('dialog[open]').forEach(x => x.close()); $('codeOut').value = ''; $('codeIn').value = ''; $('codeError').textContent = ''; $('moveNote').textContent = '';
  const { ids } = await gather(true, false), own = Object.values(PRACTICES).some(p => p.custom && !p.en); $('moveOut').hidden = !ids.length; $('moveNone').hidden = Boolean(ids.length); $('moveNone').textContent = own ? 'Your own mantra here is a picture or recording, which a code cannot hold. Use Save a copy of everything in Settings.' : 'There is nothing recorded in this browser yet.'; openDialog('moveDialog'); if (!ids.length) return;
  const code = await makeCode(); $('codeOut').value = code; const files = [];
  for (const id of Object.keys(PRACTICES)) if (voices.has(id) || (PRACTICES[id].custom && mediaEntries(await mediaStore(id).catch(() => null) || emptyMedia()).length)) files.push(PRACTICES[id].name);
  $('moveNote').textContent = files.length ? `The code leaves out pictures and recordings (${files.join(', ')}). Use the file for those.` : '';
}
async function copyCode() {
  const t = $('codeOut'); try { await navigator.clipboard.writeText(t.value); toast('Code copied. Paste it in the other browser.', 6000); } catch (_) { t.focus(); t.select(); toast('Press and hold the code, then choose Copy.', 6000); }
}
async function pasteCode() {
  $('codeError').textContent = ''; try { await bringIn(await readCode($('codeIn').value)); } catch (e) { $('codeError').textContent = e instanceof SyntaxError ? 'This code cannot be read.' : e.message; }
}

const clearToday = () => { const d = todayIndex(); $('overDialog').close(); if (!d || !dayRecorded(day(d))) return toast('Nothing is recorded today.'); return changeDay(d, x => { setDayTotal(x, 0, config.chants); x.temple = false; }, { message: '', celebrate: false }).then(ok => { const cleared = undos.at(-1); if (ok) toast('Today is back to zero.', 9000, ['Undo', () => undos.at(-1) === cleared ? undoLast() : toast('Something was recorded since, so this was left as it is.')]); else toast('Only a note is recorded today. It was left as it is.'); }); };
const restart = () => { $('overDialog').close(); return changePlan(() => { const same = { ...config }; archive(); config = same; layOut(todayISO()); }, 'Day 1 is today. The days before are under Earlier vows.').then(ok => { if (ok) scrollTo(0, 0); }); };
function openOver() {
  const d = todayIndex(), x = d && day(d); document.querySelectorAll('dialog[open]').forEach(x => x.close());
  $('overToday').hidden = !(x && (dayTotal(x) || x.temple)); $('overToday').lastElementChild.textContent = x ? `Takes away today’s ${many(dayTotal(x), 'chant')}. Other days stay.` : '';
  $('overVow').hidden = !begun(); $('overVow').lastElementChild.textContent = `Again ${many(config.chants, 'chant')} a day for ${many(config.days, 'day')}. The days so far stay in your totals.`;
  $('overErase').firstElementChild.textContent = `Erase ${PRACTICES[activePractice].name}`; $('overNew').hidden = !begun(); openDialog('overDialog');
}
async function eraseAll() {
  const answer = await ask('Erase everything?', 'Every practice, count, note, earlier vow, recording, mantra of your own and setting will be removed from this browser. This cannot be undone.', [['Save a copy first', 'copy', 'main'], ['Erase everything', true, 'danger'], ['Keep it', null]]);
  if (answer === 'copy') return backup(true); if (!answer) return;
  stopAudio(); clearTimeout(noteTimer); noteTimer = null;
  try {
    await practiceLock(async () => {
      for (const id of Object.keys(PRACTICES)) if (PRACTICES[id].custom) await mediaStore(id, undefined, true);
      for (const k of await voiceKeys()) await mediaStore(k, undefined, true);
      for (const box of [localStorage, sessionStorage]) for (const k of Object.keys(box)) if (/^(vratha_|ganapatiVratha)/.test(k) && k !== 'vratha_theme') box.removeItem(k);
    });
    practiceUpdates?.postMessage({ erased: true }); erased = true; location.replace(location.pathname);
  } catch (_) { toast('Something could not be removed. Please try again.', 6000); }
}
let erased = false; // stops this page writing anything back while it closes
async function reset() {
  const name = PRACTICES[activePractice].name; if (!await ask(`Erase ${name}?`, 'Its counts, notes and earlier vows will be removed from this browser.', [['Save a copy first', 'copy', 'main'], ['Erase', true, 'danger'], ['Keep it', false]]).then(a => a === 'copy' ? backup(false).then(() => false) : a)) return;
  clearTimeout(noteTimer); noteTimer = null; $('settingsDialog').close(); $('overDialog').close(); noteFor = ''; await changePlan(() => { state = { sharedCountMigrated: true }; }, `${name} was erased.`);
}
function settingsText() {
  $('settingsPlan').textContent = `${PRACTICES[activePractice].name}: ${many(config.chants, 'chant')} a day for ${many(config.days, 'day')}${config.templeRequired ? ', with a temple visit' : ''}.`;
  $('lastBackup').textContent = state.lastBackup ? `Last copy: ${new Date(state.lastBackup).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}.` : 'No copy saved yet.';
  const past = state.archives || []; $('pastSection').hidden = !past.length;
  $('archiveList').replaceChildren(...[...past].reverse().map(a => { const g = pastConfig(a), xs = Object.values(a.days), box = el('details', null, { className: 'past' }); box.append(el('summary', `${fmtDate(a.days.d1?.date) || 'No date'}: ${xs.filter(x => dayIsComplete(x, g)).length} of ${g.days} days, ${many(xs.reduce((s, x) => s + dayTotal(x), 0), 'chant')}`)); xs.forEach((x, i) => { if (dayRecorded(x)) box.append(el('p', `Day ${i + 1}, ${fmtDate(x.date)}: ${dayTotal(x)} of ${g.chants}${x.temple ? ', temple' : ''}${x.note ? '. ' + x.note : ''}`)); }); const b = el('button', 'Delete this earlier vow', { type: 'button', className: 'danger', onclick: () => dropPast(a.id) }); b.dataset.tip = 'Takes it out of your totals too.'; box.append(b); return box; }));
}
async function dropPast(id) { if (await changePlan(() => { state.archives = state.archives.filter(a => a.id !== id); }, 'That earlier vow was deleted.')) settingsText(); }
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
  const img = new Image(); img.src = artURL();
  await Promise.all([img.decode().catch(() => {}), document.fonts.load('60px Show', 'A').catch(() => {}), document.fonts.load('600 40px UI', 'A').catch(() => {})]);
  const bg = g.createRadialGradient(540, 430, 60, 540, 560, 900); bg.addColorStop(0, blend(deep, light, .84)); bg.addColorStop(1, blend(deep, '#0e0704', .4)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const disc = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); }, d = todayIndex(), n = d ? dayTotal(day(d)) : 0;
  const size = Math.min(config.chants, MALA), lit = d && n < config.chants ? n && n % size === 0 ? size : n % size : size, R = 372, cy = 450;
  const gap = Math.PI * 2 / (size + 1), bead = Math.min(19, R * gap * .42);
  for (let i = 0; i < size; i++) { const a = (i + 1) * gap; disc(540 + Math.sin(a) * R, cy - Math.cos(a) * R, bead, i < lit ? light : blend(deep, '#0e0704', .5)); }
  disc(540, cy - R, Math.min(22, R * gap - bead - 1), '#d2321f'); g.save(); g.beginPath(); g.arc(540, cy, 300, 0, 7); g.clip(); if (img.naturalWidth) { const s = 600 / Math.min(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s; g.drawImage(img, 540 - w / 2, cy - h / 2, w, h); } g.restore();
  g.textAlign = 'center'; const line = (text, y, font, fill) => { g.font = font; g.fillStyle = fill; g.fillText(text, 540, y, 960); };
  
  // A long name gets smaller letters, then a second line. Squeezed letters cannot be read.
  let px = 92, rows = [name]; const fits = () => { g.font = `${px}px Show, Georgia, serif`; return rows.every(r => g.measureText(r).width <= 960); };
  while (px > 56 && !fits()) px -= 4;
  if (!fits()) { const w = name.split(/\s+/); let cut = 1, best = Infinity; for (let i = 1; i < w.length; i++) { const m = Math.max(g.measureText(w.slice(0, i).join(' ')).width, g.measureText(w.slice(i).join(' ')).width); if (m < best) { best = m; cut = i; } } if (w.length > 1) rows = [w.slice(0, cut).join(' '), w.slice(cut).join(' ')]; while (px > 30 && !fits()) px -= 2; }
  rows.forEach((r, i) => line(r, rows.length > 1 ? 896 + i * 60 : 945, `${px}px Show, Georgia, serif`, '#fff4e2'));
   line(d ? `Day ${d} of ${config.days}` : `${t.done} of ${many(config.days, 'day')}`, 1012, '600 44px UI, sans-serif', blend(light, '#ffffff', .6));
  [[t.done, t.done === 1 ? 'day complete' : 'days complete'], [t.streak, t.streak === 1 ? 'day in a row' : 'days in a row'], [t.total.toLocaleString(), t.total === 1 ? 'chant in all' : 'chants in all']].forEach(([v, l], i) => { const x = 220 + i * 320; g.font = '92px Show, Georgia, serif'; g.fillStyle = light; g.fillText(v, x, 1160, 290); g.font = '34px UI, sans-serif'; g.fillStyle = '#fff4e2'; g.fillText(l, x, 1212); });
  line('vratha.chandralanka.com', 1300, '34px UI, sans-serif', blend(light, '#ffffff', .6));
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], `vratha-${activePractice.startsWith('custom') ? 'my-practice' : activePractice}-${todayISO()}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  downloadFile(file.name, blob, 'image/png'); toast('Picture saved to your downloads.');
}

// ── Light and dark, shared with chandralanka.com ──
{ let own; addEventListener('beforeprint', () => { own ??= document.documentElement.dataset.theme; document.documentElement.dataset.theme = 'light'; }); addEventListener('afterprint', () => { if (own) document.documentElement.dataset.theme = own; own = undefined; }); } // paper is white
function themeButton() { $('themeButton').setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? 'Use light colours' : 'Use dark colours'); }
function toggleTheme() {
  const m = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = m; themeButton();
  try { localStorage.setItem('vratha_theme', m); } catch (_) {}
  document.cookie = `mode=${m}; Max-Age=31536000; Path=/; SameSite=Lax${location.hostname.endsWith('chandralanka.com') ? '; Domain=chandralanka.com; Secure' : ''}`;
}
// Chosen on another chandralanka.com page while this one stayed open: it follows when someone comes back to it.
{ const shared = () => /(?:^|; )mode=(dark|light)/.exec(document.cookie)?.[1]; let known = shared();
  const follow = () => { const c = shared(); if (document.hidden || c === known) return; known = c; if (c) { document.documentElement.dataset.theme = c; themeButton(); } };
  addEventListener('pageshow', follow); document.addEventListener('visibilitychange', follow); }

// ── Every button ──
const ACTS = {
  count: () => count(), undo: undoLast, theme: toggleTheme, chooser: openChooser, focus: () => setFocus(!inFocus), begin: () => openPlan('begin'), next: () => openPlan('next'), change: () => openPlan(begun() ? 'change' : 'begin'),
  today: () => changePlan(() => { const by = dayNumber(todayISO()) - dayNumber(day(1).date); for (let d = 1; d <= config.days; d++) if (day(d).date) day(d).date = addDays(day(d).date, by); }, 'Your vow begins today.'),
  temple: () => changeDay(todayIndex(), x => { x.temple = !x.temple; }, { message: 'Temple visit updated' }),
  listen: () => sounding() ? stopAudio() : audioRun ? playAudio() : openDialog('listenDialog'), play: playAudio, 'listen-options': () => { $('alongDialog').close(); openDialog('listenDialog'); }, read: () => { renderReader(); openDialog('readerDialog'); },
  settings: () => { settingsText(); openDialog('settingsDialog'); }, help: () => openDialog('helpDialog'), close: b => b.closest('dialog').close(), fill: () => { $('dayChants').value = Math.max(+$('dayChants').value, config.chants); },
  card: shareCard, backup: () => backup(false), 'backup-all': () => backup(true), over: openOver, 'clear-today': clearToday, restart, 'erase-all': eraseAll, move: openMove, 'copy-code': copyCode, 'paste-code': pasteCode, 'set-today': () => openDay(todayIndex()), restore: () => $('importFile').click(), remind, reset,
  custom: () => { $('chooserDialog').close(); openCustomEditor(); }, 'edit-custom': () => { $('settingsDialog').close(); openCustomEditor(true); }, 'delete-custom': deleteCustomPractice,
  share: async () => { const url = 'https://vratha.chandralanka.com/' + (activePractice === 'ganapati' || PRACTICES[activePractice].custom ? '' : '?practice=' + activePractice); try { if (navigator.share) await navigator.share({ title: 'Vratha', text: 'A quiet way to keep a daily naam jaap', url }); else { await navigator.clipboard.writeText(url); toast('Link copied.'); } } catch (e) { if (e.name !== 'AbortError') toast(url, 8000); } },
};
function act(name, from) { return ACTS[name]?.(from); }
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b); const d = e.target.closest('.day'); if (d && d.dataset.day) openDay(+d.dataset.day); });

// ── Depth ── Things lean toward the pointer, and the beads toward a finger. Nothing moves for people who ask for less motion.
function lean(box, e, most) {
  const r = box.getBoundingClientRect(), x = Math.min(1, Math.max(-1, (e.clientX - r.left) / r.width * 2 - 1)), y = Math.min(1, Math.max(-1, (e.clientY - r.top) / r.height * 2 - 1)), s = box.style;
  s.setProperty('--ry', (x * most).toFixed(1) + 'deg'); s.setProperty('--rx', (-y * most).toFixed(1) + 'deg'); s.setProperty('--ry-n', (x * most).toFixed(1)); s.setProperty('--rx-n', (-y * most).toFixed(1));
  s.setProperty('--mx', ((x + 1) * 50).toFixed() + '%'); s.setProperty('--my', ((y + 1) * 50).toFixed() + '%');
}
const level = box => ['--rx', '--ry', '--rx-n', '--ry-n'].forEach(k => box.style.removeProperty(k));
{
  const mala = $('mala'), stage = $('stage'), tiles = $('tiles'); let tile = null, due = 0;
  const soon = run => { if (!due) due = requestAnimationFrame(() => { due = 0; run(); }); };
  stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !calm()) soon(() => lean(mala, e, 9)); });
  stage.addEventListener('pointerleave', () => { cancelAnimationFrame(due); due = 0; level(mala); });
  mala.addEventListener('pointerdown', e => { if (!calm()) lean(mala, e, 9); });
  for (const t of ['pointerup', 'pointercancel']) mala.addEventListener(t, e => { if (e.pointerType !== 'mouse') level(mala); });
  tiles.addEventListener('pointermove', e => { const b = e.target.closest('#tiles button'); if (b !== tile) { if (tile) level(tile); tile = b; } if (b && e.pointerType === 'mouse' && !calm()) soon(() => { if (tile === b) lean(b, e, 6); }); });
  tiles.addEventListener('pointerleave', () => { if (tile) level(tile); tile = null; });
}

// ── Staying in step ──
const refresh = () => { if (sync()) { if (audioRun?.counts) stopAudio(); noteFor = noteTimer ? noteFor : ''; } render(); };
if (practiceUpdates) practiceUpdates.onmessage = e => { if (e.data?.erased) { erased = true; location.reload(); } else if (e.data?.voice) { if (e.data.voice === activePractice) { stopAudio(); loadVoice(); } } else if (e.data?.practiceId === activePractice) refresh(); else renderTiles(); };
addEventListener('storage', e => { if (e.key === 'vratha_preferences') { try { preferences = JSON.parse(e.newValue) || {}; } catch (_) { return; } usePreferences(); renderMantra(); globalThis.showVoice?.(); return; } // chosen in another tab, so that this one does not write its older choices back
  if (e.key === null || e.key === practiceStorageKey(activePractice)) refresh(); else if (Object.keys(PRACTICES).some(id => e.key === practiceStorageKey(id))) renderTiles(); });
let shownDay = todayISO(); const newDay = () => { if (shownDay !== todayISO()) { shownDay = todayISO(); undos = []; if (audioRun?.counts) stopAudio(); saveNote().then(() => { noteFor = ''; render(); }); } };
setInterval(newDay, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNote(); else { newDay(); refresh(); if (inFocus || sounding()) keepAwake(); } });
addEventListener('pagehide', saveNote);

// ── Opening ──
function usePreferences() {
  $('completionSound').checked = Boolean(preferences.chime); $('hapticFeedback').checked = Boolean(preferences.haptics); $('hapticRow').hidden = !navigator.vibrate;
  $('audioSpeed').value = ['0.75', '1', '1.25'].includes(preferences.speed) ? preferences.speed : '1'; $('audioGap').value = ['0', '2', '5', '10'].includes(preferences.gap) ? preferences.gap : '0'; $('script').value = script(); setReading(preferences.readingSize || 22, false);
}
usePreferences();
load();
if (activePractice === 'ganapati' && !state.sharedCountMigrated && hasDays(state)) { // counts kept by the very first audio player
  try { const old = JSON.parse(localStorage.getItem('vratha_audio_counts_v1')), d = todayIndex(); if (d && old?.date === todayISO() && Array.isArray(old.counts)) setDayTotal(day(d), Math.max(dayTotal(day(d)), ...old.counts.filter(Number.isInteger)), config.chants); } catch (_) {}
  state.sharedCountMigrated = true; saveState();
}
themeButton(); configurePractice(); render();

// The helper comes last, when the page is ready and idle.
addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => document.body.append(el('script', null, { src: 'chiku.js?v=39' }))));

// Kept for use without a connection. A new version waits until nothing is playing.
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', async () => {
  try {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }), go = () => { if (reg.waiting && !audioRun) reg.waiting.postMessage('take-over'); };
    go(); reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', go));
    await navigator.serviceWorker.ready; if (!navigator.connection?.saveData) setTimeout(() => reg.active?.postMessage('keep-recordings'), 4000);
  } catch (_) {}
});
