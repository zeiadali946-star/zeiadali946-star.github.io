/* GAFFER - match engine.
   Fully deterministic: same setup + seed + inputs = same match. A match in progress is
   saved as its input list and rebuilt by replaying it. */
class Match {
  // cfg: {sides:[home,away], human:[b,b], seed, derby, cup, final, ko, neutral}
  constructor(cfg) {
    this.cfg = cfg; this.o = { s: cfg.seed | 0 }; this.min = 0; this.add = 0; this.half = 1; this.phase = 'play'; this.pend = null; this.log = []; this.mom = 0; this.ball = [.5, .5]; this.fx = []; this.inputs = []; this.tick = 0; this.cards = 0; this.known = [false, false];
    this.S = cfg.sides.map((s, i) => ({
      i, n: s.n, sn: s.sn, col: s.col, bd: s.bd, tac: Object.assign({}, s.tac), mods: s.mods || {}, human: cfg.human[i], subs: 5, goals: 0, shots: 0, on: 0, xg: 0, poss: 0, cor: 0, yel: 0, red: 0, scorers: [], used: {},
      pl: s.xi.map((p, k) => p && this.wrap(p, k)).filter(Boolean), bench: s.bench.filter(Boolean).map(p => this.wrap(p, -1)), off: []
    }));
    this.duo = cfg.human[0] && cfg.human[1];
    // Key moments are spread through the match; the exact minute is seeded
    const n = U.pick(this.o, [2, 3, 3, 4]);
    const slots = U.shuffle(this.o, [[9, 20], [23, 40], [50, 60], [63, 74], [78, 87]]).slice(0, n + (this.duo ? 1 : 0)).sort((a, b) => a[0] - b[0]);
    this.moments = slots.map(s => U.int(this.o, s[0], s[1])); this.duoNext = U.int(this.o, 0, 1);
    this.say('ko', -1, cfg.final ? 'The final is under way. One match for the trophy.' : cfg.derby ? 'The derby is under way and the noise is already ridiculous.' : cfg.cup ? 'Cup football. No second chances. We are under way.' : 'The whistle goes and we are under way.');
    this.S.forEach(s => { if (s.human && s.mods.seeOpp) this.known[s.i] = true; });
  }
  wrap(p, slot) { return { id: p.id, p, slot, ft: p.ft, yc: 0, g: 0, as: 0, rt: 6.3, mins: 0, sub: slot < 0, buff: 0 }; }
  say(t, side, txt, x = {}) { this.log.push(Object.assign({ m: this.min, add: this.add, t, side, txt }, x)); }
  nm(pl) { return pl ? pl.p.ln : 'the keeper'; }
  pos(s, pl) { return D.FORM[s.tac.f][pl.slot][0]; }
  has(pl, t) { return pl && pl.p.tr.includes(t); }
  cond(s, pl) {
    const p = pl.p; let c = (.78 + .22 * pl.ft / 100) * (1 + (p.mo - 60) * .0011) * (1 + p.fm * .0045);
    if (this.has(pl, 'Big Game Player') && (this.cfg.derby || this.cfg.cup || this.cfg.final)) c *= 1.06;
    if (this.has(pl, 'Super Sub') && pl.sub) c *= 1.08;
    return c * (1 + pl.buff / 100);
  }
  e(s, pl, i) { return pl ? pl.p.st[i] * this.cond(s, pl) * (1 - W.pen(pl.p.p, this.pos(s, pl)) * .009) : 15; }
  roles(s, ...r) { const a = s.pl.filter(pl => r.includes(this.pos(s, pl))); return a.length ? a : s.pl.filter(pl => this.pos(s, pl) !== 'GK'); }
  gk(s) { return s.pl.find(pl => this.pos(s, pl) === 'GK'); }
  best(s, r, w) { const a = this.roles(s, ...r); let b = a[0], bv = -1; a.forEach(pl => { const v = w.reduce((t, x, i) => t + x * this.e(s, pl, i), 0); if (v > bv) { bv = v; b = pl; } }); return b; }
  worst(s, r, i) { const a = this.roles(s, ...r); let b = a[0], bv = 999; a.forEach(pl => { const v = this.e(s, pl, i); if (v < bv) { bv = v; b = pl; } }); return b; }
  mean(s, r, i) { return U.avg(this.roles(s, ...r).map(pl => this.e(s, pl, i))); }
  eg(s) { const g = this.gk(s); return g ? this.e(s, g, 0) * .42 + this.e(s, g, 3) * .43 + this.e(s, g, 5) * .15 + (s.mods.gk || 0) : 12; }

  // Team lines from the players on the pitch
  lines(s) {
    const WT = { att: { ST: 1, W: .85, AM: .8, CM: .3, FB: .18, DM: .08, CB: .02 }, mid: { CM: 1, DM: .9, AM: .8, W: .4, FB: .3, ST: .12, CB: .08 }, def: { CB: 1, FB: .8, DM: .6, CM: .28, W: .1, AM: .05, ST: .02 } }, REF = { att: 3.5, mid: 4.2, def: 4.8 };
    const r = {}, m = s.mods;
    for (const k in WT) {
      let sw = 0, t = 0; s.pl.forEach(pl => { const w = WT[k][this.pos(s, pl)] || 0; if (!w) return; sw += w; t += w * W.ovrAs(pl.p, this.pos(s, pl)) * this.cond(s, pl); });
      r[k] = (t / (sw || 1)) * Math.pow(U.clamp(sw / REF[k], .3, 1.5), .22) + (m[k] || 0) + (this.cfg.derby ? m.derby || 0 : 0) + (s.i === 0 && !this.cfg.neutral ? m.home || 0 : 0) + (m.all || 0);
    }
    if (this.min >= 75) r.att += m.late || 0;
    this.fx.forEach(f => { if (f.side === s.i && f.till >= this.min) r[f.k] += f.v; });
    // Shape costs
    r.att += [-3, 0, 1.5][s.tac.pr] + [-.5, 0, .5][s.tac.te]; r.def += [3, 0, -1.5][s.tac.pr]; r.mid += [-1.5, 0, 1][s.tac.pr];
    return r;
  }
  // Tactical match-ups. Core cycle: High press > Patient > Low block > Direct > High press
  edges(s) { return Match.edgeList(s.tac, this.S[1 - s.i].tac, this, s); }
  static edgeList(a, b, M, s) {
    const L = [], add = (k, v, txt) => L.push({ k, v, txt }), o = M && M.S[1 - s.i];
    if (a.pr === 2 && b.te === 0) { const cb = M && M.worst(o, ['CB', 'DM', 'FB'], 5); add('mid', cb ? U.clamp(5 + (52 - cb.p.st[5]) * .06, 3, 7) : 5, M ? `the high press is suffocating their patient build-up, ${M.nm(cb)} hates it on the ball` : 'your high press smothers their patient build-up'); }
    if (a.te === 0 && b.pr === 0) add('att', 5, M ? 'patient passing is pulling their low block out of shape' : 'patient passing picks a low block apart');
    if (a.pr === 0 && b.te === 2) add('def', 6, M ? 'the low block is swallowing their direct balls' : 'a low block swallows direct balls');
    if (a.te === 2 && b.pr === 2) { const f = M && M.best(s, ['ST', 'W'], [1, 0, 0, 0, 0, 0]); add('att', 5.5, M ? `direct balls are landing in the space behind their high line, ${M.nm(f)} loves it` : 'direct balls get in behind a high press'); }
    if (a.wi === 2 && b.wi === 0) add('att', 3.5, M ? 'they are narrow and the flanks are wide open' : 'width stretches a narrow side');
    if (a.wi === 0 && b.wi === 1) add('mid', 2.5, M ? 'bodies in the middle are winning the second balls' : 'a narrow shape crowds out the centre');
    if (a.wi === 1 && b.wi === 2) add('def', 2.5, M ? 'their wide men leave gaps inside that we keep filling' : 'a balanced shape copes with wide play');
    const mc = f => D.FORM[f].filter(x => ['CM', 'DM', 'AM'].includes(x[0])).length, cbs = f => D.FORM[f].filter(x => x[0] === 'CB').length, sts = f => D.FORM[f].filter(x => x[0] === 'ST').length;
    if (mc(a.f) > mc(b.f)) add('mid', 3, M ? `${mc(a.f)} against ${mc(b.f)} in central midfield is telling` : `${mc(a.f)} v ${mc(b.f)} in central midfield`);
    if (sts(a.f) >= 2 && cbs(b.f) === 2) add('att', 2.5, M ? 'two strikers are occupying both centre-backs' : 'two strikers pin two centre-backs');
    if (cbs(a.f) >= 3 && sts(b.f) >= 2) add('def', 2.5, M ? 'three centre-backs have their strike pair covered' : 'three centre-backs handle a strike pair');
    return L;
  }
  power(s) { const r = this.lines(s); this.edges(s).forEach(x => r[x.k] += x.v); return r; }

