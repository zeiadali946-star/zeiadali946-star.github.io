/* GAFFER - players, clubs, line-ups */
const W = {
  ok(p) { return !p.inj && !p.sus && p.loan !== "out"; },
  ovrAs(p, pos) { const w = D.W[pos]; let t = 0; for (let i = 0; i < 6; i++) t += p.st[i] * w[i]; return t - W.pen(p.p, pos) * .7; },
  ovr(p) { return W.ovrAs(p, p.p); },
  pen(from, to) { if (from === to) return 0; if (from === 'GK' || to === 'GK') return 45; return (D.NEAR[from] || {})[to] || 16; },
  name(o) {
    let s; do { s = U.pick(o, D.SUR1) + U.pick(o, D.SUR2); } while (s.length < 5);
    return [U.pick(o, D.FIRST), s];
  },
  player(o, id, pos, target, age, opt = {}) {
    const [fn, ln] = W.name(o), prof = D.PROF[pos];
    const st = prof.map(v => target + v + U.gauss(o) * 5);
    const p = { id, fn, ln, a: age, p: pos, st, pot: 0, tr: [], fm: 0, mo: U.int(o, 58, 74), ft: U.int(o, 90, 99), c: U.int(o, 1, 4), w: 0, inj: 0, sus: 0, yc: 0, s: { ap: 0, g: 0, as: 0, rt: 0 }, car: { ap: 0, g: 0 }, k: 0, sd: U.int(o, 1, 1e6) };
    const d = target - W.ovr(p); p.st = p.st.map(v => U.clamp(v + d, 5, 97));
    const room = age < 18 ? U.rng(o, 8, 24) : age < 21 ? U.rng(o, 4, 18) : age < 24 ? U.rng(o, 1, 10) : age < 28 ? U.rng(o, 0, 4) : 0;
    p.pot = Math.min(95, opt.pot || target + room);
    const nT = U.chance(o, .42) ? 1 : U.chance(o, .12) ? 2 : 0;
    for (let i = 0; i < nT; i++) { const t = W.trait(o, p); if (!p.tr.includes(t)) p.tr.push(t); }
    p.w = W.wage(p); return p;
  },
  trait(o, p) {
    const no = { GK: ['Clinical', 'Playmaker', 'Speedster', 'Aerial Threat', 'Super Sub', 'Engine', 'Penalty King', 'Wall'], CB: ['Clinical', 'Playmaker'], ST: ['Wall'], W: ['Wall'], AM: ['Wall'] }[p.p] || [];
    return U.pick(o, Object.keys(D.TRAITS).filter(t => !no.includes(t) && !(t === 'Late Bloomer' && p.a > 26) && !(t === 'Leader' && p.a < 22)));
  },
  val(p) { const v = W.ovr(p), g = Math.max(0, p.pot - v); const af = p.a < 24 ? 1 + g * .055 : p.a < 29 ? 1.05 : p.a < 31 ? .75 : p.a < 33 ? .45 : .22; return Math.max(2, 34 * Math.exp(.165 * (v - 47)) * af * (p.c <= 1 ? .7 : 1)); },
  wage(p) { const v = W.ovr(p) + Math.max(0, p.pot - W.ovr(p)) * .15; return Math.max(.1, .4 * Math.exp(.112 * (v - 47)) * (p.tr.includes('Mercenary') ? 1.3 : p.tr.includes('Loyal') ? .85 : 1)); },
  short(p) { return p.fn[0] + '. ' + p.ln; },
  SQUAD: ['GK', 'GK', 'CB', 'CB', 'CB', 'CB', 'FB', 'FB', 'FB', 'FB', 'DM', 'DM', 'CM', 'CM', 'CM', 'AM', 'AM', 'W', 'W', 'W', 'ST', 'ST', 'ST'],
  squad(o, ids, target, n = 22) {
    const order = W.SQUAD.slice(0, 23); if (n < 23) order.splice(U.pick(o, [5, 9, 15]), 1);
    const seen = {};
    return order.map(pos => { seen[pos] = (seen[pos] || 0) + 1; const starter = seen[pos] <= (pos === 'GK' || pos === 'AM' || pos === 'DM' ? 1 : 2); const age = U.chance(o, .22) ? U.int(o, 17, 21) : U.int(o, 21, 33); return W.player(o, ids.n++, pos, target + (starter ? U.rng(o, -1, 3.5) : U.rng(o, -7, 0)) - (age < 20 ? 3 : 0), age); });
  },
  club(o, ids, div, target, used) {
    let town, n; do { town = U.pick(o, D.TOWN1) + U.pick(o, D.TOWN2); } while (used.has(town)); used.add(town);
    n = town + ' ' + U.pick(o, D.CLUB2);
    const c = { n, town, sn: town.slice(0, 3).toUpperCase(), col: U.pick(o, D.COLS).slice(), bd: BADGE.make(o), div, st: W.style(o), off: target - D.DIVS[div].str, sq: W.squad(o, ids, target), fac: { sta: U.clamp(4 - div, 1, 4), tra: U.clamp(4 - div, 1, 4), med: U.clamp(4 - div, 1, 4), sco: U.clamp(4 - div, 1, 4), aca: U.clamp(4 - div, 1, 4) }, money: Math.round(D.DIVS[div].tv * .8), riv: -1, xp: 0 };
    return c;
  },
  style(o) { return { f: U.pick(o, Object.keys(D.FORM)), pr: U.int(o, 0, 2), te: U.int(o, 0, 2), wi: U.int(o, 0, 2) }; },
  // Best XI for a formation: fill the scarcest slots first, greedy by rating x condition
  bestXI(sq, f, cond = true) {
    const slots = D.FORM[f].map((s, i) => ({ i, p: s[0] })), out = Array(11).fill(null), used = new Set();
    const sc = (p, pos) => W.ovrAs(p, pos) * (cond ? (.72 + .28 * p.ft / 100) : 1) + p.fm * .15;
    const av = sq.filter(W.ok);
    const prs = []; slots.forEach(s => av.forEach(p => prs.push([sc(p, s.p) - (W.pen(p.p, s.p) ? 3 : 0), s.i, p]))); prs.sort((a, b) => b[0] - a[0]);
    for (const [, i, p] of prs) if (!out[i] && !used.has(p.id)) { out[i] = p; used.add(p.id); }
    return out;
  },
  bench(sq, xi, n = 7) {
    const u = new Set(xi.filter(Boolean).map(p => p.id)), av = sq.filter(p => !u.has(p.id) && W.ok(p)).sort((a, b) => W.ovr(b) - W.ovr(a));
    const gk = av.find(p => p.p === 'GK'), b = av.filter(p => p.p !== 'GK').slice(0, n - 1); if (gk) b.push(gk); return b;
  },
  str(c) { const xi = W.bestXI(c.sq, c.st.f, false); return U.avg(xi.map((p, i) => p ? W.ovrAs(p, D.FORM[c.st.f][i][0]) : 20)); },
  side(c, extra = {}) { const xi = W.bestXI(c.sq, c.st.f); return Object.assign({ n: c.n, sn: c.sn, col: c.col, bd: c.bd, xi, bench: W.bench(c.sq, xi), tac: Object.assign({}, c.st), mods: {} }, extra); }
};
