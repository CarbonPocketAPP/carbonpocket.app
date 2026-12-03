// Block list for names shown on the public contributors leaderboard.
//
// A contributor whose name matches stays on the list, with their kg, plan and
// streak, but the page shows them as "Anonymous" in the reader's language.
// The check runs when the leaderboard is built, so it also covers names that
// were saved before a term was added here.
//
// Each term has a match mode:
//   sub    - anywhere in the name, even with spaces or symbols in between
//            ("f.u.c.k", "fu ck"). Only for terms that are not part of
//            ordinary names. CJK terms always use this mode.
//   word   - a whole word of the name, or the whole name with separators
//            removed ("s h i t"). Used for short words that would otherwise
//            hit real names (e.g. "cu" inside "Cunha").
//   prefix - a word that starts with the term ("cunts", "wankers").
//
// Before matching, names and terms go through the same normalization:
// NFKC, lower case, accents removed, invisible characters removed,
// leetspeak (0→o, 1→i/l, 3→e, 4/@→a, 5/$→s, 7→t, 8→b, 9→g, !→i),
// look-alike Cyrillic/Latin letters, katakana→hiragana and Arabic letter
// variants. Repeated letters are tolerated ("fuuuuck", "merrrda").
//
// Leave out words that are also common names or surnames, or that hide
// inside them, for example Pinto, Concha, Dick, Fanny, Assis, Nazir, Kisra,
// Khawla (خولة), Zubaida (زبيدة), Kasumi (かすみ), Fukuda, Horacio,
// Pedersen, Slutsky, Cazzaniga, Pitt, Depp, Cao, Fan, Mona, Vacca.

