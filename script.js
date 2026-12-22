const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SYMBOLS = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";
const ALL = LOWER + UPPER + DIGITS + SYMBOLS;

const WORDS = ("apple amber anchor arrow artist autumn basket beacon berry bottle bridge breeze butter button cabin cactus " +
  "candle canyon carpet castle cedar cellar cheese cherry circle cliff cloud clover coffee copper coral cotton " +
  "crayon crystal dancer desert diamond dolphin donkey dragon dream eagle ember engine fabric falcon feather fence " +
  "field flame flower forest fossil fountain garden garlic ginger glacier glass grain grape gravel guitar hammer " +
  "harbor harvest hazel helmet hill honey hornet hotel hunter island ivory jacket jaguar jungle kettle kitten " +
  "ladder lantern laser lemon letter lily lizard lobster magnet mango maple marble meadow melon metal mirror " +
  "monkey mountain muffin music napkin needle nickel night noble noodle north nutmeg oasis ocean olive onion " +
  "orange orchid otter oyster packet palace panther paper parade parrot pasta peach pearl pencil pepper piano " +
  "pillow pine planet plastic pocket pollen pony potato powder prairie prism pumpkin puppet puzzle quartz quill " +
  "rabbit radish rainbow raven ribbon river robot rocket rose ruby saddle salmon sand satin scarlet shadow " +
  "shell shield silver singer sketch sloth smoke snail socket soldier spider spoon spring sprout squirrel stable " +
  "statue steam stone storm stream street string sugar summer sunset supper sweater switch table tangle teapot " +
  "temple thread thunder ticket tiger timber toaster tomato tower trail train travel treasure triangle tulip turtle " +
  "tunnel unicorn valley velvet vessel violet violin vision voyage waffle wagon walnut walrus wander washer water " +
  "window winter wizard wolf wonder wood wool yellow yogurt zebra zipper zone almond apricot avocado bamboo " +
  "banana barrel basil battle beetle bell biscuit blanket blossom blueberry bobcat boulder branch brass brick broom").split(' ');

const HASHES = {
  md5:    { rate: 150e9 },
  sha256: { rate: 40e9  },
  bcrypt: { rate: 5e3   },
  argon2: { rate: 800   }
};

const COMMON_PASSWORDS = [
  '123456','password','12345678','qwerty','123456789','12345','1234','111111',
  '1234567','dragon','123123','baseball','abc123','football','monkey','letmein',
  '696969','shadow','master','666666','qwertyuiop','123321','mustang','1234567890',
  'michael','654321','superman','1qaz2wsx','7777777','121212','000000','qazwsx',
  '123qwe','killer','trustno1','jordan','jennifer','zxcvbnm','asdfgh','hunter',
  'buster','soccer','harley','batman','andrew','tigger','sunshine','iloveyou',
  '2000','charlie','robert','thomas','hockey','ranger','daniel','starwars',
  'klaster','112233','george','computer','michelle','jessica','pepper','1111',
  'zxcvbn','555555','11111111','131313','777777','pass','1234qwer','cooper',
  '987654321','qwer1234','q1w2e3r4','welcome','admin','login','passw0rd','p@ssw0rd',
  'password1','pass123','letmein1','hello','hello123','secret','changeme','default',
  'abcdef','abcdefg','abcd1234','password123','admin123','welcome1','qwerty123',
  'iloveyou1','monkey123','dragon123','sunshine1','princess','princess1','football1',
  'baseball1','master1','shadow1','superman1','qwerty1','1q2w3e4r','1q2w3e',
  'aa123456','a123456','123456a','123456q','qwerty12','abc12345'
];

const DICT = (() => {
  const m = new Map();
  let rank = 1;
  for (const w of COMMON_PASSWORDS) {
    const k = w.toLowerCase();
    if (!m.has(k)) m.set(k, rank++);
  }
  for (const w of WORDS) {
    const k = w.toLowerCase();
    if (!m.has(k)) m.set(k, rank++);
  }
  return m;
})();

const LEET_AMBIG = {
  '1': ['i', 'l'],
  '|': ['i', 'l'],
  '!': ['i'],
  '0': ['o'],
  '3': ['e'],
  '4': ['a'],
  '5': ['s'],
  '$': ['s'],
  '6': ['g'],
  '7': ['t'],
  '8': ['b'],
  '9': ['g'],
  '2': ['z'],
  '@': ['a'],
  '+': ['t'],
  '(': ['c']
};

