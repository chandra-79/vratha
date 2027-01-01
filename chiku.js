/* The helper: a small palm squirrel that explains the buttons. Loaded after everything else.
   To change the animal or its name, change HELPER and draw(). Lines for controls sit beside each control as data-tip.
   It keeps only settings, counts of features used and the hour of the last seven sittings, in this browser. It is never part of saved copies or pictures. */
globalThis.Chiku = (() => {
const HELPER = { name: 'Chiku', animal: 'palm squirrel' }, KEY = 'vratha_helper', REST = 30000;

// ── What it says. Twelve words at most, written by hand ──
const LINES = {
  start: 'Tap the beads once and today begins. That is the whole setup.',
  rest: 'Point at a button and I tell you what it does.',
  touch: 'Tap me when you wonder what something does.',
  temple: 'All said. Record the temple visit and today is complete.',
  done: 'Today is done. Small and steady suits me too.',
  over: 'This vow has ended. Another can begin whenever you like.',
  later: 'Your first day is still ahead. I can wait.',
  full: 'This browser has no room left. Save a copy now.',
  sound: 'No sound? Check the connection. Tapping still counts.',
  file: 'Choose the .json file that Vratha saved for you earlier.',
  ask: 'What would you like to do? A word or two is enough.',
  none: 'I don’t know that one. Try one word, like sound.',
  found: 'Here is what I found. Choose one and I point to it.',
  practise: 'These beads are only for trying. Nothing here is saved.',
  practised: 'That is all there is to it. One name, one bead.',
  forgot: 'Forgotten. Your counts and notes are untouched.',
  again: 'Every tip is ready to be shown once more.',
  // For the moment it is: only what is true right now, never what was missed;   // practice is never a score, so no streaks and no records
  yesterday: 'Yesterday is gone. One round today counts.',
  gone: 'Those days are gone. One round today counts.',
  few: n => `${n === 1 ? 'One' : n} to go. Finish it now, then rest.`,
  mala: n => `${n} left in this mala. Just finish this one.`,
  going: n => `${n} said already. Only the next one matters.`,
  usual: 'This is your usual time. Shall we begin?',
  back: 'You came back. That is the hard part, and it is done.',
  half: 'Halfway. The middle asks the most, and here you are.',
  last: n => n === 1 ? 'The last day. You carried it all the way here.' : `${n} days left. The longer part is behind you.`,
  second: 'Day two is where a vow is really made.',
  late: 'There is still time today. A short sitting counts.',
  small: 'Hard to start today? Say just one, then see.',
};
// Each is said once, after the slower way has been used about five times.
const TIPS = [
  { id: 'fill', when: u => (u.day || 0) >= 5 && !u.fill, say: 'When correcting a day, one button fills in the whole goal.' },
  { id: 'focus', do: ['Open full screen', 'focus'], when: (u, t) => t.days >= 5 && !u.focus, say: 'Full screen keeps the beads large and the screen awake.' },
  { id: 'gap', do: ['Open Listen', 'listen'], when: u => (u.listen || 0) >= 5 && !u.audioGap, say: 'A pause between chants gives you time to repeat each one.' },
  { id: 'script', do: ['Open Read', 'read'], when: u => (u.read || 0) >= 5 && !u.script, say: 'Read can show the mantra in nine scripts. Look under Script.' },
  { id: 'remind', do: ['Open Settings', 'settings'], when: (u, t) => t.days >= 5 && !u.remind, say: 'Settings can put a daily reminder in your own calendar.' },
  { id: 'keys', when: u => (u.focus || 0) >= 5 && matchMedia('(hover: hover)').matches, say: 'In full screen, Space counts and Backspace takes one back.' },
];
// What can be asked for: [name, words people use, the control, what must be opened first]
const PLACES = [
  ['Count a chant', 'count chant tap bead mala jaap japa begin start number', '#mala'],
  ['Undo', 'undo mistake wrong extra back remove correct accident', '#undo'],
  ['Listen', 'sound audio recording play music voice hear pronounce pronunciation listen mute silent volume loud off', '#listen'],
  ['Record my voice', 'record my own voice microphone mic say speak recite recording', '#myVoice'],
  ['Read along', 'read along follow words light karaoke recite together learn help', '#along'],
  ['Listen in the background', 'background play quietly repeat loop without counting sleep', '#countPlays', 'listen'],
  ['Speed', 'slow slower fast faster speed quick', '#audioSpeed', 'listen'],
  ['Pause between chants', 'pause gap wait repeat silence between', '#audioGap', 'listen'],
  ['Read the mantra', 'read word text lyrics prayer mantra meaning sheet understand', '[data-act=read]'],
  ['Script', 'script language telugu kannada tamil hindi sanskrit english malayalam gujarati bengali odia roman translate', '#script', 'read'],
  ['Text size', 'big bigger large larger small smaller size zoom font text', '#readingSize', 'read'],
  ['Full screen', 'full screen big bigger large focus quiet distraction awake sleep keep on turn off', '#focus'],
  ['Practices', 'practice mantra deity god change switch other choose shiva krishna rama durga lakshmi hanuman gayatri ganesha', '#chooserButton'],
  ['Add your own mantra', 'own custom add new personal mantra name create upload picture pdf', '[data-act=custom]', 'chooser'],
  ['Light or dark', 'dark light theme colour color night bright mode', '#themeButton'],
  ['Change this vow', 'goal target change length stop pause end 1008 day more less shorter longer 108 21 48 vow edit temple date', '#vowTools [data-act=change]'],
  ['Begin a new vow', 'new vow begin start again restart another vratha mandala navaratri over', '#settingsDialog [data-act=next]', 'settings'],
  ['Correct a day', 'missed miss forgot day correct past yesterday fix edit date late catch', '#days'],
  ['Temple visit', 'temple visit mandir', '#temple'],
  ['Note', 'note write journal diary thought', '#dailyNote'],
  ['Bell at the goal', 'bell chime sound finish alert ring mute silent off', '#completionSound', 'settings'],
  ['Vibrate', 'vibrate vibration buzz haptic feel', '#hapticFeedback', 'settings'],
  ['Daily reminder', 'remind reminder alarm notify notification calendar forget time daily', '#reminderTime', 'settings'],
  ['Save a copy', 'save copy backup back export download safe move phone transfer sync lose', '[data-act=backup-all]', 'settings'],
  ['Bring back a copy', 'restore import bring back lost gone vanish disappear empty load phone transfer recover', '[data-act=restore]', 'settings'],
  ['Start over or erase', 'erase delete clear reset remove wipe zero restart over scratch count today again', '#overButton'],
  ['Send feedback', 'feedback email contact report problem bug broken suggest idea request thanks', '#feedback'],
  ['Move my data', 'move transfer phone browser device sync another switch code export import carry', '#moveButton'],
  ['Type today’s count', 'type number count many mala clicker enter set today add', '#setToday'],
  ['Share a picture', 'share picture image card post whatsapp friend progress', '[data-act=card]'],
  ['Share Vratha', 'share link send friend family tell', '[data-act=share]'],
  ['Help and privacy', 'help privacy private data old address install offline internet free account login cloud home app screen phone keyboard key space who made author about tracking cookie', '[data-act=help]'],
  ['Your progress', 'progress streak total statistic stat history row', '#sums'],
  [`${HELPER.name}'s settings`, 'helper hide chiku squirrel tip quiet move animation off', '#helperModes', 'settings'],
];
// Features worth trying, for the private list
const TRY = [['read', 'Read the mantra'], ['listen', 'Listen'], ['focus', 'Full screen'], ['remind', 'Daily reminder'], ['backup-all', 'Save a copy'], ['card', 'Share a picture'], ['custom', 'Add your own mantra']];

// ── Drawing: assets/chiku.svg, the family's own artwork, with its moods. The pale stripes run along the back and tail;
// the three on the forehead were left out here, because in this app they could be taken for a sacred mark. The bead is held
// under the chin, not at the mouth, for the same kind of reason: it is a prayer bead, not a nut ──
const C = { fur: '#b57f50', dark: '#9a673f', tail: '#a9764b', pale: '#f7e3c3', stripe: '#e8c79c', eye: '#1b1e1c', bead: '#c8511f' };
function draw(mood = 'calm') {
  const big = mood === 'keen' || mood === 'surprised' ? 1.16 : 1, up = big > 1 ? -1.6 : 0;
  const eyes = { happy: '<path class="ln" d="M28 54q6-7 12 0M60 54q6-7 12 0"/>', asleep: '<path class="ln" d="M28 53q6 5.5 12 0M60 53q6 5.5 12 0"/>' }[mood] ||
    [34, 66].map(x => `<g class="eye"><circle cx="${x}" cy="53" r="${6.4 * big}" fill="${C.eye}"/><g class="look"><circle cx="${x - 1.8}" cy="50.8" r="${2.2 * big}" fill="#fff"/><circle cx="${x + 1.9}" cy="55" r="1" fill="#fff"/></g></g>`).join('');
  const mouth = { happy: `<path d="M44.8 65.4h10.4q-.6 6.4-5.2 6.4t-5.2-6.4Z" fill="${C.eye}"/>`, surprised: `<ellipse cx="50" cy="68.2" rx="2.4" ry="2.8" fill="${C.eye}"/>` }[mood] || '<path class="ln th" d="M45 66.6Q50 70 55 66.6"/>';
  return `<svg class="chikuArt" viewBox="0 20 100 80" aria-hidden="true" focusable="false"><path d="M66 98C98 98 104 62 88 42 80 30 66 36 70 47 74 56 80 58 76 72Z" fill="${C.tail}"/><path class="st" d="M74 91C92 86 94 62 82 45"/>` +
    `<path d="M26 100C26 82 36 74 50 74S74 82 74 100Z" fill="${C.dark}"/><ellipse cx="50" cy="94" rx="13" ry="13" fill="${C.pale}"/>` +
    `<g transform="translate(0 ${up})"><circle cx="26" cy="31" r="9" fill="${C.dark}"/><circle cx="74" cy="31" r="9" fill="${C.dark}"/><circle cx="26" cy="32" r="4.6" fill="#e9a98c"/><circle cx="74" cy="32" r="4.6" fill="#e9a98c"/></g>` +
    `<path d="M17 56C17 36 31 26 50 26S83 36 83 56 69 82 50 82 17 76 17 56Z" fill="${C.fur}"/><ellipse cx="38" cy="68" rx="13" ry="10.5" fill="${C.pale}"/><ellipse cx="62" cy="68" rx="13" ry="10.5" fill="${C.pale}"/><ellipse cx="50" cy="65" rx="10" ry="8" fill="${C.pale}"/>` +
    `${eyes}<ellipse cx="26" cy="65" rx="4.6" ry="3" fill="#ff9fb2"/><ellipse cx="74" cy="65" rx="4.6" ry="3" fill="#ff9fb2"/><ellipse cx="50" cy="61" rx="3.6" ry="2.6" fill="${C.eye}"/>${mouth}` +
    `<circle cx="50" cy="81" r="7.6" fill="${C.bead}"/><circle cx="47.6" cy="78.5" r="2" fill="#ffb98a"/><ellipse cx="39" cy="84.5" rx="8" ry="5.6" fill="${C.dark}"/><ellipse cx="61" cy="84.5" rx="8" ry="5.6" fill="${C.dark}"/></svg>`;
}

// ── What it remembers ──
let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {}
mem.used ??= {}; mem.seen ??= {};
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; try { mem = JSON.parse(e.newValue) || {}; } catch (_) { return; } mem.used ??= {}; mem.seen ??= {}; fill(); describe(); update(); }); // chosen in another tab
const mode = () => ['on', 'hidden'].includes(mem.mode) ? mem.mode : 'quiet'; // it takes a seat only after "Stay"
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (_) {} };
const used = name => { mem.used[name] = (mem.used[name] || 0) + 1; keep(); };
const moves = () => mem.motion !== false && !calm();