  /* ---------- one minute ---------- */
  step() {
    if (this.pend || this.phase === 'done') return;
    this.tick++;
    if (this.phase === 'pens') return this.penStep();
    if (this.min >= 45 && this.half === 1) { if (this.add < this.st1()) this.add++; else return this.halfTime(); }
    else if (this.min >= 90) { if (this.add < this.st2()) this.add++; else return this.fullTime(); }
    else this.min++;
    const [A, B] = this.S, pa = this.power(A), pb = this.power(B);
    this.mom *= .965;
    this.S.forEach(s => {
      const drain = (.15 + [0, .03, .075][s.tac.pr] + [0, .025, .05][s.tac.te]) * (1 + (s.mods.fatigue || 0));
      s.pl.forEach(pl => { pl.mins++; const gk = this.pos(s, pl) === 'GK'; pl.ft = Math.max(18, pl.ft - drain * (gk ? .25 : 1.35 - pl.p.st[4] / 180) * (this.has(pl, 'Engine') ? .6 : 1)); });
    });
    if (this.min === 15) this.S.forEach(s => { if (s.human && !this.known[s.i] && !this.duo) { this.known[s.i] = true; const t = this.S[1 - s.i].tac; this.say('info', s.i, `Your assistant has worked them out: ${D.PRESS[t.pr].toLowerCase()}, ${D.TEMPO[t.te].toLowerCase()}, ${D.WID[t.wi]}.`); } });
    const hb = this.cfg.neutral ? 0 : 2.6, dom = pa.mid - pb.mid + hb + this.mom * .055;
    const pA = 1 / (1 + Math.exp(-dom / 23)), si = U.chance(this.o, pA) ? 0 : 1, s = this.S[si], o = this.S[1 - si], ps = si ? pb : pa, po = si ? pa : pb;
    s.poss++; this.ball = [U.rng(this.o, .15, .85), U.clamp(.5 + (si ? -1 : 1) * U.rng(this.o, -.12, .3) + this.mom * .001, .12, .88)];
    if (this.maybeEvents(s, o)) return;
    if (this.moments.length && this.min >= this.moments[0] && !(this.half === 1 && this.min > 44)) { this.moments.shift(); if (this.moment(pA)) return; }
    this.aiThink();
    const pc = U.clamp(.185 * Math.exp((ps.att - po.def + (si ? 0 : hb * .6)) / 58) * [.93, 1, 1.07][s.tac.te], .02, .42);
    if (U.chance(this.o, pc)) return this.chance(s, o);
    if (U.chance(this.o, .11)) this.flavour(s, o);
  }
  st1() { return 1 + this.cfg.seed % 2; }
  st2() { return 2 + this.cfg.seed % 3; }
  bump(si, v) { this.mom = U.clamp(this.mom + (si ? -v : v), -100, 100); }

  flavour(s, o) {
    const ed = this.edges(s), m = this.best(s, ['CM', 'DM', 'AM'], [0, 0, .7, 0, 0, .3]);
    if (ed.length && U.chance(this.o, .45)) { const x = U.pick(this.o, ed); this.say('tac', s.i, `${s.n}: ${x.txt}.`); this.bump(s.i, 4); return; }
    const f = U.pick(this.o, this.roles(s, 'W', 'FB', 'AM')), d = U.pick(this.o, this.roles(o, 'CB', 'FB', 'DM'));
    this.say('txt', s.i, U.pick(this.o, [`${this.nm(m)} knocks it around in midfield. ${s.n} settle.`, `${this.nm(f)} drives forward but ${this.nm(d)} stands him up.`, `Loose touch, and ${this.nm(d)} hacks it clear.`, `${s.n} win a throw deep in the ${o.sn} half.`, `${this.nm(m)} snaps into a tackle and comes away with it.`, `${this.nm(f)} tries to slip it through. Read all the way by ${this.nm(d)}.`, `A scrappy spell. Neither side can put three passes together.`]));
    this.bump(s.i, 2);
  }
  maybeEvents(s, o) {
    // Cards
    if (U.chance(this.o, .022 + (o.tac.pr === 2 ? .008 : 0))) {
      const pl = U.weighted(this.o, o.pl.filter(p => this.pos(o, p) !== 'GK'), p => (this.has(p, 'Hothead') ? 3 : 1) * ({ CB: 1.3, DM: 1.5, FB: 1.2, CM: 1 }[this.pos(o, p)] || .6) * (p.yc ? .35 : 1));
      this.book(o, pl, `${this.nm(pl)} is late on ${this.nm(U.pick(this.o, this.roles(s, 'CM', 'W', 'ST', 'AM')))}.`); if (this.pend) return true;
    }
    // Injuries
    const inj = U.pick(this.o, s.pl), risk = .0022 * (this.has(inj, 'Injury Prone') ? 3.2 : 1) * (1 + (s.mods.inj || 0)) * (1 + Math.max(0, 70 - inj.ft) / 30);
    if (U.chance(this.o, risk * 2)) {
      inj.hurt = true; this.say('inj', s.i, `${this.nm(inj)} pulls up and signals to the bench. ${this.has(inj, 'Injury Prone') ? 'Injury prone, and it shows.' : inj.ft < 65 ? 'He was running on empty.' : 'Just bad luck.'}`);
      if (s.human && s.subs > 0 && s.bench.length) { this.card(this.injCard(s, inj)); return true; }
      this.autoSub(s, inj, true);
    }
    return false;
  }
  book(s, pl, txt) {
    s.yel++; pl.yc++; pl.rt -= .3;
    if (pl.yc >= 2) { this.say('red', s.i, `${txt} Second yellow. ${this.nm(pl)} is off!${this.has(pl, 'Hothead') ? ' That temper again.' : ''}`); this.sendOff(s, pl); }
    else this.say('yel', s.i, `${txt} Yellow card.`);
  }
  sendOff(s, pl) { s.red++; pl.rt -= 1.2; pl.red = true; s.pl = s.pl.filter(x => x !== pl); s.off.push(pl); this.bump(1 - s.i, 30); if (this.pos(s, pl) === 'GK') { const g = s.bench.find(b => b.p.p === 'GK'), out = this.worst(s, ['ST', 'W', 'AM'], 3); if (g && s.subs > 0) this.swap(s, out, g, pl.slot); } }
  swap(s, out, inn, slot) { s.pl = s.pl.filter(x => x !== out); s.off.push(out); s.bench = s.bench.filter(x => x !== inn); inn.slot = slot === undefined ? out.slot : slot; inn.sub = true; s.pl.push(inn); s.subs--; }
  doSub(s, out, inn, quiet) { if (s.subs <= 0 || !out || !inn) return; this.swap(s, out, inn); if (!quiet) this.say('sub', s.i, `Change for ${s.n}: ${this.nm(inn)} on, ${this.nm(out)} off.`); }
  subFor(s, out) { const pos = this.pos(s, out); let b = null, v = -1; s.bench.forEach(x => { const r = W.ovrAs(x.p, pos) * (.75 + .25 * x.ft / 100); if (r > v) { v = r; b = x; } }); return b; }
  autoSub(s, out, force) { const inn = this.subFor(s, out); if (inn && s.subs > 0) this.doSub(s, out, inn); else if (force) { s.pl = s.pl.filter(x => x !== out); s.off.push(out); this.say('inj', s.i, `No changes left. ${s.n} are down a man.`); } }

  aiThink() {
    this.S.forEach(s => {
      if (s.human) return; const d = s.goals - this.S[1 - s.i].goals;
      if ([58, 66, 74, 81].includes(this.min) && !s.used['a' + this.min]) {
        s.used['a' + this.min] = 1;
        const t = s.pl.filter(p => this.pos(s, p) !== 'GK').sort((a, b) => a.ft - b.ft)[0]; if (t && t.ft < 74 && s.subs > 1) { const inn = this.subFor(s, t); if (inn && inn.p.p !== 'GK') this.doSub(s, t, inn); }
      }
      if (this.min >= 65 && !s.used.adj) {
        if (d < 0) { s.used.adj = 1; s.tac.pr = 2; s.tac.te = 2; this.say('alert', s.i, `${s.n} are chasing it: high press, direct balls, bodies forward.`); }
        else if (d === 1 && this.min >= 72) { s.used.adj = 1; s.tac.pr = 0; this.say('alert', s.i, `${s.n} drop into a low block to protect the lead.`); }
      }
    });
  }

