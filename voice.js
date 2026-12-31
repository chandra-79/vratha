/* Your own voice: recording it, keeping it, and reading along with it. It is kept in this browser's own store, beside uploads, and is never sent anywhere. */
const VOICE = 'voice:', VOICE_LIMIT = 10 * 60;
let voiceTurn = 0;
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

async function voiceKeys() {
  const db = await openMediaDatabase(); return new Promise((yes, no) => { const r = db.transaction('practices').objectStore('practices').getAllKeys(); r.onsuccess = () => yes(r.result.filter(k => String(k).startsWith(VOICE))); r.onerror = no; });
}
async function loadVoice() {
  const turn = ++voiceTurn, id = activePractice; if (voiceNow) { URL.revokeObjectURL(voiceNow.url); voiceNow = null; }
  let v = null; try { v = await mediaStore(VOICE + id); } catch (_) {} if (turn !== voiceTurn) return;
  if (v?.blob) voiceNow = { url: URL.createObjectURL(v.blob), seconds: v.seconds, marks: v.marks || [] };
  if (voiceNow) voices.add(id); else voices.delete(id);
  showVoice(); if (usesVoice()) setRecording();
}
function showVoice() {
  const p = PRACTICES[activePractice], s = $('audioVersion'), own = p.custom ? (customAudioURL ? [['1', 'The recording you added']] : []) : p.audio2 ? [['1', 'First recording'], ['2', 'Second recording']] : [['1', 'Computer voice']];
  s.replaceChildren(...[...own, ...(voiceNow ? [['me', 'My voice']] : [])].map(([v, t]) => new Option(t, v)));
  s.value = usesVoice() || !own.length ? 'me' : p.audio2 && preferences.version === '2' ? '2' : '1'; $('versionRow').hidden = s.options.length < 2;
  audioReady = own.length > 0 || Boolean(voiceNow); $('listen').hidden = !audioReady; $('along').hidden = !audioReady;
  $('myVoice').textContent = voiceNow ? 'My voice' : 'Record my voice'; $('recordOpen').textContent = voiceNow ? 'Hear or change my voice' : 'Record my voice'; hintVoice();
}
function hintVoice() {
  const p = PRACTICES[activePractice], count = $('countPlays').checked;
  $('listenHint').textContent = (usesVoice() ? 'Your own voice.' : p.custom ? 'Your own recording.' : p.audio2 ? 'A recording of the three prayers.' : 'A computer voice, as a guide to pronunciation.') + (count ? ' Each time it finishes, one chant is counted. It stops at your goal.' : ' It plays on in the background and counts nothing.');
}