// ── Its place: the bottom right corner of the screen, always. Inside a dialog it keeps the same corner ──
const ledge = $('ledge'), seat = $('chikuSeat'), line = $('chikuLine'), panel = $('chikuDialog'), intro = $('introDialog'), face = seat.firstChild;
const ROOMS = ['planDialog', 'settingsDialog', 'chooserDialog', 'listenDialog', 'dayDialog', 'customDialog'];
let mood = '', said = '', stuck = null, quietUntil = 0, quietTimer = 0, typing = false, dot = false, asleep = false, sleepTimer = 0, blinkTimer = 0;
const room = () => ROOMS.map($).find(x => x.open), hosting = () => intro.open ? intro : panel.open ? panel : null;

function wear(box, m) { if (box.dataset.mood !== m) { box.dataset.mood = m; box.innerHTML = draw(m); } }
// Look, then choose: the situation goes in, at most one line comes out, with one button that takes the next step.
// Broken things come first, then unfinished ones, then a quicker way, then encouragement. Null means nothing is worth saying.
function look() {
  const d = todayIndex(), x = d && day(d), n = x ? dayTotal(x) : 0, m = begun() ? missedDays() : { missed: [] }, open = m.missed.filter(i => !(state.missedSeen >= day(i).date));
  const hours = [...(mem.hours || [])].sort((a, b) => a - b);
  return { full: saveFailed, stuck, begun: begun(), d, n, goal: config.chants, days: config.days, later: begun() && !d && day(1).date > todayISO(), complete: Boolean(d && complete(d)), missed: open, pick: open.length && m.first && !(x && dayRecorded(x)) ? m.first : 0,
    before: d > 1 && complete(d - 1), done: tallies().done, hour: new Date().getHours(), usual: hours.length >= 3 ? hours[hours.length >> 1] : null, used: mem.used, seen: mem.seen, tips: mem.tips !== false };
}
function choose(s) {
  const say = (kind, key, mood, ...go) => ({ kind, text: typeof key === 'string' ? LINES[key] || key : LINES[key[0]](key[1]), mood, go }), start = ['Start in full screen', 'focus'];
  if (s.full) return say('broken', 'full', 'surprised', 'Save a copy', 'backup-all');
  if (s.stuck === 'sound') return say('broken', 'sound', 'surprised', 'Try again', 'listen');
  if (s.stuck === 'file') return say('broken', 'file', 'surprised', 'Choose a file', 'restore');
  if (!s.begun) return say('empty', 'start', 'calm', 'Choose a vow', 'begin');
  if (s.later) return say('empty', 'later', 'calm', 'Begin today instead', 'today');
  if (!s.d) return say('empty', 'over', 'calm', 'Begin another vow', 'next');
  if (s.n >= s.goal) return s.complete ? null : say('unfinished', 'temple', 'keen', 'Record temple visit', 'temple');
  if (s.n) return s.done && !s.before && s.d > 1 && s.tips ? say('unfinished', 'back', 'happy', 'Keep going', 'focus') : say('unfinished', s.goal - s.n <= 10 ? ['few', s.goal - s.n] : s.goal > 108 && s.n % 108 ? ['mala', 108 - s.n % 108] : ['going', s.n], 'keen', 'Keep going', 'focus');
  if (s.missed.length) return say('unfinished', s.missed.length === 1 && s.missed[0] === s.d - 1 ? 'yesterday' : 'gone', 'calm', ...(s.pick ? [`Pick up at day ${s.pick}`, 'pick'] : start));
  if (!s.tips) return null;
  if (s.usual !== null && (s.hour === s.usual || s.hour === s.usual + 1)) return say('cheer', 'usual', 'keen', ...start);
  const t = TIPS.find(x => !s.seen[x.id] && x.when(s.used, { days: s.done })); if (t) return { ...say('tip', t.say, 'keen', ...(t.do || [])), id: t.id };
  if (s.d > 1 && s.d > s.days - 3) return say('cheer', ['last', s.days - s.d + 1], 'happy', ...start);
  if (s.d > 6 && s.d === Math.ceil(s.days / 2)) return say('cheer', 'half', 'happy', ...start);
  if (s.d === 2 && s.before) return say('cheer', 'second', 'calm', ...start);
  if (s.hour >= 20) return say('cheer', 'late', 'calm', ...start);
  if (s.d > 2 && !s.before) return say('cheer', 'small', 'calm', ...start);
  return null;
}
// What the ledge itself shows is plain. Anything more waits behind the dot until it is asked for.
function here() {
  const s = look(); if (s.full) return ['full', 'surprised']; if (s.stuck) return [s.stuck, 'surprised'];
  if (!s.begun) return ['start', 'calm']; if (!s.d) return [s.later ? 'later' : 'over', 'calm']; if (s.complete) return ['done', 'happy'];
  return [matchMedia('(hover: hover)').matches ? 'rest' : 'touch', 'calm'];
}
const elsewhere = () => Boolean(document.querySelector('dialog[open]')) && !room() && !hosting(); // reading, a verse, a finish: it keeps out
const away = () => typing || elsewhere() || Boolean(audioRun) || inFocus || Date.now() < quietUntil;
function show(text, m, talk = false) {
  mood = m; said = text; wear(face, asleep ? 'asleep' : m); if (line.textContent !== text) line.textContent = text; ledge.classList.toggle('talk', talk);
}
// It sits low, with only its eyes over the edge, when a button is in that corner. Pointing at it brings it up again.
function tuck() {
  if (ledge.hidden || hosting()) return void ledge.classList.remove('low'); ledge.classList.remove('low');
  const r = seat.getBoundingClientRect(), hit = [.1, .5, .9].some(x => [.1, .5, .9].some(y => document.elementsFromPoint(r.x + r.width * x, Math.min(innerHeight - 2, r.y + r.height * y)).some(e => !ledge.contains(e) && e.closest('button:not(:disabled),a,input,select,textarea,summary'))));
  ledge.classList.toggle('low', hit);
}
let tuckTimer = 0; const later = () => { clearTimeout(tuckTimer); tuckTimer = setTimeout(tuck, 160); };
addEventListener('scroll', later, { passive: true, capture: true }); addEventListener('resize', later);
function update() {
  document.documentElement.dataset.helper = mode();
  $('askHelper').hidden = mode() === 'hidden'; 
  const host = hosting(), place = host || room() || document.body; if (ledge.parentNode !== place) place.append(ledge);
  ledge.hidden = mode() !== 'on' && !host; seat.disabled = Boolean(host); ledge.classList.toggle('big', Boolean(host)); if (host) { ledge.classList.remove('away', 'talk', 'low'); $('tipDot').hidden = true; rest(); return; }
  if (mode() !== 'on') { rest(); return; }
  const gone = away(); ledge.classList.toggle('away', gone); if (gone) { rest(); return; }
  const [key, m] = here(), r = room();
  show(r ? { planDialog: 'Start with a length you can keep. Longer can come later.', settingsDialog: 'Everything here can be changed again.', chooserDialog: 'Each practice keeps its own count. Nothing gets mixed up.', listenDialog: 'Chant along. I count when the recording ends.', dayDialog: 'Only this day changes. The others stay put.', customDialog: 'Only the name is needed first. The rest can follow.' }[r.id] : LINES[key] || key, r ? 'calm' : m, key === 'full' || Boolean(stuck));
  waiting(); $('tipDot').hidden = !dot; seat.setAttribute('aria-label', `Ask ${HELPER.name}${dot ? ', something is waiting' : ''}`);
  later(); wake();
}
// One unasked thing a day, and it waits. After three days of being left alone, only once a week.
function waiting() {
  const now = todayISO(), s = look(), c = s.tips && mem.lastTip !== now && choose(s); dot = Boolean(c && ['unfinished', 'tip', 'cheer'].includes(c.kind));
  if (!dot || mem.dotDay === now) return;
  if ((mem.ignored || 0) >= 3 && dayNumber(now) - dayNumber(mem.dotDay) < 7) { dot = false; return; }
  if (mem.dotDay && mem.dotDay !== mem.lastTip) mem.ignored = (mem.ignored || 0) + 1; mem.dotDay = now; keep();
}

