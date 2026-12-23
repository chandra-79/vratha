// Makes verses.js (the verse shown when a day is complete) and mantras.js (each mantra in several scripts).
// Run: node tools/build-content.mjs <path to the gita-learner project>
// The Gita text comes from gita-learner/data/text.json: Devanagari and Annie Besant's English (1922, public domain).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const gita = process.argv[2]; if (!gita) throw new Error('Give the path to gita-learner');
const sanscript = createRequire(gita.replace(/\/?$/, '/') + 'tools/x.js')('@indic-transliteration/sanscript');
const root = new URL('../', import.meta.url).pathname;
const text = JSON.parse(readFileSync(gita + '/data/text.json'));

const PICK = `2.47 9.26 6.5 12.13 4.7 18.66 2.40 9.22 6.35 10.20 2.48 12.14 15.15 3.8 9.27 2.20 6.26 18.61 4.38 7.7 12.15 2.14 9.34 6.19 5.10 10.8 3.19 18.46
  2.70 4.11 6.30 9.29 12.17 2.50 7.19 16.1 8.7 5.29 11.55 2.22 4.39 9.31 6.40 10.10 13.28 3.21 18.65 2.64 12.18 7.8 4.24 9.14 6.25 17.15 2.23 15.12 8.14 12.20
  5.26 10.9 3.35 6.31 2.56 18.62 7.9 4.8 9.30 12.19 6.7 16.2 2.16 14.26 11.54 5.20 10.42 6.6 18.58 2.71 3.30 8.22 12.2 4.37 9.13 13.31 6.29 17.16 2.65 7.14
  15.6 10.11 5.2 12.8 18.55 2.24 6.8 4.9 16.3 9.19 17.3 6.20 10.3 18.54 3.9 14.11 6.47 18.57 12.16 18.78`.split(/\s+/);
if (PICK.length !== 108 || new Set(PICK).size !== 108) throw new Error(`Expected 108 different verses, got ${PICK.length}/${new Set(PICK).size}`);
const at = Object.fromEntries(text.verses.map(v => [`${v.c}.${v.n}`, v]));
const lines = a => a.filter(l => l[0] !== '@');
const verses = PICK.map(id => { if (!at[id]) throw new Error('No verse ' + id); return [id, lines(at[id].sa).join('\n'), lines(at[id].en).join(' ')]; });
writeFileSync(root + 'verses.js', `// Made by tools/build-content.mjs. Devanagari, and English by Annie Besant (1922).\nconst GITA_CHAPTERS=${JSON.stringify(text.names.map(n => n[1]))};\nconst GITA_VERSES=${JSON.stringify(verses).replaceAll('],[', '],\n[')};\n`);

const G = [
  ['विघ्ननाशक गणपति स्तोत्रम्', 'परं धाम परं ब्रह्म परेशं परमीश्वरम् ।\nविघ्ननिघ्नकरं शान्तं पुष्टं कान्तमनन्तकम् ॥\n\nसुरासुरेन्द्रैः सिद्धेन्द्रैः स्तुतं स्तौमि परात्परम् ।\nसुरपद्मदिनेशं च गणेशं मङ्गलायनम् ॥\n\nइदं स्तोत्रं महापुण्यं विघ्नशोकहरं परम् ।\nयः पठेत् प्रातरुत्थाय सर्वविघ्नात् प्रमुच्यते ॥'],
  ['महालक्ष्मी अनुग्रह विघ्नराज स्तोत्रम्', 'ॐ नमो विघ्नराजाय सर्वसौख्यप्रदायिने ।\nदुष्टारिष्टविनाशाय पराय परमात्मने ॥\n\nलम्बोदरं महावीर्यं नागयज्ञोपशोभितम् ।\nअर्धचन्द्रधरं देवं विघ्नव्यूहविनाशनम् ॥\n\nॐ ह्रां ह्रीं ह्रूं ह्रैं ह्रौं ह्रः हेरम्बाय नमो नमः ।\n\nसर्वसिद्धिप्रदोऽसि त्वं सिद्धिबुद्धिप्रदो भव ॥\nचिन्तितार्थप्रदस्त्वं हि सततं मोदकप्रियः ।\nसिन्दूरारुणवस्त्रैश्च पूजितो वरदायकः ॥\n\nइदं गणपतिस्तोत्रं यः पठेद् भक्तिमान् नरः ।\nतस्य देहञ्च गेहञ्च स्वयं लक्ष्मीर्न मुञ्चति ॥'],
  ['गुरु गणपति मूलमन्त्रः', 'ॐ गं गणपतये सर्वविघ्नहराय सर्वाय सर्वगुरवे लम्बोदराय ह्रीं गं नमः ॥'],
];
// Plain Roman spelling, as a devotee would type it. The other practices keep theirs in practices.js.
const PLAIN = [['Vighna Nashaka Ganapati Stotram', 'Param dhama param brahma paresham paramishvaram |\nVighna-nighna-karam shantam pushtam kantam-anantakam ||\n\nSurasurendraih siddhendraih stutam staumi paratparam |\nSurapadma-dinesham cha Ganesham mangalayanam ||\n\nIdam stotram mahapunyam vighna-shoka-haram param |\nYah pathet pratar-utthaya sarva-vighnat pramuchyate ||'],
  ['Mahalakshmi Anugraha Vighnaraja Stotram', 'Om namo Vighnarajaya sarva-saukhya-pradayine |\nDushtarishta-vinashaya paraya paramatmane ||\n\nLambodaram mahaviryam naga-yajnopa-shobhitam |\nArdha-chandra-dharam devam vighna-vyuha-vinashanam ||\n\nOm hram hrim hrum hraim hraum hrah Herambaya namo namah |\n\nSarva-siddhi-prado’si tvam siddhi-buddhi-prado bhava ||\nChintitartha-pradas-tvam hi satatam modaka-priyah |\nSindura-aruna-vastraish-cha pujito vara-dayakah ||\n\nIdam Ganapati-stotram yah pathed bhaktiman narah |\nTasya dehan-cha gehan-cha svayam Lakshmir na munchati ||'],
  ['Guru Ganapati Moola Mantra', 'Om gam Ganapataye sarva-vighna-haraya sarvaya sarva-gurave Lambodaraya hrim gam namah ||']];