const SEQUENCES = {
  alpha:  'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  qwerty: 'qwertyuiop',
  asdf:   'asdfghjkl',
  zxcv:   'zxcvbnm'
};

function poolOfSegment(seg) {
  let pool = 0;
  if (/[a-z]/.test(seg)) pool += 26;
  if (/[A-Z]/.test(seg)) pool += 26;
  if (/[0-9]/.test(seg)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(seg)) pool += 32;
  return pool || 1;
}

function caseVariations(word) {
  if (!/[a-zA-Z]/.test(word)) return 1;
  const lower = word.toLowerCase();
  const upper = word.toUpperCase();
  if (word === lower) return 1;
  if (word === upper) return 2;
  if (word[0] === word[0].toUpperCase() &&
      word.slice(1) === word.slice(1).toLowerCase()) return 2;
  return Math.pow(2, word.length);
}

function hasLeetChars(s) {
  for (const ch of s) if (LEET_AMBIG[ch.toLowerCase()]) return true;
  return false;
}

function normalizeVariants(text, cap) {
  if (cap === undefined) cap = 32;
  let variants = [{ str: '', subs: 0 }];
  for (const rawCh of text) {
    const lower = rawCh.toLowerCase();
    let options;
    if (LEET_AMBIG[lower]) {
      options = [{ ch: lower, sub: 0 }];
      for (const l of LEET_AMBIG[lower]) options.push({ ch: l, sub: 1 });
    } else {
      options = [{ ch: lower, sub: 0 }];
    }
    const next = [];
    for (const v of variants) {
      for (const o of options) {
        next.push({ str: v.str + o.ch, subs: v.subs + o.sub });
        if (next.length >= cap) break;
      }
      if (next.length >= cap) break;
    }
    variants = next;
  }
  const seen = new Map();
  for (const v of variants) {
    const prev = seen.get(v.str);
    if (!prev || v.subs < prev.subs) seen.set(v.str, v);
  }
  return [...seen.values()];
}

function dictionaryMatches(text) {
  const matches = [];
  const n = text.length;
  const maxWordLen = 20;

  for (let i = 0; i < n; i++) {
    const limit = Math.min(n, i + maxWordLen);
    for (let j = i + 2; j <= limit; j++) {
      const sub = text.slice(i, j);
      const lower = sub.toLowerCase();
      const cv = caseVariations(sub);
      let best = null;

      const r0 = DICT.get(lower);
      if (r0) {
        best = { i: i, j: j - 1, type: 'dictionary',
                 cost: Math.log2(r0 * cv), token: sub };
      }

      if (hasLeetChars(sub)) {
        for (const v of normalizeVariants(sub, 32)) {
          if (v.str === lower) continue;
          const r = DICT.get(v.str);
          if (r) {
            const cost = Math.log2(r * cv * Math.pow(2, v.subs));
            if (!best || cost < best.cost) {
              best = { i: i, j: j - 1, type: 'dictionary', cost: cost, token: sub };
            }
          }
        }
      }

      if (sub.length >= 4) {
        const rev = sub.split('').reverse().join('');
        const revLower = rev.toLowerCase();
        const rRev = DICT.get(revLower);
        if (rRev) {
          const cost = Math.log2(rRev * cv * 2);
          if (!best || cost < best.cost) {
            best = { i: i, j: j - 1, type: 'dictionary', cost: cost, token: sub };
          }
        }
        if (hasLeetChars(rev)) {
          for (const v of normalizeVariants(rev, 16)) {
            if (v.str === revLower) continue;
            const r = DICT.get(v.str);
            if (r) {
              const cost = Math.log2(r * cv * Math.pow(2, v.subs) * 2);
              if (!best || cost < best.cost) {
                best = { i: i, j: j - 1, type: 'dictionary', cost: cost, token: sub };
              }
            }
          }
        }
      }

      if (best) matches.push(best);
    }
  }
  return matches;
}

function sequenceGuesses(token, ascending) {
  const first = token[0];
  let base;
  if ('aAzZ019'.includes(first)) base = 4;
  else if (/[0-9]/.test(first)) base = 10;
  else base = 26;
  if (!ascending) base *= 2;
  return base * token.length;
}