// ── Eyes, blinking and sleep. Nothing runs when it is out of sight, asleep, or told to keep still ──
const visible = () => mode() === 'on' && !document.hidden && !away() && !hosting();
function rest() { clearTimeout(sleepTimer); clearTimeout(blinkTimer); sleepTimer = blinkTimer = 0; }
function wake() {
  rest(); if (!visible()) return;
  if (asleep) { asleep = false; wear(face, mood); }
  sleepTimer = setTimeout(() => { rest(); asleep = true; ledge.classList.remove('talk'); wear(face, 'asleep'); }, REST);
  const blink = () => { blinkTimer = setTimeout(() => { const s = seat.querySelector('.chikuArt'); s?.classList.add('blink'); setTimeout(() => s?.classList.remove('blink'), 140); blink(); }, 3500 + Math.random() * 3500); };
  if (moves()) blink();
}
let frame = 0;
addEventListener('pointermove', e => {
  if (frame || e.pointerType === 'touch' || !visible()) return;
  frame = requestAnimationFrame(() => {
    frame = 0; if (asleep) wake(); if (!moves()) return;
    const box = seat, r = box.getBoundingClientRect(), dx = e.clientX - r.x - r.width / 2, dy = e.clientY - r.y - r.height / 2, far = Math.hypot(dx, dy) || 1, k = Math.min(1, far / 160) * 3.2;
    box.style.setProperty('--ex', (dx / far * k).toFixed(1) + 'px'); box.style.setProperty('--ey', (dy / far * k).toFixed(1) + 'px');
  });
}, { passive: true });