  /* ---------- chances and goals ---------- */
  chance(s, o) {
    const t = s.tac, k = U.weighted(this.o, [['cross', [.8, 1, 1.7][t.wi]], ['thru', t.te === 2 ? 1.6 : 1], ['long', .8], ['combo', t.te === 0 ? 1.7 : 1], ['corner', .75], ['steal', t.pr === 2 ? 1.1 : .25], ['fk', .22], ['pen', .1]], x => x[1])[0];
    const mk = r => U.weighted(this.o, this.roles(s, ...r), p => p === undefined ? 0 : Math.pow(this.e(s, p, 2) / 50, 3) * (this.has(p, 'Playmaker') ? 2 : 1)), fin = r => U.weighted(this.o, this.roles(s, ...r), p => Math.pow(W.ovrAs(p.p, 'ST') / 50, 3) * ({ ST: 2.2, W: 1.2, AM: 1.1 }[this.pos(s, p)] || .45));
    if (k === 'pen') return this.awardPen(s, o);
    if (k === 'cross') { const a = mk(['W', 'FB']), f = fin(['ST', 'W', 'AM']); return this.shot(s, f === a ? this.best(s, ['ST'], [0, .5, 0, 0, .5, 0]) : f, U.rng(this.o, .05, .2), { as: a, pre: `${this.nm(a)} whips one in from the ${this.ball[0] < .5 ? 'left' : 'right'}.`, how: 'head' }); }
    if (k === 'thru') { const a = mk(['CM', 'AM', 'DM']), f = fin(['ST', 'W']); return this.shot(s, f, U.rng(this.o, .08, .26), { as: a, pre: `${this.nm(a)} spots the run and slides ${this.nm(f)} in behind.` }); }
    if (k === 'long') { const f = fin(['CM', 'AM', 'DM', 'W']); return this.shot(s, f, U.rng(this.o, .02, .07), { pre: `${this.nm(f)} has room 25 yards out and lets fly.` }); }
    if (k === 'combo') { const a = mk(['CM', 'AM', 'W']), f = fin(['ST', 'AM', 'W', 'CM']); return this.shot(s, f, U.rng(this.o, .06, .22), { as: a === f ? null : a, pre: `Lovely one-touch stuff around the box, and ${this.nm(f)} is in.` }); }
    if (k === 'steal') { const f = fin(['ST', 'W', 'AM', 'CM']), v = this.worst(o, ['CB', 'DM'], 5); return this.shot(s, f, U.rng(this.o, .1, .25), { pre: `${this.nm(f)} nicks it off ${this.nm(v)} high up the pitch!`, why: `${this.nm(v)} has low composure (${Math.round(v.p.st[5])}) and the press found him` }); }
    if (k === 'fk') { const f = this.best(s, ['CM', 'AM', 'W', 'ST'], [0, .5, .3, 0, 0, .2]); return this.shot(s, f, .07, { pre: `Free kick in shooting range. ${this.nm(f)} stands over it.`, set: 1 }); }
    s.cor++; const a = mk(['CM', 'AM', 'W']), f = this.aerial(s); return this.shot(s, f, U.rng(this.o, .04, .12), { as: a, pre: `Corner, swung in by ${this.nm(a)}.`, how: 'head', set: 1 });
  }
  aerial(s) { return U.weighted(this.o, this.roles(s, 'CB', 'ST'), p => Math.pow(this.e(s, p, 4) / 50, 3) * (this.has(p, 'Aerial Threat') ? 2 : 1)); }
  // c: as(sist), pre(text), why, how, big (key moment)
  shot(s, f, xg, c = {}) {
    const o = this.S[1 - s.i], g = this.gk(o), head = c.how === 'head';
    const fin = (head ? this.e(s, f, 4) * .5 + this.e(s, f, 1) * .25 + this.e(s, f, 5) * .25 : this.e(s, f, 1) * .62 + this.e(s, f, 5) * .38) + (this.has(f, 'Clinical') ? 5 : 0) + (head && this.has(f, 'Aerial Threat') ? 6 : 0), keep = this.eg(o);
    const p = U.clamp(xg * Math.exp((fin - keep) / 62), .01, .9);
    s.shots++; s.xg += p; this.ball = [U.rng(this.o, .4, .6), s.i ? .07 : .93];
    if (c.as === f) c.as = null;
    if (U.chance(this.o, p)) return this.goal(s, f, c, fin - keep, xg);
    const r = U.next(this.o); f.rt -= .05; this.bump(s.i, 9);
    let t, kind = 'save';
    if (r < .42) { s.on++; if (g) g.rt += .16; t = U.pick(this.o, [`${this.nm(g)} gets a strong hand to it.`, `Straight at ${this.nm(g)}.`, `What a stop from ${this.nm(g)}!`, `${this.nm(g)} smothers it.`]); if (keep - fin > 6) t += ` The better man won that one.`; }
    else if (r < .5) { kind = 'post'; t = 'It cracks against the post and stays out!'; }
    else if (r < .72) { kind = 'block'; const d = this.best(o, ['CB', 'DM', 'FB'], [0, 0, 0, .7, .3, 0]); d.rt += .1; t = `${this.nm(d)} throws himself in front of it.`; }
    else { kind = 'miss'; t = U.pick(this.o, ['Over the bar.', 'Dragged wide.', 'Just past the far post.', 'He snatched at it.']); if (f.ft < 62) t += ' Heavy legs.'; else if (f.p.st[5] < 45) t += ' Not enough composure.'; }
    this.say(kind, s.i, `${c.pre || ''} ${t}`.trim(), { sh: 1, big: c.big }); return false;
  }
  goal(s, f, c, diff, xg) {
    const o = this.S[1 - s.i]; s.goals++; s.on++; f.g++; f.rt += 1; if (c.as) { c.as.as++; c.as.rt += .6; } s.pl.forEach(p => p.rt += .08); o.pl.forEach(p => p.rt -= .08); const g = this.gk(o); if (g) g.rt -= .2;
    // Explain it with the biggest factor in play
    const w = []; if (c.why) w.push([9, c.why]);
    if (diff > 5) w.push([diff * .5, `${this.nm(f)}'s finishing (${Math.round(f.p.st[1])}) was too good for ${g ? this.nm(g) : 'an outfielder in goal'}`]);
    if (this.has(f, 'Clinical') && !c.how) w.push([4, `${this.nm(f)} is Clinical and does not need a second look`]);
    if (c.how === 'head' && f.p.st[4] > 50) w.push([3.5, `${this.nm(f)}'s physical presence (${Math.round(f.p.st[4])}) won the header`]);
    if (c.set) w.push([2, 'the set piece was worked on all week']);
    this.edges(s).forEach(x => w.push([x.v + (x.k === 'att' ? 1 : 0), x.txt]));
    const tired = this.roles(o, 'CB', 'FB', 'DM').sort((a, b) => a.ft - b.ft)[0]; if (tired && tired.ft < 66) w.push([(72 - tired.ft) * .35, `${this.nm(tired)} was too tired to track the run (${Math.round(tired.ft)}% fitness)`]);
    if (o.red) w.push([6, 'the extra man made the space']);
    if ((s.i ? -this.mom : this.mom) > 35) w.push([4, `${s.n} had all the momentum`]);
    if (c.as && this.has(c.as, 'Playmaker')) w.push([3.5, `${this.nm(c.as)} is a natural Playmaker`]);
    w.sort((a, b) => b[0] - a[0]);
    const why = w.length && w[0][0] > 2 ? w[0][1] : `a ${xg < .1 ? 'low' : 'half'}-percentage chance, taken perfectly. That is football`;
    s.scorers.push({ id: f.id, n: this.nm(f), m: this.min, add: this.add, pen: c.pen, as: c.as ? c.as.id : 0 });
    this.mom = U.clamp((s.i ? -1 : 1) * 45 + this.mom * .3, -100, 100);
    this.ball = [.5, s.i ? .02 : .98];
    this.say('goal', s.i, `${c.pre || ''} ${U.pick(this.o, ['GOAL! ', 'It is in! ', 'He scores! ', 'Top corner! '])}${this.nm(f)}${f.g === 2 ? ' has two' : f.g === 3 ? ' has a hat-trick' : ''}!`.trim(), { why, sc: [this.S[0].goals, this.S[1].goals], who: this.nm(f), as: c.as ? this.nm(c.as) : '', big: 1 });
    return true;
  }