function sequenceMatches(text) {
  const matches = [];
  const n = text.length;
  for (let i = 0; i < n; i++) {
    const ch = text[i].toLowerCase();
    for (const seq of Object.values(SEQUENCES)) {
      const idx = seq.indexOf(ch);
      if (idx === -1) continue;
      for (const dir of [1, -1]) {
        let k = 1;
        while (i + k < n) {
          const nextIdx = idx + dir * k;
          if (nextIdx < 0 || nextIdx >= seq.length) break;
          if (text[i + k].toLowerCase() !== seq[nextIdx]) break;
          k++;
        }
        if (k >= 3) {
          const token = text.slice(i, i + k);
          matches.push({
            i: i, j: i + k - 1, type: 'sequence',
            cost: Math.log2(sequenceGuesses(token, dir === 1)),
            token: token
          });
        }
      }
    }
  }
  return matches;
}

function sequenceGuessesForWhole(unit) {
  const lower = unit.toLowerCase();
  if (lower.length < 3) return null;
  for (const seq of Object.values(SEQUENCES)) {
    const startIdx = seq.indexOf(lower[0]);
    if (startIdx === -1) continue;
    let ok = true;
    for (let k = 1; k < lower.length; k++) {
      if (seq[startIdx + k] !== lower[k]) { ok = false; break; }
    }
    if (ok) return sequenceGuesses(unit, true);
    ok = true;
    for (let k = 1; k < lower.length; k++) {
      if (seq[startIdx - k] !== lower[k]) { ok = false; break; }
    }
    if (ok) return sequenceGuesses(unit, false);
  }
  return null;
}

function unitGuesses(unit) {
  const rank = DICT.get(unit.toLowerCase());
  if (rank) return rank * caseVariations(unit);
  const seqG = sequenceGuessesForWhole(unit);
  if (seqG) return seqG;
  return Math.pow(poolOfSegment(unit), unit.length);
}

function repeatMatches(text) {
  const matches = [];
  const n = text.length;
  for (let i = 0; i < n; i++) {
    for (let len = 1; i + len * 2 <= n; len++) {
      const unit = text.substr(i, len);
      let count = 1;
      while (i + (count + 1) * len <= n &&
             text.substr(i + count * len, len) === unit) count++;
      if (count >= 2) {
        const total = unitGuesses(unit) * count;
        matches.push({
          i: i, j: i + count * len - 1, type: 'repeat',
          cost: Math.log2(total),
          token: text.slice(i, i + count * len)
        });
      }
    }
  }
  return matches;
}

function isValidDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1900 || year > 2099) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  return true;
}

function dateMatches(text) {
  const matches = [];
  const n = text.length;

  for (let i = 0; i + 4 <= n; i++) {
    const s = text.slice(i, i + 4);
    if (/^(19|20)\d{2}$/.test(s)) {
      matches.push({ i: i, j: i + 3, type: 'date',
                     cost: Math.log2(200), token: s });
    }
  }

  for (let i = 0; i + 6 <= n; i++) {
    const s = text.slice(i, i + 6);
    if (!/^\d{6}$/.test(s)) continue;
    const a = +s.slice(0, 2), b = +s.slice(2, 4), c = +s.slice(4, 6);
    const cands = [
      [1900 + c, b, a], [1900 + c, a, b],
      [2000 + c, b, a], [2000 + c, a, b],
      [1900 + a, b, c], [2000 + a, b, c]
    ];
    if (cands.some(v => isValidDate(v[0], v[1], v[2]))) {
      matches.push({ i: i, j: i + 5, type: 'date',
                     cost: Math.log2(36500), token: s });
    }
  }

  for (let i = 0; i + 8 <= n; i++) {
    const s = text.slice(i, i + 8);
    if (!/^\d{8}$/.test(s)) continue;
    const y1 = +s.slice(0, 4), m1 = +s.slice(4, 6), d1 = +s.slice(6, 8);
    const d2 = +s.slice(0, 2), m2 = +s.slice(2, 4), y2 = +s.slice(4, 8);
    if (isValidDate(y1, m1, d1) ||
        isValidDate(y2, m2, d2) ||
        isValidDate(y2, d2, m2)) {
      matches.push({ i: i, j: i + 7, type: 'date',
                     cost: Math.log2(36500), token: s });
    }
  }

  const re = /\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    matches.push({ i: m.index, j: m.index + m[0].length - 1, type: 'date',
                   cost: Math.log2(36500), token: m[0] });
  }

  return matches;
}