// ── Explaining the control that is pointed at or focused ──
const tipFor = t => t.closest?.('[data-tip]')?.dataset.tip;
function describe(root = document) { // screen readers hear the same line as part of the control
  root.querySelectorAll('[data-tip]').forEach(e => { if (!e.matches('button,a,input,select,textarea,summary') || e.id === 'mala') return; if (mode() === 'on') e.setAttribute('aria-description', e.dataset.tip); else e.removeAttribute('aria-description'); });
}
let pointed = null;
function point(t) {
  if (mode() !== 'on' || away() || hosting()) return; const c = t.closest?.('[data-tip]'); if (c === pointed || (c?.closest('dialog') && !room()?.contains(c))) return; pointed = c;
  if (asleep) wake(); if (!c) return void (c === null && back()); clearTimeout(backTimer);
  show(c.dataset.tip, c === seat ? 'happy' : 'keen', true); lift(c); wake();
}
// The bubble moves up when it would lie over the very thing it explains.
function lift(c) { line.style.bottom = ''; if (c === seat) return; const a = line.getBoundingClientRect(), b = c.getBoundingClientRect(); if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) line.style.bottom = Math.min(innerHeight - 90, innerHeight - b.top + 10) + 'px'; }
let backTimer = 0, touch = false; addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; }, { capture: true, passive: true }); addEventListener('keydown', () => { touch = false; }, { capture: true, passive: true }); const back = () => { clearTimeout(backTimer); backTimer = setTimeout(() => { pointed = null; update(); }, 1200); };
document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') point(e.target); });
document.addEventListener('focusin', e => { if (!touch && e.target.matches(':focus-visible')) point(e.target); });
document.addEventListener('input', e => { if (!panel.contains(e.target) && e.target.matches('textarea,input:not([type=checkbox],[type=radio],[type=range])')) { if (!typing) { typing = true; update(); } } });
document.addEventListener('focusout', () => { if (typing) { typing = false; setTimeout(update); } });
document.addEventListener('change', e => { if (['script', 'audioGap'].includes(e.target.id)) used(e.target.id); });
document.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a && ['fill', 'focus', 'listen', 'read', 'remind', 'backup-all', 'card', 'custom'].includes(a)) used(a); if (e.target.closest('.day')) used('day'); }, true);
for (const x of document.querySelectorAll('dialog')) new MutationObserver(() => { pointed = null; if (x.open && ROOMS.includes(x.id)) describe(x); update(); }).observe(x, { attributes: true, attributeFilter: ['open'] });
document.addEventListener('visibilitychange', () => document.hidden ? rest() : update());