// ── Recording ──
let take = null, recorder = null, stream = null, startedAt = 0, ticking = null, marks = [], takeFor = '';
const plainLines = () => { const p = PRACTICES[activePractice], s = script(), parts = p.custom ? [[null, p.en]] : s === 'en' && activePractice !== 'ganapati' ? [[null, p.en]] : MANTRAS[activePractice][s]; return parts.flatMap(([, t]) => (t || '').split('\n').map(x => whole(x.trim())).filter(Boolean)); };
function drawLines(box) {
  const s = script(), own = PRACTICES[activePractice].custom;
  box.replaceChildren(...plainLines().map(t => { const l = el('p', null, { className: 'line', lang: own ? '' : LANG[s] || s, dir: own ? 'auto' : 'ltr' }); t.split(' ').forEach((w, i) => { if (i) l.append(' '); l.append(el('span', w)); }); return l; }));
}
const lightLine = (box, n) => [...box.children].forEach((l, i) => { l.classList.toggle('now', i === n); if (i === n && l.dataset.n !== '1') { l.dataset.n = '1'; l.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); } else if (i !== n) delete l.dataset.n; });
function openRecord() {
  document.querySelectorAll('dialog[open]').forEach(x => x.close()); stopAudio(); dropTake(); takeFor = activePractice; $('voiceError').textContent = '';
  $('recordTitle').textContent = 'My voice'; drawLines($('recordLines')); recordView(voiceNow ? 'have' : 'ready'); if (voiceNow) $('hear').src = voiceNow.url; openDialog('recordDialog');
}
function recordView(v) {
  for (const [id, on] of [['recStart', ['ready', 'have', 'take']], ['recStop', ['live']], ['recNext', ['live']], ['recKeep', ['take']], ['recDelete', ['have']], ['recTry', ['have']], ['hear', ['have', 'take']]]) $(id).hidden = !on.includes(v);
  const n = $('recordLines').children.length; if (n < 2) $('recNext').hidden = true;
  $('recStart').textContent = v === 'ready' ? 'Start recording' : 'Record again'; $('recStart').classList.toggle('main', v === 'ready');
  $('recordHint').textContent = v === 'ready' ? `Say it once, the way you say it every day.${n > 1 ? ' Press Next line as you begin each new line, so the words can light up in time with you.' : ''}` : v === 'live' ? 'Recording. Press Finish as soon as you have said it.' : v === 'take' ? 'Listen to it. Keep it, or record again.' : 'This is the voice you kept for this practice.';
  $('recTime').hidden = v !== 'live'; lightLine($('recordLines'), v === 'live' ? 0 : -1);
}
async function startTake() {
  $('voiceError').textContent = ''; $('hear').pause(); dropTake();
  const bad = t => { $('voiceError').textContent = t; endStream(); recordView(voiceNow ? 'have' : 'ready'); if (voiceNow) $('hear').src = voiceNow.url; };
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) return bad('This browser cannot record. Your own mantra can still take a sound file.');
  $('recStart').disabled = true;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { return bad(e.name === 'NotAllowedError' ? 'The microphone is not allowed. Allow it for this site in your browser’s settings, then try again.' : e.name === 'NotFoundError' ? 'No microphone was found.' : 'The microphone could not be opened. Another app may be using it.'); }
  finally { $('recStart').disabled = false; }
  if (!$('recordDialog').open) return endStream();
  const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), pieces = [];
  try { recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 96000 }); } catch (_) { return bad('This browser cannot record here.'); }
  const mine = recorder; marks = [0];
  mine.ondataavailable = e => { if (e.data.size) pieces.push(e.data); };
  mine.onerror = () => { mine.lost = true; if (mine.state !== 'inactive') mine.stop(); };
  mine.onstart = () => { startedAt = performance.now(); recordView('live'); ticking = setInterval(tick, 250); tick(); $('recStop').focus(); };
  mine.onstop = () => {
    const seconds = (performance.now() - startedAt) / 1000; endStream(); if (mine.dropped) return;
    const kind = (mine.mimeType || type || '').includes('mp4') ? 'audio/mp4' : 'audio/webm', blob = new Blob(pieces, { type: kind });
    if (mine.lost || seconds < .5 || blob.size < 200) return bad('Nothing was recorded. Please try again.');
    take = { name: kind === 'audio/mp4' ? 'voice.m4a' : 'voice.webm', type: kind, blob, seconds: Math.round(seconds * 100) / 100, marks: marks.map(m => Math.round(m * 100) / 100), savedAt: Date.now() };
    take.url = URL.createObjectURL(blob); $('hear').src = take.url; recordView('take'); $('recKeep').focus();
  };
  mine.start();
}
function tick() { const s = (performance.now() - startedAt) / 1000; $('recTime').textContent = clock(s); if (s >= VOICE_LIMIT) stopTake(); }
function nextLine() { const n = $('recordLines').children.length; if (recorder?.state !== 'recording' || marks.length >= n) return; marks.push((performance.now() - startedAt) / 1000); lightLine($('recordLines'), marks.length - 1); $('recNext').disabled = marks.length >= n; }
const stopTake = () => { if (recorder?.state === 'recording') recorder.stop(); };
function endStream() { clearInterval(ticking); stream?.getTracks().forEach(t => t.stop()); stream = null; recorder = null; $('recNext').disabled = false; }
function dropTake() { if (recorder) { recorder.dropped = true; if (recorder.state !== 'inactive') recorder.stop(); endStream(); } if (take) URL.revokeObjectURL(take.url); take = null; $('hear').removeAttribute('src'); }
async function keepTake(kept = take, id = takeFor) {
  if (!kept) return; const { url, ...v } = kept;
  try { await mediaStore(VOICE + id, v); } catch (_) { const t = 'There is not enough room in this browser for the recording.'; if ($('recordDialog').open) $('voiceError').textContent = t; else toast(t, 6000); return; }
  if (take === kept) take = null; URL.revokeObjectURL(url); voices.add(id); (preferences.mine ??= {})[id] = true; savePreferences(); navigator.storage?.persist?.().catch(() => {});
  $('recordDialog').close(); if (id === activePractice) await loadVoice(); practiceUpdates?.postMessage({ voice: id }); toast('Your voice is kept. Listen and Read along use it now.', 6000);
}
async function dropVoice() {
  const id = takeFor; if (!await ask('Delete your voice?', `Your recording for ${PRACTICES[id].name} will be removed from this browser. Your counts stay.`, [['Delete', true, 'danger'], ['Keep it', false, 'main']])) return;
  stopAudio(); await mediaStore(VOICE + id, undefined, true); if (preferences.mine) delete preferences.mine[id]; savePreferences(); $('recordDialog').close(); await loadVoice(); setRecording(); practiceUpdates?.postMessage({ voice: id }); toast('Your recording was deleted.');
}
$('recordDialog').addEventListener('close', () => { // a long recording is not lost to one stray tap
  $('hear').pause(); const left = take, id = takeFor; take = null; dropTake();
  if (left) toast('That recording was not kept.', 9000, ['Keep it', () => keepTake(left, id)]);
});

