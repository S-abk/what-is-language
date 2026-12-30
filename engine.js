/* What is language? The language engine: pure functions, no DOM.
   A meaning is an index 0..8 = creature * 3 + motion. A language is an array of nine words. */
(function (root) {
  const CREATURES = ['bird', 'fish', 'snail'];
  const MOTIONS = ['hops', 'circles', 'falls'];
  const N = 9;
  const creatureOf = (m) => Math.floor(m / 3);
  const motionOf = (m) => m % 3;

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function shuffle(r, a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const clean = (w) => String(w || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 12);

  const CONS = 'ptkmnslwrvhg'.split(''), VOW = 'aeiou'.split('');
  const syllable = (r) => pick(r, CONS) + pick(r, VOW);
  function randomWord(r) { let w = ''; const n = r() < 0.6 ? 2 : 3; for (let i = 0; i < n; i++) w += syllable(r); return w; }
  function randomLanguage(r) {
    const out = [];
    while (out.length < N) { const w = randomWord(r); if (!out.includes(w)) out.push(w); }
    return out;
  }

  // Split a word near its middle, at the start of a syllable when there is one.
  function split(w) {
    const s = w.match(/[^aeiou]*[aeiou]+(?:[^aeiou]+$)?/g) || [w];
    if (s.length < 2) { const k = Math.ceil(w.length / 2); return [w.slice(0, k), w.slice(k)]; }
    const k = Math.ceil(s.length / 2);
    return [s.slice(0, k).join(''), s.slice(k).join('')];
  }

  /* Does the start of a word go with the creature, or with the motion?
     Counts pairs of known words that share a feature and share an edge. */
  function orientation(known, r) {
    let creatureFirst = 0, motionFirst = 0;
    const ms = Object.keys(known).map(Number);
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
      const a = split(known[ms[i]]), b = split(known[ms[j]]);
      const sc = creatureOf(ms[i]) === creatureOf(ms[j]), sm = motionOf(ms[i]) === motionOf(ms[j]);
      if (sc) { creatureFirst += a[0] === b[0]; motionFirst += a[1] === b[1]; }
      if (sm) { creatureFirst += a[1] === b[1]; motionFirst += a[0] === b[0]; }
    }
    if (creatureFirst === motionFirst) return r() < 0.5;
    return creatureFirst > motionFirst;
  }

  function mostCommon(r, list) {
    const c = {}; list.forEach((x) => (c[x] = (c[x] || 0) + 1));
    const best = Math.max(...Object.values(c));
    return pick(r, Object.keys(c).filter((k) => c[k] === best));
  }

  /* One learner. Hears `heard` of the nine words, then has to name all nine.
     - a word it heard is remembered, or sometimes lost (memory);
     - a word it lacks is built from edges of similar words it does know (analogy);
     - sometimes a whole familiar word is reused instead (economy);
     - if talk is on, a word already used for something else is rejected. */
  function learn(teacher, opts, r) {
    const { heard, talk } = opts;
    const seen = shuffle(r, [...Array(N).keys()]).slice(0, heard);
    const known = {};
    const forget = 0.12 * (N - heard) / 4; // hearing everything means nothing is lost
    seen.forEach((m) => { if (r() >= forget) known[m] = teacher[m]; });
    if (!Object.keys(known).length) known[seen[0]] = teacher[seen[0]];
    const cFirst = orientation(known, r);
    const out = Array(N).fill(null);
    Object.keys(known).forEach((m) => (out[m] = known[m]));

    function edge(m, pos) { // the start (0) or end (1) this learner expects for meaning m
      const byCreature = (pos === 0) === cFirst;
      const f = byCreature ? creatureOf : motionOf;
      const same = Object.keys(known).map(Number).filter((k) => f(k) === f(m)).map((k) => split(known[k])[pos]);
      if (same.length) return mostCommon(r, same);
      return talk ? syllable(r) : pick(r, Object.values(known).map((w) => split(w)[pos]));
    }
    shuffle(r, [...Array(N).keys()]).forEach((m) => {
      if (out[m] !== null) return;
      let w;
      for (let tries = 0; tries < 12; tries++) {
        if (!talk && r() < 0.3) {
          const near = Object.keys(known).map(Number).filter((k) => creatureOf(k) === creatureOf(m) || motionOf(k) === motionOf(m));
          w = mostCommon(r, (near.length ? near : Object.keys(known)).map((k) => known[k]));
        } else w = edge(m, 0) + edge(m, 1);
        if (!talk || !out.includes(w)) break;
        w = tries > 5 ? randomWord(r) : w;
        if (!out.includes(w)) break;
      }
      out[m] = w.slice(0, 12);
    });
    if (talk) { // a listener could not tell two things apart: one of them gets renamed
      const used = {};
      shuffle(r, [...Array(N).keys()]).forEach((m) => {
        if (used[out[m]]) { let w = edge(m, 0) + edge(m, 1); let g = 0; while ((out.includes(w)) && g++ < 20) w = g < 4 ? edge(m, 0) + syllable(r) : randomWord(r); out[m] = w.slice(0, 12); }
        used[out[m]] = true;
      });
    }
    return { words: out, seen };
  }

  function levenshtein(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    return d[a.length][b.length];
  }
  // Correlation between how alike two meanings are and how alike their words are. null if undefined.
  function structure(words) {
    const x = [], y = [];
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      x.push((creatureOf(i) !== creatureOf(j)) + (motionOf(i) !== motionOf(j)));
      y.push(levenshtein(words[i], words[j]) / Math.max(1, words[i].length, words[j].length));
    }
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length, mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) ** 2; syy += (y[i] - my) ** 2; });
    return syy < 1e-9 ? null : sxy / Math.sqrt(sxx * syy);
  }
  const distinct = (words) => new Set(words).size;

  // Which edges of each word recur along the same creature or the same motion?
  function parts(words) {
    const sp = words.map(split);
    return words.map((w, m) => [0, 1].map((pos) => {
      const t = sp[m][pos];
      let c = 0, v = 0;
      for (let k = 0; k < N; k++) if (k !== m && t && sp[k][pos] === t) { c += creatureOf(k) === creatureOf(m); v += motionOf(k) === motionOf(m); }
      return { text: t, role: c > v ? 'creature' : v > c ? 'motion' : 'none' };
    }));
  }

  // Rational Speech Act listener (Frank & Goodman 2012), equal priors, no word costs.
  function rsa(objects, words) { // objects: arrays of the words true of them
    const lit = words.map((w) => { const t = objects.map((o) => +o.includes(w)); const s = t.reduce((a, b) => a + b, 0); return t.map((v) => (s ? v / s : 0)); });
    const speak = objects.map((_, o) => { const c = words.map((_, w) => lit[w][o]); const s = c.reduce((a, b) => a + b, 0); return c.map((v) => (s ? v / s : 0)); });
    const prag = words.map((_, w) => { const c = objects.map((_, o) => speak[o][w]); const s = c.reduce((a, b) => a + b, 0); return c.map((v) => (s ? v / s : 0)); });
    return { lit, speak, prag };
  }

  // Four pictures: the target, one sharing the creature, one sharing the motion, one sharing neither.
  function options(target, avoid, r) {
    const all = shuffle(r, [...Array(N).keys()].filter((m) => m !== target));
    const best = (f) => { const c = all.filter(f); return c.find((m) => !avoid.includes(m)) ?? c[0]; };
    return shuffle(r, [target,
      best((m) => creatureOf(m) === creatureOf(target)),
      best((m) => motionOf(m) === motionOf(target)),
      best((m) => creatureOf(m) !== creatureOf(target) && motionOf(m) !== motionOf(target))]);
  }

  // A message carries the word, the examples, and nothing else about the language.
  function encode(msg) { return ['1', msg.target, msg.word, ...msg.examples.map(([m, w]) => m + w)].join('.'); }
  function decode(code) {
    const p = String(code || '').trim().replace(/^.*#m=/, '').split('.');
    if (p[0] !== '1' || !/^[0-8]$/.test(p[1]) || !/^[a-z]{1,12}$/.test(p[2] || '')) return null;
    const ex = [];
    for (const s of p.slice(3)) { if (!/^[0-8][a-z]{1,12}$/.test(s) || ex.some((e) => e[0] === +s[0])) return null; ex.push([+s[0], s.slice(1)]); }
    return { target: +p[1], word: p[2], examples: ex };
  }

  /* A chain link carries every version of the language so far: the random start, then one per person.
     In later versions an empty slot means "same word as the version before". If the code gets long,
     the oldest versions after the start are dropped and counted in `skipped`. Two check characters
     at the end catch a link that was cut short. */
  const CHAIN_LIMIT = 1500;
  const check = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1296; return h.toString(36).padStart(2, '0'); };
  function encodeChain(line, skipped) {
    line = line.slice(); skipped = skipped || 0;
    const enc = () => { const body = ['1', skipped, ...line.map((g, i) => g.map((w, m) => (i && w === line[i - 1][m] ? '' : w)).join('-'))].join('.'); return body + '.' + check(body); };
    let s = enc();
    while (s.length > CHAIN_LIMIT && line.length > 3) { line.splice(1, 1); skipped++; s = enc(); }
    return s;
  }
  function decodeChain(code) {
    const p = String(code || '').trim().replace(/^.*#/, '').replace(/^c=/, '').split('.');
    if (p[0] !== '1' || !/^\d{1,4}$/.test(p[1] || '') || p.length < 4 || p.length > 203 || p.pop() !== check(p.join('.'))) return null;
    const line = [];
    for (const g of p.slice(2)) {
      const w = g.split('-'), prev = line[line.length - 1], full = [];
      if (w.length !== N) return null;
      for (let m = 0; m < N; m++) {
        if (w[m] === '' && prev) full.push(prev[m]);
        else if (/^[a-z]{1,12}$/.test(w[m])) full.push(w[m]);
        else return null;
      }
      line.push(full);
    }
    return { line, skipped: +p[1] };
  }

  const API = { CREATURES, MOTIONS, N, creatureOf, motionOf, rng, pick, shuffle, clean, randomLanguage, split, learn, structure, distinct, parts, rsa, options, encode, decode, encodeChain, decodeChain };
  if (typeof module !== 'undefined') module.exports = API; else root.Lang = API;
})(typeof window === 'undefined' ? globalThis : window);