// ── Pointing to a control. It never presses it ──
function lead(selector, opener) {
  panel.close(); if (opener && !$({ listen: 'listenDialog', read: 'readerDialog', chooser: 'chooserDialog', settings: 'settingsDialog' }[opener]).open) { if (opener === 'listen') openDialog('listenDialog'); else act(opener); }
  const target = [...document.querySelectorAll(selector)].find(x => x.getClientRects().length); if (!target) return toast('That is not here for this practice.');
  target.scrollIntoView({ block: 'center', behavior: moves() ? 'smooth' : 'auto' });
  const spot = target.matches('input[type=checkbox]') ? target.closest('label') : target; spot.classList.add('pointed'); setTimeout(() => spot.classList.remove('pointed'), 5000);
  const f = target.matches('button,input,select,textarea,a') ? target : target.querySelector('button:not(:disabled),input'); f?.focus({ preventScroll: true }); if (f) announce(f.dataset.tip || '');
}
const stem = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/(ing|ed|es|s)$/u, m => w.length - m.length > 2 ? '' : m);
const FILLER = new Set('a an the i my me it to of in on is do does how can what where want make get put with for and please this that be am was you would like'.split(' '));
// The known word that a misspelled one stands for: one letter too many, missing, swapped or wrong, two in a long word.
function meant(w, known) { const most = w.length > 7 ? 2 : w.length > 3 ? 1 : 0; let best = w, least = most + 1; for (const k of known) { if (k.length < 4 || k[0] !== w[0] || Math.abs(k.length - w.length) > most) continue; let before = [], last = Array.from({ length: k.length + 1 }, (_, i) => i); for (let i = 1; i <= w.length; i++) { const now = [i]; for (let j = 1; j <= k.length; j++) now[j] = Math.min(last[j] + 1, now[j - 1] + 1, last[j - 1] + (w[i - 1] === k[j - 1] ? 0 : 1), i > 1 && j > 1 && w[i - 1] === k[j - 2] && w[i - 2] === k[j - 1] ? before[j - 2] + 1 : 9); [before, last] = [last, now]; } if (last[k.length] < least) [best, least] = [k, last[k.length]]; } return best; }
function find(text) {
  const asked = text.split(/\s+/).filter(w => w && !FILLER.has(w.toLowerCase())).map(stem).filter(Boolean); if (!asked.length) return [];
  const known = PLACES.flatMap(p => `${p[0]} ${p[1]}`.split(' ').map(stem)); asked.forEach((w, i) => { if (!known.some(x => x === w || (w.length > 2 && x.startsWith(w)) || (x.length > 3 && w.startsWith(x)))) asked[i] = meant(w, known); });
  return PLACES.map(p => { const name = p[0].split(' ').map(stem), words = p[1].split(' ').map(stem); let s = 0; for (const w of asked) s += name.includes(w) ? 3 : words.includes(w) ? 2 : w.length > 2 && [...words, ...name].some(x => x.startsWith(w) || (x.length > 3 && w.startsWith(x))) ? 1 : 0; return [s, p]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => x[1]);
}
function speak(text, m) { $('panelLine').textContent = text; wear(face, m); }
const placeButton = ([name, , selector, opener]) => { const t = document.querySelector(selector), b = el('button', name, { type: 'button', onclick: () => lead(selector, opener) }), text = t?.dataset.tip || t?.closest('[data-tip]')?.dataset.tip; if (text) b.append(el('small', text)); return b; };
function openPanel() {
  if (mode() === 'hidden' || hosting()) return;
  $('askText2').value = ''; $('answers').replaceChildren(); const c = choose(look()), go = $('panelDo');
  if (c) { if (c.id) mem.seen[c.id] = 1; if (dot) { mem.lastTip = todayISO(); mem.dotDay = mem.lastTip; mem.ignored = 0; } keep(); }
  go.hidden = !c?.go.length; if (!go.hidden) { go.textContent = c.go[0]; go.onclick = () => { panel.close(); stuck = null; c.go[1] === 'pick' ? pickUp(look().pick) : act(c.go[1]); }; }
  const list = TRY.filter(([id]) => !mem.used[id]).slice(0, 3); $('untried').hidden = !list.length; $('untriedList').replaceChildren(...list.map(([, name]) => placeButton(PLACES.find(p => p[0] === name))));
  $('allPlaces').replaceChildren(...PLACES.map(placeButton)); $('hideHelper').hidden = false;
  openDialog('chikuDialog'); update(); speak(c?.text || LINES.ask, c?.mood || 'surprised'); rest();
}
$('askText2').addEventListener('input', e => { const v = e.target.value.trim(), r = v ? find(v) : []; $('answers').replaceChildren(...r.map(placeButton)); $('panelDo').hidden = true; $('untried').hidden = Boolean(v) || !$('untriedList').children.length; const text = !v ? LINES.ask : r.length ? LINES.found : LINES.none; if ($('panelLine').textContent !== text) speak(text, r.length ? 'keen' : 'surprised'); });
$('askForm').addEventListener('submit', e => { e.preventDefault(); $('answers').querySelector('button')?.focus(); });
seat.addEventListener('contextmenu', e => { e.preventDefault(); openPanel(); }); 

// ── First steps ──
const STEPS = [
  ['happy', `Hi, I'm ${HELPER.name}`, 'I know where everything is, and I hush while you chant.'],
  ['keen', 'One name, one bead', 'Say a name, tap once. These beads are only for trying.', 'beads'],
  ['calm', 'A vow you can keep', 'Pick a length, or just tap the beads and begin today.', 'vow'],
  ['surprised', 'Shall I stay?', 'I sit in this corner and explain the buttons.', 'stay'],
];
let at = 0;
function sampleBeads(box, tell) {
  let n = 0; const b = el('button', null, { type: 'button', className: 'sample' }); b.dataset.tip = LINES.practise; b.setAttribute('aria-label', 'Sample beads. Tap to try');
  const paint = () => { b.innerHTML = `<svg viewBox="0 0 160 160" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => { const a = (i + .5) / 9 * Math.PI * 2; return `<circle cx="${(80 + Math.sin(a) * 62).toFixed(1)}" cy="${(80 - Math.cos(a) * 62).toFixed(1)}" r="12" class="${i < n ? 'on' : ''}"/>`; }).join('')}</svg><strong>${n}</strong><span class="sr"> of 9</span>`; };
  b.onclick = () => { n = n === 9 ? 0 : n + 1; paint(); announce(`${n} of 9`); if (n === 9) tell(LINES.practised, 'happy'); else if (n === 0) tell(LINES.practise, 'keen'); }; paint(); box.append(b);
}
let resume = 0, answered = false;
function step(i) {
  at = i; const [m, title, say, part] = STEPS[i], box = $('introPart'), last = part === 'stay';
  $('introTitle').textContent = title; $('introLine').textContent = say; wear(face, m); box.replaceChildren();
  if (part === 'beads') sampleBeads(box, (t, k) => { $('introLine').textContent = t; wear(face, k); });
  if (part === 'vow' && !begun()) { const b = el('button', 'Choose a vow', { type: 'button', className: 'wide', onclick: () => { resume = i + 1; openPlan('begin'); } }); b.dataset.tip = 'Ready-made lengths, or your own. I wait here.'; box.append(b); }
  if (last) box.append(...[['on', 'Stay', 'I keep this corner of the screen.'], ['quiet', 'Only when I ask', 'Press Ask at the bottom of the page and I come.'], ['hidden', 'No, thanks', 'I leave completely. No hard feelings.']].map(([v, name, t]) => { const b = el('button', name, { type: 'button', className: 'wide', onclick: () => answer(v) }); b.dataset.tip = t; return b; }));
  $('introCount').textContent = `${i + 1} of ${STEPS.length}`; $('introBack').hidden = !i; $('introNext').hidden = last;
}
function openIntro(from = 0) { document.querySelectorAll('dialog[open]').forEach(x => x.close()); answered = false; step(from); openDialog('introDialog'); update(); }
function answer(v) { answered = true; setMode(v); $('introDialog').close(); toast({ on: 'I am right here in the corner.', quiet: `Press Ask ${HELPER.name} at the bottom and I come.`, hidden: `Settings has ${HELPER.name}, if you change your mind.` }[v], 5000); }
$('introNext').onclick = () => { step(at + 1); $('introTitle').focus(); }; $('introBack').onclick = () => { step(at - 1); $('introTitle').focus(); }; $('introSkip').onclick = () => $('introDialog').close();
$('introDialog').addEventListener('close', () => { if (resume) return; mem.intro = 1; keep(); if (!answered && !mem.mode) answer('quiet'); render(); update(); }); // skipping means quiet
$('planDialog').addEventListener('close', () => { if (resume) { const i = resume; resume = 0; setTimeout(() => openIntro(i)); } });
// Once, for everyone, and only at a calm moment: nothing open, nothing touched yet, and not part way through today's chants.
let touched = false; for (const e of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(e, () => { touched = true; }, { once: true, passive: true, capture: true });
if (!mem.intro) setTimeout(() => { const d = todayIndex(), n = d ? dayTotal(day(d)) : 0; if (!touched && !mem.intro && !document.hidden && !document.querySelector('dialog[open]') && !audioRun && !inFocus && !saveFailed && (!n || complete(d))) openIntro(); }, 1500);

// ── Settings ──
function setMode(m) { mem.mode = m; keep(); fill(); describe(); render(); update(); }
function fill() { $('helperModes').querySelectorAll('input').forEach(x => { x.checked = x.value === mode(); }); $('helperTips').checked = mem.tips !== false; $('helperMotion').checked = mem.motion !== false; }
$('helperModes').addEventListener('change', e => setMode(e.target.value));
$('helperTips').addEventListener('change', e => { mem.tips = e.target.checked; keep(); update(); });
$('helperMotion').addEventListener('change', e => { mem.motion = e.target.checked; keep(); update(); });
Object.assign(ACTS, {
  helper: () => openPanel(), intro: () => openIntro(), 'helper-hide': () => { panel.close(); setMode('hidden'); toast(`${HELPER.name} is hidden. Settings can bring it back.`, 6000, ['Undo', () => setMode('on')]); },
  'tips-again': () => { mem.seen = {}; delete mem.lastTip; keep(); update(); toast(LINES.again); }, forget: () => { mem.used = {}; mem.seen = {}; delete mem.lastTip; delete mem.hours; delete mem.dotDay; delete mem.ignored; keep(); update(); toast(LINES.forgot); },
  practise: () => { $('answers').replaceChildren(); speak(LINES.practise, 'keen'); sampleBeads($('answers'), speak); $('answers').querySelector('button').focus(); },
});

// ── News from the app ──
function hear(what, x) {
  if (what === 'count') { quietUntil = Date.now() + REST; stuck = null; clearTimeout(quietTimer); quietTimer = setTimeout(update, REST + 50); if (dayTotal(day(todayIndex())) === 1) { mem.hours = [...(mem.hours || []), new Date().getHours()].slice(-7); keep(); } }
  if (what === 'stuck') stuck = x;
  if (what === 'complete') { quietUntil = 0; clearTimeout(quietTimer); }
  update();
}
document.querySelectorAll('.hn').forEach(x => { x.textContent = HELPER.name; });
fill(); describe();
queueMicrotask(() => { render(); update(); }); // once Chiku is known to the page
return { hear, draw, find, look, choose, HELPER, LINES, TIPS, PLACES, STEPS, ROOMS, invited: () => !mem.intro, busy: () => Boolean(sleepTimer || blinkTimer) };
})();
