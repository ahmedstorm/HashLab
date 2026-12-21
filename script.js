  // Character sets used in the analysis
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

  // Assumed guessing rates (guesses/sec) for an RTX 5080
  const HASHES = {
    md5:    { rate: 150e9 },
    sha256: { rate: 40e9 },
    bcrypt: { rate: 5e3 },
    argon2: { rate: 800 }
  };

  const input = document.getElementById('pw');
  const toggleBtn = document.getElementById('toggle');
  const statusEl = document.getElementById('status');
  const hashSel = document.getElementById('hash');
  const lenVal = document.getElementById('lenVal');
  const poolVal = document.getElementById('poolVal');
  const groupsVal = document.getElementById('groupsVal');
  const entVal = document.getElementById('entVal');
  const timeVal = document.getElementById('timeVal');
  const cmpBody = document.getElementById('cmpBody');
  const genType = document.getElementById('genType');
  const genLen = document.getElementById('genLen');
  const genBtn = document.getElementById('genBtn');
  const genOut = document.getElementById('genOut');

  function analyze(text) {
    const groups = [];
    let pool = 0;

    if (/[a-z]/.test(text)) { groups.push('a-z'); pool += 26; }
    if (/[A-Z]/.test(text)) { groups.push('A-Z'); pool += 26; }
    if (/[0-9]/.test(text)) { groups.push('0-9'); pool += 10; }
    if (/[^a-zA-Z0-9]/.test(text)) { groups.push('sym'); pool += 32; }

    const entropy = text.length && pool ? text.length * Math.log2(pool) : 0;
    return { pool, groups, entropy };
  }

  function crackTime(entropy, rate) {
    if (entropy <= 0) return 0;
    const guesses = Math.pow(2, entropy);
    return guesses / rate / 2;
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
    if (years < 1e6) return Math.round(years / 1000) + 'k yrs';
    if (years < 1e9) return (years / 1e6).toFixed(1) + 'M yrs';
    if (years < 1e12) return (years / 1e9).toFixed(1) + 'B yrs';
    return years.toExponential(2) + ' yrs';
  }

  function setStatus(text, ready) {
    statusEl.textContent = text;
    statusEl.classList.toggle('ready', !!ready);
  }

  // Refresh the whole UI from the current input
  function update() {
    const text = input.value;
    const info = analyze(text);
    const rate = HASHES[hashSel.value].rate;

    lenVal.textContent = text.length + ' chars';
    poolVal.textContent = info.pool + ' chars';
    groupsVal.textContent = info.groups.length ? info.groups.join(' · ') : '—';
    entVal.textContent = info.entropy ? info.entropy.toFixed(1) + ' bits' : '0 bits';
    timeVal.textContent = text.length ? formatTime(crackTime(info.entropy, rate)) : '—';

    setStatus(text.length ? 'ready' : 'idle', text.length > 0);
  }

  function updateCompare() {
    const rate = HASHES[hashSel.value].rate;
    const rows = [
      ['8-char password', 8 * Math.log2(62)],
      ['6-word passphrase', 6 * Math.log2(WORDS.length)],
      ['12-char password', 12 * Math.log2(94)],
      ['10-word passphrase', 10 * Math.log2(WORDS.length)]
    ];

    cmpBody.innerHTML = rows.map(function (row) {
      return '<tr><td>' + row[0] + '</td>' +
        '<td class="num">' + row[1].toFixed(1) + ' bits</td>' +
        '<td class="num">' + formatTime(crackTime(row[1], rate)) + '</td></tr>';
    }).join('');
  }

  // Unbiased random integer in [0, max)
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
    const sets = [LOWER, UPPER, DIGITS, SYMBOLS];
    const out = sets.map(randomChar);
    // Guarantee one char from each set, then shuffle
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