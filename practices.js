// Traditional mantra texts; source links are shown in the reader.
const PRACTICES = {
  ganapati: {name:'Ganapati',title:'Ganapati Manthram',audio:'Manthram.mpeg',audio2:'Manthram_Variation.mp3',painting:'Ganapati on a golden throne with four arms: an axe, a rope, a hand raised in blessing and a bowl of modaka. His mouse sits at his feet.',meaning:'Three prayers said one after another. The first praises Ganesha as the supreme abode and says that whoever recites it on rising at dawn is freed from every obstacle. The second bows to Vighnaraja, giver of every happiness, asks for success and wisdom, and says that Lakshmi herself never leaves the home where it is recited with devotion. The last is the root mantra: salutations to Ganapati, remover of all obstacles and teacher of all.',source:'https://sanskritdocuments.org/doc_ganesha/gaNeshastotramrAdhABVP.html',source2:'https://sanskritdocuments.org/doc_ganesha/gaNeshastavaH.html'},
  rama: {name:'Rama',title:'Rama Naam Jaap',sa:'ॐ श्री रामाय नमः।',en:'Om Shri Ramaya Namah.',painting:'Rama standing by the river in the forest, his bow in his left hand and his right hand raised in blessing.',meaning:'Salutations to Shri Rama.',audio:'audio/rama.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  krishna: {name:'Krishna',title:'Hare Krishna Maha Mantra',sa:'हरे कृष्ण हरे कृष्ण\nकृष्ण कृष्ण हरे हरे।\nहरे राम हरे राम\nराम राम हरे हरे॥',en:'Hare Krishna Hare Krishna\nKrishna Krishna Hare Hare.\nHare Rama Hare Rama\nRama Rama Hare Hare.',painting:'Krishna playing his flute in moonlight beside the Yamuna, with two white cows.',meaning:'The Maha Mantra: a call to the divine names of Krishna and Rama. Some traditions begin with the Hare Rama line; both orders are chanted.',audio:'audio/krishna.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  hanuman: {name:'Hanuman',title:'Hanuman Naam Jaap',sa:'ॐ श्री हनुमते नमः।',en:'Om Shri Hanumate Namah.',painting:'Hanuman kneeling with his palms together, his golden mace beside him, before green mountains at dawn.',meaning:'Salutations to Shri Hanuman.',audio:'audio/hanuman.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  shiva: {name:'Shiva',title:'Shiva Naam Jaap',sa:'ॐ नमः शिवाय।',en:'Om Namah Shivaya.',painting:'Shiva in meditation on a tiger skin before Kailash, with his trident and damaru beside him and the crescent moon in his hair.',meaning:'Salutations to Shiva.',audio:'audio/shiva.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  mrityunjaya: {name:'Maha Mrityunjaya',title:'Maha Mrityunjaya Mantra',sa:'ॐ त्र्यम्बकं यजामहे\nसुगन्धिं पुष्टिवर्धनम्।\nउर्वारुकमिव बन्धनान्\nमृत्योर्मुक्षीय मामृतात्॥',en:'Om Tryambakam yajamahe\nsugandhim pushti-vardhanam.\nUrvarukam iva bandhanan\nmrityor mukshiya mamritat.',painting:'A black Shiva lingam with three lines of ash and white jasmine, water falling on it from a copper pot, between two brass lamps.',meaning:'We worship the three-eyed Shiva, fragrant, who nourishes all. As a ripe cucumber is released from its stem, may we be freed from death, not from immortality. Chanted for health and healing.',audio:'audio/mrityunjaya.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  narayana: {name:'Narayana',title:'Narayana Ashtakshari',sa:'ॐ नमो नारायणाय।',en:'Om Namo Narayanaya.',painting:'Narayana standing on a lotus with four arms: discus, conch, mace and an open hand of blessing. The hoods of Shesha rise behind him.',meaning:'Salutations to Narayana, the all-pervading Vishnu. The eight-syllable (Ashtakshara) mantra.',audio:'audio/narayana.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  gayatri: {name:'Gayatri Matha',title:'Gayatri Mantra',sa:'ॐ भूर्भुवः स्वः।\nतत्सवितुर्वरेण्यं।\nभर्गो देवस्य धीमहि।\nधियो यो नः प्रचोदयात्॥',en:'Om Bhur Bhuvah Svah.\nTat Savitur Varenyam.\nBhargo Devasya Dhimahi.\nDhiyo Yo Nah Prachodayat.',painting:'Gayatri seated on a swan before the rising sun, with the Vedas on palm leaves in one hand and a water pot in the other.',meaning:'A prayer meditating on the divine radiance of Savitr and asking for illumination of the intellect.',audio:'audio/gayatri.m4a',source:'https://www.sathyasai.org/gayatri-mantra'},
  durga: {name:'Durga Devi',title:'Durga Devi Naam Jaap',sa:'ॐ श्री दुर्गायै नमः।',en:'Om Shri Durgayai Namah.',painting:'Durga riding her lion with four arms: discus, conch, sword and trident.',meaning:'Salutations to Shri Durga.',audio:'audio/durga.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  lakshmi: {name:'Lakshmi Devi',title:'Lakshmi Naam Jaap',sa:'ॐ श्री महालक्ष्म्यै नमः।',en:'Om Shri Maha-Lakshmyai Namah.',painting:'Lakshmi seated on a pink lotus with four arms: two hold lotuses, one blesses and one lets gold coins fall. Two white elephants pour water.',meaning:'Salutations to Shri Mahalakshmi, goddess of prosperity and grace.',audio:'audio/lakshmi.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  saraswati: {name:'Saraswati Devi',title:'Saraswati Naam Jaap',sa:'ॐ श्री सरस्वत्यै नमः।',en:'Om Shri Sarasvatyai Namah.',painting:'Saraswati on a white lotus with four arms: two play the veena, one holds prayer beads and one holds a palm-leaf book. A swan is beside her.',meaning:'Salutations to Shri Saraswati, goddess of learning, speech and the arts.',audio:'audio/saraswati.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'},
  ganga: {name:'Ganga Devi',title:'Twelve Names of Ganga',sa:'नन्दिनी नलिनी सीता मालिनी च महापगा।\nविष्णुपादाब्जसम्भूता गङ्गा त्रिपथगामिनी।\nभागीरथी भोगवती जाह्नवी त्रिदशेश्वरी॥',en:'Nandini Nalini Sita Malini cha Mahapaga.\nVishnu-padabja-sambhuta Ganga Tripatha-gamini.\nBhagirathi Bhogavati Jahnavi Tridasheshvari.',painting:'Ganga seated on her makara in the river with four arms: a lotus, a water pot and two open hands. Snow mountains and a waterfall are behind her.',meaning:'Twelve names of Ganga Devi in one verse. Each calls her by where she comes from, how she flows, or who brought her to us.',
    names:[['नन्दिनी','Nandini','She who gladdens.'],['नलिनी','Nalini','Rich in lotuses. One of the streams the Ramayana says she divided into.'],['सीता','Sita','Another of those streams, flowing west.'],['मालिनी','Malini','She who wears a garland.'],['महापगा','Mahapaga','The great river.'],['विष्णुपादाब्जसम्भूता','Vishnu-padabja-sambhuta','Born from the lotus feet of Vishnu.'],['गङ्गा','Ganga','Traditionally, she who goes: the ever-moving one.'],['त्रिपथगामिनी','Tripatha-gamini','She who flows by three paths: heaven, earth and the world below.'],['भागीरथी','Bhagirathi','Brought down to earth by the penance of King Bhagiratha.'],['भोगवती','Bhogavati','Her name in the world below, the home of the nagas.'],['जाह्नवी','Jahnavi','Daughter of the sage Jahnu, who drank her up and then let her go.'],['त्रिदशेश्वरी','Tridasheshvari','Queen of the gods.']],
    how:['It is a bathing prayer. By custom it is said each morning before or during the bath, at a river or at home, while thinking of Ganga in the water.','The lines that follow it in the bathing texts give her promise: wherever someone about to bathe says these twelve names, in whatever water, there she dwells.','No fixed number is given in the sources we read. Once a day before the bath keeps the custom. A larger number, counted on the beads, is a vow of your own.','Wordings differ a little. Some texts begin with Nalini, and some say Malati for Malini or Malapaha, remover of impurity, for Mahapaga. This page follows the Telugu picture below.'],
    sheet:{src:'assets/ganga-names-telugu.webp',width:1344,height:756,title:'The twelve names in Telugu',alt:'Twelve small paintings, one for each name of Ganga, with the names in Telugu and the whole verse on a scroll'},audio:'audio/ganga.m4a',source:'https://www.advaita-vedanta.org/archives/advaita-l/2017-February/044633.html',more:[['https://dharmawiki.org/index.php/Snana_vidhi(%E0%A4%B8%E0%A5%8D%E0%A4%A8%E0%A4%BE%E0%A4%A8_%E0%A4%B5%E0%A4%BF%E0%A4%A7%E0%A4%BF)','Dharmawiki on bathing'],['https://vishvasa.github.io/purANam_vaiShNavam/brahma-vaivarta-purANam/01/026/','Brahma Vaivarta Purana 1.26'],['https://www.valmikiramayan.net/utf8/baala/sarga43/bala_43_prose.htm','Ramayana 1.43']]},
  subrahmanya: {name:'Subrahmanya',title:'Subrahmanya Naam Jaap',sa:'ॐ श्री शरवणभवाय नमः।',en:'Om Shri Saravanabhavaya Namah.',painting:'Subrahmanya holding his golden vel, with his peacock and its open feathers behind him.',meaning:'Salutations to Subrahmanya (Kartikeya, Murugan), Saravanabhava — born of the reed forest.',audio:'audio/subrahmanya.m4a',source:'https://www.dlshq.org/teachings/japa-yoga/'}
};
const CUSTOM_PREFIX = 'vratha_custom_';
function validCustomPractice(value) {
  return value && /^custom_[a-z0-9-]{8,64}$/.test(value.id) && value.custom === true &&
    typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 80 && !/[\u0000-\u001f\u007f]/.test(value.name) &&
    typeof value.en === 'string' && value.en.length <= 20000 &&
    typeof value.meaning === 'string' && value.meaning.length <= 2000 &&
    Number.isSafeInteger(value.revision) && value.revision > 0;
}
function customDefinition(value) {
  return {id:value.id, custom:true, name:value.name.trim(), title:value.name.trim(), en:value.en,
    meaning:value.meaning, revision:value.revision};
}
function refreshCustomRegistry() {
  const found = {};
  try {
    for (let i=0;i<localStorage.length;i++) {
      const key=localStorage.key(i);
      if (!key.startsWith(CUSTOM_PREFIX)) continue;
      try {
        const entry=JSON.parse(localStorage.getItem(key));
        if(validCustomPractice(entry) && key===CUSTOM_PREFIX+entry.id) found[entry.id]=customDefinition(entry);
      } catch (_) {}
    }
  } catch (_) { return; }
  Object.keys(PRACTICES).filter(id=>PRACTICES[id].custom).forEach(id=>delete PRACTICES[id]);
  Object.assign(PRACTICES,found);
}
refreshCustomRegistry();
let activePractice = 'ganapati';
// Selection order: ?practice=<id> in the URL, then this tab's last choice.
// The URL wins so a shared link and a home-screen shortcut both land on the
// practice they name, regardless of what this tab was showing before.
function practiceFromUrl() {
  try {
    const id = new URLSearchParams(location.search).get('practice');
    return id && Object.hasOwn(PRACTICES, id) ? id : null;
  } catch (_) { return null; }
}
try { const saved = sessionStorage.getItem('vratha_active_practice') || localStorage.getItem('vratha_last_practice'); if (Object.hasOwn(PRACTICES,saved)) activePractice=saved; } catch (_) {}
{ const fromUrl = practiceFromUrl(); if (fromUrl) activePractice = fromUrl; }
function practiceStorageKey(id) { return id === 'ganapati' ? 'ganapatiVratha_v2' : 'vratha_practice_'+id+'_v1'; }
function practiceCookieKey(id) { return id === 'ganapati' ? 'gvt2' : 'gvt_'+id; }

// Saved progress from before goals could be changed meant 21 chants, 48 days and a temple visit every day.
const OLD_CONFIG = Object.freeze({ chants: 21, days: 48, templeRequired: true });
const NEW_CONFIG = Object.freeze({ chants: 21, days: 48, templeRequired: false });
const MOST = 1008 * 365; // the most chants one vow can hold, so that it fits in a browser
const NO_MARKS = n => new Array(n).fill(false);
function validConfig(config) {
  return config && Number.isInteger(config.chants) && config.chants >= 1 && config.chants <= 10008 && config.chants * config.days <= MOST && Number.isInteger(config.days) && config.days >= 1 && config.days <= 365 && typeof config.templeRequired === 'boolean';
}
function hasDays(st) { return Object.keys(st || {}).some(k => /^d\d+$/.test(k)); }
function getPracticeConfig(st) { return validConfig(st?.config) ? st.config : { ...(hasDays(st) ? OLD_CONFIG : NEW_CONFIG) }; }
// marks holds the chants up to the goal; extra counts the ones said after it.
function dayTotal(day) { let n = day?.extra || 0; if (day) for (const m of day.marks) if (m) n++; return n; }
// done marks a day that was completed before the goal was raised. It stays complete until its count is changed.
function dayIsComplete(day, config) { return Boolean(day && (day.done || (dayTotal(day) >= config.chants && (!config.templeRequired || day.temple)))); }
function setDayTotal(day, total, chants) {
  day.marks = Array.from({ length: chants }, (_, i) => i < total);
  if (total > chants) day.extra = total - chants; else delete day.extra;
  delete day.done;
}
function dayRecorded(day) { return Boolean(day && (dayTotal(day) || day.temple || day.note)); }

// Whole-day arithmetic in UTC, so clock changes never move a date.
function dayNumber(iso) { return Math.round(Date.parse(iso + 'T00:00:00Z') / 86400000); }
function dayISO(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }
function addDays(iso, n) { return dayISO(dayNumber(iso) + n); }

// Earlier versions also kept a copy of the counts in a cookie, which the browser sent with every request.
// Each one is read once, merged if it is newer than the saved copy, and then removed.
function decodePracticeCookie(value) {
  if (!value.startsWith('v3~')) return JSON.parse(decodeURIComponent(value));
  const [, chants, days, temple, fixed, updated, cycle, records] = value.split('~');
  const config = { chants: Number(chants), days: Number(days), templeRequired: temple === '1' };
  if (!validConfig(config)) throw new Error('Invalid cookie settings');
  const entries = records.split('_');
  if (entries.length !== config.days) throw new Error('Incomplete cookie');
  const st = { config, datesFixed: fixed === '1', updatedAt: parseInt(updated, 36), cycleId: decodeURIComponent(cycle), sharedCountMigrated: true };
  entries.forEach((entry, i) => {
    const [date, bits] = entry.split('.'), n = parseInt(bits, 36), count = Math.floor(n / 2);
    if (!Number.isInteger(n) || count < 0 || count > config.chants) throw new Error('Invalid cookie count');
    st['d' + (i + 1)] = { date: date ? dayISO(parseInt(date, 36)) : '', marks: Array.from({ length: config.chants }, (_, j) => j < count), temple: Boolean(n % 2) };
  });
  return st;
}
function retireCookies() {
  for (const id of Object.keys(PRACTICES)) {
    const name = practiceCookieKey(id) + '=', part = document.cookie.split('; ').find(v => v.startsWith(name));
    if (!part) continue;
    const key = practiceStorageKey(id);
    try {
      const cookie = decodePracticeCookie(part.slice(name.length));
      let local = null; try { local = JSON.parse(localStorage.getItem(key)); } catch (_) {}
      if (hasDays(cookie) && (!hasDays(local) || (cookie.updatedAt || 0) > (local.updatedAt || 0))) {
        const merged = { ...(local || {}), ...cookie, practiceId: id };
        for (const k of Object.keys(cookie)) if (/^d\d+$/.test(k) && local?.[k]?.note) merged[k].note = local[k].note;
        const raw = JSON.stringify(merged); localStorage.setItem(key, raw);
        if (localStorage.getItem(key) !== raw) continue;
      }
      if (localStorage.getItem(key) === null) continue;
    } catch (_) { try { if (!hasDays(JSON.parse(localStorage.getItem(key)))) continue; } catch (_) { continue; } }
    document.cookie = name + '; max-age=0; path=/';
  }
}
retireCookies();

// Makes any saved record safe to draw: every day in the plan exists and has the right number of marks.
function tidyState(st) {
  const config = getPracticeConfig(st);
  for (let d = 1; d <= config.days; d++) {
    const k = 'd' + d, day = st[k];
    if (!day || typeof day !== 'object') { if (hasDays(st)) st[k] = { marks: NO_MARKS(config.chants), temple: false, date: '' }; continue; }
    if (!Array.isArray(day.marks)) day.marks = NO_MARKS(config.chants);
    if (!Number.isInteger(day.extra) || day.extra < 1) delete day.extra;
    if (day.marks.length !== config.chants) { const done = day.done; setDayTotal(day, dayTotal(day), config.chants); if (done) day.done = true; }
    day.temple = Boolean(day.temple); if (typeof day.date !== 'string') day.date = '';
    const old = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(day.date); if (old) day.date = `${old[3]}-${old[2]}-${old[1]}`;
  }
  return st;
}

const practiceUpdates = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('vratha-status') : null;