// ── Reading along ── A line starts where you marked it. Between marks, and in other recordings, words are shared out by length.
let starts = [], frame = 0;
function timing() {
  const lines = [...$('alongLines').children], voice = usesVoice() ? voiceNow : null, total = voice?.seconds || (Number.isFinite(player.duration) ? player.duration : 0), given = voice ? voice.marks.slice(0, lines.length) : [0];
  const size = l => [...l.children].reduce((n, w) => n + w.textContent.length + 1, 0), from = [...given], rest = lines.slice(given.length - 1).map(size), sum = rest.reduce((a, b) => a + b, 0) || 1; let at = given.at(-1) ?? 0; const left = Math.max(0, total - at);
  rest.forEach((n, i) => { if (i) from.push(at); at += n / sum * left; });
  starts = lines.flatMap((l, i) => { const end = from[i + 1] ?? total, all = size(l) || 1; let t = from[i]; return [...l.children].map(w => { const s = t; t += (w.textContent.length + 1) / all * (end - from[i]); return { w, l, i, s }; }); });
  starts.total = total;
}
function follow() {
  cancelAnimationFrame(frame); if (!$('alongDialog').open) return;
  if (!starts.total) timing();
  const on = Boolean(audioRun) && !player.paused, t = player.currentTime; let k = -1; if (on || t > 0) for (let i = 0; i < starts.length && starts[i].s <= t + .05; i++) k = i;
  starts.forEach((x, i) => { x.w.classList.toggle('said', i <= k); }); lightLine($('alongLines'), k < 0 ? -1 : starts[k].i);
  if (on) frame = requestAnimationFrame(follow);
}
function openAlong() {
  document.querySelectorAll('dialog[open]').forEach(x => x.close()); if (!player.getAttribute('src')) setRecording(); if (!audioRun) player.preload = 'metadata';
  $('alongTitle').textContent = PRACTICES[activePractice].name; drawLines($('alongLines')); starts = []; alongState();
  $('alongNote').textContent = usesVoice() ? '' : 'With this recording the lit words are a close guess. In your own voice, you mark each line.'; openDialog('alongDialog'); follow();
}
function alongState() { $('alongPlay').textContent = sounding() ? 'Pause' : 'Play'; const d = todayIndex(); $('alongCount').textContent = $('countPlays').checked && d ? `${dayTotal(day(d)).toLocaleString()} of ${config.chants} today` : ''; if ($('alongDialog').open) follow(); }
player.addEventListener('loadedmetadata', () => { starts = []; follow(); });
for (const e of ['playing', 'seeked', 'pause']) player.addEventListener(e, alongState);

// ── In saved copies ──
async function voiceForCopy(id) { const v = await mediaStore(VOICE + id); return v?.blob ? { name: v.name, seconds: v.seconds, marks: v.marks, data: await fileAsDataURL(v.blob) } : undefined; }
async function voiceFromCopy(v) {
  if (!v || typeof v !== 'object' || !Number.isFinite(v.seconds) || v.seconds <= 0 || !Array.isArray(v.marks) || v.marks.length > 500 || v.marks.some(m => !Number.isFinite(m) || m < 0)) throw new Error('The recorded voice in this copy is damaged. Nothing was changed.');
  const { audio } = await decodeBackupMedia({ references: [], audio: { name: v.name, data: v.data }, cover: null }); return { ...audio, seconds: v.seconds, marks: v.marks, savedAt: Date.now() };
}

Object.assign(ACTS, { voice: openRecord, along: openAlong, 'rec-start': startTake, 'rec-stop': stopTake, 'rec-next': nextLine, 'rec-keep': () => keepTake(), 'rec-delete': dropVoice, 'rec-try': openAlong });
$('countPlays').checked = preferences.countPlays !== false;
$('countPlays').addEventListener('change', e => { preferences.countPlays = e.target.checked; savePreferences(); if (audioRun) stopAudio(); hintVoice(); });
voiceKeys().then(k => k.forEach(x => voices.add(x.slice(VOICE.length))), () => {}); loadVoice();
