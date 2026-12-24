/* GAFFER - static content. Every name here is invented. */
const D = {
  STATS: ['Pace', 'Shooting', 'Passing', 'Defending', 'Physical', 'Composure'], ST3: ['PAC', 'SHO', 'PAS', 'DEF', 'PHY', 'COM'],
  GKSTATS: ['Reflexes', 'Penalties', 'Distribution', 'Handling', 'Command', 'Composure'], GK3: ['REF', 'PEN', 'DIS', 'HAN', 'CMD', 'COM'],
  POS: ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST'],
  POSN: { GK: 'Goalkeeper', CB: 'Centre-back', FB: 'Full-back', DM: 'Holding mid', CM: 'Midfielder', AM: 'Playmaker', W: 'Winger', ST: 'Striker' },
  W: { GK: [.3, .05, .1, .35, .1, .1], CB: [.1, 0, .1, .45, .25, .1], FB: [.25, 0, .2, .35, .1, .1], DM: [.05, .05, .25, .35, .2, .1], CM: [.1, .1, .4, .15, .1, .15], AM: [.15, .25, .35, 0, .05, .2], W: [.35, .2, .25, .05, .05, .1], ST: [.2, .42, .05, 0, .15, .18] },
  PROF: { GK: [4, -8, -8, 4, 0, 0], CB: [-6, -26, -8, 6, 5, 0], FB: [5, -20, 0, 3, -2, 0], DM: [-5, -10, 2, 5, 4, 0], CM: [-2, -5, 5, -4, -2, 1], AM: [0, 2, 5, -20, -8, 2], W: [7, 0, 1, -18, -8, -2], ST: [2, 5, -8, -28, 2, 1] },
  NEAR: { CB: { DM: 6, FB: 7 }, FB: { CB: 7, W: 8, DM: 9 }, DM: { CM: 3, CB: 6, FB: 10 }, CM: { DM: 3, AM: 4, W: 8 }, AM: { CM: 4, W: 4, ST: 6 }, W: { AM: 4, ST: 5, FB: 8 }, ST: { W: 5, AM: 6 }, GK: {} },
  DIVS: [
    { n: 'Apex League', str: 74, tv: 5200, tick: 30, demand: 34000, prize: 4000 }, { n: 'Summit League', str: 64, tv: 1700, tick: 21, demand: 17000, prize: 1200 },
    { n: 'Ridge League', str: 55.5, tv: 520, tick: 14, demand: 7500, prize: 420 }, { n: 'Foothill League', str: 47, tv: 170, tick: 9, demand: 3800, prize: 170 }],
  CUP: 'Lantern Cup', CUPR: ['Round One', 'Round Two', 'Round Three', 'Quarter-final', 'Semi-final', 'Final'],
  FIRST: 'Ade,Alby,Anders,Arlo,Bastian,Ben,Bo,Callum,Cassius,Corin,Dario,Dex,Diego,Eamon,Eli,Emeka,Enzo,Ezra,Felix,Finn,Gael,Hamza,Hugo,Ibrahim,Idris,Ivo,Jago,Jamal,Jonah,Kacper,Karim,Kasper,Kit,Kofi,Lars,Leo,Luca,Malik,Marco,Mateus,Milo,Nico,Noor,Oisin,Omar,Oskar,Otis,Pavel,Quinn,Rafe,Rhys,Rio,Roman,Rory,Sami,Seb,Silas,Tariq,Teo,Theo,Tobias,Viktor,Wes,Yann,Yusuf,Zane'.split(','),
  SUR1: 'Ald,Bram,Bryn,Cald,Cor,Dav,Dren,Dun,Eld,Fen,Gar,Gris,Hal,Hol,Ild,Jor,Kel,Kes,Lan,Lor,Mal,Mar,Mor,Nev,Nor,Oak,Os,Pel,Quen,Rav,Ros,Sal,Sel,Sken,Stav,Tam,Thorn,Tor,Ul,Var,Ven,Wex,Wyn,Yar,Zel,Zor'.split(','),
  SUR2: 'wick,den,ric,mond,ano,ovic,sen,ley,kers,ton,iro,ane,well,eza,aku,ström,elli,by,gate,more,ini,ov,ard,ez,uba,combe,ský,ake,ette,hurst'.split(','),
  TOWN1: 'Ash,Black,Bramble,Cinder,Clay,Copper,Crow,Drift,Ember,Fern,Flint,Frost,Gable,Grim,Harrow,Hollow,Iron,Kettle,Lark,Marl,Mill,Moss,North,Otter,Pike,Quarry,Raven,Salt,Sedge,Slate,Stone,Thistle,Timber,Umber,Vale,Wether,Whit,Wolf,Yarrow'.split(','),
  TOWN2: 'burn,combe,dale,fell,field,ford,gate,ham,haven,hurst,leigh,marsh,mere,minster,moor,mouth,port,ridge,stead,thorpe,wick,worth'.split(','),
  CLUB2: 'Albion,Athletic,Borough,City,Corinthians,County,Dynamo,Harriers,Miners,Mariners,Rangers,Rovers,Thistle,Town,United,Villa,Wanderers,Weavers'.split(','),
  COLS: [['#d7263d', '#f7f3e8'], ['#1b6ca8', '#f7f3e8'], ['#f2b632', '#1a1a22'], ['#1f8a5b', '#f7f3e8'], ['#5d2e8c', '#f2c94c'], ['#e8632b', '#15202b'], ['#6fc3e8', '#5b1a2e'], ['#22252b', '#e9e4d4'], ['#8c1c3a', '#8fd0f0'], ['#f3efe4', '#c22136'], ['#173f7a', '#f0a81c'], ['#0f6e6e', '#f5d9b0'], ['#f3efe4', '#1c2a4a'], ['#c0392b', '#1a1a22'], ['#7bbf4a', '#173a2a'], ['#e36fa0', '#1c2340']],
  FORM: {
    '4-4-2': [['GK', .5, .04], ['FB', .12, .24], ['CB', .36, .2], ['CB', .64, .2], ['FB', .88, .24], ['W', .1, .56], ['CM', .37, .48], ['CM', .63, .48], ['W', .9, .56], ['ST', .38, .82], ['ST', .62, .82]],
    '4-3-3': [['GK', .5, .04], ['FB', .12, .25], ['CB', .36, .2], ['CB', .64, .2], ['FB', .88, .25], ['DM', .5, .4], ['CM', .28, .53], ['CM', .72, .53], ['W', .13, .76], ['ST', .5, .85], ['W', .87, .76]],
    '4-2-3-1': [['GK', .5, .04], ['FB', .12, .25], ['CB', .36, .2], ['CB', .64, .2], ['FB', .88, .25], ['DM', .35, .42], ['DM', .65, .42], ['W', .13, .66], ['AM', .5, .65], ['W', .87, .66], ['ST', .5, .87]],
    '3-5-2': [['GK', .5, .04], ['CB', .24, .2], ['CB', .5, .17], ['CB', .76, .2], ['FB', .08, .46], ['CM', .3, .48], ['DM', .5, .38], ['CM', .7, .48], ['FB', .92, .46], ['ST', .37, .82], ['ST', .63, .82]],
    '5-3-2': [['GK', .5, .04], ['FB', .08, .27], ['CB', .28, .19], ['CB', .5, .16], ['CB', .72, .19], ['FB', .92, .27], ['CM', .26, .5], ['DM', .5, .43], ['CM', .74, .5], ['ST', .37, .8], ['ST', .63, .8]],
    '4-1-4-1': [['GK', .5, .04], ['FB', .12, .24], ['CB', .36, .2], ['CB', .64, .2], ['FB', .88, .24], ['DM', .5, .37], ['W', .1, .6], ['CM', .36, .55], ['CM', .64, .55], ['W', .9, .6], ['ST', .5, .85]]
  },
  PRESS: ['Low block', 'Mid block', 'High press'], TEMPO: ['Patient', 'Balanced', 'Direct'], WIDTH: ['Narrow', 'Normal', 'Wide'], WID: ['narrow', 'normal width', 'wide'],
  TRAITS: {
    'Big Game Player': 'Better in derbies, cup ties and finals', 'Injury Prone': 'Gets hurt far more often', 'Leader': 'Steadies team morale and improves team talks', 'Clinical': 'Finishes chances better', 'Playmaker': 'Creates more in key moments', 'Engine': 'Tires slowly', 'Speedster': 'Deadly on the break', 'Aerial Threat': 'Dangerous at set pieces', 'Wall': 'Harder to beat one on one', 'Hothead': 'Picks up more cards', 'Penalty King': 'Rarely misses from the spot', 'Super Sub': 'Lifts his level off the bench', 'Loyal': 'Accepts lower wages, resists moves', 'Mercenary': 'Wants top wages', 'Professional': 'Develops faster, stays fit', 'Party Animal': 'Slower recovery, but lifts the mood', 'Fragile': 'Morale swings hard', 'Late Bloomer': 'Keeps improving until 29'
  },
  TRAIN: [
    { id: 'fit', n: 'Fitness', d: 'Fast recovery, fewer injuries. Little skill growth.' }, { id: 'att', n: 'Attacking', d: 'Shooting, passing and pace grow. +3 attack next match, legs stay heavier.' },
    { id: 'def', n: 'Defending', d: 'Defending, strength and composure grow. +3 defence next match, legs stay heavier.' }, { id: 'you', n: 'Youth', d: 'Under-22s grow much faster. Seniors stand still.' }, { id: 'rest', n: 'Rest week', d: 'Big fitness and morale boost. No growth at all.' }],
  // Manager perks. cost = Legacy Points; 0 = available from the start
  PERKS: [
    { id: 'motivator', n: 'Motivator', d: 'Defeats hurt morale half as much, and wins lift it more.', cost: 0, fx: { comeback: 1 } }, { id: 'tactician', n: 'Tactician', d: 'See opposition tactics before and during every match.', cost: 0, fx: { seeOpp: 1 } },
    { id: 'analyst', n: 'Analyst', d: 'Decision cards show exact success percentages.', cost: 6, fx: { odds: 1 } }, { id: 'dealer', n: 'Wheeler-Dealer', d: 'Pay 12% less for players and sell for 10% more.', cost: 8, fx: { fee: .12, sell: .1 } },
    { id: 'lungs', n: 'Iron Lungs', d: 'Your players tire 20% slower.', cost: 8, fx: { fatigue: -.2 } }, { id: 'setp', n: 'Set-Piece Nerd', d: 'Corners and free kicks succeed 10% more often.', cost: 10, fx: { set: .1 } },
    { id: 'youth', n: 'Youth Guru', d: 'Under-22s develop 35% faster.', cost: 10, fx: { youth: .35 } }, { id: 'ice', n: 'Ice Cold', d: '+12% on every penalty, taken or faced.', cost: 10, fx: { pen: .12 } },
    { id: 'spotter', n: 'Talent Spotter', d: '+2 scouting reports a week and better academy intakes.', cost: 12, fx: { scout: 2, intake: 1 } }, { id: 'derby', n: 'Derby Demon', d: '+5 to the whole team in derbies.', cost: 12, fx: { derby: 5 } },
    { id: 'physio', n: 'Physio\u2019s Friend', d: '40% fewer injuries.', cost: 12, fx: { inj: -.4 } }, { id: 'board', n: 'Board Whisperer', d: 'Lose 30% less board confidence.', cost: 15, fx: { board: .3 } },
    { id: 'show', n: 'Showman', d: '+20% gate income. Press answers have a bigger effect.', cost: 15, fx: { gate: .2, press: .5 } }, { id: 'late', n: 'Late Show', d: '+6 attack after the 75th minute.', cost: 18, fx: { late: 6 } }],
  // Permanent unlocks between runs
  LEGACY: [
    { id: 'slot2', n: 'Second perk slot', d: 'Take two perks into every run.', cost: 15 }, { id: 'slot3', n: 'Third perk slot', d: 'Take three perks into every run.', cost: 45, need: 'slot2' },
    { id: 'egg1', n: 'Nest egg', d: 'Start every run with an extra £120k.', cost: 6 }, { id: 'egg2', n: 'Bigger nest egg', d: 'Start with another £250k on top.', cost: 20, need: 'egg1' },
    { id: 'scouts', n: 'Old contacts', d: 'Start with the scouting network at level 2.', cost: 8 }, { id: 'med', n: 'Trusted physio', d: 'Start with the medical team at level 2.', cost: 8 },
    { id: 'train', n: 'Your training methods', d: 'Start with the training ground at level 2.', cost: 12 }, { id: 'kid', n: 'The one you kept in touch with', d: 'Start every run with a genuine wonderkid in your academy.', cost: 14 },
    { id: 'club4', n: 'Bigger reputation', d: 'Choose from five clubs instead of three.', cost: 10 }, { id: 'staff', n: 'Loyal assistant', d: 'Hire a backroom staff member before your first season.', cost: 25 }],
  // Backroom staff: pick 1 of 3 after each season (run-only boons)
  STAFF: [
    { id: 's_set', n: 'Set-piece coach', d: '+8% on corners and free kicks', fx: { set: .08 } }, { id: 's_att', n: 'Attacking coach', d: '+2 attack in every match', fx: { att: 2 } }, { id: 's_def', n: 'Defensive coach', d: '+2 defence in every match', fx: { def: 2 } }, { id: 's_mid', n: 'Midfield guru', d: '+2 midfield in every match', fx: { mid: 2 } },
    { id: 's_psy', n: 'Sports psychologist', d: 'Team talks are more effective, losses hurt less', fx: { ht: .12, comeback: .6 } }, { id: 's_con', n: 'Conditioning coach', d: 'Players tire 15% slower', fx: { fatigue: -.15 } }, { id: 's_you', n: 'Academy director', d: 'Under-22s develop 25% faster, better intakes', fx: { youth: .25, intake: .7 } }, { id: 's_dof', n: 'Director of football', d: 'Pay 8% less, sell for 12% more', fx: { fee: .08, sell: .12 } },
    { id: 's_data', n: 'Data analyst', d: 'Decision cards show exact percentages', fx: { odds: 1 } }, { id: 's_opp', n: 'Opposition scout', d: 'See opposition tactics', fx: { seeOpp: 1 } }, { id: 's_gk', n: 'Goalkeeping coach', d: '+3 to your keeper, +8% on penalties', fx: { gk: 3, pen: .08 } }, { id: 's_com', n: 'Commercial manager', d: '+18% gate income', fx: { gate: .18 } },
    { id: 's_phy', n: 'Head physio', d: '35% fewer injuries', fx: { inj: -.35 } }, { id: 's_dec', n: 'Veteran assistant', d: '+4% on every decision', fx: { dec: .04 } }, { id: 's_home', n: 'Supporter liaison', d: '+3 to the team at home', fx: { home: 3 } }],
  // Starting club situations
  SITU: [
    { id: 'plain', n: 'Steady ship', d: 'Average squad, average money, average patience.', str: 0, cash: 220, conf: 60, tag: 'Balanced' }, { id: 'debt', n: 'In the red', d: 'Debts to clear, but fans and board adore anyone who tries.', str: 1, cash: -60, conf: 78, tag: 'Patient board' },
    { id: 'rich', n: 'New money', d: 'A generous owner who expects results at once.', str: -1, cash: 650, conf: 42, tag: 'Impatient board' }, { id: 'kids', n: 'Golden generation', d: 'A thin senior squad and three outstanding teenagers.', str: -2.5, cash: 160, conf: 60, tag: 'Wonderkids', kids: 3 },
    { id: 'old', n: 'Last dance', d: 'Strong now, but half the team is over 31.', str: 3.5, cash: 120, conf: 55, tag: 'Ageing squad', old: 1 }, { id: 'fort', n: 'The fortress', d: 'A big old stadium and a weak team to fill it.', str: -1.5, cash: 200, conf: 58, tag: 'Big stadium', stad: 1 }],
  FAC: {
    sta: { n: 'Stadium', d: 'Bigger crowds, more gate income', lv: ['3,000 seats', '6,500 seats', '13,000 seats', '22,000 seats', '36,000 seats'], cap: [3000, 6500, 13000, 22000, 36000], cost: [180, 700, 2400, 7000] },
    tra: { n: 'Training ground', d: 'Players develop faster', lv: ['Muddy field', 'Proper pitches', 'Indoor dome', 'Performance centre', 'World-class'], cost: [120, 450, 1500, 4500] },
    med: { n: 'Medical team', d: 'Fewer injuries, faster recovery', lv: ['Bucket and sponge', 'Club physio', 'Rehab room', 'Sports science', 'Elite clinic'], cost: [80, 300, 1000, 3000] },
    sco: { n: 'Scouting network', d: 'More reports, tighter estimates', lv: ['A bloke called Ken', 'Regional scouts', 'National network', 'Video department', 'Global eyes'], cost: [70, 260, 900, 2600] },
    aca: { n: 'Youth academy', d: 'Better and more frequent wonderkids', lv: ['Saturday kids', 'Youth setup', 'Accredited', 'Talent factory', 'Golden academy'], cost: [100, 380, 1300, 3800] }
  },
  ACH: [
    ['first_win', 'Off the mark', 'Win your first match'], ['win10', 'Getting the hang of it', 'Win 10 matches', s => s.w >= 10], ['win50', 'Serial winner', 'Win 50 matches', s => s.w >= 50], ['win150', 'Relentless', 'Win 150 matches', s => s.w >= 150],
    ['goals50', 'Entertainers', 'Your teams score 50 goals', s => s.gf >= 50], ['goals250', 'Goal machine', 'Your teams score 250 goals', s => s.gf >= 250], ['promo1', 'Going up', 'Win a promotion'], ['summit', 'Nosebleed', 'Reach the Summit League'], ['apex', 'Among the giants', 'Reach the Apex League'],
    ['title', 'Champions', 'Win any league title'], ['apexwin', 'Top of the world', 'Win the Apex League'], ['cup', 'Lantern bearer', 'Win the Lantern Cup'], ['legend', 'The complete Gaffer', 'Win the Apex League and the cup in one run'], ['double', 'The Double', 'Win a league title and the cup in one season'], ['unbeaten', 'Untouchable', 'Finish a league season unbeaten'],
    ['derby', 'Bragging rights', 'Win a derby'], ['derby10', 'This town is ours', 'Win 10 derbies', s => s.dw >= 10], ['five', 'Hit for five', 'Score five or more in a match'], ['giant', 'Giant killers', 'Knock a club from a higher division out of the cup'], ['comeback', 'Never in doubt', 'Win after being two goals down'], ['late', 'Gaffer time', 'Score a winner in the 88th minute or later'], ['clean5', 'Shut the door', 'Keep 5 clean sheets in a season'],
    ['shootout', 'Nerves of steel', 'Win a penalty shoot-out'], ['ten', 'Ten heroes', 'Win a match after having a player sent off'], ['hattrick', 'Match ball', 'Have a player score a hat-trick'], ['pen10', 'From the spot', 'Score 10 penalties', s => s.pg >= 10], ['upset', 'Read the script, tore it up', 'Beat a team rated 8 or more points better'],
    ['wonder', 'One of our own', 'Promote a wonderkid from the academy'], ['star80', 'Superstar', 'Have an 80-rated player'], ['homegrown', 'Grown here', 'Start a match with 4 academy graduates'], ['sell1m', 'Good business', 'Sell a player for £1M or more'], ['record5', 'Statement signing', 'Buy a player for £5M or more'], ['bargain', 'Haggler', 'Buy a player for 20% under the asking price'], ['maxed', 'Built to last', 'Take any facility to level 5'],
    ['jump', 'Bigger things', 'Accept a job at another club'], ['survive', 'Great escape', 'Survive a board ultimatum'], ['seasons5', 'Lifer', 'Complete 5 seasons in one run'], ['sacked', 'Welcome to football', 'Get sacked'], ['daily', 'Daily bread', 'Complete a Daily Challenge'], ['daily5', 'Creature of habit', 'Complete 5 Daily Challenges', s => s.dc >= 5], ['duo', 'Sibling rivalry', 'Finish a two-player derby'], ['perks', 'Full toolbox', 'Unlock 8 manager perks']
  ].map(a => ({ id: a[0], n: a[1], d: a[2], t: a[3] }))
};
