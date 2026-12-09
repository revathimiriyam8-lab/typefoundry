export interface UnicodeSlot {
  unicode: number;
  char: string;
  name: string;
  category: 'uppercase' | 'lowercase' | 'numerals' | 'punctuation' | 'extended';
}

const PUNCT_NAMES: Record<string, string> = {
  ' ': 'space',
  '!': 'exclam',
  '"': 'quotedbl',
  '#': 'numbersign',
  '$': 'dollar',
  '%': 'percent',
  '&': 'ampersand',
  "'": 'quotesingle',
  '(': 'parenleft',
  ')': 'parenright',
  '*': 'asterisk',
  '+': 'plus',
  ',': 'comma',
  '-': 'hyphen',
  '.': 'period',
  '/': 'slash',
  ':': 'colon',
  ';': 'semicolon',
  '<': 'less',
  '=': 'equal',
  '>': 'greater',
  '?': 'question',
  '@': 'at',
  '[': 'bracketleft',
  '\\': 'backslash',
  ']': 'bracketright',
  '^': 'asciicircum',
  '_': 'underscore',
  '`': 'grave',
  '{': 'braceleft',
  '|': 'bar',
  '}': 'braceright',
  '~': 'asciitilde',
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
};

const EXTENDED_ENTRIES: Array<[number, string]> = [
  [0x00c0, 'Agrave'],
  [0x00c1, 'Aacute'],
  [0x00c2, 'Acircumflex'],
  [0x00c4, 'Adieresis'],
  [0x00c5, 'Aring'],
  [0x00c6, 'AE'],
  [0x00c7, 'Ccedilla'],
  [0x00c9, 'Eacute'],
  [0x00d1, 'Ntilde'],
  [0x00d6, 'Odieresis'],
  [0x00d8, 'Oslash'],
  [0x00dc, 'Udieresis'],
  [0x00df, 'germandbls'],
  [0x00e0, 'agrave'],
  [0x00e1, 'aacute'],
  [0x00e4, 'adieresis'],
  [0x00e6, 'ae'],
  [0x00e7, 'ccedilla'],
  [0x00e9, 'eacute'],
  [0x00f1, 'ntilde'],
  [0x00f6, 'odieresis'],
  [0x00f8, 'oslash'],
  [0x00fc, 'udieresis'],
  [0x2013, 'endash'],
  [0x2014, 'emdash'],
  [0x2018, 'quoteleft'],
  [0x2019, 'quoteright'],
  [0x201c, 'quotedblleft'],
  [0x201d, 'quotedblright'],
  [0x2022, 'bullet'],
  [0x2026, 'ellipsis'],
  [0x20ac, 'Euro'],
  [0x00a9, 'copyright'],
  [0x00ae, 'registered'],
  [0x2122, 'trademark'],
  [0x00b0, 'degree'],
];

export function getGlyphNameForUnicode(unicode: number): string {
  const ch = String.fromCodePoint(unicode);
  if (/^[A-Za-z]$/.test(ch)) return ch;
  if (PUNCT_NAMES[ch]) return PUNCT_NAMES[ch];
  const ext = EXTENDED_ENTRIES.find(([u]) => u === unicode);
  if (ext) return ext[1];
  return `uni${unicode.toString(16).toUpperCase().padStart(4, '0')}`;
}

export function formatUnicodeHex(unicode: number): string {
  return `U+${unicode.toString(16).toUpperCase().padStart(4, '0')}`;
}

export const UNICODE_CATALOG: UnicodeSlot[] = (() => {
  const list: UnicodeSlot[] = [];

  // Uppercase A-Z
  for (let code = 65; code <= 90; code++) {
    const char = String.fromCodePoint(code);
    list.push({ unicode: code, char, name: char, category: 'uppercase' });
  }
  // Lowercase a-z
  for (let code = 97; code <= 122; code++) {
    const char = String.fromCodePoint(code);
    list.push({ unicode: code, char, name: char, category: 'lowercase' });
  }
  // Numerals 0-9
  for (let code = 48; code <= 57; code++) {
    const char = String.fromCodePoint(code);
    list.push({ unicode: code, char, name: PUNCT_NAMES[char], category: 'numerals' });
  }
  // Punctuation & Symbols
  const punctChars = ' !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
  for (const ch of punctChars) {
    const code = ch.codePointAt(0)!;
    list.push({
      unicode: code,
      char: ch,
      name: PUNCT_NAMES[ch] || getGlyphNameForUnicode(code),
      category: 'punctuation',
    });
  }
  // Extended Latin & Editorial
  for (const [code, name] of EXTENDED_ENTRIES) {
    list.push({
      unicode: code,
      char: String.fromCodePoint(code),
      name,
      category: 'extended',
    });
  }
  return list;
})();