function scorePassword(text) {
  if (!text) return { entropy: 0, segments: [] };
  if (text.length > 200) text = text.slice(0, 200);
  const n = text.length;

  const allMatches = []
    .concat(dictionaryMatches(text))
    .concat(sequenceMatches(text))
    .concat(repeatMatches(text))
    .concat(dateMatches(text));

  const byStart = Array.from({ length: n }, () => []);
  for (const m of allMatches) {
    if (m.i >= 0 && m.i < n) byStart[m.i].push(m);
  }

  const dp   = new Array(n + 1).fill(Infinity);
  const back = new Array(n + 1).fill(null);
  dp[0] = 0;

  for (let i = 0; i < n; i++) {
    if (!isFinite(dp[i])) continue;

    let hasLower = false, hasUpper = false, hasDigit = false, hasSym = false;
    for (let len = 1; i + len <= n; len++) {
      const ch = text[i + len - 1];
      if      (ch >= 'a' && ch <= 'z') hasLower = true;
      else if (ch >= 'A' && ch <= 'Z') hasUpper = true;
      else if (ch >= '0' && ch <= '9') hasDigit = true;
      else                             hasSym   = true;

      const pool = (hasLower ? 26 : 0) + (hasUpper ? 26 : 0) +
                   (hasDigit ? 10 : 0) + (hasSym   ? 32 : 0);
      const cost = len * Math.log2(pool);
      if (dp[i] + cost < dp[i + len]) {
        dp[i + len] = dp[i] + cost;
        back[i + len] = { from: i, type: 'bruteforce', cost: cost };
      }
    }

    for (const m of byStart[i]) {
      if (dp[i] + m.cost < dp[m.j + 1]) {
        dp[m.j + 1] = dp[i] + m.cost;
        back[m.j + 1] = { from: i, type: m.type, cost: m.cost, token: m.token };
      }
    }
  }

  const segments = [];
  let pos = n;
  while (pos > 0) {
    const b = back[pos];
    if (!b) break;
    const token = b.type === 'bruteforce' ? text.slice(b.from, pos) : b.token;
    segments.unshift({ type: b.type, token: token, cost: b.cost,
                       from: b.from, to: pos - 1 });
    pos = b.from;
  }

  return { entropy: dp[n], segments: segments };
}

function analyze(text) {
  const groups = [];
  let pool = 0;

  if (/[a-z]/.test(text)) { groups.push('a-z'); pool += 26; }
  if (/[A-Z]/.test(text)) { groups.push('A-Z'); pool += 26; }
  if (/[0-9]/.test(text)) { groups.push('0-9'); pool += 10; }
  if (/[^a-zA-Z0-9]/.test(text)) { groups.push('sym'); pool += 32; }

  const rawEntropy = text.length && pool ? text.length * Math.log2(pool) : 0;
  const scored     = text.length ? scorePassword(text) : { entropy: 0, segments: [] };
  const entropy    = Math.min(scored.entropy, 1020);

  return { pool: pool, groups: groups, entropy: entropy,
           rawEntropy: rawEntropy, segments: scored.segments };
}

function crackTime(entropyBits, rate) {
  if (entropyBits <= 0) return 0;
  if (entropyBits > 1020) return Infinity;
  return Math.pow(2, entropyBits) / rate / 2;
}

function formatTime(seconds) {
  if (seconds === 0) return '—';
  if (!isFinite(seconds)) return 'longer than the universe';
  if (seconds < 1) return 'under a second';
  if (seconds < 60) return seconds.toFixed(1) + ' sec';
  if (seconds < 3600) return (seconds / 60).toFixed(1) + ' min';
  if (seconds < 86400) return (seconds / 3600).toFixed(1) + ' hrs';
  if (seconds < 31536000) return (seconds / 86400).toFixed(1) + ' days';

  const years = seconds / 31536000;
  if (years < 1000) return Math.round(years) + ' yrs';
  if (years < 1e6)  return Math.round(years / 1000) + 'k yrs';
  if (years < 1e9)  return (years / 1e6).toFixed(1) + 'M yrs';
  if (years < 1e12) return (years / 1e9).toFixed(1) + 'B yrs';
  return years.toExponential(2) + ' yrs';
}