  /* ---------- penalties ---------- */
  awardPen(s, o) {
    const d = U.pick(this.o, this.roles(o, 'CB', 'FB', 'DM')), v = U.pick(this.o, this.roles(s, 'ST', 'W', 'AM'));
    this.say('pen', s.i, `${this.nm(d)} catches ${this.nm(v)} in the box. PENALTY to ${s.n}!`, { big: 1 }); this.ball = [.5, s.i ? .12 : .88];
    if (U.chance(this.o, .2)) { d.yc < 1 ? this.book(o, d, `And a booking for ${this.nm(d)}.`) : 0; }
    this.penCards(s, o, false);
  }
  takers(s) { return s.pl.slice().filter(p => this.pos(s, p) !== 'GK' || s.pl.length < 4).sort((a, b) => this.pk(s, b) - this.pk(s, a)); }
  pk(s, p) { return this.e(s, p, 1) * .55 + this.e(s, p, 5) * .45 + (this.has(p, 'Penalty King') ? 14 : 0); }
  penCards(s, o, so, taker) {
    const DIR = ['Left', 'Middle', 'Right'], kick = (t, dir) => {
      if (o.human) {
        const honest = U.chance(this.o, .66), hint = honest ? dir : U.int(this.o, 0, 2);
        return this.card({ side: o.i, kind: 'def', title: so ? 'Shoot-out: your keeper' : 'Penalty against you', text: this.duo ? `${this.nm(t)} has picked his spot. Read his mind.` : `${this.nm(t)} steps up. ${['He is opening his body towards the left.', 'He is staring dead straight at your keeper.', 'His run-up is angled towards the right.'][hint]} Players do bluff.`, opts: DIR.map((d, i) => ({ l: i === 1 ? 'Stand tall' : 'Dive ' + d.toLowerCase(), s: i === 1 ? 'Saves anything down the middle' : 'Cover that corner', go: () => this.penKick(s, o, t, dir, i, so) })) });
      }
      const tell = this.tell === undefined ? -1 : this.tell; this.tell = undefined;
      this.penKick(s, o, t, dir, U.chance(this.o, .6) && tell >= 0 ? tell : U.weighted(this.o, [0, 1, 2], i => [.43, .14, .43][i]), so);
    };
    const pickDir = t => {
      const tell = this.tell = U.weighted(this.o, [0, 1, 2], i => [.4, .2, .4][i]);
      this.card({ side: s.i, kind: 'att', title: `${this.nm(t)} on the spot`, text: o.human ? `Pick your corner. Keep the screen to yourself.` : ['Their keeper is leaning to the left.', 'Their keeper is rooted to his line.', 'Their keeper is shading to the right.'][tell] + ' Where is it going?', secret: o.human, opts: DIR.map((d, i) => ({ l: d, s: i === 1 ? 'Cheeky. Embarrassing if he stays' : 'Into the ' + d.toLowerCase() + ' corner', go: () => kick(t, i) })) });
    };
    if (!s.human) return kick(taker || this.takers(s)[0], U.weighted(this.o, [0, 1, 2], i => [.43, .16, .41][i]));
    if (so && taker) return pickDir(taker);
    const t3 = this.takers(s).slice(0, 3);
    this.card({ side: s.i, kind: 'att', title: 'Penalty! Who takes it?', text: `${s.n} have a penalty in the ${this.min}${this.min > 3 ? 'th' : ''} minute. Choose your man.`, opts: t3.map(t => ({ l: this.nm(t), s: `Shooting ${Math.round(t.p.st[1])}, composure ${Math.round(t.p.st[5])}${this.has(t, 'Penalty King') ? ', Penalty King' : ''}`, go: () => pickDir(t) })) });
  }
  penKick(s, o, t, dir, dive, so) {
    const same = dir === dive, sk = (this.pk(s, t) - this.eg(o)) / 100 + (s.mods.pen || 0) - (o.mods.pen || 0), g = this.gk(o), gn = this.nm(g), dn = ['left', 'middle', 'right'];
    const p = U.clamp((same ? (dir === 1 ? .12 : .4) : .93) + sk * (same ? .8 : .25), .05, .97), ok = U.chance(this.o, p);
    const why = ok ? (same ? `${gn} guessed right, but ${this.nm(t)}'s placement (shooting ${Math.round(t.p.st[1])}) beat him` : `${gn} ${dive === 1 ? 'stood still' : 'went ' + dn[dive]}, the ball went ${dn[dir]}`) : (same ? `${gn} read it and ${dive === 1 ? 'stood his ground' : 'dived ' + dn[dive]}` : `${this.nm(t)} had the keeper beaten and missed the target. Composure: ${Math.round(t.p.st[5])}`);
    if (so) { const P = this.so; P.r[s.i].push(ok ? 1 : 0); this.say(ok ? 'sogoal' : 'somiss', s.i, `${this.nm(t)} ${ok ? 'scores' : 'misses'}. ${this.S[0].sn} ${P.r[0].filter(x => x).length}-${P.r[1].filter(x => x).length} ${this.S[1].sn}.`, { why, big: 1 }); return; }
    s.shots++; s.xg += .76;
    if (ok) { s.shots--; s.xg -= .76; this.S[s.i].shots++; s.xg += .76; s.pens = (s.pens || 0) + 1; this.goal(s, t, { pre: '', why, pen: 1 }, 0, .76); }
    else { if (same) { s.on++; if (g) g.rt += 1; } t.rt -= .8; this.bump(o.i, 28); this.say(same ? 'save' : 'miss', s.i, same ? `SAVED! ${gn} keeps out ${this.nm(t)}!` : `He has put it wide! ${this.nm(t)} cannot believe it.`, { why, big: 1, sh: 1 }); }
  }
  penStep() {
    const P = this.so, n = P.r[0].length + P.r[1].length, h = P.r[0].filter(x => x).length, a = P.r[1].filter(x => x).length, lh = Math.max(0, 5 - P.r[0].length), la = Math.max(0, 5 - P.r[1].length);
    const done = (P.r[0].length <= 5 && P.r[1].length <= 5 && (h > a + la || a > h + lh)) || (P.r[0].length >= 5 && P.r[0].length === P.r[1].length && h !== a);
    if (done) { this.win = h > a ? 0 : 1; this.phase = 'done'; this.say('ft', this.win, `${this.S[this.win].n} win the shoot-out ${Math.max(h, a)}-${Math.min(h, a)}!`, { big: 1 }); return; }
    const si = (n + P.first) % 2, s = this.S[si], tk = this.takers(s), t = tk[P.r[si].length % tk.length]; this.ball = [.5, si ? .12 : .88];
    this.penCards(s, this.S[1 - si], true, t);
  }

  /* ---------- breaks ---------- */
  halfTime() {
    this.half = 2; this.add = 0; this.ball = [.5, .5]; this.say('ht', -1, `Half-time: ${this.S[0].n} ${this.S[0].goals}-${this.S[1].goals} ${this.S[1].n}.`, { sc: 1 });
    this.S.forEach(s => s.pl.forEach(p => p.ft = Math.min(100, p.ft + 3)));
    const q = this.S.filter(s => s.human).map(s => () => this.card(this.talk(s))); this.queue = q; this.nextQ();
  }
  nextQ() { if (this.queue && this.queue.length && !this.pend) this.queue.shift()(); }
  fullTime() {
    const [a, b] = this.S; this.ball = [.5, .5];
    if (a.goals === b.goals && this.cfg.ko) { this.phase = 'pens'; this.so = { r: [[], []], first: U.int(this.o, 0, 1) }; this.say('ht', -1, `${a.goals}-${b.goals} after ninety. It goes to penalties!`, { big: 1 }); return; }
    this.phase = 'done'; this.win = a.goals > b.goals ? 0 : b.goals > a.goals ? 1 : -1; this.say('ft', this.win, `Full-time: ${a.n} ${a.goals}-${b.goals} ${b.n}.`, { big: 1 });
  }

  /* ---------- decision cards ---------- */
  card(c) { this.pend = c; c.min = this.min; }
  choose(i) { this.inputs.push([this.tick, 'c', i]); this.pick(i); }
  pick(i) { const c = this.pend; if (!c) return; this.pend = null; this.cards++; (c.opts[i] || c.opts[0]).go(); if (this.phase === 'play') this.nextQ(); }
  setTac(si, tac) { this.inputs.push([this.tick, 't', si, Object.assign({}, tac)]); this.applyTac(si, tac); }
  applyTac(si, tac) {
    const s = this.S[si], old = s.tac; if (tac.f !== old.f) {
      const pls = s.pl.slice(), slots = D.FORM[tac.f].map((x, i) => i), used = new Set(), pairs = [];
      pls.forEach(pl => slots.forEach(k => pairs.push([W.ovrAs(pl.p, D.FORM[tac.f][k][0]) - (W.pen(pl.p.p, D.FORM[tac.f][k][0]) ? 3 : 0), pl, k]))); pairs.sort((a, b) => b[0] - a[0]);
      const done = new Set(); pairs.forEach(([, pl, k]) => { if (!done.has(pl) && !used.has(k)) { pl.slot = k; done.add(pl); used.add(k); } });
      s.off.forEach(p => p.slot = Math.min(p.slot, 10));
    }
    s.tac = Object.assign({}, tac); this.say('tac', si, `${s.n} switch to ${tac.f}, ${D.PRESS[tac.pr].toLowerCase()}, ${D.TEMPO[tac.te].toLowerCase()}, ${D.WID[tac.wi]}.`);
  }
  userSub(si, outId, inId) { this.inputs.push([this.tick, 's', si, outId, inId]); this.applySub(si, outId, inId); }
  applySub(si, a, b) { const s = this.S[si]; this.doSub(s, s.pl.find(p => p.id === a), s.bench.find(p => p.id === b)); }
  // Rebuild a saved match from its inputs
  static replay(cfg, inputs, tick) {
    const M = new Match(cfg); let i = 0, guard = 0;
    while (guard++ < 2000) {
      while (i < inputs.length && inputs[i][0] === M.tick) { const x = inputs[i]; if (x[1] === 'c' && !M.pend) break; if (x[1] === 'c') M.pick(x[2]); else if (x[1] === 't') M.applyTac(x[2], x[3]); else M.applySub(x[2], x[3], x[4]); i++; }
      if (M.pend || M.phase === 'done' || M.tick >= tick) break; M.step();
    }
    M.inputs = inputs.slice(); return M;
  }

  // Builds an option whose outcome depends on named factors, and explains the result with the decisive one
  opt(s, l, sub, base, f, win, lose, risk) {
    let p = base + (s.mods.dec || 0); f.forEach(x => p += x[0]); p = U.clamp(p, .07, .93);
    const O = { l, s: sub, p, risk, go: () => { if (this.duo && O.duel) return O.duel(); O.res(0); } };
    O.res = adj => {
      const pp = U.clamp(p + adj, .05, .95), ok = U.chance(this.o, pp), so = f.filter(x => x[1]).sort((a, b) => ok ? b[0] - a[0] : a[0] - b[0])[0];
      let why; if (adj <= -.2 && !ok) why = 'they knew exactly what was coming'; else if (adj > 0 && ok) why = 'they were expecting something else entirely'; else if (so && (ok ? so[0] > .015 : so[0] < -.015)) why = ok ? so[1] : so[2]; else why = ok ? (pp < .45 ? 'against the odds, it came off' : 'it was the sensible call and it paid off') : (pp > .55 ? 'the right idea, but football does not care' : 'it was always a gamble');
      this.why = why; ok ? win(why) : lose(why);
    }; return O;
  }
  duel(s, card) { // two-player: the other manager tries to read the choice
    const o = this.S[1 - s.i]; card.secret = true;
    card.opts.forEach((op, i) => op.duel = () => this.card({ side: o.i, kind: 'def', title: 'Read their mind', text: `${s.n}: ${card.title.toLowerCase()}. What are you setting up to stop?`, opts: card.opts.map((q, j) => ({ l: 'Expect: ' + q.l, s: 'Guess right and you probably kill it', go: () => op.res(i === j ? -.3 : .1) })) })); return card;
  }
  moment(pA) {
    let s, att; const hs = this.S.filter(x => x.human); if (!hs.length) return false;
    if (this.duo) { s = this.S[this.duoNext]; this.duoNext = 1 - this.duoNext; if (U.chance(this.o, .22)) { const m = this.manage(s); if (m) { this.card(m); return true; } } this.card(this.duel(s, this.attack(s))); return true; }
    s = hs[0]; const m = U.chance(this.o, .42) && this.manage(s); if (m) { this.card(m); return true; }
    att = U.chance(this.o, U.clamp((s.i ? 1 - pA : pA) + .08, .3, .8)); this.card(att ? this.attack(s) : this.defend(s)); return true;
  }
  cmp(a, b, d = 130) { return U.clamp((a - b) / d, -.22, .22); }
  R(v) { return Math.round(v); }

