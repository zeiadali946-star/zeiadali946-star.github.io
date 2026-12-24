/* GAFFER - career rules: seasons, money, transfers, development, board */
const K = {
  CUPAT: [1, 3, 6, 9, 12, 17],
  my(C) { return C.clubs[C.me]; },
  div(C) { return K.my(C).div; },
  P(C, id) { return K.my(C).sq.find(p => p.id === id); },
  fx(C) { const r = {}; [...C.perks.map(id => D.PERKS.find(p => p.id === id)), ...C.staff.map(id => D.STAFF.find(p => p.id === id))].forEach(p => { if (p) for (const k in p.fx) r[k] = (r[k] || 0) + p.fx[k]; }); return r; },
  news(C, t, ic = 'note') { C.news.unshift({ t, ic, s: C.season, i: C.i }); C.news.length = Math.min(C.news.length, 30); },

  /* ---------- new run ---------- */
  startClubs(seed, n) {
    const o = { s: seed }, used = new Set(), sit = U.shuffle(o, D.SITU).slice(0, n);
    return sit.map(s => { let t; do { t = U.pick(o, D.TOWN1) + U.pick(o, D.TOWN2); } while (used.has(t)); used.add(t); return { n: t + ' ' + U.pick(o, D.CLUB2), town: t, sn: t.slice(0, 3).toUpperCase(), col: U.pick(o, D.COLS).slice(), bd: BADGE.make(o), situ: s.id }; });
  },
  world(seed, pick) {
    const C = { v: 1, mode: 'career', rng: { s: seed | 0 }, ids: { n: 1 }, season: 1, i: 0, clubs: [], me: 30, perks: [], staff: [], news: [], inbox: [], market: [], acad: [], hist: [], seen: [], conf: 60, rep: 10, train: 'fit', run: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, tr: [], promo: 0, dw: 0 }, live: null, over: null, ult: null, lp: 0 };
    const o = C.rng, used = new Set([pick.town]);
    for (let d = 0; d < 4; d++) for (let k = 0; k < 10; k++) C.clubs.push(W.club(o, C.ids, d, D.DIVS[d].str + (4.5 - k) * .75 + U.rng(o, -1, 1), used));
    const m = C.clubs[30], st = D.SITU.find(s => s.id === pick.situ) || D.SITU[0];
    Object.assign(m, { n: pick.n, town: pick.town, sn: pick.sn, col: pick.col, bd: pick.bd, sq: W.squad(o, C.ids, 46 + st.str), fac: { sta: 1, tra: 1, med: 1, sco: 1, aca: 1 }, money: st.cash, st: { f: '4-4-2', pr: 1, te: 1, wi: 1 } });
    C.conf = st.conf;
    if (st.stad) m.fac.sta = 2;
    if (st.old) m.sq.forEach((p, i) => { if (i % 2 === 0) { p.a = U.int(o, 31, 34); p.pot = W.ovr(p); } });
    if (st.kids) ['ST', 'CM', 'W'].forEach((pos, i) => { const p = W.player(o, C.ids.n++, pos, 46 + i, 17 + i % 2, { pot: U.rng(o, 74, 84) }); p.home = 1; m.sq.splice(m.sq.findIndex(q => q.p === pos), 1, p); });
    for (let i = 0; i < 40; i += 2) { C.clubs[i].riv = i + 1; C.clubs[i + 1].riv = i; }
    C.clubs[31].town = m.town; C.clubs[31].n = m.town + ' ' + U.pick(o, D.CLUB2.filter(x => !m.n.endsWith(x))); C.clubs[31].sn = m.sn.slice(0, 2) + C.clubs[31].n.split(' ')[1][0]; // same-town rival
    return C;
  },
  newCareer(seed, mgr, pick, perks, leg) {
    const C = K.world(seed, pick), m = K.my(C), o = C.rng; C.mgr = mgr; C.perks = perks.slice(); C.situ = pick.situ;
    if (leg.includes('egg1')) m.money += 120; if (leg.includes('egg2')) m.money += 250; if (leg.includes('scouts')) m.fac.sco = 2; if (leg.includes('med')) m.fac.med = 2; if (leg.includes('train')) m.fac.tra = 2;
    K.startSeason(C);
    if (leg.includes('kid')) { const p = W.player(o, C.ids.n++, U.pick(o, ['ST', 'W', 'AM', 'CM', 'CB']), 45, 16, { pot: U.rng(o, 80, 90) }); p.home = 1; p.wk = 1; C.acad.push(p); }
    if (leg.includes('staff')) C.pickStaff = K.staff3(C);
    K.news(C, `${mgr} is the new gaffer at ${m.n}. ${D.SITU.find(s => s.id === pick.situ).d}`, 'club');
    K.prep(C); return C;
  },
  staff3(C) { return U.shuffle(C.rng, D.STAFF.filter(s => !C.staff.includes(s.id))).slice(0, 3).map(s => s.id); },

  /* ---------- season ---------- */
  fixtures(o, ids) {
    const t = U.shuffle(o, ids), n = t.length, R = [];
    for (let r = 0; r < n - 1; r++) { const g = []; for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; g.push((r + i) % 2 ? [a, b] : [b, a]); } R.push(g); t.splice(1, 0, t.pop()); }
    return R.concat(R.map(g => g.map(([a, b]) => [b, a])));
  },
  startSeason(C) {
    const o = C.rng; C.i = 0; C.divs = [0, 1, 2, 3].map(d => C.clubs.map((c, i) => i).filter(i => C.clubs[i].div === d));
    C.fix = C.divs.map(ids => K.fixtures(o, ids)); C.tab = {}; C.clubs.forEach((c, i) => C.tab[i] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, f: '' });
    C.cal = []; for (let r = 0; r < 18; r++) { C.cal.push({ t: 'L', r }); const c = K.CUPAT.indexOf(r); if (c >= 0) C.cal.push({ t: 'C', r: c }); }
    C.cup = { alive: C.clubs.map((c, i) => i), ties: null, out: false, won: false };
    C.clubs.forEach(c => c.sq.forEach(p => { p.s = { ap: 0, g: 0, as: 0, rt: 0 }; p.yc = 0; }));
    C.ss = { w: 0, d: 0, l: 0, cs: 0, spent: 0, sold: 0 }; C.market = []; C.ult = null; C.warn = 0;
    const m = K.my(C); if (C.clubs[m.riv].div !== m.div) { const c = C.divs[m.div].filter(i => i !== C.me); m.riv = U.pick(o, c); if (C.season > 1) K.news(C, `New division, new enemy: ${C.clubs[m.riv].n} have been winding you up all summer. Those are your derbies now.`, 'fire'); }
    K.setTarget(C); K.market(C, true); C.reports = K.maxReports(C);
  },
  setTarget(C) {
    const ds = C.divs[K.div(C)].map(i => [W.str(C.clubs[i]), i]).sort((a, b) => b[0] - a[0]), rk = ds.findIndex(x => x[1] === C.me) + 1;
    C.target = U.clamp(rk + (C.conf > 65 ? 1 : 0) - (C.situ === 'rich' && C.season === 1 ? 2 : 0), 1, 8);
  },
  table(C, d) { return C.divs[d].slice().sort((a, b) => { const x = C.tab[a], y = C.tab[b]; return y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || a - b; }); },
  pos(C) { return K.table(C, K.div(C)).indexOf(C.me) + 1; },
  window(C) { return C.mode === 'career' && (C.i <= 5 || (C.i >= 12 && C.i <= 16)); },
  maxReports(C) { return 2 + K.my(C).fac.sco + (K.fx(C).scout || 0); },

  // Draw cup rounds until we reach a match the player is involved in
  prep(C) {
    while (C.i < C.cal.length) {
      const e = C.cal[C.i];
      if (e.t === 'L') break;
      if (!C.cup.ties || C.cup.r !== e.r) K.draw(C, e.r);
      if (C.cup.ties.some(t => t.includes(C.me))) break;
      K.playCup(C, null); C.i++;
    }
    C.mseed = U.int(C.rng, 1, 2e9); C.live = null;
    if (C.i < C.cal.length) K.fixXI(C); else if (C.mode === 'career') { C.done = 1; } else C.done = 1;
  },
  draw(C, r) {
    const o = C.rng; let pool = C.cup.alive.slice();
    if (r === 0) { pool = pool.sort((a, b) => C.clubs[b].div - C.clubs[a].div || W.str(C.clubs[a]) - W.str(C.clubs[b])).slice(0, 16); }
    pool = U.shuffle(o, pool); C.cup.r = r; C.cup.ties = []; for (let i = 0; i < pool.length; i += 2) C.cup.ties.push([pool[i], pool[i + 1]]);
  },
  playCup(C, mine) {
    const lose = new Set(); C.cup.ties.forEach(([h, a]) => { let w; if (mine && (h === C.me || a === C.me)) w = mine; else { const r = K.quick(C, h, a, C.cup.r === 5); w = r[0] > r[1] ? h : r[1] > r[0] ? a : U.chance(C.rng, .5) ? h : a; } lose.add(w === h ? a : h); if (C.cup.r === 5) C.cup.champ = w; });
    C.cup.alive = C.cup.alive.filter(x => !lose.has(x)); C.cup.ties = null; if (lose.has(C.me)) C.cup.out = true;
  },
  next(C) {
    const e = C.cal[C.i]; if (!e) return null; const g = (e.t === 'L' ? C.fix[K.div(C)][e.r] : C.cup.ties || []).find(x => x.includes(C.me)); if (!g) return null;
    const opp = g[0] === C.me ? g[1] : g[0], fin = e.t === 'C' && e.r === 5;
    return { t: e.t, r: e.r, h: g[0], a: g[1], opp, home: g[0] === C.me, neutral: fin, final: fin, derby: opp === K.my(C).riv, name: e.t === 'C' ? `${D.CUP} ${D.CUPR[e.r]}` : `${D.DIVS[K.div(C)].n}, round ${e.r + 1}` };
  },
  quick(C, h, a, neu) {
    const S = C._s || (C._s = {}), f = i => S[i] || (S[i] = W.str(C.clubs[i])), d = f(h) - f(a) + (neu ? 0 : 2.4) + U.gauss(C.rng) * 2;
    return [U.poisson(C.rng, U.clamp(1.38 * Math.exp(d / 24), .1, 6)), U.poisson(C.rng, U.clamp(1.38 * Math.exp(-d / 24), .1, 6))];
  },
  credit(C, i, g) { for (let k = 0; k < g; k++) U.weighted(C.rng, C.clubs[i].sq, p => ({ ST: 5, W: 2.5, AM: 2, CM: 1, DM: .4, FB: .3, CB: .4 }[p.p] || 0) * Math.pow(W.ovr(p) / 50, 4)).s.g++; },
  rec(C, h, a, x, y) { const f = (i, g, c) => { const t = C.tab[i]; t.p++; t.gf += g; t.ga += c; const r = g > c ? 'W' : g < c ? 'L' : 'D'; t[r.toLowerCase()]++; t.pts += g > c ? 3 : g === c ? 1 : 0; t.f = (t.f + r).slice(-5); }; f(h, x, y); f(a, y, x); },

  /* ---------- line-up ---------- */
  fixXI(C, auto) {
    const m = K.my(C), f = m.st.f; if (auto || !C.xi) { C.xi = W.bestXI(m.sq, f).map(p => p ? p.id : 0); if (!C.xi.includes(0)) return; }
    const used = new Set(), xi = C.xi.map(id => { const p = K.P(C, id); if (p && W.ok(p) && !used.has(id)) { used.add(id); return id; } return 0; });
    xi.forEach((id, k) => { if (!id) { const pos = D.FORM[f][k][0], b = m.sq.filter(p => W.ok(p) && !used.has(p.id)).sort((a, c) => W.ovrAs(c, pos) - W.ovrAs(a, pos))[0]; if (!b) { const t = W.player(C.rng, C.ids.n++, pos, D.DIVS[m.div].str - 9, 18); t.c = 1; t.k = 2; m.sq.push(t); K.news(C, `Short of bodies: ${W.short(t)} (${pos}) is called up from the reserves.`, 'kid'); xi[k] = t.id; used.add(t.id); } else { xi[k] = b.id; used.add(b.id); } } });
    C.xi = xi;
  },
  matchCfg(C) {
    const n = K.next(C), m = K.my(C), o = { s: C.mseed }, fx = K.fx(C), xi = C.xi.map(id => K.P(C, id) || null), mods = Object.assign({}, fx);
    if (C.train === 'att') mods.att = (mods.att || 0) + 3; if (C.train === 'def') mods.def = (mods.def || 0) + 3; if (C.boost) mods.all = C.boost;
    const mine = { n: m.n, sn: m.sn, col: m.col, bd: m.bd, xi, bench: W.bench(m.sq, xi), tac: Object.assign({}, m.st), mods };
    const oc = C.clubs[n.opp], opp = W.side({ n: oc.n, sn: oc.sn, col: oc.col, bd: oc.bd, st: oc.st, sq: oc.sq.map(p => Object.assign({}, p, { ft: U.int(o, 84, 98), fm: U.int(o, -4, 5), mo: U.int(o, 52, 74), inj: 0, sus: 0 })) });
    return { sides: n.home ? [mine, opp] : [opp, mine], human: [n.home, !n.home], seed: C.mseed, derby: n.derby, cup: n.t === 'C', ko: n.t === 'C', final: n.final, neutral: n.neutral, title: n.name };
  },

  /* ---------- after a match ---------- */
  finish(C, M) {
    const n = K.next(C), o = C.rng, m = K.my(C), fx = K.fx(C), si = n.home ? 0 : 1, s = M.S[si], t = M.S[1 - si], gd = s.goals - t.goals, won = M.win === si, drew = M.win === -1, res = won ? 'W' : drew ? 'D' : 'L', oc = C.clubs[n.opp], rep = { res, n, gate: 0, notes: [], ach: [] };
    const myS = W.str(m), opS = W.str(oc); C._s = {};
    // players
    const all = [...s.pl, ...s.off], got = {};
    all.forEach(pl => {
      const p = K.P(C, pl.id); if (!p) return; got[p.id] = pl.mins; pl.rt = U.clamp(pl.rt + (won ? .4 : drew ? 0 : -.4) + (t.goals === 0 && ['GK', 'CB', 'FB', 'DM'].includes(p.p) ? .5 : 0), 3, 10);
      p.s.ap++; p.car.ap++; p.s.g += pl.g; p.car.g += pl.g; p.s.as += pl.as; p.s.rt += pl.rt; p.ft = U.clamp(Math.round(pl.ft), 20, 100); p.fm = U.clamp(p.fm * .7 + (pl.rt - 6.5) * 2, -10, 10);
      if (pl.rt > 7.8 && p.a < 24) p.pot = Math.min(95, p.pot + .25);
      if (pl.yc && !pl.red) { p.yc += pl.yc; if (p.yc >= 5) { p.yc = 0; p.sus = 1; rep.notes.push(`${p.ln} is banned for one match after five bookings.`); } }
      if (pl.red) { p.sus = U.int(o, 1, 2); rep.notes.push(`${p.ln} is suspended for ${p.sus} match${p.sus > 1 ? 'es' : ''}.`); }
      if (pl.hurt) { p.inj = Math.max(1, Math.round(U.int(o, 1, 6) * (1.1 - m.fac.med * .12) * (pl.worse ? 1.6 : 1))) + 1; rep.notes.push(`${p.ln} is out for about ${p.inj - 1} week${p.inj > 2 ? 's' : ''}.`); }
    });
    // morale
    const big = n.derby || n.final ? 1.8 : 1, cb = fx.comeback || 0;
    let dm = won ? 4 + Math.min(3, gd) * .7 : drew ? 0 : -(3.5 + Math.min(4, -gd) * .7); if (dm < 0) dm *= 1 - .5 * Math.min(1, cb); else dm *= 1 + .3 * cb; dm *= big;
    m.sq.forEach(p => K.mor(p, dm + (got[p.id] ? .6 : W.ovr(p) > myS && !p.inj ? -1.6 : -.2)));
    // table, cup, others
    if (n.t === 'L') { K.rec(C, n.h, n.a, M.S[0].goals, M.S[1].goals); C.ss[res.toLowerCase()]++; } else { K.playCup(C, won ? C.me : n.opp); if (n.final && won) { C.cup.won = true; rep.cup = 1; } }
    if (n.t === 'L') [0, 1, 2, 3].forEach(d => (C.fix[d][n.r] || []).forEach(([h, a]) => { if (h === C.me || a === C.me) return; const r = K.quick(C, h, a); K.rec(C, h, a, r[0], r[1]); K.credit(C, h, r[0]); K.credit(C, a, r[1]); }));
    s.scorers.forEach(() => 0); t.scorers.forEach(x => { const p = oc.sq.find(q => q.id === x.id); if (p) p.s.g++; });
    if (t.goals === 0) C.ss.cs++;
    // board: judged against what was expected
    const exp = 1 / (1 + Math.exp(-(myS - opS + (n.home ? 2.4 : -2.4)) / 7)), pt = won ? 1 : drew ? .45 : 0; let dc = (pt - exp) * 11 * (n.derby ? 1.6 : 1) + (won ? 1.5 : 0);
    if (n.t === 'L' && C.tab[C.me].p > 5) dc += U.clamp((C.target - K.pos(C)) * .45, -2.5, 2); if (n.t === 'C' && !won) dc *= .5; K.conf(C, dc); rep.dc = dc;
    C.rep = U.clamp(C.rep + (won ? .5 + (opS > myS + 4 ? .7 : 0) : drew ? .05 : -.3) * (1 + (3 - m.div) * .15), 0, 100);
    // money
    const capn = D.FAC.sta.cap[m.fac.sta - 1]; if (n.home || n.neutral) { const att = Math.round(Math.min(capn, D.DIVS[m.div].demand * (.62 + C.conf * .005 + (n.derby ? .35 : 0)) * (n.t === 'C' ? .9 : 1)) * U.rng(o, .92, 1)); rep.att = n.neutral ? 48000 : att; rep.gate = Math.round(att * D.DIVS[m.div].tick / 1000 * (1 + (fx.gate || 0)) * (n.neutral ? 3 : 1)); }
    const tv = D.DIVS[m.div].tv / 24, wages = U.sum(m.sq, p => p.w); if (n.t === 'C' && won) { rep.prize = Math.round([15, 30, 60, 130, 300, 900][n.r] * (1 + (3 - m.div) * -.1)); m.money += rep.prize; }
    m.money += rep.gate + tv - wages; rep.tv = tv; rep.wages = wages;
    if (n.derby) { rep.derby = 1; if (won) { C.run.dw++; C.rep += 1; K.news(C, `${m.town} is yours. Derby won ${s.goals}-${t.goals}.`, 'fire'); } else if (!drew) K.news(C, `Derby defeat. Expect silence in the shops this week.`, 'fire'); }
    C.run.p++; C.run[res.toLowerCase()]++; C.run.gf += s.goals; C.run.ga += t.goals; C.boost = 0;
    if (C.ult) { C.ult.left--; C.ult.pts += won ? 3 : drew ? 1 : 0; if (C.ult.pts >= C.ult.need) { C.ult = null; C.conf = Math.max(C.conf, 45); rep.survived = 1; rep.notes.push('You met the board\u2019s ultimatum. The job is safe, for now.'); } else if (C.ult.left <= 0) K.sack(C, 'You failed to meet the board\u2019s ultimatum.'); }
    rep.myS = myS; rep.opS = opS; rep.oppDiv = oc.div; rep.why = K.why(M, si, res);
    K.week(C, got); C.i++; if (!C.over) { K.prep(C); K.events(C, rep); } return rep;
  },
  why(M, si, res) {
    const s = M.S[si], o = M.S[1 - si], L = [], es = M.edges(s), eo = M.edges(o), f = x => D.PRESS[x.tac.pr].toLowerCase() + ', ' + D.TEMPO[x.tac.te].toLowerCase();
    const sv = es.reduce((a, x) => a + x.v, 0), ov = eo.reduce((a, x) => a + x.v, 0);
    if (sv > ov + 3) L.push(`Your tactics won the match-up: ${es.sort((a, b) => b.v - a.v)[0].txt}.`); else if (ov > sv + 3) L.push(`They won the tactical battle: ${eo.sort((a, b) => b.v - a.v)[0].txt}. Their set-up was ${f(o)}.`);
    if (s.xg > o.xg + .6 && res !== 'W') L.push(`You made the better chances (${s.xg.toFixed(1)} expected goals to ${o.xg.toFixed(1)}). The finishing let you down.`); else if (o.xg > s.xg + .6 && res !== 'L') L.push(`They made the better chances (${o.xg.toFixed(1)} expected goals to ${s.xg.toFixed(1)}). You got away with it.`);
    const ft = U.avg(s.pl.map(p => p.ft)); if (ft < 66) L.push(`Your team finished exhausted (${Math.round(ft)}% average fitness). Rotate, or press less.`);
    const ps = U.avg(s.pl.map(p => W.ovr(p.p))), po = U.avg(o.pl.map(p => W.ovr(p.p))); if (po - ps > 4) L.push('They simply had better players.'); else if (ps - po > 4) L.push('You had the stronger eleven.');
    if (s.red) L.push('Going down to ten men cost you.'); if (!L.length) L.push('Little between the sides. Fine margins and key moments decided it.'); return L;
  },
  mor(p, d) { p.mo = U.clamp(p.mo + d * (p.tr.includes('Fragile') ? 1.7 : p.tr.includes('Leader') ? .7 : 1), 5, 100); },
  team(C, d) { K.my(C).sq.forEach(p => K.mor(p, d)); },
  conf(C, d) { if (d < 0) d *= 1 - (K.fx(C).board || 0); C.conf = U.clamp(C.conf + d, 0, 100); },
  sack(C, why) { C.over = { why, type: 'sacked' }; },

  week(C, got) {
    const m = K.my(C), o = C.rng, fx = K.fx(C), tr = C.train;
    m.sq.forEach(p => {
      let rec = 15 + m.fac.med * 1.6 + (tr === 'fit' ? 9 : tr === 'rest' ? 14 : tr === 'you' ? 2 : 0) + (p.tr.includes('Professional') ? 3 : p.tr.includes('Party Animal') ? -4 : 0) - Math.max(0, p.a - 30) * .8; if (!got[p.id]) rec += 10; p.ft = U.clamp(p.ft + rec, 20, 100);
      if (p.inj) { p.inj--; if (!p.inj) { p.ft = Math.min(p.ft, 82); K.news(C, `${W.short(p)} is back in training.`, 'heart'); } } if (p.sus && got[p.id] === undefined) p.sus--;
      if (!got[p.id]) { p.fm *= .85; if (p.prom && !p.inj && !p.sus) K.mor(p, -3.5); } if (tr === 'rest') K.mor(p, 3); p.mo += (62 - p.mo) * .04;
      if (!p.inj && p.loan !== 'out' && U.chance(o, .006 * (p.tr.includes('Injury Prone') ? 3 : 1) * (tr === 'fit' || tr === 'rest' ? .4 : 1.2) * (1 + (fx.inj || 0)))) { p.inj = U.int(o, 1, 3); K.news(C, `${W.short(p)} picked up a training knock. Out for ${p.inj} week${p.inj > 1 ? 's' : ''}.`, 'heart'); }
      K.grow(p, { min: p.loan === 'out' ? 90 : got[p.id] || 0, lvl: m.fac.tra, tr, youth: fx.youth || 0, o });
    });
    C.acad.forEach(p => K.grow(p, { min: 55, lvl: m.fac.aca, tr: 'you', youth: fx.youth || 0, o }));
    C.reports = K.maxReports(C); if (C.mode === 'career') K.market(C);
  },
  grow(p, g) {
    const v = W.ovr(p), a = p.a, late = p.tr.includes('Late Bloomer') && a < 30, gap = p.pot - v;
    if (gap > .1 && a < 30) {
      let r = U.clamp(gap / 11, .12, 1.25) * (a <= 18 ? .33 : a <= 21 ? .27 : a <= 23 ? .18 : late ? .15 : a <= 26 ? .09 : .04) * (g.min >= 60 ? 1.15 : g.min ? .85 : .45) * (.8 + g.lvl * .14) * (p.tr.includes('Professional') ? 1.25 : 1);
      r *= g.tr === 'rest' ? 0 : g.tr === 'fit' ? .7 : g.tr === 'you' ? (a <= 21 ? 1.6 : .3) : 1.15; if (a <= 21) r *= 1 + g.youth;
      const al = g.tr === 'att' ? [0, 1, 2] : g.tr === 'def' ? [3, 4, 5] : [0, 1, 2, 3, 4, 5], w = D.W[p.p], sw = al.reduce((t, i) => t + w[i], 0); if (sw < .3) r *= sw / .3;
      r = Math.min(r, gap); al.forEach(i => p.st[i] = Math.min(98, p.st[i] + r / Math.max(sw, .3) * (w[i] > .02 ? 1 : .3)));
    }
    const old = p.p === 'GK' ? 35 : 32; if (a >= old) { const r = .035 * (a - old + 1); p.st[0] -= r * 1.7; p.st[4] -= r; p.st[1] -= r * .4; p.st[3] -= r * .4; }
  },

  /* ---------- market ---------- */
  market(C, fresh) {
    const o = C.rng, m = K.my(C), open = K.window(C) || fresh; C.market = fresh ? [] : C.market.filter(x => U.chance(o, x.k ? .85 : .6) && (open || x.free)); C.wants = null;
    const have = new Set(C.market.map(x => x.pid)), my = W.str(m), want = open ? 14 : 4; let guard = 0;
    while (C.market.length < want && guard++ < 80) {
      if (!open || U.chance(o, .18)) { const p = W.player(o, C.ids.n++, U.pick(o, D.POS), my + U.rng(o, -8, 2), U.int(o, 19, 34)); C.market.push({ pid: p.id, p, free: 1, ask: 0, min: 0, pat: 3 }); continue; }
      const d = U.clamp(m.div + U.pick(o, [-1, 0, 0, 0, 1]), 0, 3), ci = U.pick(o, C.divs[d].filter(i => i !== C.me)), p = U.pick(o, C.clubs[ci].sq); if (have.has(p.id)) continue; const v = W.ovr(p); if (v > my + 7.5 + C.rep / 20 || v < my - 7 && p.pot < my + 6) continue;
      have.add(p.id); const val = W.val(p), ask = val * U.rng(o, 1.08, 1.55), loan = p.a < 24 && U.chance(o, .35);
      C.market.push({ pid: p.id, c: ci, ask: K.rnd(ask), min: ask * U.rng(o, .74, .95), pat: 3, loan: loan ? 1 : 0 });
    }
  },
  rnd(v) { return v >= 1000 ? Math.round(v / 50) * 50 : v >= 100 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v)); },
  mp(C, x) { return x.p || C.clubs[x.c].sq.find(p => p.id === x.pid); },
  // What the player is allowed to know: a range that always contains the truth
  range(C, p, i, mine) {
    const t = i === 'o' ? W.ovr(p) : i === 'p' ? p.pot : p.st[i]; if (mine || p.k >= 2) return [Math.round(t), Math.round(t)];
    const w = (p.k ? 3 : 8.5) - K.my(C).fac.sco * (p.k ? .3 : .8), sh = ((U.hash(p.sd + ':' + i) % 1000) / 1000 - .5) * w * 1.4; return [Math.max(1, Math.round(t + sh - w)), Math.min(99, Math.round(t + sh + w))];
  },
  scout(C, x) { const p = K.mp(C, x); if (C.reports < 1 || p.k >= 2) return false; C.reports--; p.k++; x.k = 1; return true; },
  bid(C, x, amt) {
    const f = 1 - (K.fx(C).fee || 0), need = x.min * f; if (amt >= need) { x.ok = amt; if (amt <= x.ask * .8) x.steal = 1; return { ok: 1, t: 'Bid accepted. Now agree terms with the player.' }; }
    const r = amt / need; x.pat -= r < .65 ? 2 : 1; if (x.pat <= 0) { x.dead = 1; return { t: 'They have hung up. That deal is dead.' }; } x.ask = K.rnd(Math.max(x.min * 1.02, x.ask * .95));
    return { t: r < .65 ? 'They laughed, then they stopped laughing. One more like that and it is over.' : r < .88 ? `Too low. They say ${U.money(x.ask * f)} would do it.` : `Very close. A little more and it is done.` };
  },
  demand(C, p, free) { const gap = W.ovr(p) - W.str(K.my(C)); return Math.max(.2, p.w * (1.08 + Math.max(0, gap) * .02 + (free ? .1 : 0) + (U.hash('w' + p.sd) % 100) / 700)); },
  // role: 0 prospect, 1 rotation, 2 key player
  terms(C, p, w, yrs, role, free) { const d = K.demand(C, p, free), v = W.ovr(p), my = W.str(K.my(C)); let need = d * (role === 2 ? .88 : role === 1 ? 1 : 1.12) * (yrs >= 3 && p.a < 29 ? .96 : 1) * (yrs === 1 && p.a > 29 ? 1.08 : 1); if (role === 0 && v > my + 2) need *= 1.25; return { ok: w >= need * .97, near: w >= need * .85, need }; },
  sign(C, x, w, yrs, role) {
    const p = K.mp(C, x), m = K.my(C), fee = x.free ? 0 : x.ok; m.money -= fee; C.ss.spent += fee; if (!x.free) C.clubs[x.c].sq = C.clubs[x.c].sq.filter(q => q !== p), K.fill(C, x.c, p.p);
    Object.assign(p, { w, c: yrs, k: 2, mo: 74, ft: Math.max(p.ft, 88), prom: role === 2 ? 1 : 0, loan: undefined }); m.sq.push(p); C.market = C.market.filter(q => q !== x); K.news(C, `${W.short(p)} signs from ${x.free ? 'free agency' : C.clubs[x.c].n}${fee ? ' for ' + U.money(fee) : ''}.`, 'swap'); return p;
  },
  loanIn(C, x) { const p = K.mp(C, x), m = K.my(C), fee = K.rnd(W.val(p) * .1); if (m.money < fee) return false; m.money -= fee; C.clubs[x.c].sq = C.clubs[x.c].sq.filter(q => q !== p); p.loan = 'in'; p.lc = x.c; p.k = 2; m.sq.push(p); C.market = C.market.filter(q => q !== x); K.news(C, `${W.short(p)} joins on loan from ${C.clubs[x.c].n} until the end of the season.`, 'swap'); return p; },
  fill(C, ci, pos) { const c = C.clubs[ci]; c.sq.push(W.player(C.rng, C.ids.n++, pos, D.DIVS[c.div].str + c.off + U.rng(C.rng, -5, 1), U.int(C.rng, 18, 29))); },
  sell(C, p, fee, ci) { const m = K.my(C); m.sq = m.sq.filter(q => q !== p); m.money += fee; C.ss.sold += fee; if (ci !== undefined) { const c = C.clubs[ci], same = c.sq.filter(q => q.p === p.p).sort((a, b) => W.ovr(a) - W.ovr(b))[0]; if (same) c.sq = c.sq.filter(q => q !== same); p.k = 2; p.list = 0; c.sq.push(p); } if (W.ovr(p) > W.str(m)) K.team(C, -2.5); C.market = C.market.filter(x => K.mp(C, x)); K.fixXI(C); K.news(C, `${W.short(p)} leaves for ${ci !== undefined ? C.clubs[ci].n : 'pastures new'}${fee ? ', ' + U.money(fee) : ''}.`, 'swap'); },
  canLose(C) { return K.my(C).sq.filter(p => p.loan !== 'out').length > 16; },

  /* ---------- academy ---------- */
  intake(C) {
    const o = C.rng, m = K.my(C), it = K.fx(C).intake || 0, n = U.int(o, 2, 3) + (m.fac.aca > 2 ? 1 : 0), base = D.DIVS[m.div].str - 9, out = [];
    for (let i = 0; i < n; i++) { const wk = U.chance(o, .1 + m.fac.aca * .06 + it * .1), p = W.player(o, C.ids.n++, U.pick(o, D.POS.concat('ST', 'W', 'CM')), base + U.rng(o, -4, 5), U.int(o, 15, 17), { pot: wk ? U.rng(o, 76, 92) : base + U.rng(o, 7, 22 + m.fac.aca * 2) }); p.home = 1; p.w = Math.max(.1, p.w * .4); if (wk) p.wk = 1; C.acad.push(p); out.push(p); } return out;
  },
  promote(C, p) { C.acad = C.acad.filter(q => q !== p); p.c = 3; p.w = W.wage(p); p.mo = 85; p.k = 2; K.my(C).sq.push(p); K.news(C, `${W.short(p)} (${p.a}) is promoted from the academy.`, 'kid'); },

  /* ---------- weekly events ---------- */
  push(C, id, a) { if (!C.inbox.some(x => x.id === id)) C.inbox.push({ id, a: a || {} }); },
  events(C, rep) {
    const o = C.rng, m = K.my(C); if (C.i >= C.cal.length) return;
    if (C.conf < 20 && !C.ult && !C.over) { K.push(C, 'ultimatum', { need: 4, left: 3 }); return; }
    if (C.mode === 'career' && C.i === 8) { const a = K.intake(C); K.push(C, 'intake', { ids: a.map(p => p.id) }); }
    if (C.mode === 'career' && C.i === 13) K.jobs(C);
    if (K.window(C)) m.sq.filter(p => p.loan === undefined || p.loan === null).forEach(p => { if (C.inbox.filter(x => x.id === 'offer').length) return; const v = W.ovr(p); if (U.chance(o, p.list ? .55 : v > W.str(m) + 3 ? .045 : .006)) { const d = U.clamp(m.div + U.pick(o, [0, -1, -1]), 0, 3), ci = U.pick(o, C.divs[d].filter(i => i !== C.me)); K.push(C, 'offer', { pid: p.id, c: ci, fee: K.rnd(Math.min(D.DIVS[C.clubs[ci].div].tv * 3.2, W.val(p) * U.rng(o, .8, 1.25)) * (1 + (K.fx(C).sell || 0))) }); } });
    const un = m.sq.filter(p => p.c <= 1 && !p.loan && W.ovr(p) > W.str(m) - 1 && !p.asked); if (un.length && U.chance(o, .3)) { const p = U.pick(o, un); p.asked = 1; K.push(C, 'contract', { pid: p.id }); }
    const pool = Object.keys(EV).filter(id => EV[id].w && !C.seen.includes(id) && (!EV[id].when || EV[id].when(C, rep))), press = pool.filter(id => EV[id].press), rand = pool.filter(id => !EV[id].press);
    if (rand.length && U.chance(o, .5)) { const id = U.weighted(o, rand, x => EV[x].w); C.seen.push(id); K.push(C, id, EV[id].args ? EV[id].args(C) || {} : {}); }
    else if (press.length && U.chance(o, .6)) { const id = U.weighted(o, press, x => EV[x].w); C.seen.push(id); K.push(C, id, EV[id].args ? EV[id].args(C) || {} : {}); }
    while (C.seen.length > 14) C.seen.shift();
  },
  jobs(C, end) {
    const o = C.rng, md = K.div(C), md2 = C.rep >= 66 ? 0 : C.rep >= 42 ? 1 : C.rep >= 22 ? 2 : 3; if (md2 > md || !U.chance(o, end ? .75 : .5)) return; const dv = Math.max(md2, md - 2); if (dv >= md) { if (dv > md || C.conf > 70 || !U.chance(o, .4)) return; }
    const t = K.table(C, dv).filter(i => i !== C.me && i !== K.my(C).riv); K.push(C, 'job', { c: U.pick(o, end ? t.slice(3, 8) : t.slice(6)), dv });
  },
  takeJob(C, ci) {
    const old = K.my(C), nw = C.clubs[ci]; old.sq.filter(p => p.loan === 'in').forEach(p => { p.loan = null; C.clubs[p.lc].sq.push(p); }); old.sq = old.sq.filter(p => p.loan !== 'in' && p.id); old.sq.forEach(p => { p.loan = null; }); while (old.sq.length < 20) old.sq.push(W.player(C.rng, C.ids.n++, U.pick(C.rng, D.POS), D.DIVS[old.div].str - 4, 22)); old.off = W.str(old) - D.DIVS[old.div].str; if (old.money < 0) old.money = 50;
    C.me = ci; C.acad = []; C.xi = null; C.conf = 52; C.ult = null; C.inbox = []; C.moved = (C.moved || 0) + 1; nw.sq.forEach(p => { p.k = 2; p.ft = U.int(C.rng, 82, 96); p.inj = 0; p.sus = 0; p.mo = 62; }); if (C.clubs[nw.riv].div !== nw.div) nw.riv = U.pick(C.rng, C.divs[nw.div].filter(i => i !== ci));
    K.setTarget(C); C.target = Math.max(1, C.target - 1); K.market(C, K.window(C)); K.news(C, `${C.mgr} takes charge of ${nw.n}.`, 'club'); if (C.i < C.cal.length) { C.cup.ties = C.cal[C.i].t === 'C' ? C.cup.ties : null; K.prep(C); } K.fixXI(C, true);
  },
  upgrade(C, k) { const m = K.my(C), l = m.fac[k], c = D.FAC[k].cost[l - 1]; if (!c || m.money < c) return false; m.money -= c; m.fac[k]++; K.news(C, `${D.FAC[k].n} upgraded: ${D.FAC[k].lv[l].toLowerCase()}.`, 'up'); K.conf(C, 2); return true; },

  /* ---------- end of season ---------- */
  endSeason(C) {
    const m = K.my(C), d = m.div, pos = K.pos(C), tb = [0, 1, 2, 3].map(x => K.table(C, x)), t = C.tab[C.me], R = { season: C.season, club: m.n, div: d, pos, target: C.target, pts: t.pts, cup: C.cup.won, champs: tb.map(x => C.clubs[x[0]].n), cupWin: C.cup.champ !== undefined ? C.clubs[C.cup.champ].n : '', lp: 2 };
    const sc = C.divs[d].flatMap(i => C.clubs[i].sq.map(p => [p.s.g, W.short(p), C.clubs[i].sn])).sort((a, b) => b[0] - a[0])[0]; R.boot = sc;
    const best = m.sq.filter(p => p.s.ap > 5).sort((a, b) => b.s.rt / b.s.ap - a.s.rt / a.s.ap)[0]; if (best) R.poty = [W.short(best), (best.s.rt / best.s.ap).toFixed(1), best.s.g];
    R.prize = Math.round(D.DIVS[d].prize * (11 - pos) / 10); m.money += R.prize; R.title = pos === 1; R.up = pos <= 2 && d > 0; R.down = pos >= 9; R.unbeaten = t.l === 0;
    if (R.title) { C.run.tr.push({ s: C.season, n: D.DIVS[d].n, c: m.n, col: m.col, d }); R.lp += d === 0 ? 15 : 4; } if (R.cup) { C.run.tr.push({ s: C.season, n: D.CUP, c: m.n, col: m.col, d: -1 }); R.lp += 8; } if (R.up) { R.lp += 5; C.run.promo++; C.rep += 9; } if (R.title) C.rep += 4; if (R.cup) C.rep += 10; C.rep = U.clamp(C.rep - (R.down ? 8 : 0), 0, 100);
    K.conf(C, pos <= C.target ? 14 + (C.target - pos) * 2 : -(pos - C.target) * 6 - 3); if (R.up || R.title) C.conf = Math.max(C.conf, 78); if (R.cup) C.conf = Math.max(C.conf, 70);
    if (R.down && d === 3) K.sack(C, 'Relegated out of the Foothill League. The club cannot recover from it.'); else if (C.conf <= 6) K.sack(C, `The board expected ${U.ord(C.target)} and lost patience.`);
    C.lp += R.lp; C.hist.push({ s: C.season, c: m.n, d, pos, cup: R.cup ? 1 : 0, pts: t.pts }); C.legend = C.run.tr.some(x => x.d === 0) && C.run.tr.some(x => x.d === -1) ? 1 : 0; C.end = R;
    // promotions and relegations
    for (let x = 0; x < 3; x++) { tb[x].slice(8).forEach(i => C.clubs[i].div = x + 1); tb[x + 1].slice(0, 2).forEach(i => C.clubs[i].div = x); }
    return R;
  },
  nextSeason(C) {
    const o = C.rng, m = K.my(C), left = []; C.season++; C.done = 0; if (m.div === 0) C.heat = Math.min(13, (C.heat || 0) + (C.end && C.end.title ? 3 : 1.2)); else C.heat = C.heat || 0; C._s = {};
    m.sq.filter(p => p.loan === 'in').forEach(p => { p.loan = null; C.clubs[p.lc].sq.push(p); left.push(`${W.short(p)} returns to ${C.clubs[p.lc].n} after his loan.`); }); m.sq = m.sq.filter(p => !(p.lc !== undefined && p.loan === null && C.clubs[p.lc].sq.includes(p))); m.sq.forEach(p => { if (p.loan === 'out') { p.loan = null; left.push(`${W.short(p)} is back from loan, rated ${Math.round(W.ovr(p))}.`); } });
    m.sq = m.sq.filter(p => { p.a++; p.c--; p.asked = 0; p.inj = Math.max(0, p.inj - 8); p.sus = 0; p.ft = U.int(o, 90, 99); p.mo += (66 - p.mo) * .5; p.fm = 0; if (p.a >= 34 && U.chance(o, (p.a - 33) * .28)) { left.push(`${W.short(p)} retires at ${p.a}. ${p.car.ap} games for you, ${p.car.g} goals.`); return false; } if (p.c <= 0) { left.push(`${W.short(p)} leaves at the end of his contract.`); return false; } return true; });
    C.acad.forEach(p => p.a++); C.acad = C.acad.filter(p => { if (p.a > 19) { left.push(`${W.short(p)} (${p.a}) leaves the academy unsigned.`); return false; } return true; });
    // top up to a legal squad with cheap triallists
    ['GK', 'CB', 'CB', 'CB', 'FB', 'FB', 'CM', 'CM', 'DM', 'W', 'W', 'ST', 'ST', 'GK', 'AM'].reduce((need, p) => { need[p] = (need[p] || 0) + 1; if (m.sq.filter(q => q.p === p).length < need[p]) { const t = W.player(o, C.ids.n++, p, D.DIVS[m.div].str - 7, U.int(o, 20, 30)); t.c = 1; t.k = 2; m.sq.push(t); left.push(`${W.short(t)} (${p}) joins on a one-year deal to fill a gap.`); } return need; }, {});
    // other clubs move on
    C.clubs.forEach((c, i) => {
      if (i === C.me) return; c.sq = c.sq.filter(p => { p.a++; return !(p.a > 34 || (p.a > 31 && U.chance(o, .3))); }); c.sq.forEach(p => { p.k = Math.min(p.k, 1); p.c = Math.max(1, p.c - 1 + (U.chance(o, .5) ? 2 : 0)); if (p.a <= 25) { const g = Math.max(0, p.pot - W.ovr(p)) * .3; p.st = p.st.map(v => v + g); } });
      const ct = {}; W.SQUAD.forEach(p => ct[p] = (ct[p] || 0) + 1); for (const p in ct) { const h = c.sq.filter(q => q.p === p); if (h.length > ct[p] + 1) c.sq = c.sq.filter(q => q !== h.sort((a, b) => W.ovr(a) - W.ovr(b))[0]); for (let k = h.length; k < ct[p]; k++) c.sq.push(W.player(o, C.ids.n++, p, D.DIVS[c.div].str + c.off + U.rng(o, -4, 2), U.int(o, 17, 27))); }
      c.off = U.clamp(c.off * .7 + U.rng(o, -1.6, 1.6), -4, 5); const df = (D.DIVS[c.div].str + c.off + (c.div === 0 ? C.heat + (c.off > 2 ? 2 : 0) : 0) - W.str(c)) * .6; c.sq.forEach(p => { p.st = p.st.map(v => U.clamp(v + df, 5, 98)); p.pot = Math.max(p.pot, W.ovr(p)); p.w = W.wage(p); }); if (U.chance(o, .35)) c.st = W.style(o); const fl = 4 - c.div; for (const k in c.fac) c.fac[k] = Math.max(c.fac[k], fl); c.money = Math.max(c.money, D.DIVS[c.div].tv * .8);
    });
    C.left = left; C.end = null; K.startSeason(C); K.fixXI(C, true); K.prep(C); K.news(C, `Season ${C.season} in the ${D.DIVS[m.div].n}. The board want ${U.ord(C.target)} or better.`, 'cal');
  },

  /* ---------- daily challenge ---------- */
  DAILY: [
    { id: 'escape', n: 'The Great Escape', d: 'Eight games left and you are second from bottom. Finish 8th or higher.', left: 8, pos: 9, str: -1, ok: C => K.pos(C) <= 8 }, { id: 'push', n: 'The Promotion Push', d: 'Eight games left and you sit fifth. Finish in the top two.', left: 8, pos: 5, str: 1.5, ok: C => K.pos(C) <= 2 },
    { id: 'crisis', n: 'Injury Crisis', d: 'Six first-teamers are out and morale is on the floor. Take 9 points from 6 games.', left: 6, pos: 6, str: 1, crisis: 1, ok: C => C.run.w * 3 + C.run.d >= 9 }, { id: 'title', n: 'Squeaky Bum Time', d: 'Top of the table with six to play and everyone hunting you. Win the league.', left: 6, pos: 1, str: 1, ok: C => K.pos(C) === 1 },
    { id: 'giant', n: 'Giant Killers', d: 'A bottom-tier side in the quarter-finals of the cup. Reach the final. Winning it is a bonus.', cup: 1, str: 3, ok: C => C.run.w >= 2 }],
  newDaily(date) {
    const seed = U.hash('gaffer' + date), o = { s: seed }, sc = K.DAILY[seed % 5], pk = K.startClubs(U.int(o, 1, 1e9), 1)[0]; pk.situ = 'plain'; const C = K.world(U.int(o, 1, 1e9), pk), m = K.my(C); C.mode = 'daily'; C.date = date; C.sc = sc.id; C.mgr = 'Gaffer';
    m.sq.forEach(p => { p.st = p.st.map(v => v + sc.str); p.k = 2; }); m.money = 50; K.startSeason(C); C.market = [];
    if (sc.cup) { C.cup.alive = U.shuffle(C.rng, C.divs[0].concat(C.divs[1], C.divs[2]).filter(i => i !== C.me)).sort((a, b) => C.clubs[b].div - C.clubs[a].div).slice(0, 14).filter((x, i) => i % 2).slice(0, 7).concat(C.me); C.cal = [3, 4, 5].map(r => ({ t: 'C', r })); }
    else {
      const n = 18 - sc.left; for (let r = 0; r < n; r++) [0, 1, 2, 3].forEach(d => C.fix[d][r].forEach(([h, a]) => { const q = K.quick(C, h, a); K.rec(C, h, a, q[0], q[1]); K.credit(C, h, q[0]); K.credit(C, a, q[1]); }));
      const tb = K.table(C, 3), sw = tb[sc.pos - 1]; if (sw !== C.me) { const x = C.tab[sw]; C.tab[sw] = C.tab[C.me]; C.tab[C.me] = x; } C.cal = []; for (let r = n; r < 18; r++) C.cal.push({ t: 'L', r }); C.cup.out = true;
      if (sc.crisis) { W.bestXI(m.sq, '4-4-2').filter((p, i) => i % 2).forEach(p => p.inj = U.int(C.rng, 2, 5)); m.sq.forEach(p => p.mo = 30); }
    }
    C._s = {}; C.conf = 60; K.prep(C); return C;
  },
  dailyDone(C) { const sc = K.DAILY.find(s => s.id === C.sc), out = C.sc === 'giant' && C.cup.out; return C.over || out || C.done ? { ok: !C.over && !!sc.ok(C), score: Math.max(0, C.run.w * 300 + C.run.d * 100 + (C.run.gf - C.run.ga) * 25 + (sc.ok(C) && !C.over ? 1000 : 0) + (C.cup.won ? 500 : 0)) } : null; }
};