const TERMS = {
  // English
  en: {
    sub: [
      'fuck', 'fck', 'motherfuck', 'nigger', 'nigga', 'faggot', 'asshole',
      'arsehole', 'bullshit', 'shithead', 'dickhead', 'cocksuck', 'dicksuck',
      'cumshot', 'jizz', 'whore', 'bitch', 'pussy', 'retard', 'pornhub',
      'pedophil', 'paedophil', 'kkk', 'hitler', 'siegheil', 'killyourself',
      'wetback', 'spastic',
    ],
    word: [
      'shit', 'shits', 'shitty', 'ass', 'arse', 'cock', 'cocks', 'dildo', 'slut',
      'sluts', 'twat', 'wank', 'wanker', 'wankers', 'tits', 'boobs', 'penis',
      'vagina', 'anal', 'porn', 'porno', 'rape', 'raped', 'rapist', 'nazi', 'nazis',
      'fag', 'fags', 'spic', 'kike', 'gook', 'coon', 'chink', 'tranny', 'milf',
      'sex', 'sexy', 'cum', 'stfu', 'wtf', 'kys', 'damn', 'bastard', 'bollocks',
      'prick', 'scum', 'testicles',
    ],
    prefix: ['cunt', 'bastard', 'dildo'],
  },
  // Portuguese
  pt: {
    sub: [
      'caralho', 'filhodaputa', 'filhadaputa', 'putaqpariu', 'putaquepariu',
      'vaitomarnocu', 'tomarnocu', 'vtnc', 'buceta', 'boceta', 'arrombad',
      'fodase', 'fodasse', 'foderse', 'cuzao', 'cuzinho', 'piroca', 'punheta',
      'xoxota', 'viadinho', 'baitola', 'vagabunda', 'prostituta', 'escrot',
      'babaca', 'cornomanso', 'chupameupau', 'chupaminharola', 'paunocu',
    ],
    word: [
      'porra', 'merda', 'puta', 'putas', 'puto', 'putos', 'foda', 'foder',
      'fodido', 'fodida', 'viado', 'veado', 'bosta', 'cu', 'otario', 'otaria',
      'fdp', 'pqp', 'vsf', 'tnc', 'krl', 'bicha', 'sapatao', 'macaco',
      'retardado', 'retardada', 'imbecil', 'xereca', 'caceta', 'cacete',
      'peido', 'cagar',
    ],
    prefix: ['punhet', 'arromb', 'escrot'],
  },
  // Spanish
  es: {
    sub: [
      'hijodeputa', 'hijaputa', 'hijodeperra', 'gilipolla', 'chingad', 'chingar',
      'chingate', 'pendej', 'maricon', 'mamaguevo', 'mamahuevo', 'malparid',
      'conchatumadre', 'conchesumadre', 'chupapija', 'chupapolla', 'mierda',
      'putamadre', 'puñeta', 'carajo', 'culiao', 'culero', 'cabron', 'jodete',
      'malnacid',
    ],
    word: [
      'puta', 'putas', 'puto', 'putos', 'joder', 'jodido', 'jodida', 'coño',
      'verga', 'polla', 'pija', 'culo', 'culos', 'zorra', 'zorras', 'marica',
      'perra', 'cojones', 'cojon', 'mamon', 'ojete', 'pinche', 'huevon', 'weon',
      'boludo', 'pelotudo', 'hdp', 'ptm', 'ctm', 'csm', 'idiota', 'estupido',
      'estupida', 'imbecil', 'tetas', 'pene', 'chupala', 'follar', 'negro',
    ],
    prefix: ['chinga', 'pendej', 'gilipoll'],
  },
  // French
  fr: {
    sub: [
      'putain', 'connard', 'connasse', 'encule', 'niquetamere',
      'niquetasoeur', 'filsdepute', 'batard', 'enfoire', 'branleur', 'branleuse',
      'tapette', 'pouffiasse', 'grognasse', 'couille', 'suceur', 'suceuse',
      'trouduc', 'tagueule', 'fermetagueule', 'bougnoule',
    ],
    word: [
      'merde', 'pute', 'putes', 'salope', 'salopes', 'salopard', 'conne', 'chatte', 'cul', 'nique', 'niquer',
      'pede', 'ntm', 'fdp', 'ftg', 'negre', 'bordel', 'chier', 'gueule',
      'cretin', 'debile', 'abruti',
    ],
    prefix: ['encul', 'connar'],
  },
  // German
  de: {
    sub: [
      'scheisse', 'scheiss', 'arschloch', 'hurensohn', 'hurentochter', 'wichser',
      'fotze', 'schlampe', 'schwuchtel', 'missgeburt', 'mistgeburt', 'fickdich',
      'ficken', 'fickt', 'spast', 'kanake', 'drecksau', 'schwanzlutscher',
      'vollidiot', 'leckmich', 'verpissdich', 'judensau', 'heilhitler',
    ],
    word: [
      'arsch', 'fick', 'hure', 'huren', 'nutte', 'nutten', 'neger', 'schwanz',
      'titten', 'muschi', 'pimmel', 'kacke', 'idiot', 'trottel', 'spasti',
      'behindert', 'pisser', 'mongo',
    ],
    prefix: ['wichs', 'arsch', 'scheis'],
  },
  // Italian
  it: {
    sub: [
      'cazzo', 'vaffanculo', 'fanculo', 'affanculo', 'stronzo', 'stronza',
      'puttana', 'minchia', 'coglion', 'frocio', 'porcodio', 'porcamadonna',
      'diocane', 'dioporco', 'mortacci', 'figliodiputtana', 'bastardo', 'bastarda',
      'pezzodimerda', 'testadicazzo', 'succhiacazzi', 'rompicoglioni', 'ricchione',
      'culattone', 'zoccola', 'mignotta', 'sborra',
    ],
    word: [
      'merda', 'troia', 'troie', 'culo', 'figa', 'fica', 'cazzi', 'puttane',
      'pompino', 'scopare', 'negro', 'ritardato', 'ritardata', 'deficiente',
      'cretino', 'cretina', 'idiota', 'cagna',
    ],
    prefix: ['stronz', 'puttan', 'coglion', 'incula'],
  },
  // Swedish
  sv: {
    sub: [
      'fitta', 'fittan', 'kuksugare', 'horunge', 'jävla', 'jävlar', 'helvete',
      'knulla', 'kukhuvud', 'rövhål', 'idjävel', 'fantadig', 'bögjävel',
      'svartskalle', 'slyna', 'skitstövel',
    ],
    word: [
      'kuk', 'kukar', 'fittor', 'skiten', 'knull', 'pucko', 'idiot', 'snopp',
      'slampa', 'subba', 'satan', 'neger', 'blatte', 'mongo',
    ],
    prefix: ['knull', 'jävl'],
  },
  // Russian (Cyrillic and transliterated)
  ru: {
    sub: [
      'хуй', 'хуя', 'хуе', 'хуи', 'пизд', 'ебан', 'ебат', 'ебал', 'ебло', 'ебну',
      'еблан', 'заеб', 'выеб', 'бляд', 'блят', 'мудак', 'мудил', 'гандон', 'гондон',
      'пидор', 'пидар', 'пидр', 'залуп', 'шлюх', 'долбоеб', 'дрочи', 'сучка',
      'сукин', 'жопа', 'говн', 'дерьм', 'дебил', 'нигер',
      'khuy', 'pizd', 'blyat', 'blyad', 'mudak', 'pidor', 'pidar', 'eblan',
      'yoban', 'yebat', 'zaebal', 'gandon', 'zalupa', 'shlyukha', 'dolboeb',
    ],
    word: [
      'сука', 'суки', 'бля', 'еб', 'ебу', 'хули', 'хер', 'член', 'чмо', 'урод',
      'жид', 'хохол', 'манда', 'нахуй', 'huy', 'hui', 'suka', 'blya', 'nahui', 'nahuy',
    ],
    prefix: [],
  },
  // Arabic (Arabic script and common Latin spellings)
  ar: {
    sub: [
      'شرموط', 'عاهر', 'منيوك', 'متناك', 'قحبه', 'قحاب', 'كسمك', 'كسختك', 'كساختك',
      'كس امك', 'كس اختك', 'انيكك', 'نيكمك', 'نيك امك', 'ابن الكلب', 'ابن الحرام',
      'ابن القحبه', 'ابن الشرموطه', 'يلعن', 'لعنه الله', 'طيزك', 'طيزي', 'لوطي',
      'ديوث', 'معرص',
      'sharmout', 'sharmoot', 'kosomak', 'kusomak', 'kosomk', 'kussomak', 'kosommak',
      'neekak', 'manyok', 'ibnelkalb', 'zebbi', 'teezak', 'khawal', 'kahba',
      'qahba', 'metnak', 'mitnak', 'yel3an',
    ],
    word: ['كس', 'زب', 'زبي', 'زبك', 'طيز', 'خول', 'زاني', 'زانيه', 'كلب', 'sharmouta', 'neek', 'teez'],
    prefix: [],
  },
  // Japanese
  ja: {
    sub: [
      'ちんこ', 'ちんぽ', 'まんこ', 'ちんちん', 'きんたま', 'うんこ', 'くそ', '糞',
      '死ね', '殺す', 'ころす', 'ふぁっく', 'せっくす', '強姦', 'やりまん', 'やりちん',
      'きちがい', '気違い', '気狂い', '馬鹿', '阿呆', '売春', '淫乱', 'いんらん',
      'しなちく', 'ちくしょう', '畜生', 'おっぱい', 'ぱいずり', 'ふぇら', 'ざーめん',
      'せふれ', '童貞', 'れずび',
    ],
    word: [],
    prefix: [],
  },
  // Chinese (simplified and traditional)
  zh: {
    sub: [
      '操你', '肏', '草泥马', '草你', '艹', '傻逼', '傻屄', '傻b', '煞笔', '沙比', '傻比',
      '他妈', '他媽', '你妈', '你媽', '妈的', '媽的', '婊子', '贱人', '賤人', '狗日',
      '屌', '鸡巴', '雞巴', '王八蛋', '去死', '干你娘', '幹你娘', '日你', '屄', '逼',
      '妓女', '骚货', '騷貨', '贱货', '賤貨', '狗娘', '杂种', '雜種', '白痴', '智障',
      '脑残', '腦殘', '尼哥', '黑鬼', '支那', '色情', '做爱', '做愛', '阴茎', '陰莖',
      '阴道', '陰道', '滚蛋', '滾蛋', '废物', '廢物', '屎',
    ],
    word: ['cnm', 'nmsl', 'tmd', 'mlgb', 'sb250'],
    prefix: [],
  },
  // Korean
  ko: {
    sub: [
      '씨발', '시발', '씨팔', '씨빨', '씹', '병신', '븅신', '개새끼', '개새기', '개색기',
      '개색끼', '새끼', '좆', '존나', '지랄', '미친놈', '미친년', '미친새', '엿먹', '썅',
      '느금마', '니애미', '창녀', '보지', '자지', '꼴통', '닥쳐', '꺼져', '죽어', '등신',
      '찐따', '쓰레기', '걸레', '김치녀', '틀딱', '섹스', '야동',
      'ㅅㅂ', 'ㅂㅅ', 'ㅈㄴ', 'ㅈㄹ', 'ㅆㅂ', 'ㄲㅈ',
    ],
    word: ['ssibal', 'sibal', 'shibal', 'byungsin', 'gaesaekki'],
    prefix: [],
  },
};

