import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isBlockedName } from '../lib/name-filter.js';

const blocked = [
  // English, with obfuscation
  'Fuck', 'FUCK YOU', 'f.u.c.k', 'f u c k', 'Fuuuuck', 'fu ck', 'F*ck you', 'phuck you fck',
  'sh1t', 'S H I T', '$hit', 'b1tch', 'Nigger', 'n1gg3r', 'a$$hole', 'Big Cock',
  'cunts', 'Hitler', 'H1tl3r', 'Sieg Heil', '1488', 'fuсk' /* Cyrillic с */,
  'ｆｕｃｋ' /* full width */, 'fu​ck' /* zero width */, 'dickhead',
  // Portuguese
  'Caralho', 'Filho da Puta', 'porra', 'Vai tomar no cu', 'buceta', 'Arrombado',
  'Fodase', 'Viado', 'merda', 'FDP', 'Pau no cu',
  // Spanish
  'Hijo de puta', 'pendejo', 'Gilipollas', 'Maricón', 'coño', 'Chinga tu madre',
  'cabrón', 'Mierda', 'puto',
  // French
  'Putain', 'Salope', 'Connard', 'Enculé', 'Nique ta mère', 'merde',
  // German
  'Scheiße', 'Scheisse', 'Arschloch', 'Hurensohn', 'Wichser', 'Fotze', 'Fick dich',
  // Italian
  'Cazzo', 'Vaffanculo', 'Stronzo', 'Puttana', 'Porco Dio', 'Minchia', 'coglione',
  // Swedish
  'Fitta', 'Jävla idiot', 'Kuk', 'Knulla', 'Horunge',
  // Russian
  'Хуй', 'пиздец', 'Блядь', 'сука', 'Ёбаный', 'мудак', 'blyat', 'Cyka',
  // Arabic
  'كس امك', 'شرموطة', 'شَرْمُوطَة', 'ابن الكلب', 'منيوك', 'kosomak', 'قحبة',
  // Japanese
  'ちんこ', 'チンコ', 'ﾁﾝｺ', 'まんこ', '死ね', 'うんこ', 'ファック',
  // Chinese
  '操你妈', '傻逼', '他妈的', '草泥马', '幹你娘', '傻B',
  // Korean
  '씨발', '병신', '개새끼', 'ㅅㅂ', '좆',
];

const allowed = [
  'Ana Silva', 'João Pinto', 'Maria Concha', 'Dick Van Dyke', 'Fanny Ardant', 'Assis Chateaubriand',
  'Scunthorpe United', 'Hancock', 'Cockburn', 'Kasumi Tanaka', '福田', 'Fukuda Takeshi',
  'Horacio Pérez', 'Pedersen', 'Slutsky', 'Cazzaniga', 'Brad Pitt', 'Johnny Depp', 'Cao Wei',
  'Fan Bingbing', 'Mona Lisa', 'Vacca', 'Nazir Ahmed', 'خولة', 'زبيدة', 'كسرى', 'نيك',
  'Therapist Jane', 'Analisa', 'Pornpimol', 'Sebastian', 'Debate Club', 'Leif', 'Ayres',
  'Kuss', 'Kos', 'Zeb', 'Pornchai', 'Constance', 'Bastos', 'Puttur', 'Negroni', 'Shitara',
  'Mac N. Miller', 'S. B. Lee', 'Follari', 'Blatter', 'Fitton', 'Kukla', 'Ficker', 'Salopek',
  'Wankel', 'Julio Hurtado', 'Хулио', 'Аманда', 'Херман', 'Жидков', 'Xue Li', 'Leonardo',
  'Bustamante', 'ブスタマンテ', 'デブラ', 'シネイド', 'レイフ', 'たかはし', '高橋', '李明',
  '김민준', '에밀 졸라', '니미츠', 'Николай', 'Анна', 'محمد', 'أحمد', 'Lucas', 'Matteo',
  'Björn', 'Søren', 'François', 'Müller', 'Ølstad', 'Anonymous', 'Carbon Pocket', 'Cassandra',
  'Assunção', 'Clássico', 'Glasses', 'Shirley', 'Hitchcock', 'Kunt', 'Dickens', 'Hora Tomas',
];

test('blocks offensive names in every supported language', () => {
  for (const name of blocked) {
    assert.equal(isBlockedName(name), true, `expected "${name}" to be blocked`);
  }
});

test('keeps ordinary names', () => {
  for (const name of allowed) {
    assert.equal(isBlockedName(name), false, `expected "${name}" to be allowed`);
  }
});

test('ignores empty values', () => {
  for (const value of ['', '   ', null, undefined, 42]) {
    assert.equal(isBlockedName(value), false);
  }
});
