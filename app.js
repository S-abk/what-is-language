(function () {
  const L = window.Lang, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const main = $('#stage'), live = $('#live');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const all = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const newSeed = () => Math.floor(Math.random() * 2 ** 31);
  const name = (m) => 'the ' + L.CREATURES[L.creatureOf(m)] + ' ' + L.MOTIONS[L.motionOf(m)];
  const count = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n];

  /* ---------- drawings: creature in red, movement in blue ---------- */
  const BODY = {
    bird: '<path d="M-36 24 L-28 2 C-22 -16 -4 -20 10 -13 C13 -27 31 -27 33 -12 L44 -7 L32 -3 C29 15 8 25 -10 18 Z"/><path d="M-16 1 C-6 13 8 10 12 -3" fill="none" stroke="#fbfcfa" stroke-width="3"/><circle cx="23" cy="-13" r="2.6" fill="#fbfcfa"/>',
    fish: '<path d="M36 0 C24 -23 -6 -22 -18 -4 L-38 -20 L-31 0 L-38 20 L-18 4 C-6 22 24 23 36 0 Z"/><path d="M8 -13 C2 -5 2 5 8 13" fill="none" stroke="#fbfcfa" stroke-width="3"/><circle cx="21" cy="-4" r="2.6" fill="#fbfcfa"/>',
    snail: '<path d="M-38 24 C-24 12 8 15 20 13 C25 4 23 -4 27 -11 L36 -11 C41 0 43 12 37 24 Z"/><path d="M29 -9 L24 -24 M34 -9 L39 -24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="-6" cy="-3" r="21"/><path d="M-6 -3 c5 -5 10 3 4 8 c-9 7 -19 -3 -15 -13 c5 -12 24 -10 25 4" fill="none" stroke="#fbfcfa" stroke-width="3" stroke-linecap="round"/>',
  };
  const TRAIL = {
    hops: ['M14 116 Q34 34 54 116 Q74 34 94 116 Q108 60 122 78', 'translate(150 92)'],
    circles: ['M76 116 C30 112 22 40 74 24 C130 8 178 44 164 88', 'translate(118 110)', 'M164 88 l-10 -9 M164 88 l7 -12'],
    falls: ['M100 8 C82 22 118 34 100 48 C90 56 100 62 100 68', 'translate(100 102) rotate(24)', 'M70 14 V48 M130 14 V48'],
  };
  function draw(m, solo) {
    const c = L.CREATURES[L.creatureOf(m)], t = TRAIL[L.MOTIONS[L.motionOf(m)]];
    return `<svg viewBox="0 0 200 140" aria-hidden="true"><g fill="none" stroke="#1c49b0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${solo === 'creature' ? '' : `<path d="${t[0]}"/>${t[2] ? `<path d="${t[2]}"/>` : ''}`}</g>${solo === 'motion' ? '' : `<g fill="currentColor" style="color:#b92c17" transform="${solo ? 'translate(100 72) scale(1.5)' : t[1]}">${BODY[c]}</g>`}</svg>`;
  }
  function friend(o) {
    return `<svg viewBox="-60 -62 124 100" aria-hidden="true"><g fill="currentColor" style="color:#b92c17">${BODY.bird}</g>${o.includes('hat') ? '<path d="M8 -25 L38 -23 L38 -28 L32 -29 L31 -47 L14 -48 L14 -30 L8 -30 Z" fill="#14211d"/>' : ''}${o.includes('scarf') ? '<path d="M6 -10 C14 0 26 2 34 -3 L33 5 C26 10 20 9 16 7 L17 27 L8 25 L8 3 C5 0 4 -4 6 -10 Z" fill="#1c49b0"/>' : ''}</svg>`;
  }
  const marked = (p) => p.map((x) => (x.role === 'none' ? esc(x.text) : `<span class="${x.role}">${esc(x.text)}</span>`)).join('');

  /* ---------- state ---------- */
  const FIRST = ['mosha', 'morin', 'movo', 'kesha', 'kerin', 'kevo', 'tulusha', 'tulurin', 'tuluvo'];
  const DEFAULT = { target: 4, word: 'kerin', examples: [5, 1, 2, 6].map((m) => [m, FIRST[m]]) };
  const S = {
    stage: 0, msg: DEFAULT, shared: false, read: null,
    pass: null,
    mean: { round: 0, picks: [null, null] },
    leave: { source: 'first', target: 7, examples: [1, 4, 6, 8] },
  };
  const newPass = (more) => ({ phase: 'learn', seed: newSeed(), heard: 5, talk: true, gen: 0, line: null, skipped: 0, joined: false, broken: false, sim: false, chain: null, prev: null, seen: null, mine: null, typed: {}, ...more });
  S.pass = newPass();
  let timer = null;
  const freshRead = () => { S.read = { phase: 'cold', first: null, wrong: [], solved: false, opts: L.options(S.msg.target, S.msg.examples.map((e) => e[0]), L.rng(newSeed())), said: null }; };

  const STAGES = [['Read', read], ['Pass it on', pass], ['Mean', mean], ['Write', leave], ['So?', answer]];
  function go(i) { S.stage = i; render(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  function render() {
    clearInterval(timer); timer = null;
    $('#nav').innerHTML = STAGES.map(([t], i) => `<li><button type="button" data-go="${i}"${i === S.stage ? ' aria-current="step"' : ''}>${t}</button></li>`).join('');
    STAGES[S.stage][1]();
  }
  const say = (t) => { live.textContent = ''; setTimeout(() => (live.textContent = t), 30); };
  const refocus = (sel) => { const el = $(sel, main); if (el) el.focus({ preventScroll: true }); };

  /* ---------- 1. Read ---------- */
  function read() {
    const r = S.read, m = S.msg, cold = r.phase === 'cold';
    const own = !S.shared;
    let left;
    if (cold) {
      left = `<h2>${own ? 'Someone wrote this.<br>Which picture did they mean?' : 'A stranger left you this.<br>Which picture did they mean?'}</h2>
        <p class="word">${esc(m.word)}</p>
        <div class="row"><button class="btn alt" type="button" id="cant">I can’t tell</button></div>`;
    } else if (!r.solved) {
      const intro = r.first === null ? 'Of course you can’t. Nobody has told you anything yet.' : r.first === m.target ? 'You picked one. But could you say why?' : 'You had nothing to go on.';
      left = `<h2 tabindex="-1" id="h">${r.wrong.length ? 'Not that one. Look again.' : m.examples.length ? 'Listen in, then try again.' : 'They left you nothing else.'}</h2>
        <p>${r.wrong.length ? 'Find the examples that share something with your picture. What do their words share?' : intro + (m.examples.length ? ` Here ${m.examples.length === 1 ? 'is one thing' : 'are ' + count(m.examples.length) + ' things'} you overheard:` : ' A word alone is all you get, so guess.')}</p>
        <div class="heard">${m.examples.map(([k, w]) => `<div class="card" role="img" aria-label="${esc(w)}: ${name(k)}">${draw(k)}<b>${esc(w)}</b></div>`).join('')}</div>
        <p class="word">${esc(m.word)}</p>`;
    } else left = solved();
    main.innerHTML = `<div class="two"><div class="stack">${left}</div><div class="pics">${r.opts.map((o) => `<button type="button" class="card ${r.solved && o === m.target ? 'right' : r.wrong.includes(o) ? 'wrong' : ''}" data-pick="${o}" aria-label="${name(o)}"${r.solved ? ' disabled' : ''}>${draw(o)}</button>`).join('')}</div></div>`;
    $('#cant') && ($('#cant').onclick = () => { r.phase = 'heard'; render(); refocus('#h'); });
    $$('[data-pick]').forEach((b) => (b.onclick = () => {
      const o = +b.dataset.pick;
      if (r.phase === 'cold') { r.first = o; r.phase = 'heard'; render(); refocus('#h'); return; }
      if (o === m.target) { r.solved = true; render(); refocus('#h'); say('Yes: ' + name(o)); } else { if (!r.wrong.includes(o)) r.wrong.push(o); render(); refocus('#h'); say('Not that one'); }
    }));
    const f = $('#say');
    if (f) f.onsubmit = (e) => { e.preventDefault(); r.said = L.clean($('input', f).value); render(); refocus('#said'); };
    $('#reset') && ($('#reset').onclick = () => { S.msg = DEFAULT; S.shared = false; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } freshRead(); go(0); });
  }
  function solved() {
    const m = S.msg, r = S.read, shown = m.examples.some((e) => e[0] === m.target);
    if (S.shared) {
      return `<h2 tabindex="-1" id="h">Yes. That is what they meant.</h2><p class="word">${esc(m.word)}</p>
        <p>${shown ? 'They showed you this one directly, so you only had to remember it.' : m.examples.length ? 'They never showed you this picture. You worked it out from what they chose to give you' + (r.wrong.length ? ', and from a wrong turn' : '') + '.' : 'They gave you no examples, so that was luck or persistence.'}</p>
        <div class="row"><button class="btn" type="button" id="reset">Start from the beginning</button><button class="btn alt" type="button" data-go="3">Write one back</button></div>`;
    }
    const said = r.said;
    return `<h2 tabindex="-1" id="h">You read a word nobody taught you.</h2>
      <p class="word"><span class="creature">ke</span><span class="motion">rin</span></p>
      <p>The word is the same as before. You had never been shown a fish circling, but you had met the fish in <b class="creature">ke</b>vo and the circling in mo<b class="motion">rin</b>.</p>
      <form id="say" class="stack"><label for="mine"><strong>Now say something new.</strong> How would you write “the snail falls”?</label>
      <div class="row"><input class="field" style="width:12rem" id="mine" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="12" value="${esc(said || '')}"><button class="btn alt" type="submit">Say it</button></div></form>
      ${said ? `<p tabindex="-1" id="said" role="status">${said === 'tuluvo' ? '<strong>Yes.</strong> That word had not appeared anywhere until you wrote it, and anyone who heard what you heard could understand it.' : said.startsWith('tulu') ? 'They would catch the snail, but not the falling. Look at how the two falling words end.' : said.endsWith('vo') ? 'They would catch the falling, but not the snail. The hopping snail was <b class="creature">tulu</b><b class="motion">sha</b>.' : 'They would probably ask you to repeat that. The hopping snail was <b class="creature">tulu</b><b class="motion">sha</b>, and the falling fish was <b class="creature">ke</b><b class="motion">vo</b>.'}</p>` : ''}
      <div class="row"><button class="btn" type="button" data-go="1">So who designed these words?</button></div>`;
  }

  /* ---------- 2. Pass it on ---------- */
  /* p.line holds the versions before yours: the random start, then one per earlier person.
     Only people's versions go into the link; simulated learners never do. */
  const num = (n) => (n <= 9 ? count(n) : String(n));
  function begin() {
    const p = S.pass, r = L.rng(p.seed);
    if (!p.line) { p.line = [L.randomLanguage(r)]; p.skipped = 0; }
    p.prev = p.line[p.line.length - 1]; p.seen = L.shuffle(r, all).slice(0, 5); p.order = L.shuffle(r, all);
  }
  function build() {
    const p = S.pass, r = L.rng(p.seed + 17); p.chain = [...p.line, p.mine];
    if (p.sim) for (let i = 0; i < 12; i++) p.chain.push(L.learn(p.chain[p.chain.length - 1], { heard: p.heard, talk: p.talk }, r).words);
  }
  function who(i) {
    const p = S.pass, you = p.line.length;
    if (i === 0) return 'Before anyone: random noise';
    if (i < you) return 'Link ' + (i + p.skipped);
    if (i === you) return 'You, link ' + (you + p.skipped);
    return 'Simulated learner ' + (i - you) + ' after you';
  }
  async function copyFrom(b, o) {
    let ok = false;
    try { await navigator.clipboard.writeText(o.value); ok = true; } catch (e) { o.focus(); o.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } }
    b.textContent = ok ? 'Copied' : 'Selected. Copy it from the box'; say(b.textContent);
  }
  function pass() {
    const p = S.pass; if (!p.seen) begin();
    const me = p.line.length + p.skipped;
    if (p.phase === 'learn') {
      main.innerHTML = `<div class="stack"><h2>${p.joined ? `You’re link ${me} in a chain of real people.` : 'Nobody has to design them. Be the next link.'}</h2>
        ${p.broken ? '<p role="status"><strong>That chain link was incomplete</strong>, so this is the start of a new chain.</p>' : ''}
        <p>${p.joined ? `This language began as random noise, and ${num(me - 1)} ${me === 2 ? 'person has' : 'people have'} learned it and passed it on before you.` : 'These words are random noise, and you’re the first link in a chain.'} A whole language has nine words, but you only get to hear five of them, once. Then you pass it on.</p>
        <div class="heard">${p.seen.map((m) => `<div class="card" role="img" aria-label="${esc(p.prev[m])}: ${name(m)}">${draw(m)}<b>${esc(p.prev[m])}</b></div>`).join('')}</div>
        <button class="btn" type="button" id="got">Hide them. I’ll pass it on</button></div>`;
      $('#got').onclick = () => { p.phase = 'recall'; render(); window.scrollTo(0, 0); refocus('#h'); };
    } else if (p.phase === 'recall') {
      main.innerHTML = `<form class="stack" id="recall"><h2 tabindex="-1" id="h">Now name all nine.</h2>
        <p>Someone is about to learn the language from you. Write what you remember. For the ones you never heard, write what you think they’d be called.</p>
        <div class="nine">${p.order.map((m) => `<label>${draw(m)}<span class="sr-only">${name(m)}</span><input data-m="${m}" value="${esc(p.typed[m] || '')}" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('')}</div>
        <div class="row"><button class="btn" type="submit">Pass it on</button><span class="muted small">Anything you leave blank gets a random word.</span></div></form>`;
      $$('[data-m]').forEach((i) => (i.oninput = () => (p.typed[i.dataset.m] = i.value)));
      $('#recall').onsubmit = (e) => {
        e.preventDefault(); const spare = L.randomLanguage(L.rng(p.seed + 5));
        p.mine = all.map((m) => L.clean(p.typed[m]) || spare[m]);
        p.kept = p.seen.filter((m) => p.mine[m] === p.prev[m]).length;
        p.phase = 'chain'; p.sim = false; build(); p.gen = p.line.length; render(); window.scrollTo(0, 0); refocus('#h');
      };
    } else chain();
  }
  function chain() {
    const p = S.pass, you = p.line.length, me = you + p.skipped, end = p.chain.length - 1, framed = window.self !== window.top;
    const code = L.encodeChain([...p.line, p.mine], p.skipped), link = framed ? 'c=' + code : location.href.split('#')[0] + '#c=' + code;
    const seg = (n, v, t, on) => `<label><input type="radio" name="${n}" value="${v}"${on ? ' checked' : ''}>${t}</label>`;
    const sim = p.sim ? `<h3>Simulated learners</h3><p>Twelve of them follow you. Each one learns only from the one before. They aren’t in the link you send.</p>
      <div class="row"><button class="btn alt" type="button" id="play">Watch it travel</button><button class="btn alt" type="button" id="again">Different learners</button></div>
      <fieldset><legend>How much does each learner hear?</legend><div class="seg">${[3, 5, 7, 9].map((n) => seg('heard', n, n === 9 ? 'All 9' : n, p.heard === n)).join('')}</div></fieldset>
      <fieldset><legend>Do they need to be understood?</legend><div class="seg">${seg('talk', 1, 'Yes, no two things share a word', p.talk)}${seg('talk', 0, 'No, just repeat', !p.talk)}</div></fieldset>
      <details class="small"><summary>What the learners do</summary><p class="muted">This is a model, not a recording of people. We built the learners to forget a little, and to coin a missing word from the start and end of similar ones. That habit is ours. Which sounds win, and what they come to mean, is not planned.</p><p class="muted">The pattern score measures whether similar pictures have similar words. Zero means no link.</p></details>`
      : `<p><strong>No one to send it to?</strong> Twelve simulated learners can carry on from you instead.</p>
      <div class="row"><button class="btn alt" type="button" id="sim">Let them carry on</button><button class="link" type="button" data-go="2">Skip to the next part</button></div>`;
    main.innerHTML = `<div class="chainv"><div class="stack ca"><h2 tabindex="-1" id="h">Your mistakes are now the language.</h2>
      <p>You passed on ${p.kept ? count(p.kept) : 'none'} of the five words you heard exactly as they were.${you > 1 ? ` You’re link ${me}. Drag the slider back to see what the ${you === 2 ? 'person' : 'people'} before you did.` : ''}</p></div>
      <div class="stack cb"><div id="view"></div><label for="gen" class="sr-only">Version of the language</label><input type="range" id="gen" min="0" max="${end}" value="${p.gen}"><div id="verdict" role="status"></div></div>
      <div class="stack cc"><h3>Pass it to a real person</h3>
      <p>Send this ${framed ? 'code' : 'link'} to one person. They’ll hear five of your nine words, pass the language on, and then see this history too.</p>
      <div class="row"><button class="btn" type="button" id="copyc">Copy ${framed ? 'code' : 'link'} for the next person</button></div>
      <label class="small muted" for="outc">${framed ? 'They paste it into the box on the Write page.' : 'The history travels in the link. Nothing is stored anywhere.'}</label>
      <input class="field" id="outc" readonly value="${esc(link)}">
      <p class="small muted">In <a href="https://www.pnas.org/doi/10.1073/pnas.0707835105" target="_blank" rel="noopener noreferrer">a 2008 experiment</a>, chains of ten people did this with a 27-word language, and it became easier to learn and more structured. Nobody knows what yours will do.</p>
      ${sim}</div></div>`;
    show();
    $('#gen').oninput = (e) => { stop(); p.gen = +e.target.value; show(); };
    $('#copyc').onclick = () => copyFrom($('#copyc'), $('#outc'));
    const run = () => {
      if (calm) { p.gen = end; show(); return; }
      $('#play').textContent = 'Pause';
      const box = $('#view').getBoundingClientRect(); if (box.bottom > innerHeight || box.top < 0) $('#view').scrollIntoView({ block: 'start' });
      show(); timer = setInterval(() => { p.gen++; show(); if (p.gen >= end) stop(); }, 650);
    };
    if (!p.sim) { $('#sim').onclick = () => { p.sim = true; build(); p.gen = you; render(); refocus('#play'); $('#play').click(); }; return; }
    $('#play').onclick = () => { if (timer) { stop(); return; } if (p.gen >= end || p.gen < you) p.gen = you; run(); };
    const again = () => { stop(); build(); p.gen = you; run(); };
    $('#again').onclick = () => { p.seed = newSeed(); again(); };
    $$('[name=heard]').forEach((i) => (i.onchange = () => { p.heard = +i.value; again(); }));
    $$('[name=talk]').forEach((i) => (i.onchange = () => { p.talk = i.value === '1'; again(); }));
  }
  function stop() { clearInterval(timer); timer = null; const b = $('#play'); if (b) b.textContent = 'Watch it travel'; }
  function show() {
    const p = S.pass, i = p.gen, w = p.chain[i], pt = L.parts(w), d = L.distinct(w), s = L.structure(w), label = who(i);
    const before = i > 0 && !(i === 1 && p.skipped) ? p.chain[i - 1] : null, diff = before ? all.filter((m) => w[m] !== before[m]) : [];
    const sub = i === 0 ? 'Nobody has learned this yet.' : !before ? 'The versions just before this one aren’t in the link.' : diff.length ? `${diff.length} of 9 words differ from the version before.` : 'Every word is the same as in the version before.';
    $('#view').innerHTML = `<h3>${label}</h3><p class="small muted">${sub}</p><table class="grid"><caption class="sr-only">The language at this point</caption><thead><tr><td style="background:none"></td>${[0, 1, 2].map((k) => `<th scope="col">${draw(k, 'motion')}${L.MOTIONS[k]}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2].map((c) => `<tr><th scope="row">${draw(c * 3, 'creature')}${L.CREATURES[c]}</th>${[0, 1, 2].map((k) => `<td>${marked(pt[c * 3 + k])}${diff.includes(c * 3 + k) ? '<span class="chg">new</span>' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="stats"><p><strong>${d} of 9</strong><span class="small muted">different words</span></p><p><strong>${s === null ? 'None' : Math.max(0, Math.round(s * 100))}</strong><span class="small muted">pattern score out of 100</span></p></div>`;
    const g = $('#gen'); g.value = i; g.setAttribute('aria-valuetext', label);
    const gone = p.skipped ? ` ${p.skipped === 1 ? 'Link 1 isn’t' : 'Links 1 to ' + p.skipped + ' aren’t'} shown: the link was getting long, so it dropped its oldest versions.` : '';
    $('#verdict').innerHTML = p.sim && i === p.chain.length - 1 ? `<div class="stack"><p>${verdict(d, s)}</p><button class="btn" type="button" data-go="2">Is that all meaning is?</button></div>` : `<p class="muted small">Red parts go with the creature. Blue parts go with the movement. The pattern score is higher when similar pictures have similar words.${gone}</p>`;
  }
  function verdict(d, s) {
    const p = S.pass;
    if (p.heard === 9) return '<strong>Perfect memory, no grammar.</strong> When everyone hears everything, the words are copied exactly and nothing ever changes. Now let them miss some.';
    if (d <= 3) return `<strong>Easy to learn, hard to use.</strong> With no need to be understood, the language has shrunk to ${count(d)} word${d > 1 ? 's' : ''}. Try making them need to be understood.`;
    if (!p.talk) return '<strong>It is wearing away.</strong> Different things have started to share a word, and nobody minds, because nobody needs to be understood.';
    if (s >= 0.6) return '<strong>Nobody planned this.</strong> Every picture still has its own word, but the words are now built from shared parts. Learners who hear only some of the language can fill in the rest.';
    return '<strong>Half a pattern.</strong> Some parts are shared and some words are still odd ones out. Try different learners; families rarely end up the same.';
  }

  /* ---------- 3. Mean ---------- */
  const ROUNDS = [[['hat', 'scarf'], ['hat'], []], [['hat', 'scarf'], ['scarf'], []]];
  const dress = (o) => (o.length ? 'a bird with a ' + o.join(' and a ') : 'a plain bird');
  function mean() {
    const q = S.mean, birds = ROUNDS[q.round], pk = q.picks[q.round], pct = (v) => Math.round(v * 100) + '%';
    const words = ['hat', 'scarf'], m = L.rsa(birds, words);
    const table = `<table class="pct"><caption class="sr-only">Chance each listener gives to each bird</caption><thead><tr><th scope="col"></th>${birds.map((b) => `<th scope="col">${friend(b)}<span class="sr-only">${dress(b)}</span></th>`).join('')}</tr></thead><tbody><tr><th scope="row">Goes by the dictionary</th>${m.lit[0].map((v) => `<td>${pct(v)}</td>`).join('')}</tr><tr><th scope="row">Also asks why you said that</th>${m.prag[0].map((v) => `<td><strong>${pct(v)}</strong></td>`).join('')}</tr></tbody></table>`;
    let text = '';
    if (pk !== null && q.round === 0) text = `<h2 tabindex="-1" id="h">${pk === 1 ? 'Why not the other hat?' : pk === 0 ? 'That bird does have a hat.' : 'That bird has no hat.'}</h2>
      <p>Two birds have hats, so the sentence is true of both. ${pk === 1 ? 'You probably felt' : 'Many people feel'} that if I had meant the one with the scarf, I would have said “scarf”.</p>${table}
      <p class="muted small">Worked out from <a href="https://www.science.org/doi/10.1126/science.1218633" target="_blank" rel="noopener noreferrer">a standard model of this reasoning</a>, supposing I could only mention the hat or the scarf.</p>
      <button class="btn" type="button" id="next">Say it again, to different birds</button>`;
    if (pk !== null && q.round === 1) text = `<h2 tabindex="-1" id="h">${pk === 0 ? 'Same sentence. Different friend.' : 'Only one bird has a hat now.'}</h2>
      <p>The bird with both was the unlikely answer a moment ago. Now it is the only one. I didn’t change a word. I changed what else was in the room.</p>${table}
      <p>So the words hold part of the meaning. The rest is something the two of you work out.</p>
      <button class="btn" type="button" data-go="3">Try it on a real person</button>`;
    main.innerHTML = `<div class="two"><div class="stack">${text || `<h2 tabindex="-1" id="h">${q.round ? 'Same words, new birds.' : 'Plain English this time.'}</h2><p>Which one is my friend?</p>`}</div>
      <div class="stack"><p class="said">“My friend has a hat.”</p><div class="three">${birds.map((b, i) => `<button type="button" class="card" data-b="${i}" aria-label="${dress(b)}" aria-pressed="${pk === i}">${friend(b)}</button>`).join('')}</div></div></div>`;
    $$('[data-b]').forEach((b) => (b.onclick = () => { q.picks[q.round] = +b.dataset.b; render(); refocus('#h'); }));
    $('#next') && ($('#next').onclick = () => { q.round = 1; q.picks[1] = null; render(); refocus('#h'); });
  }

  /* ---------- 4. Leave a message ---------- */
  const lang = () => (S.leave.source === 'chain' && S.pass.mine ? S.pass.chain[S.pass.chain.length - 1] : FIRST);
  function leave() {
    const v = S.leave, w = lang(), has = !!S.pass.mine;
    const msg = { target: v.target, word: w[v.target], examples: v.examples.map((m) => [m, w[m]]) };
    const code = L.encode(msg), framed = window.self !== window.top;
    const link = location.href.split('#')[0] + '#m=' + code;
    const c = v.examples.some((m) => L.creatureOf(m) === L.creatureOf(v.target)), k = v.examples.some((m) => L.motionOf(m) === L.motionOf(v.target));
    const cn = L.CREATURES[L.creatureOf(v.target)], kn = L.MOTIONS[L.motionOf(v.target)];
    const hint = v.examples.includes(v.target) ? 'You’re giving them the answer. They’ll only need to remember it.' : !v.examples.length ? 'You’re giving them the word and nothing else. They can only guess.' : c && k ? `They’ll have heard about the ${cn}, and heard about something that ${kn}, but never both together. ${v.source === 'chain' ? 'Whether that’s enough depends on how regular your language is.' : 'That should be enough.'}` : `Nothing you’re giving them shows ${c ? 'what a word for “' + kn + '” sounds like' : k ? 'a ' + cn : 'a ' + cn + ', or anything that ' + kn}. Is that fair?`;
    main.innerHTML = `<div class="two"><div class="stack"><h2 tabindex="-1" id="h">Leave one for a stranger.</h2>
      <p>Choose a picture to describe, then choose what they get to overhear first.</p>
      ${has ? `<fieldset><legend>In which language?</legend><div class="seg"><label><input type="radio" name="src" value="first"${v.source === 'first' ? ' checked' : ''}>The first one</label><label><input type="radio" name="src" value="chain"${v.source === 'chain' ? ' checked' : ''}>${S.pass.sim ? 'The one that grew from yours' : 'The one you passed on'}</label></div></fieldset>` : ''}
      <p class="word">${esc(msg.word)}</p><p role="status">${hint}</p>
      <div class="row"><button class="btn" type="button" id="copy">Copy ${framed ? 'message code' : 'link'}</button><button class="btn alt" type="button" id="try">See it as they will</button></div>
      <label class="small muted" for="out">${framed ? 'Send this code. They paste it at the bottom of this page.' : 'The message is the link itself. Nothing is stored anywhere.'}</label>
      <input class="field" id="out" readonly value="${esc(framed ? code : link)}">
      <p><button class="link" type="button" data-go="4">I’m done. So what is language?</button></p></div>
      <div class="stack"><fieldset><legend>What you mean</legend><div class="nine">${all.map((m) => `<button type="button" class="card" data-t="${m}" aria-pressed="${m === v.target}" aria-label="${name(m)}">${draw(m)}</button>`).join('')}</div></fieldset>
      <fieldset><legend>What they overhear</legend><div class="seg">${all.map((m) => `<label><input type="checkbox" data-e="${m}" aria-label="${name(m)}, ${esc(w[m])}"${v.examples.includes(m) ? ' checked' : ''}>${esc(w[m])}</label>`).join('')}</div></fieldset>
      <form id="open" class="stack"><label for="code"><strong>Got a message or a chain from someone?</strong> Paste it here.</label><div class="row"><input class="field" style="width:min(100%,18rem)" id="code" autocomplete="off" spellcheck="false"><button class="btn alt" type="submit">Read it</button></div><p id="bad" role="alert" class="small"></p></form></div></div>`;
    const keep = (sel, fn) => { const y = window.scrollY; fn(); render(); window.scrollTo(0, y); refocus(sel); };
    $$('[data-t]').forEach((b) => (b.onclick = () => keep(`[data-t="${b.dataset.t}"]`, () => (v.target = +b.dataset.t))));
    $$('[data-e]').forEach((b) => (b.onchange = () => keep(`[data-e="${b.dataset.e}"]`, () => { const m = +b.dataset.e; v.examples = b.checked ? [...v.examples, m] : v.examples.filter((x) => x !== m); })));
    $$('[name=src]').forEach((b) => (b.onchange = () => keep(`[name=src][value=${b.value}]`, () => (v.source = b.value))));
    $('#copy').onclick = () => copyFrom($('#copy'), $('#out'));
    $('#try').onclick = () => receive(msg);
    $('#open').onsubmit = (e) => {
      e.preventDefault(); const raw = $('#code').value.trim(), isChain = /^c=/.test(raw.replace(/^.*#/, ''));
      const d = isChain ? L.decodeChain(raw) : L.decode(raw);
      if (!d) $('#bad').textContent = `That doesn’t look like a complete ${isChain ? 'chain' : 'message'}. Check that you copied all of it.`;
      else if (isChain) { S.pass = newPass({ line: d.line, skipped: d.skipped, joined: true }); go(1); } else receive(d);
    };
  }
  function receive(msg) { S.msg = msg; S.shared = true; freshRead(); go(0); }

  /* ---------- 5. So? ---------- */
  function answer() {
    main.innerHTML = `<div class="two"><div class="stack"><h2>One answer</h2>
      <div class="pair"><p><span class="small muted">When you arrived</span><span class="word" style="display:block">kerin</span></p><p><span class="small muted">Now</span><span class="word" style="display:block"><span class="creature">ke</span><span class="motion">rin</span></span></p></div>
      <p>Nothing on the page changed. Language is what changed: a set of shared parts that lets people understand things nobody has said before, held in place only by the people who keep passing it on.</p>
      <p>Which also means it can stop. Of about 7,170 living languages, <a href="https://www.ethnologue.com/insights/how-many-languages-endangered/" target="_blank" rel="noopener noreferrer">Ethnologue counts 3,226 as endangered</a>: people have begun to raise their children in another one.</p>
      <div class="row"><button class="btn" type="button" data-go="3">Leave a message</button><button class="btn alt" type="button" data-notes>Open the field notes</button></div></div>
      <div class="answer"><h2>The argument</h2><p>That was one view. Linguists disagree about what they are even studying, and many mix <a href="https://plato.stanford.edu/ENTRIES/linguistics/index.html" target="_blank" rel="noopener noreferrer">these three approaches</a>.</p>
      <dl><dt>It’s in the mind.</dt><dd>Language is an inner system that can build endless expressions, and its deepest principles are universal. The parts matter more than the passing on.</dd>
      <dt>It’s between people.</dt><dd>Language grows out of thinking, talking and living together. Its structure comes from how we learn and what we need to say. This app leans this way.</dd>
      <dt>It’s in what we actually say.</dt><dd>Start from real speech and writing, describe the patterns, and be careful about claiming more.</dd></dl>
      <p class="muted small">What this app can’t settle: our learners came with a habit of noticing shared parts. How much of that habit is particular to language, and how much we are born with, is the heart of the disagreement.</p></div></div>`;
  }

  /* ---------- wiring ---------- */
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { if (+g.dataset.go === 0 && S.shared && S.read.solved) { S.shared = false; S.msg = DEFAULT; freshRead(); } go(+g.dataset.go); }
    if (e.target.closest('[data-notes]')) openNotes();
  });
  const dlg = $('#notes');
  $('#notes-body').innerHTML = '<p>Real languages are stranger than ours. Each note says how solid the evidence is.</p>' + window.NOTES.map(([t, tag, b, src]) => `<article class="note"><h3>${t}</h3><p class="tag">${tag}</p><p>${b}</p><p class="small">${src.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a>`).join(' · ')}</p></article>`).join('');
  function openNotes() { dlg.showModal(); dlg.scrollTop = 0; $('#notes-title').focus(); }
  $('#open-notes').onclick = openNotes; $('#close-notes').onclick = () => dlg.close();
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  const about = $('#about');
  $('#open-about').onclick = () => { about.showModal(); $('#about-title').focus(); };
  $('#close-about').onclick = () => about.close();
  about.onclick = (e) => { if (e.target === about) about.close(); };

  function fromHash() { // a message link opens Read; a chain link opens Pass it on
    const h = location.hash;
    if (/^#m=/.test(h)) { const d = L.decode(h); if (d) { S.msg = d; S.shared = true; S.stage = 0; return true; } }
    if (/^#c=/.test(h)) { const d = L.decodeChain(h); S.pass = newPass(d ? { line: d.line, skipped: d.skipped, joined: true } : { broken: true }); S.stage = 1; return true; }
    return false;
  }
  addEventListener('hashchange', () => { if (fromHash()) { freshRead(); go(S.stage); } });
  fromHash(); freshRead(); render();
})();