// Look-alike letters, so "fuсk" with a Cyrillic "с" still matches.
const CYRILLIC_TO_LATIN = {
  а: 'a', в: 'b', е: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c',
  т: 't', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's',
};
const LATIN_TO_CYRILLIC = {
  a: 'а', b: 'в', e: 'е', k: 'к', m: 'м', h: 'н', o: 'о', p: 'р', c: 'с',
  t: 'т', y: 'у', x: 'х', 3: 'з', 0: 'о', 6: 'б',
};
const LEET = {
  0: 'o', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g',
  '@': 'a', $: 's', '!': 'i', '|': 'i', '€': 'e', '+': 't', '¡': 'i',
};

function mapChars(text, table) {
  let output = '';
  for (const character of text) output += table[character] ?? character;
  return output;
}

function baseNormalize(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[\p{Cf}͏ᅟᅠㅤﾠ]/gu, '')
    // Remove accents, but keep the kana voicing marks (ば, ぽ) and rebuild
    // Hangul syllables.
    .normalize('NFD')
    .replace(/(?![\u3099\u309a])\p{M}/gu, '')
    .normalize('NFC')
    // katakana → hiragana
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    // Arabic letter variants and tatweel
    .replace(/ـ/g, '')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ٱأإآ]/g, 'ا');
}