  attack(s) {
    const o = this.S[1 - s.i], R = this.R, nm = this.nm, x = U.int(this.o, 0, 2), cx = i => i === x ? .17 : -.05, C = .025;
    const st = this.best(s, ['ST', 'W'], [.3, .4, 0, 0, 0, .3]), wg = this.best(s, ['W', 'FB', 'AM'], [.5, 0, .4, 0, 0, .1]), pm = this.best(s, ['AM', 'CM', 'DM'], [0, 0, .7, 0, 0, .3]), sh = this.best(s, ['AM', 'CM', 'W'], [0, .7, 0, 0, 0, .3]), cb = this.worst(o, ['CB'], 0), fb = this.worst(o, ['FB', 'CB'], 0), dm = this.best(o, ['DM', 'CM', 'CB'], [0, 0, 0, .7, 0, .3]), E = (p, i) => this.e(s, p, i), F = (p, i) => this.e(o, p, i);
    const pmk = this.has(pm, 'Playmaker') ? .07 : 0, spd = this.has(st, 'Speedster') ? .08 : 0;
    const lost = (t, ctr) => why => { this.say('miss', s.i, t, { why, big: 1 }); this.bump(1 - s.i, 10); if (ctr && U.chance(this.o, ctr)) { const f = this.best(o, ['ST', 'W'], [.4, .4, 0, 0, 0, .2]); this.shot(o, f, .16, { pre: `And now they break! ${this.nm(f)} is away.`, why: 'the gamble left the back door open', big: 1 }); } };
    const go = (f, xg, pre, as, h = {}) => why => this.shot(s, f, xg, Object.assign({ as, pre, why, big: 1 }, h));
    const tac = (cond, v, a) => [cond ? v : 0, a, ''], tired = [this.cmp(70, fb.ft, 260), `${nm(fb)} is running on fumes (${R(fb.ft)}%)`, ''];
    const list = [];
    list.push([s.tac.te === 2 ? 2 : 1.2, () => ({ title: 'Counter-attack is on', text: [`Three on three, and ${nm(cb)} is backpedalling on his own.`, `They are sprinting back in numbers. No need to force it.`, `Their full-back is stranded upfield. The far side is empty.`][x], opts: [
      this.opt(s, 'Go direct', `${nm(st)} v ${nm(cb)}: pace ${R(E(st, 0))} v ${R(F(cb, 0))}`, .47 + C, [[cx(0), 'the centre-back was isolated', 'there was cover behind'], [this.cmp(E(st, 0), F(cb, 0)) + spd, `${nm(st)}'s pace burned ${nm(cb)}`, `${nm(cb)} had the legs on ${nm(st)}`], tac(o.tac.pr === 2, .06, 'their high line left acres')], go(st, .4, `${nm(pm)} goes long and early. ${nm(st)} is through!`, pm), lost(`The long ball runs through to the keeper.`), 'Bold'),
      this.opt(s, 'Keep it', `${nm(pm)}, passing ${R(E(pm, 2))}`, .6 + C, [[cx(1), 'they had numbers back and we did not panic', 'slowing down let them reset'], [this.cmp(E(pm, 2), F(dm, 3)) + pmk, `${nm(pm)} out-thought ${nm(dm)}`, `${nm(dm)} read every pass`]], go(sh, .22, `We work it patiently. ${nm(sh)} gets the shot away.`, pm), lost(`The moment passes, and so does the ball. Turned over.`), 'Safe'),
      this.opt(s, 'Switch play', `${nm(wg)} on the far side, pace ${R(E(wg, 0))}`, .52 + C, [[cx(2), 'the far side was empty', 'their full-back was waiting'], [this.cmp(E(wg, 0) * .5 + E(wg, 2) * .5, F(fb, 0) * .5 + F(fb, 3) * .5), `${nm(wg)} had too much for ${nm(fb)}`, `${nm(fb)} dealt with ${nm(wg)}`], tired, tac(o.tac.wi === 0, .06, 'they are far too narrow')], go(st, .31, `A raking ball to ${nm(wg)}, who squares it for ${nm(st)}!`, wg), lost(`The switch hangs in the air and is cut out.`, .15), 'Even')] })]);
    list.push([1, () => { s.cor++; const a = this.best(s, ['CB', 'ST'], [0, 0, 0, 0, 1, 0]), big = this.best(o, ['CB', 'ST'], [0, 0, 0, .3, .7, 0]), sp = s.mods.set || 0; return { title: 'Corner in a good spot', text: [`They are marking zonally and the near post is unguarded.`, `Two of them are dozing. Nobody has come out to the short option.`, `All eleven are in the six-yard box. The edge is deserted.`][x], opts: [
      this.opt(s, 'Whip it in', `${nm(a)}, physical ${R(E(a, 4))}`, .44 + sp, [[cx(0), 'nobody picked up the near-post run', 'the near post was covered'], [this.cmp(E(a, 4), F(big, 4)) + (this.has(a, 'Aerial Threat') ? .1 : 0), `${nm(a)} out-muscled ${nm(big)}`, `${nm(big)} won the physical battle`]], go(a, .32, `In it comes. ${nm(a)} rises!`, pm, { how: 'head', set: 1 }), lost(`Headed clear at the first post.`, .12), 'Even'),
      this.opt(s, 'Play it short', `${nm(pm)}, passing ${R(E(pm, 2))}`, .56 + sp, [[cx(1), 'they were half asleep', 'they closed it straight away'], [this.cmp(E(pm, 2), F(dm, 3)) + pmk, `${nm(pm)}'s delivery was perfect`, `${nm(dm)} snuffed it out`]], go(st, .23, `Short, clever, and ${nm(st)} has a sight of goal.`, pm, { set: 1 }), lost(`The short one goes nowhere.`), 'Safe'),
      this.opt(s, 'Pull it to the edge', `${nm(sh)}, shooting ${R(E(sh, 1))}`, .5 + sp, [[cx(2), 'the edge of the box was empty', 'they had a man on the edge'], [this.cmp(E(sh, 1), F(dm, 3)), `${nm(sh)} caught it cleanly`, `${nm(dm)} blocked the lane`]], go(sh, .26, `Rolled back to ${nm(sh)}, first time!`, pm, { set: 1 }), lost(`Charged down on the edge.`, .3), 'Bold')] }; }]);
    list.push([.9, () => ({ title: `${nm(wg)} is one on one`, text: [`${nm(fb)} is flat-footed and square on.`, `The box is filling up and they are not set.`, `${nm(fb)} is showing him inside onto his stronger foot.`][x], opts: [
      this.opt(s, 'Take him on', `Pace ${R(E(wg, 0))} v ${R(F(fb, 0))}`, .46 + C, [[cx(0), `${nm(fb)} was caught square`, `${nm(fb)} was ready for it`], [this.cmp(E(wg, 0), F(fb, 0)) - (this.has(fb, 'Wall') ? .1 : 0), `${nm(wg)} left ${nm(fb)} for dead`, `${nm(fb)} matched him stride for stride`], tired], go(st, .36, `${nm(wg)} skins him and cuts it back!`, wg), lost(`${nm(fb)} stands firm and pinches it.`, .15), 'Bold'),
      this.opt(s, 'Cross early', `Passing ${R(E(wg, 2))}`, .56 + C, [[cx(1), 'the defence was not set', 'they were set and waiting'], [this.cmp(E(wg, 2), this.mean(o, ['CB'], 4)), `it was a gorgeous delivery`, 'their centre-backs ate it up'], tac(s.tac.wi === 2, .05, 'our width made the angle')], go(st, .23, `Early ball from ${nm(wg)}...`, wg, { how: 'head' }), lost(`Overhit. Goal kick.`), 'Safe'),
      this.opt(s, 'Cut inside', `Shooting ${R(E(wg, 1))}`, .52 + C, [[cx(2), 'the full-back opened the door', 'the inside lane was blocked'], [this.cmp(E(wg, 1), F(fb, 3)), `${nm(wg)} bent it round ${nm(fb)}`, `${nm(fb)} defended it brilliantly`]], go(wg, .27, `${nm(wg)} comes inside and shoots!`), lost(`Inside, and straight into traffic.`), 'Even')] })]);
    list.push([.9, () => ({ title: `${nm(st)} is clean through`, text: [`The keeper is off his line and wide.`, `The keeper is still scrambling to his feet.`, `The keeper has rushed out, almost at the edge of the box.`][x], opts: [
      this.opt(s, 'Place it', `Composure ${R(E(st, 5))}`, .6, [[cx(0), 'the far corner was begging', 'the angle was shut'], [this.cmp(E(st, 5), this.eg(o)), `${nm(st)} was ice cold`, `${nm(st)} lacks the composure for that`]], go(st, .46, `${nm(st)} opens up his body...`, pm), lost(`He opens up his body and drags it wide.`), 'Safe'),
      this.opt(s, 'Smash it', `Shooting ${R(E(st, 1))}`, .55, [[cx(1), 'the keeper was not set', 'the keeper was set and big'], [this.cmp(E(st, 1), this.eg(o)), `${nm(st)} has a hammer of a shot`, `the keeper was equal to it`]], go(st, .52, `${nm(st)} puts his laces through it...`, pm), lost(`Smashed. Row Z.`), 'Even'),
      this.opt(s, 'Round the keeper', `Pace ${R(E(st, 0))}`, .43, [[cx(2), 'the keeper had committed himself', 'the keeper never bit'], [this.cmp(E(st, 0), this.e(o, this.gk(o), 0)) + spd, `${nm(st)} was simply too quick`, `the keeper's reflexes were quicker`]], go(st, .8, `${nm(st)} goes round him. Open goal...`, pm), lost(`The keeper gets a hand to the ball. Chance gone.`), 'Bold')] })]);
    list.push([s.tac.te === 0 || o.tac.pr === 0 ? 1.8 : .8, () => ({ title: 'They are camped in their box', text: [`There is a gap between the centre-backs, but only for a second.`, `They keep backing off. Nobody is closing the ball down.`, `They are shuffling across to the ball. The weak side is unguarded.`][x], opts: [
      this.opt(s, 'Thread it through', `${nm(pm)}, passing ${R(E(pm, 2))}`, .42 + C, [[cx(0), 'the gap was there', 'the gap had closed'], [this.cmp(E(pm, 2), F(dm, 3)) + pmk, `${nm(pm)} has eyes in the back of his head`, `${nm(dm)} intercepted it`]], go(st, .43, `${nm(pm)} finds the needle's eye. ${nm(st)}!`, pm), lost(`Cut out, and they can break.`, .22), 'Bold'),
      this.opt(s, 'Shoot from range', `${nm(sh)}, shooting ${R(E(sh, 1))}`, .58 + C, [[cx(1), 'nobody closed him down', 'they flew out to block'], [this.cmp(E(sh, 1), F(dm, 3)), `${nm(sh)} hits a beautiful ball`, `${nm(dm)} got in the way`]], go(sh, .19, `${nm(sh)} has a pop from distance...`), lost(`Blocked before it got going.`), 'Safe'),
      this.opt(s, 'Work it wide', `${nm(wg)}, passing ${R(E(wg, 2))}`, .52 + C, [[cx(2), 'the weak side was wide open', 'they had slid across in time'], [this.cmp(E(wg, 2), F(fb, 3)), `${nm(wg)} picked the right pass`, `${nm(fb)} blocked the cross`], tac(s.tac.wi === 2, .06, 'our width stretched them')], go(st, .3, `Out to ${nm(wg)}, back across goal for ${nm(st)}!`, wg), lost(`Out for a throw. The pressure fizzles.`), 'Even')] })]);
    list.push([s.tac.pr === 2 ? 1.8 : .4, () => { const v = this.worst(o, ['CB', 'DM', 'FB'], 5); return { title: `${nm(v)} is dawdling on the ball`, text: [`Heavy touch. He has not looked up.`, `He is looking for the pass into midfield, and only that pass.`, `He is calm, and he wants you to come. It smells like bait.`][x], opts: [
      this.opt(s, 'Hunt him down', `Physical ${R(E(st, 4))} v composure ${R(F(v, 5))}`, .46 + C, [[cx(0), 'his touch let him down', 'he saw it coming'], [this.cmp(E(st, 4), F(v, 5)), `your press won the ball because ${nm(v)} has low composure (${R(v.p.st[5])})`, `${nm(v)} is too composed (${R(v.p.st[5])}) to rattle`], tac(s.tac.pr === 2, .07, 'the whole team pressed as one')], go(st, .42, `${nm(st)} robs him! Bearing down on goal...`), lost(`He rolls out of it, and we are exposed.`, .4), 'Bold'),
      this.opt(s, 'Cut the lane', `${nm(pm)}, composure ${R(E(pm, 5))}`, .55 + C, [[cx(1), 'he only had one pass and we took it away', 'he had other options'], [this.cmp(E(pm, 5), F(v, 2)), `${nm(pm)} read him like a book`, `${nm(v)}'s passing (${R(v.p.st[2])}) beat the trap`]], go(sh, .25, `Intercepted! ${nm(sh)} shoots early.`, pm), lost(`He finds the pass anyway.`), 'Even'),
      this.opt(s, 'Hold the shape', 'Stay compact, wait for the mistake', .68, [[cx(2), 'it was bait, and we did not bite', 'he had all day']], why => { this.fx.push({ side: s.i, k: 'def', v: 4, till: this.min + 15 }); this.bump(s.i, 14); this.say('good', s.i, 'Nothing on, so he goes backwards. The crowd likes it. Defence is tighter for 15 minutes.', { why, big: 1 }); }, lost('He strides forward unopposed and they build.'), 'Safe')] }; }]);
    const c = U.weighted(this.o, list.filter((l, i) => !s.used['k' + i] ? (l.i = i, 1) : 0).concat(list.every((l, i) => s.used['k' + i]) ? list : []), l => l[0]); if (c.i !== undefined) s.used['k' + c.i] = 1;
    return Object.assign({ side: s.i, kind: 'att' }, c[1]());
  }

