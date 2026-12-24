/* GAFFER - live match screen */
const MU = {
  M: null, t: 0, shown: 0, paused: false, side: 0, lastSide: -1, B: null,
  // ctx: career | daily | quick | duo
  start(ctx, cfg, resume) {
    MU.ctx = ctx; MU.cfg = cfg; MU.M = resume ? Match.replay(cfg, resume.inputs, resume.tick) : new Match(cfg); MU.side = cfg.human[0] ? 0 : 1; MU.duo = cfg.human[0] && cfg.human[1]; MU.shown = 0; MU.paused = false; MU.lastSide = -1; MU.ended = false; MU.score = [0, 0]; MU.dots = null; MU.conf = [];
    const [a, b] = MU.M.S; MU.col = [a.col[0], U.dist(a.col[0], b.col[0]) < 110 ? b.col[1] : b.col[0]]; if (U.dist(MU.col[0], MU.col[1]) < 90) MU.col[1] = U.lum(MU.col[0]) > .5 ? '#22252b' : '#f3efe4';
    const tm = (s, c) => `<div class="tm ${c}">${BADGE.svg(s, 38)}<span style="${s.n.split(" ").some(w => w.length > 9) ? "font-size:15.5px" : ""}">${s.n}</span></div>`;
    $('#match').innerHTML = `<div class="sb">${tm(a, '')}<div><div class="sc" id="sc">0-0</div><div class="mn" id="mn">0'</div></div>${tm(b, 'a')}</div><div class="mom" id="mom" role="img" aria-label="Momentum"><i style="width:50%;background:repeating-linear-gradient(90deg,${MU.col[0]} 0 18px,${MU.shade(MU.col[0])} 18px 28px)"></i><i style="width:50%;background:repeating-linear-gradient(90deg,${MU.col[1]} 0 18px,${MU.shade(MU.col[1])} 18px 28px)"></i></div><canvas id="cv"></canvas><div id="feed" aria-live="polite"></div><div class="mctl"><button class="btn s g1" data-a="mPause">${ico('pause', 20)}<span id="pz">Pause</span></button><button class="btn s g1" data-a="mTac">${ico('board', 20)}Tactics</button><button class="btn s" data-a="mSpd" id="spd" aria-label="Match speed">${MU.sp()}</button></div><div id="dec"></div><div id="goal"></div><canvas id="conf"></canvas><div id="pass"></div>`;
    $('#match').classList.add('on'); UI.tint({ col: MU.duo ? a.col : MU.M.S[MU.side].col }); A.init(); A.start(); if (resume) { MU.shown = MU.M.log.length; MU.M.log.slice(-14).forEach(e => MU.add(e)); MU.sync(); MU.hud(); } else A.whistle(1);
    MU.size(); cancelAnimationFrame(MU.raf); MU.draw(); MU.persist(); MU.flush(() => MU.go(700));
  },
  shade(h) { return '#' + U.rgb(h).map(v => Math.round(U.lum(h) > .5 ? v * .78 : v + (255 - v) * .22).toString(16).padStart(2, '0')).join(''); },
  sp() { return ['', '1x', '2x', 'Instant'][S.d.set.spd]; },
  persist() { const x = { ctx: MU.ctx, inputs: MU.M.inputs, tick: MU.M.tick, seed: MU.cfg.seed }; if (MU.ctx === 'quick' || MU.ctx === 'duo') x.cfg = MU.cfg; S.live(x); },
  go(d) { clearTimeout(MU.t); if (MU.paused || MU.ended) return; const k = S.d.set.spd; MU.t = setTimeout(MU.tick, k === 3 ? 0 : k === 2 ? d * .45 : d); },
  tick() {
    const M = MU.M; if (!M || MU.paused) return;
    if (S.d.set.spd === 3) { let g = 0; while (!M.pend && M.phase !== 'done' && g++ < 400) M.step(); } else M.step();
    if (M.tick % 4 === 0 || M.pend) MU.persist();
    MU.hud(); MU.flush(() => MU.go(M.phase === 'pens' ? 600 : 325));
  },
  // Show new commentary, pausing on the big moments
  flush(next) {
    const M = MU.M; if (MU.shown < M.log.length) {
      const e = M.log[MU.shown++]; MU.add(e); const fast = S.d.set.spd === 3, w = MU.react(e, fast); clearTimeout(MU.t); if (MU.shown < M.log.length || w > 0) { MU.t = setTimeout(() => MU.flush(next), fast ? (e.t === 'goal' && MU.shown === M.log.length ? 900 : 0) : w * (S.d.set.spd === 2 ? .5 : 1)); return; }
    }
    MU.sync(); if (M.pend) return MU.ask(); if (M.phase === 'done') return MU.end(); next();
  },
  sync() { MU.score = MU.M.S.map(s => s.goals); $('#sc').textContent = MU.score.join('-'); },
  react(e, fast) {
    const mine = MU.duo || e.side === MU.side, mt = $('#match');
    if (e.t === 'goal') { MU.score = e.sc; $('#sc').textContent = e.sc.join('-'); if (!fast || MU.shown === MU.M.log.length) { A.kick(); A.roar(mine); MU.goal(e, mine); mt.classList.remove('shake'); void mt.offsetWidth; mt.classList.add('shake'); } return 2250; }
    if (fast) return 0;
    if (e.t === 'red') { A.whistle(2); A.boo(); mt.classList.remove('shake2'); void mt.offsetWidth; mt.classList.add('shake2'); return 1500; }
    if (e.t === 'sogoal') { A.kick(); A.roar(mine && !MU.duo); return 1400; } if (e.t === 'somiss') { A.kick(); A.ooh(); return 1400; }
    if (e.t === 'yel' || e.t === 'pen') { A.whistle(1); return e.t === 'pen' ? 1500 : 700; }
    if (e.t === 'post') { A.kick(); A.ooh(); mt.classList.remove('shake2'); void mt.offsetWidth; mt.classList.add('shake2'); return 1300; }
    if (['save', 'miss', 'block'].includes(e.t)) { if (e.sh) A.kick(); A.ooh(); return e.big ? 1700 : 800; }
    if (e.t === 'good') { A.ok(); return 1500; } if (e.t === 'ht' || e.t === 'ft') { A.whistle(e.t === 'ft' ? 3 : 2); return 1200; } if (e.big) return 1300; return e.t === 'txt' || e.t === 'tac' ? 150 : 450;
  },
  add(e) {
    const f = $('#feed'), c = e.side >= 0 ? MU.col[e.side] : '', d = document.createElement('div'), min = MU.M.phase === 'pens' && e.t.startsWith('so') ? 'P' : (e.add ? (e.m >= 90 ? 90 : 45) + '+' + e.add : e.m) + "'";
    d.className = 'ev ' + (e.t === 'goal' ? 'goal' : e.t === 'red' ? 'red' : e.t === 'good' ? 'good big' : e.big ? 'big' : ['txt', 'tac'].includes(e.t) ? 'dim' : ''); if (e.t === 'goal') d.style.cssText = `background:${c};color:${U.ink(c)}`;
    d.innerHTML = `<span class="m">${min}</span><span class="g1">${c && e.t !== 'goal' ? `<i class="dotc" style="background:${c}"></i>` : ''}${e.t === 'yel' ? '<i class="dotc" style="background:#ffd23d"></i>' : ''}${e.txt}${e.why ? `<span class="why">Why: ${e.why}.</span>` : ''}</span>`; f.prepend(d); while (f.children.length > 40) f.lastChild.remove(); f.scrollTop = 0;
  },
  hud() { const M = MU.M, m = $('#mn'); m.textContent = M.phase === 'pens' ? 'Penalties' : M.phase === 'done' ? 'Full-time' : (M.add ? (M.min >= 90 ? '90+' : '45+') + M.add : M.min) + "'"; const p = 50 + M.mom * .42; const i = $('#mom').children; i[0].style.width = p + '%'; i[1].style.width = 100 - p + '%'; A.level(U.clamp((MU.duo ? Math.abs(M.mom) : Math.max(0, MU.side ? -M.mom : M.mom)) / 100 + (M.min > 80 ? .15 : 0) + (MU.cfg.derby || MU.cfg.final ? .2 : 0), 0, 1)); },
  goal(e, mine) { const c = MU.col[e.side], g = $('#goal'); g.innerHTML = `<div class="band" style="background:${c};color:${U.ink(c)}"><div class="g">GOAL</div><div class="who">${e.who}${e.as ? ` <span style="opacity:.75">from ${e.as}</span>` : ''}</div></div>`; g.classList.add('on'); if (mine) MU.burst(c, MU.M.S[e.side].col[1]); clearTimeout(MU.gt); MU.gt = setTimeout(() => g.classList.remove('on'), S.d.set.spd === 1 ? 1900 : 900); },
  burst(a, b) { const w = innerWidth, h = innerHeight; for (let i = 0; i < 110; i++) MU.conf.push({ x: w * (i % 2 ? 0 : 1), y: h * .55, vx: (i % 2 ? 1 : -1) * (2 + Math.random() * 9), vy: -5 - Math.random() * 11, c: [a, b, '#fff'][i % 3], r: Math.random() * 6, s: 5 + Math.random() * 7, l: 120 }); },

  /* decision cards */
  ask() {
    const c = MU.M.pend; if (MU.duo && c.side !== MU.lastSide) { MU.lastSide = c.side; const s = MU.M.S[c.side], p = $('#pass'); p.innerHTML = `${BADGE.svg(s, 92)}<div><h1>Pass to ${s.n}</h1><p class="mut mts">${c.kind === 'def' ? 'Time to read their mind.' : 'You have a decision to make.'} No peeking.</p></div><button class="btn p" style="max-width:280px" data-a="mReady">I have the phone</button>`; p.classList.add('on'); A.whistle(1); return; } MU.card();
  },
  card() {
    const c = MU.M.pend, d = $('#dec'), s = MU.M.S[c.side], odds = s.mods.odds, k = { att: 'Chance', def: 'Danger', man: 'Your call' }[c.kind]; if (!c) return;
    d.innerHTML = `<div class="row sp"><span class="tag ${c.kind === 'def' ? 'r' : c.kind === 'att' ? 'g' : 'a'}">${MU.duo ? s.n : k}</span><span class="mut sm num">${MU.M.phase === 'pens' ? 'Shoot-out' : c.min + "'"}</span></div><h2>${c.title}</h2><p class="mut" style="margin-bottom:12px">${c.text}</p><div class="stk t">${c.opts.map((o, i) => `<button class="opt" data-a="mPick" data-v="${i}"><span class="g1"><span class="l">${o.l}</span><span class="d" style="display:block">${o.s || ''}</span></span>${odds && o.p ? `<span class="risk ${o.p > .6 ? 'Safe' : o.p > .45 ? 'Even' : 'Bold'} num">${Math.round(o.p * 100)}%</span>` : o.risk ? `<span class="risk ${o.risk}">${o.risk}</span>` : ''}</button>`).join('')}</div>`;
    d.scrollTop = 0; d.classList.add('on'); MU.at = Date.now(); if (navigator.vibrate) navigator.vibrate(20);
  },
  pick(i) { if (!MU.M || !MU.M.pend || !$('#dec').classList.contains('on') || Date.now() - MU.at < 260) return; $('#dec').classList.remove('on'); A.tap(); MU.M.choose(i); MU.persist(); MU.hud(); clearTimeout(MU.t); MU.t = setTimeout(() => MU.flush(() => MU.go(500)), 200); },
  pause(v) { if (MU.ended) return; MU.paused = v === undefined ? !MU.paused : v; $('#pz').textContent = MU.paused ? 'Play on' : 'Pause'; clearTimeout(MU.t); if (!MU.paused) MU.cont(); },
  cont() { if (MU.M && !$('#dec').classList.contains('on') && !$('#pass').classList.contains('on')) MU.flush(() => MU.go(300)); },

  /* in-match tactics and subs */
  sheet(si) {
    const M = MU.M; if (MU.ended || M.phase !== 'play') return; if (si === undefined) si = MU.duo ? -1 : MU.side; if (!MU.paused) MU.pause(true); if (si < 0) return UI.sheet(`<h2>Whose bench?</h2><div class="stk mts">${M.S.map(s => `<button class="btn" data-a="mBench" data-v="${s.i}">${BADGE.svg(s, 28)}${s.n}</button>`).join('')}</div>`, MU.resume);
    const s = M.S[si], o = M.S[1 - si], t = MU.tac || (MU.tac = Object.assign({}, s.tac)), kn = M.known[si]; MU.si = si;
    const ed = kn ? Match.edgeList(t, o.tac) : null, eo = kn ? Match.edgeList(o.tac, t) : null;
    UI.sheet(`<h2>${s.n}</h2>${UI.tacCtl(t, 'mSet')}<div class="card mts" style="background:var(--s2)">${kn ? `<div class="sm mut">${o.n}: ${o.tac.f}, ${D.PRESS[o.tac.pr].toLowerCase()}, ${D.TEMPO[o.tac.te].toLowerCase()}, ${D.WID[o.tac.wi]}</div>${UI.edges(ed, eo)}` : `<span class="mut sm">${MU.duo ? 'Work out their plan yourself.' : 'Your assistant needs until the 15th minute to read their tactics.'}</span>`}</div><h3 class="mt">Substitutions <span class="mut sm">${s.subs} left</span></h3><p class="mut sm">${MU.out ? 'Now choose who comes on.' : 'Tap a player to bring him off.'}</p><div>${(MU.out ? s.bench : s.pl.slice().sort((a, b) => a.slot - b.slot)).map(p => { const pos = MU.out ? D.FORM[s.tac.f][s.pl.find(q => q.id === MU.out).slot][0] : M.pos(s, p); return `<button class="li" ${s.subs ? '' : 'disabled'} data-a="${MU.out ? 'mIn' : 'mOut'}" data-v="${p.id}"><span class="pos ${MU.out ? p.p.p : pos}">${MU.out ? p.p.p : pos}</span><span class="g1 el">${W.short(p.p)}${p.yc ? ' <i class="dotc" style="background:#ffd23d"></i>' : ''}</span>${UI.fit(p.ft)}<span class="ovr">${Math.round(W.ovrAs(p.p, pos))}</span></button>`; }).join('')}</div><button class="btn p mts" data-a="mApply">Back to the match</button>`, MU.resume);
  },
  resume() { MU.tac = null; MU.out = 0; if (MU.M && !MU.ended) { MU.lastSide = MU.duo ? -1 : MU.lastSide; MU.pause(false); } },
  apply() { const s = MU.M.S[MU.si], t = MU.tac; if (t && ['f', 'pr', 'te', 'wi'].some(k => t[k] !== s.tac[k])) { MU.M.setTac(MU.si, t); MU.persist(); } UI.close(); },

  end() {
    if (MU.ended) return; MU.ended = true; clearTimeout(MU.t); const M = MU.M, w = M.win, mine = !MU.duo && w === MU.side; if (mine || MU.duo) { A.roar(true); MU.burst(MU.col[Math.max(0, w)], '#ffb83d'); }
    const d = $('#dec'); d.innerHTML = `<h2>${MU.duo ? `${M.S[w].n} win${M.so ? ' on penalties' : ''}` : w === MU.side ? 'Victory' : w < 0 ? 'Honours even' : 'Beaten'}</h2><p class="mut">${M.S[0].n} ${MU.score.join('-')} ${M.S[1].n}</p><button class="btn p mts" data-a="mDone">Continue</button>`; setTimeout(() => d.classList.add('on'), 900); MU.persist();
  },
  close() { clearTimeout(MU.t); cancelAnimationFrame(MU.raf); A.stop(); $('#match').classList.remove('on'); $('#match').innerHTML = ''; MU.M = null; },

  /* pitch */
  size() { ['cv', 'conf'].forEach(id => { const c = $('#' + id); if (!c) return; const r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); c.width = r.width * k; c.height = r.height * k; c.getContext('2d').setTransform(k, 0, 0, k, 0, 0); c.W = r.width; c.H = r.height; }); },
  draw() {
    MU.raf = requestAnimationFrame(MU.draw); const M = MU.M, c = $('#cv'); if (!M || !c) return; const g = c.getContext('2d'), w = c.W, h = c.H, px = 14, py = 10, X = v => px + v * (w - 2 * px), Y = v => py + v * (h - 2 * py);
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#1f5f3e' : '#1c573a'; g.fillRect(i * w / 12, 0, w / 12 + 1, h); }
    const tn = performance.now(), dt = U.clamp((tn - (MU.lt || tn)) / 16.7, .2, 4), kk = v => 1 - Math.pow(1 - v, dt); MU.lt = tn;
    const b = MU.B || (MU.B = [.5, .5]), tg = [M.ball[1], M.ball[0]], k = kk(.075); b[0] += (tg[0] - b[0]) * k; b[1] += (tg[1] - b[1]) * k;
    const z = U.clamp(Math.floor(b[0] * 3), 0, 2); MU.z = MU.z === undefined ? z : MU.z + (z - MU.z) * kk(.12); g.fillStyle = '#ffffff12'; g.fillRect(X(MU.z / 3), Y(0), (w - 2 * px) / 3, h - 2 * py);
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1.5; g.strokeRect(X(0), Y(0), w - 2 * px, h - 2 * py); g.beginPath(); g.moveTo(X(.5), Y(0)); g.lineTo(X(.5), Y(1)); g.stroke(); g.beginPath(); g.arc(X(.5), Y(.5), h * .15, 0, 7); g.stroke(); g.strokeRect(X(0), Y(.22), w * .13, (h - 2 * py) * .56); g.strokeRect(X(1) - w * .13, Y(.22), w * .13, (h - 2 * py) * .56);
    g.fillStyle = '#ffffff88'; g.fillRect(X(0) - 5, Y(.42), 5, (h - 2 * py) * .16); g.fillRect(X(1), Y(.42), 5, (h - 2 * py) * .16);
    const D0 = MU.dots || (MU.dots = {}), now = performance.now() / 700;
    M.S.forEach((s, i) => s.pl.forEach(p => { const f = D.FORM[s.tac.f][p.slot], gk = f[0] === 'GK', base = i ? 1 - f[2] : f[2], sh = gk ? 0 : (b[0] - .5) * .42 + (i ? -.03 : .03) * (s.tac.pr - 1), near = gk ? 0 : .16; let tx = U.clamp(base * .86 + .07 + sh, .02, .98), ty = i ? 1 - f[1] : f[1]; ty = .5 + (ty - .5) * [.82, .95, 1.06][s.tac.wi]; tx += (b[0] - tx) * near; ty += (b[1] - ty) * near * 1.3; tx += Math.sin(now + p.id) * .007; ty += Math.cos(now * 1.2 + p.id * 2) * .012; const q = D0[p.id + '_' + i] || (D0[p.id + '_' + i] = [tx, ty]); q[0] += (tx - q[0]) * kk(.06); q[1] += (ty - q[1]) * kk(.06); g.beginPath(); g.arc(X(q[0]), Y(q[1]), 5.6, 0, 7); g.fillStyle = gk ? (i ? '#ff8ad1' : '#c6f25a') : MU.col[i]; g.fill(); g.lineWidth = 1.5; g.strokeStyle = U.lum(MU.col[i]) > .5 ? '#0b1512' : '#fff'; g.stroke(); }));
    MU.tr = (MU.tr || []).concat([[b[0], b[1]]]).slice(-14); MU.tr.forEach((t, i) => { g.globalAlpha = i / 34; g.beginPath(); g.arc(X(t[0]), Y(t[1]), 3.6, 0, 7); g.fillStyle = '#fff'; g.fill(); }); g.globalAlpha = 1; g.beginPath(); g.arc(X(b[0]), Y(b[1]), 4.600, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.2; g.stroke();
    const q = $('#conf'), x = q.getContext('2d'); if (MU.conf.length || MU.cd) { x.clearRect(0, 0, q.W, q.H); MU.cd = MU.conf.length; MU.conf = MU.conf.filter(p => (p.l -= dt) > 0 && p.y < q.H + 20); MU.conf.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .3 * dt; p.vx *= Math.pow(.985, dt); p.r += .15 * dt; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.min(1, p.l / 30); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }); }
  }
};