const input     = document.getElementById('pw');
const toggleBtn = document.getElementById('toggle');
const statusEl  = document.getElementById('status');
const hashSel   = document.getElementById('hash');
const lenVal    = document.getElementById('lenVal');
const poolVal   = document.getElementById('poolVal');
const groupsVal = document.getElementById('groupsVal');
const entVal    = document.getElementById('entVal');
const timeVal   = document.getElementById('timeVal');
const cmpBody   = document.getElementById('cmpBody');
const genType   = document.getElementById('genType');
const genLen    = document.getElementById('genLen');
const genBtn    = document.getElementById('genBtn');
const genOut    = document.getElementById('genOut');

function setStatus(text, ready) {
  statusEl.textContent = text;
  statusEl.classList.toggle('ready', !!ready);
}

function update() {
  const text = input.value;
  const info = analyze(text);
  const rate = HASHES[hashSel.value].rate;

  lenVal.textContent    = text.length + ' chars';
  poolVal.textContent   = info.pool + ' chars';
  groupsVal.textContent = info.groups.length ? info.groups.join(' · ') : '—';
  entVal.textContent    = info.entropy ? info.entropy.toFixed(1) + ' bits' : '0 bits';
  entVal.title          = (text.length && Math.abs(info.entropy - info.rawEntropy) > 0.05)
    ? 'pattern-adjusted: ' + info.entropy.toFixed(1) + ' bits · naive charset: ' + info.rawEntropy.toFixed(1) + ' bits'
    : '';
  timeVal.textContent   = text.length ? formatTime(crackTime(info.entropy, rate)) : '—';

  setStatus(text.length ? 'ready' : 'idle', text.length > 0);
}

function updateCompare() {
  const rate = HASHES[hashSel.value].rate;
  const wordBits = Math.log2(WORDS.length);
  const weakPw = scorePassword('password123').entropy;

  const rows = [
    ['"password123" (scored)',   weakPw],
    ['8-char random (94 pool)',  8  * Math.log2(94)],
    ['12-char random (94 pool)', 12 * Math.log2(94)],
    ['6-word random passphrase', 6  * wordBits],
    ['10-word random passphrase', 10 * wordBits]
  ];

  cmpBody.innerHTML = rows.map(function (r) {
    return '<tr><td>' + r[0] + '</td>' +
      '<td class="num">' + r[1].toFixed(1) + ' bits</td>' +
      '<td class="num">' + formatTime(crackTime(r[1], rate)) + '</td></tr>';
  }).join('');
}

function randInt(max) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(4294967296 / max) * max;
  let value;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

function randomChar(chars) {
  return chars[randInt(chars.length)];
}

function makePassword(length) {
  if (length < 4) {
    const out = [];
    while (out.length < length) out.push(randomChar(ALL));
    return out.join('');
  }
  const sets = [LOWER, UPPER, DIGITS, SYMBOLS];
  const hasAll = function (s) {
    return sets.every(function (set) {
      for (const c of s) if (set.indexOf(c) !== -1) return true;
      return false;
    });
  };
  for (let attempt = 0; attempt < 10000; attempt++) {
    let s = '';
    for (let i = 0; i < length; i++) s += randomChar(ALL);
    if (hasAll(s)) return s;
  }
  const out = sets.map(randomChar);
  while (out.length < length) out.push(randomChar(ALL));
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out.join('');
}

function makePassphrase(count) {
  const parts = [];
  for (let i = 0; i < count; i++) parts.push(WORDS[randInt(WORDS.length)]);
  return parts.join('-');
}

function fillLenOptions() {
  const isPassword = genType.value === 'password';
  const options = isPassword ? [12, 16, 20, 24, 32] : [4, 6, 8, 10];

  genLen.innerHTML = options.map(function (n) {
    return '<option value="' + n + '">' + n + ' ' + (isPassword ? 'chars' : 'words') + '</option>';
  }).join('');

  genLen.value = isPassword ? '16' : '6';
}

function toggleVisibility() {
  const hidden = input.type === 'password';
  input.type = hidden ? 'text' : 'password';
  toggleBtn.textContent = hidden ? 'Hide' : 'Show';
}

function generate() {
  const n = parseInt(genLen.value, 10);
  const result = genType.value === 'password' ? makePassword(n) : makePassphrase(n);

  genOut.textContent = result;
  input.value = result;
  input.type = 'text';
  toggleBtn.textContent = 'Hide';
  update();
}

input.addEventListener('input', update);
toggleBtn.addEventListener('click', toggleVisibility);
hashSel.addEventListener('change', function () { update(); updateCompare(); });
genType.addEventListener('change', fillLenOptions);
genBtn.addEventListener('click', generate);

fillLenOptions();
update();
updateCompare();