  defend(s) {
    const o = this.S[1 - s.i], R = this.R, nm = this.nm, x = U.int(this.o, 0, 2), cx = i => i === x ? .17 : -.05;
    const f = this.best(o, ['ST', 'W'], [.4, .4, 0, 0, 0, .2]), d = this.best(s, ['CB'], [.2, 0, 0, .6, 0, .2]), m = this.best(s, ['DM', 'CM'], [0, 0, 0, .7, .3, 0]), sl = this.worst(s, ['CB', 'FB'], 5), E = (p, i) => this.e(s, p, i), F = (p, i) => this.e(o, p, i);
    const ok = (t, ctr) => why => { this.say('good', s.i, t, { why, big: 1 }); this.bump(s.i, 14); d.rt += .15; if (ctr && U.chance(this.o, ctr)) { const a = this.best(s, ['ST', 'W'], [.5, .3, 0, 0, 0, .2]); this.shot(s, a, .24, { pre: `And we break! ${nm(a)} is clear.`, why: 'the clearance caught them upfield', big: 1 }); } };
    const bad = (t, xg, h = {}) => why => this.shot(o, h.f || f, xg, Object.assign({ pre: t, why, big: 1 }, h));
    const L = [];
    L.push([1.3, () => ({ title: 'They are breaking, three on two', text: [`${nm(f)} has the ball at halfway. The referee has been lenient.`, `Their runners are going early. The linesman is level.`, `${nm(m)} is only five yards behind and gaining.`][x], opts: [
      this.opt(s, 'Tactical foul', `${nm(m)} takes one for the team`, .74, [[cx(0), 'the referee let it go lightly', 'the referee was watching']], why => { this.book(s, m, `${nm(m)} hauls ${nm(f)} down.`); this.say('good', s.i, 'The attack is dead.', { why, big: 1 }); }, why => { this.book(s, m, `${nm(m)} hauls ${nm(f)} down.`); const t = this.best(o, ['AM', 'CM', 'W'], [0, .6, .2, 0, 0, .2]); this.shot(o, t, .13, { pre: `Free kick in a horrible place. ${nm(t)}...`, why, set: 1, big: 1 }); }, 'Safe'),
      this.opt(s, 'Play offside', `${nm(sl)} holds the line, composure ${R(E(sl, 5))}`, .47, [[cx(1), 'their runners went too early', 'they timed the run perfectly'], [this.cmp(E(sl, 5), F(f, 5)), `${nm(sl)} kept his head`, `${nm(sl)} lost his nerve and played him on`]], ok('Flag up! Brave, brave defending.', .4), bad(`The trap fails. ${nm(f)} is clean through!`, .5), 'Bold'),
      this.opt(s, 'Sprint back', `${nm(m)} v ${nm(f)}: pace ${R(E(m, 0))} v ${R(F(f, 0))}`, .56, [[cx(2), 'he was close enough to catch him', 'he had too much ground to make up'], [this.cmp(E(m, 0), F(f, 0)), `${nm(m)} had the legs`, `${nm(f)} was too quick`], [this.cmp(m.ft, 78, 200), 'fresh legs made the difference', `${nm(m)} was too tired (${R(m.ft)}%)`]], ok(`${nm(m)} gets back and nicks it off his toe!`, .15), bad(`Nobody can catch ${nm(f)}.`, .33), 'Even')] })]);
    L.push([1, () => { o.cor++; const a = this.best(o, ['CB', 'ST'], [0, 0, 0, 0, 1, 0]), b = this.best(s, ['CB', 'ST'], [0, 0, 0, .3, .7, 0]), g = this.gk(s) || d, sp = (s.mods.set || 0) * .5; return { title: 'Corner to defend', text: [`${nm(a)} has wandered forward and is pointing at the back post.`, `They have loaded the six-yard box and are crowding your keeper.`, `They have sent nearly everyone up. Only one man is back.`][x], opts: [
      this.opt(s, 'Man-mark', `${nm(b)} on ${nm(a)}: physical ${R(E(b, 4))} v ${R(F(a, 4))}`, .57 + sp, [[cx(0), 'we knew exactly who it was going to', 'he was blocked off by a runner'], [this.cmp(E(b, 4), F(a, 4)), `${nm(b)} won the duel`, `${nm(a)} is a beast in the air`]], ok(`${nm(b)} heads it away with authority.`, .1), bad(`${nm(a)} shakes his marker...`, .3, { f: a, how: 'head', set: 1 }), 'Even'),
      this.opt(s, 'Keeper claims it', `${nm(g)}, command ${R(E(g, 4))}`, .55 + sp, [[cx(1), 'he took charge of his box', 'there was too much space to cover'], [this.cmp(E(g, 4), F(a, 4)), `${nm(g)} commands his area`, `${nm(g)} came and got nowhere near it`]], ok(`${nm(g)} plucks it out of the sky.`, .25), bad(`He flaps at it! ${nm(a)} has an open goal...`, .5, { f: a, how: 'head', set: 1 }), 'Even'),
      this.opt(s, 'Leave two up', 'Fewer defenders, big counter chance', .47 + sp, [[cx(2), 'they had nobody at home', 'we were short in the box'], [this.cmp(E(d, 3), F(a, 4)), `${nm(d)} did the work of two`, 'we were outnumbered in the box']], ok(`Cleared, and it is two on one!`, .85), bad(`We are short at the back and ${nm(a)} is free!`, .38, { f: a, how: 'head', set: 1 }), 'Bold')] }; }]);
    L.push([1, () => { const pm = this.best(o, ['AM', 'CM', 'DM'], [0, 0, .7, 0, 0, .3]); const eff = (k, v, t, w) => why => { this.fx.push({ side: s.i, k, v, till: this.min + 25 }); this.bump(s.i, v > 0 ? 14 : -14); this.say(v > 0 ? 'good' : 'miss', s.i, t, { why, big: 1 }); }; return { title: `${nm(pm)} is running the game`, text: [`He drops into the same pocket every time.`, `He is only ever looking for his left winger.`, `He floats about, but he hates physical contact.`][x], opts: [
      this.opt(s, 'Man-mark him', `${nm(m)}, defending ${R(E(m, 3))}`, .52, [[cx(0), 'he kept turning up in the same place', 'he dragged our man all over'], [this.cmp(E(m, 3), F(pm, 2)), `${nm(m)} followed him everywhere`, `${nm(pm)} is simply better`]], eff('def', 7, `${nm(m)} has him in his pocket. Defence +7 for 25 minutes.`), eff('mid', -5, `He pulls ${nm(m)} out of position. Midfield -5 for 25 minutes.`), 'Even'),
      this.opt(s, 'Block the passes', 'Take away his options', .6, [[cx(1), 'he only had one idea', 'he just found someone else'], [this.cmp(this.mean(s, ['CM', 'DM', 'AM'], 5), F(pm, 2)), 'our midfield stayed switched on', 'he picked us apart anyway']], eff('def', 4, 'He is passing sideways now. Defence +4 for 25 minutes.'), eff('mid', -3, 'He finds the gaps. Midfield -3 for 25 minutes.'), 'Safe'),
      this.opt(s, 'Rough him up', `${nm(m)}, physical ${R(E(m, 4))}`, .46, [[cx(2), 'he does not fancy it', 'he just laughed it off'], [this.cmp(E(m, 4), F(pm, 4)), `${nm(m)} let him know he was there`, `${nm(pm)} can look after himself`]], eff('mid', 8, `Two crunching tackles and he goes missing. Midfield +8 for 25 minutes.`), why => { this.book(s, m, `${nm(m)} goes straight through ${nm(pm)}.`); eff('mid', -3, 'And it has only fired them up. Midfield -3.')(why); }, 'Bold')] }; }]);
    L.push([1.1, () => ({ title: `${nm(f)} is running at you`, text: [`He has taken a heavy touch in the area.`, `He keeps checking onto his right. He wants the shot.`, `He is looking for the overlap, but it has not arrived.`][x], opts: [
      this.opt(s, 'Dive in', `${nm(d)}, defending ${R(E(d, 3))}`, .47, [[cx(0), 'the heavy touch gave him the chance', 'there was no touch to attack'], [this.cmp(E(d, 3), F(f, 0)) + (this.has(d, 'Wall') ? .1 : 0), `${nm(d)}'s timing was perfect`, `${nm(f)} was too sharp`]], ok(`Crunching tackle from ${nm(d)}! The place erupts.`, .4), why => { if (U.chance(this.o, .28)) { this.say('miss', s.i, `He dives in and catches him.`, { why }); this.awardPen(o, s); } else bad(`He dives in and is beaten!`, .42)(why); }, 'Bold'),
      this.opt(s, 'Block the shot', `Physical ${R(E(d, 4))}`, .55, [[cx(1), 'he only wanted the shot', 'he saw the block coming'], [this.cmp(E(d, 4), F(f, 1)), `${nm(d)} threw his whole body at it`, `${nm(f)} shoots through a crowd`]], ok(`Blocked! ${nm(d)} takes it in the ribs.`, .1), bad(`He shifts it and shoots...`, .3), 'Even'),
      this.opt(s, 'Show him wide', `Pace ${R(E(d, 0))} v ${R(F(f, 0))}`, .62, [[cx(2), 'he had no support out there', 'the overlap arrived'], [this.cmp(E(d, 0), F(f, 0)), `${nm(d)} stayed with him`, `${nm(f)} went past him anyway`]], ok(`Ushered into the corner. Goal kick.`), bad(`He gets the cross away...`, .22, { how: 'head' }), 'Safe')] })]);
    L.push([this.min > 55 ? 1.2 : .5, () => ({ title: 'You are under siege', text: [`They have pushed everyone up. There is nobody at the back.`, `They are pressing in ones and twos, not together.`, `Legs are heavy and heads are down. The team needs a breather.`][x], opts: [
      this.opt(s, 'Launch it long', `Counter with ${nm(this.best(s, ['ST', 'W'], [1, 0, 0, 0, 0, 0]))}`, .5, [[cx(0), 'they had left nobody back', 'they had cover back there'], [this.cmp(this.mean(s, ['ST', 'W'], 0), this.mean(o, ['CB'], 0)), 'our pace up front scared them', 'their centre-backs mopped it up']], ok('Over the top, and they have to turn and run!', .7), bad('It comes straight back, faster.', .26), 'Bold'),
      this.opt(s, 'Play out', `Back line passing ${R(this.mean(s, ['CB', 'FB', 'DM'], 2))}`, .5, [[cx(1), 'their press was all over the place', 'their press was organised'], [this.cmp(this.mean(s, ['CB', 'FB', 'DM'], 5), this.mean(o, ['ST', 'W', 'AM'], 4)), 'our back line has the composure for it', `${nm(sl)} panicked on the ball (composure ${R(sl.p.st[5])})`]], why => { this.fx.push({ side: s.i, k: 'mid', v: 6, till: this.min + 15 }); ok('Eighteen passes. They are chasing shadows. Midfield +6 for 15 minutes.')(why); }, bad(`${nm(sl)} gives it away on the edge of the box!`, .42), 'Even'),
      this.opt(s, 'Slow it down', 'Goal kicks, throw-ins, boot laces', .66, [[cx(2), 'everyone needed that breather', 'the referee is wise to it']], why => { s.pl.forEach(p => p.ft = Math.min(100, p.ft + 5)); this.say('good', s.i, 'Their crowd is furious. Your team gets its breath back. Fitness +5.', { why, big: 1 }); this.mom *= .3; }, bad('They take the quick throw while we are dawdling...', .2), 'Safe')] })]);
    const c = U.weighted(this.o, L.map((l, i) => [l[0] * (s.used['d' + i] ? .1 : 1), l[1], i]), l => l[0]); s.used['d' + c[2]] = 1;
    return Object.assign({ side: s.i, kind: 'def' }, c[1]());
  }