// The Sanskrit already in practices.js, by practice.
const src = readFileSync(root + 'practices.js', 'utf8');
const sa = { ganapati: G };
for (const m of src.matchAll(/^  (\w+): \{name:'[^']*',title:'([^']*)',sa:'([^']*)'/gm)) sa[m[1]] = [[null, m[3].replaceAll('\\n', '\n')]];
if (Object.keys(sa).length !== 13) throw new Error('Expected 13 practices, got ' + Object.keys(sa).length);
const dotted = (s, base) => { const ch = n => String.fromCharCode(base + n); for (let g = 0; g < 5; g++) { const a = 0x15 + g * 5 + (g > 3 ? 1 : 0); s = s.replace(new RegExp(ch(a + 4) + ch(0x4d) + `(?=[${[0, 1, 2, 3].map(k => ch(a + k)).join('')}])`, 'g'), ch(2)); } return s; };
const SCRIPTS = {
  te: ['telugu', s => dotted(s, 0x0c00).replace(/మ్(?=[\s।॥]|$)/gm, 'ం')], kn: ['kannada', s => dotted(s, 0x0c80).replace(/ಮ್(?=[\s।॥]|$)/gm, 'ಂ')],
  ml: ['malayalam', s => s.replace(/ര്(?=[ക-ഹ])(?!യ)/g, 'ർ').replace(/മ്(?=[\s।॥]|$)/gm, 'ം').replace(/ന്(?=[\s।॥]|$)/gm, 'ൻ')],
  ta: ['tamil_superscripted', s => s.replace(/ம்²/g, 'ம்').replace(/\.\.$/gm, '॥').replace(/\.$/gm, '।')],
  gu: ['gujarati', s => dotted(s, 0x0a80)], bn: ['bengali', s => s.replace(/(?<=[ক-হা-ৌৰৱঅ-ঔ])য/g, 'য়').replace(/ত্(?=[সকপ\s।॥]|$)/gm, 'ৎ')],
  or: ['oriya', s => s.replace(/ଵ/g, 'ୱ').replace(/(?<=[କ-ହା-ୌ୍ଅ-ଔୱ])ଯ/g, 'ୟ')], la: ['iast', s => danda(s)],
};
const out = {}; const danda = s => s.replace(/ ?\|\|/g, ' ॥').replace(/ ?\|/g, ' ।');
for (const [id, parts] of Object.entries(sa)) {
  out[id] = { sa: parts };
  for (const [code, [scheme, tidy]] of Object.entries(SCRIPTS)) out[id][code] = parts.map(p => p.map(t => t && tidy(sanscript.t(t, 'devanagari', scheme))));
  // The Telugu sheet that came with this vratha writes these three words its own way; Kannada and Malayalam share the first.
  if (id === 'ganapati') for (const [code, was, now] of [['te', 'మంగలా', 'మంగళా'], ['te', 'దేహంచ గేహంచ', 'దేహఞ్చ గేహఞ్చ'], ['kn', 'ಮಂಗಲಾ', 'ಮಂಗಳಾ'], ['ml', 'മങ്ഗലാ', 'മങ്ഗളാ']]) {
    const s = JSON.stringify(out[id][code]); if (!s.includes(was)) throw new Error('Expected ' + was); out[id][code] = JSON.parse(s.replaceAll(was, now));
  }
  // The Telugu picture of Ganga's names writes Nalini with the retroflex l, as Kannada and Malayalam do too.
  if (id === 'ganga') for (const [code, was, now] of [['te', 'నలినీ', 'నళినీ'], ['kn', 'ನಲಿನೀ', 'ನಳಿನೀ'], ['ml', 'നലിനീ', 'നളിനീ']]) {
    const s = JSON.stringify(out[id][code]); if (!s.includes(was)) throw new Error('Expected ' + was); out[id][code] = JSON.parse(s.replaceAll(was, now));
  }
  const left = JSON.stringify({ ...out[id], sa: 0 }).match(/[\u0900-\u0963]/g); if (left) throw new Error(id + ': Devanagari left over ' + [...new Set(left)]);
}
// The names one by one, cut from the converted verse, so that a name is always spelt as it is in the verse.
for (const code of ['sa', ...Object.keys(SCRIPTS)]) { const words = out.ganga[code][0][1].split(/[\s।॥.]+/).filter(Boolean); words.splice(4, 1); if (words.length !== 12) throw new Error('Expected 12 names in ' + code + ', got ' + words.length); (out.ganga.names ??= {})[code] = words; }
out.ganapati.en = PLAIN;
writeFileSync(root + 'mantras.js', `// Made by tools/build-content.mjs from the Sanskrit. Other scripts are converted letter by letter.\nconst MANTRAS=${JSON.stringify(out).replaceAll('},"', '},\n"')};\n`);
console.log(verses.length, 'verses,', Object.keys(out).length, 'mantras');
