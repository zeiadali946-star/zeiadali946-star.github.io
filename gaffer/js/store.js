/* GAFFER - persistence. One main save plus a tiny record of any match in progress */
const S = {
  KEY: 'gaffer.save.v1', LIVE: 'gaffer.live.v1', d: null, bad: false,
  blank() { return { v: 1, career: null, daily: null, tut: 0, set: { snd: true, spd: 1 }, meta: { mgr: '', lp: 0, perks: D.PERKS.filter(p => !p.cost).map(p => p.id), legacy: [], ach: {}, runs: [], cups: [], stats: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, dw: 0, pg: 0, dc: 0, seasons: 0, runs: 0, spent: 0 }, daily: {}, duo: { n: ['Player 1', 'Player 2'], w: [0, 0] } } }; },
  fill(d) { const b = S.blank(); const m = Object.assign(b.meta, d.meta || {}); m.stats = Object.assign(S.blank().meta.stats, m.stats); return Object.assign(b, d, { meta: m, set: Object.assign(b.set, d.set) }); },
  load() { let r = null; try { r = localStorage.getItem(S.KEY); S.d = r ? S.fill(JSON.parse(r)) : S.blank(); } catch (e) { try { if (r) localStorage.setItem(S.KEY + '.broken', r); } catch (x) { } S.d = S.blank(); } },
  save() { try { const j = JSON.stringify(S.d, (k, v) => k === '_s' ? undefined : typeof v === 'number' && v % 1 ? Math.round(v * 1000) / 1000 : v); localStorage.setItem(S.KEY, j); S.bad = false; } catch (e) { if (!S.bad && typeof UI !== 'undefined') UI.toast('Could not save. Storage is full or blocked.'); S.bad = true; } },
  live(x) { try { if (x) localStorage.setItem(S.LIVE, JSON.stringify(x)); else localStorage.removeItem(S.LIVE); } catch (e) { } },
  getLive() { try { return JSON.parse(localStorage.getItem(S.LIVE)); } catch (e) { return null; } },
  async exp() {
    S.save(); const n = `gaffer-save-${U.today()}.json`, t = JSON.stringify({ game: 'gaffer', save: S.d, live: S.getLive() }), f = typeof File !== 'undefined' ? new File([t], n, { type: 'application/json' }) : null;
    if (f && navigator.canShare && navigator.canShare({ files: [f] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.href = u; a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  },
  imp(text) { const x = JSON.parse(text.replace(/[<>]/g, '')); if (x.game !== 'gaffer' || !x.save || x.save.v !== 1 || !x.save.meta) throw Error('not a save'); S.d = S.fill(x.save); S.save(); S.live(x.live || null); },
  reset() { S.d = S.blank(); S.live(null); S.save(); }
};