  injCard(s, inj) {
    const b = s.bench.slice().sort((a, c) => W.ovrAs(c.p, this.pos(s, inj)) - W.ovrAs(a.p, this.pos(s, inj))).slice(0, 2);
    const opts = b.map(x => ({ l: `${this.nm(x)} on`, s: `${x.p.p}, rated ${Math.round(W.ovrAs(x.p, this.pos(s, inj)))} there`, go: () => this.doSub(s, inj, x) }));
    opts.push({ l: 'Strap him up', s: 'Plays on at half power. May get worse', risk: 'Bold', go: () => { inj.ft = Math.min(inj.ft, 45); inj.buff -= 12; inj.worse = true; this.say('txt', s.i, `${this.nm(inj)} grimaces and carries on.`); } });
    return { side: s.i, kind: 'man', title: `${this.nm(inj)} is hurt`, text: `The physio looks at the bench and shakes his head.`, opts };
  }
  manage(s) {
    const o = this.S[1 - s.i], d = s.goals - o.goals, L = [], nm = this.nm, say = (t, txt, why) => this.say(t, s.i, txt, { why, big: 1 });
    const buff = (k, v, n) => this.fx.push({ side: s.i, k, v, till: this.min + n });
    const tired = s.pl.filter(p => this.pos(s, p) !== 'GK').sort((a, b) => a.ft - b.ft)[0];
    if (this.min > 48 && tired && tired.ft < 78 && s.subs > 0 && !s.used.tir) { const inn = this.subFor(s, tired); if (inn && inn.p.p !== 'GK') L.push([3, () => { s.used.tir = 1; return { title: `${nm(tired)} is blowing hard`, text: `${Math.round(tired.ft)}% fitness, match rating ${tired.rt.toFixed(1)}. ${tired.rt > 7 ? 'But he has been your best player.' : 'He has faded badly.'}`, opts: [
      { l: `Bring on ${nm(inn)}`, s: `Rated ${Math.round(W.ovrAs(inn.p, this.pos(s, tired)))} there, ${Math.round(inn.ft)}% fit${this.has(inn, 'Super Sub') ? ', Super Sub' : ''}`, risk: 'Safe', go: () => { this.doSub(s, tired, inn); inn.buff += 3; this.bump(s.i, 8); } },
      this.opt(s, 'Keep him on', `Composure ${Math.round(tired.p.st[5])}`, .5, [[this.cmp(tired.p.st[5], 50), `${nm(tired)} has the mentality to dig in`, `${nm(tired)} had nothing left`], [tired.rt > 7 ? .12 : -.08, 'form is form', 'it was not his day']], why => { tired.buff += 9; tired.ft += 6; say('good', `${nm(tired)} finds a second wind. +9% for the rest of the match.`, why); }, why => { tired.buff -= 10; tired.rt -= .4; say('miss', `${nm(tired)} is walking. -10% for the rest of the match.`, why); }, 'Bold'),
      { l: 'Slow the tempo', s: 'The whole team rests, but you lose bite', risk: 'Even', go: () => { s.pl.forEach(p => p.ft = Math.min(100, p.ft + 6)); buff('att', -4, 12); say('txt', 'You signal to calm it down. Fitness +6, attack -4 for 12 minutes.'); } }] }; }]); }
    const yc = s.pl.find(p => p.yc === 1 && this.pos(s, p) !== 'GK'); if (yc && s.subs > 0 && !s.used.yc && this.min > 25) L.push([1.6, () => { s.used.yc = 1; const inn = this.subFor(s, yc), hot = this.has(yc, 'Hothead'); return { title: `${nm(yc)} is on a tightrope`, text: `He is on a yellow${hot ? ', he is a Hothead,' : ''} and he has just had a word from the referee.`, opts: [
      { l: `Take him off`, s: `${nm(inn)} comes on`, risk: 'Safe', go: () => this.doSub(s, yc, inn) },
      this.opt(s, 'Calm him down', `Composure ${Math.round(yc.p.st[5])}`, .74, [[this.cmp(yc.p.st[5], 50) - (hot ? .2 : 0), 'he listened', 'his temper got the better of him']], why => { yc.buff += 2; say('good', `${nm(yc)} nods and gets on with it.`, why); }, why => { this.say('red', s.i, `${nm(yc)} flies into another one. Second yellow, and he is gone!`, { why, big: 1 }); s.yel++; this.sendOff(s, yc); }, 'Even'),
      this.opt(s, 'Tell him to get stuck in', 'Big lift if he stays on', .58, [[hot ? -.2 : 0, '', 'you gave a Hothead permission']], why => { buff('mid', 7, 25); say('good', 'He wins everything. Midfield +7 for 25 minutes.', why); }, why => { this.say('red', s.i, `${nm(yc)} takes you literally. Second yellow, off!`, { why, big: 1 }); s.yel++; this.sendOff(s, yc); }, 'Bold')] }; }]);
    if (this.min >= 62 && d < 0 && !s.used.chase) L.push([4, () => { s.used.chase = 1; const cb = this.best(s, ['CB'], [0, 0, 0, 0, 1, 0]); return { title: `${-d} down, time running out`, text: `${o.n} are ${o.tac.pr === 0 ? 'sitting very deep' : 'still leaving gaps'}. The bench is looking at you.`, opts: [
      { l: `${nm(cb)} up front`, s: 'Attack +10, defence -9 to the end', risk: 'Bold', go: () => { buff('att', 10, 60); buff('def', -9, 60); this.bump(s.i, 18); say('txt', `${nm(cb)} jogs up front, grinning. This is going to be chaos.`); } },
      { l: 'Turn the screw', s: 'Attack +5, midfield +2, defence -3', risk: 'Even', go: () => { buff('att', 5, 60); buff('mid', 2, 60); buff('def', -3, 60); this.bump(s.i, 10); say('txt', 'Everyone steps up ten yards.'); } },
      { l: 'Keep the shape', s: 'Trust the plan. Calm heads', risk: 'Safe', go: () => { s.pl.forEach(p => p.buff += 1.5); say('txt', 'No panic. Everybody plays 1.5% better for the calm.'); } }] }; }]);
    if (this.min >= 68 && d > 0 && d < 3 && !s.used.hold) L.push([3.5, () => { s.used.hold = 1; return { title: 'Protect it, or kill it off?', text: `${d === 1 ? 'One goal in it' : 'Two up'} with ${90 - this.min} to play. ${o.tac.te === 2 ? 'They are going long at every chance.' : 'They are trying to pass their way through.'}`, opts: [
      { l: 'Park the bus', s: `Defence +9, attack -9${o.tac.te === 2 ? '' : '. Patient sides can pick it apart'}`, risk: 'Safe', go: () => { buff('def', o.tac.te === 2 ? 11 : 6, 60); buff('att', -9, 60); this.bump(s.i, -8); say('txt', `Ten men behind the ball. ${o.tac.te === 2 ? 'Perfect against long balls.' : 'They have time to probe, though.'}`); } },
      { l: 'Keep the ball', s: `Midfield +6. Passing ${Math.round(this.mean(s, ['CM', 'DM', 'AM'], 2))}`, risk: 'Even', go: () => { buff('mid', 6, 60); say('txt', 'Pass, move, make them chase it.'); } },
      { l: 'Go for the throat', s: 'Attack +7, defence -4', risk: 'Bold', go: () => { buff('att', 7, 60); buff('def', -4, 60); this.bump(s.i, 14); say('txt', 'You wave them forward. The crowd roars.'); } }] }; }]);
    if (this.cfg.derby && !s.used.dby) L.push([3, () => { s.used.dby = 1; const h = U.pick(this.o, this.roles(s, 'CM', 'DM', 'CB', 'ST')); return { title: 'It is kicking off on the touchline', text: `${nm(h)} is nose to nose with half their team. The derby is boiling over.`, opts: [
      this.opt(s, 'Fire them up', 'Ride the emotion', .54, [[this.has(h, 'Hothead') ? -.15 : .04, 'they fed off it', `${nm(h)} lost his head`]], why => { buff('att', 6, 30); buff('mid', 4, 30); this.bump(s.i, 32); say('good', 'They come out snarling. Attack +6, midfield +4 for 30 minutes.', why); }, why => { this.book(s, h, `${nm(h)} shoves one of them over.`); this.bump(s.i, -12); if (h.yc < 2) say('miss', 'Not that fired up.', why); }, 'Bold'),
      { l: 'Pull him away', s: 'Keep eleven on the pitch', risk: 'Safe', go: () => { s.pl.forEach(p => p.buff += 1); say('good', 'Cool heads. Everyone plays 1% better.'); } },
      this.opt(s, 'Work the referee', 'Ask for a card for them', .42, [[.05, 'he had a good view of it', 'he has heard it all before']], why => { this.book(o, U.pick(this.o, this.roles(o, 'CB', 'DM', 'FB')), 'The referee has had enough of them.'); this.bump(s.i, 12); }, why => { this.bump(s.i, -8); say('miss', 'He waves you away. You look a bit silly.', why); }, 'Even')] }; }]);
    if (!L.length) return null; return Object.assign({ side: s.i, kind: 'man' }, U.weighted(this.o, L, l => l[0])[1]());
  }
  talk(s) {
    const o = this.S[1 - s.i], d = s.goals - o.goals, lead = s.pl.find(p => this.has(p, 'Leader')), ht = (s.mods.ht || 0) + (lead ? .08 : 0), mo = U.avg(s.pl.map(p => p.p.mo)), ld = lead ? [.08, `${this.nm(lead)} is a Leader and backed every word`, ''] : [0, '', ''];
    const ok = (v, t) => why => { s.pl.forEach(p => p.buff += v); this.bump(s.i, 15); this.say('good', s.i, `${t} Team +${v}% in the second half.`, { why, big: 1 }); }, no = (v, t) => why => { s.pl.forEach(p => p.buff -= v); this.say('miss', s.i, `${t} Team -${v}% in the second half.`, { why, big: 1 }); };
    const good = d > 0 || (d === 0 && s.xg > o.xg);
    return { side: s.i, kind: 'man', title: 'Half-time team talk', text: `${d > 0 ? `You lead ${s.goals}-${o.goals}` : d < 0 ? `You trail ${o.goals}-${s.goals}` : `It is ${s.goals}-${s.goals}`}. ${good ? 'They have played well.' : d < 0 && s.xg > o.xg ? 'You have been the better side, somehow.' : 'It has been flat.'} The dressing room is ${mo > 72 ? 'buzzing' : mo > 52 ? 'steady' : 'low on belief'}.`, opts: [
      this.opt(s, 'Praise them', 'Best when they deserve it', .56 + ht, [[good ? .22 : -.22, 'they had earned it', 'they knew it was not true'], ld], ok(3, 'Smiles all round.'), no(2, 'Complacency creeps in.'), 'Safe'),
      this.opt(s, 'Stay calm, fix details', 'Works in most rooms', .66 + ht, [[mo < 52 ? .1 : 0, 'nervous players needed clarity', ''], ld], ok(2, 'Heads nod. The plan is clear.'), no(1, 'Half of them were not listening.'), 'Safe'),
      this.opt(s, 'Hairdryer', 'High risk, high reward', .46 + ht, [[good ? -.25 : .16, 'they needed a kick', 'they did not deserve that'], [mo < 50 ? -.15 : .05, 'this group can take it', 'morale was too fragile for shouting'], ld], ok(5, 'Cups fly. So do they.'), no(4, 'Silence. The wrong kind.'), 'Bold')] };
  }
}