// The forms of a name that terms are checked against. "1" can stand for
// "i" or "l", so both readings are tried.
function textVariants(value) {
  const base = baseNormalize(value);
  const latin = mapChars(base, CYRILLIC_TO_LATIN);
  return [
    base,
    mapChars(latin, { ...LEET, 1: 'i' }),
    mapChars(latin, { ...LEET, 1: 'l' }),
    mapChars(base, LATIN_TO_CYRILLIC),
  ];
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// "fuck" → "f+u+c+k+" so stretched letters still match, while "ass" keeps
// requiring two s ("s+s+") and does not match the word "as".
function termPattern(term) {
  const letters = Array.from(baseNormalize(term).replace(/[^\p{L}\p{N}]+/gu, ''));
  return letters.map((letter) => `${escapeRegExp(letter)}+`).join('');
}

function compileTerms() {
  const sub = [];
  const word = [];
  const prefix = [];
  for (const { sub: subTerms = [], word: wordTerms = [], prefix: prefixTerms = [] } of Object.values(TERMS)) {
    for (const term of subTerms) sub.push(termPattern(term));
    for (const term of wordTerms) word.push(termPattern(term));
    for (const term of prefixTerms) prefix.push(termPattern(term));
  }
  const unique = (patterns) => Array.from(new Set(patterns.filter(Boolean)));
  return {
    sub: new RegExp(unique(sub).join('|'), 'u'),
    word: new RegExp(`^(?:${unique(word).join('|')})$`, 'u'),
    prefix: new RegExp(`^(?:${unique(prefix).join('|')})`, 'u'),
  };
}

const PATTERNS = compileTerms();

function wordsOf(text) {
  const tokens = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const words = [...tokens];
  // "f u c k" and "s.h.i.t" become one word.
  let run = '';
  for (const token of [...tokens, '']) {
    if (Array.from(token).length === 1) {
      run += token;
    } else {
      if (Array.from(run).length > 1) words.push(run);
      run = '';
    }
  }
  const squashed = tokens.join('');
  if (squashed) words.push(squashed);
  return { words, squashed };
}

export function isBlockedName(value) {
  if (typeof value !== 'string' || value.trim() === '') return false;
  if (/1488|14\s*88/.test(value)) return true;
  for (const variant of textVariants(value)) {
    const { words, squashed } = wordsOf(variant);
    if (PATTERNS.sub.test(squashed)) return true;
    for (const word of words) {
      if (PATTERNS.word.test(word) || PATTERNS.prefix.test(word)) return true;
    }
  }
  return false;
}

export const BLOCKED_NAME_TERMS = TERMS;
