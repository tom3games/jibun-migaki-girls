// 恋人ごとの遊び方（検証用の bot）。sim.mjs と verify.mjs が使う。S を見て次の行動を返す
;(function (root) {
  const P = {}
  const afford = (S, c) => S.money >= c
  // しんどい方を毎日。体力が減ったら早寝、走った次の日は走らない
  function grind(S, o = {}) {
    if (S.hp < (o.rest || 35)) return 'sleep'
    const want = o.want || ['run', 'study', 'cook', 'study', 'run', 'cook']
    let a = want[S.day % want.length]
    if (a === 'run' && (S.sore || S.hp < 45)) a = 'cook'
    if (a === 'work' && S.hp < 45) a = 'cook'
    return a
  }
  // 素地と中身の低い方を、しんどい方で上げる（ためている分も見込む）
  function bal(S, o = {}) {
    if (S.hp < 35) return 'sleep'
    const so = S.soji + S.pend.soji * 2, na = S.naka + S.pend.naka * 2
    if (so <= na) return (S.sore || S.hp < 45) ? 'cook' : 'run'
    return o.money && S.money < o.money && S.hp >= 45 ? 'work' : 'study'
  }
  P.kujo = S => grind(S)
  P.saeki = S => S.day % 6 === 0 ? 'selfie' : bal(S)
  P.jibun = S => [6, 12, 29, 30].includes(S.day) ? 'makeup' : bal(S, { money: 38000 })
  P.riku = S => S.hp < 40 ? 'sleep' : S.sore ? 'cook' : 'run'
  P.minato = S => S.hp < 30 ? 'sleep' : 'cook'
  P.shikaku = S => S.hp < 35 ? 'sleep' : S.day % 2 ? 'study' : 'work'
  P.tanaka = S => { if (S.hp < 35) return 'sleep'; if (S.day % 2 === 0 && afford(S, 3000)) return 'skin'; const a = ['study', 'cook', 'run'][S.day % 3]; return a === 'run' && S.sore ? 'cook' : a }
  P.takeshi = S => { const a = ['makeup', 'run', 'selfie', 'sleep', 'skin', 'cook', 'fast', 'study'][S.day % 8]; return a === 'skin' && !afford(S, 3000) ? 'work' : a }
  P.doctor = S => S.hosp === 0 && S.day <= 14 ? (S.hp < 20 ? 'sleep' : 'fast') : grind(S)
  P.ren = S => S.hp < 20 ? 'sleep' : 'makeup'
  P.kakou = S => S.hp < 20 ? 'sleep' : S.day % 2 ? 'selfie' : 'makeup'
  P.host = S => S.spent < 30000 ? (afford(S, 11000) ? 'skin' : 'work') : S.hp < 30 ? 'sleep' : 'selfie'
  P.oshi = S => S.hp < 35 ? 'sleep' : S.money < 10000 ? 'work' : 'selfie'
  P.tomo = S => afford(S, 3000) && S.n.skin <= S.n.makeup ? 'skin' : 'makeup'
  P.kuma = () => 'sleep'
  P.sagi = S => 'skin'
  P.cat = S => P.tanaka(S)
  P.granny = S => P.tanaka(S)
  // 断れなかった時の代わり（お金が足りない時）
  const FB = { sagi: 'makeup' }
  // できごとの2択（猫の bot は猫にエサ、おばあちゃんの bot は手伝う。ほかは誘惑を断る＝2つ目）
  const CH = { cat: { cat: 0 }, granny: { granny: 0 } }
  const SPEND = new Set(['sagi'])
  // 推しのできごと: 推しの bot は全部乗る。ホストの bot は2回だけ乗る
  function choice(plan, ev, S) {
    if (/^oshi/.test(ev)) { if (plan === 'oshi') return 0; if (plan === 'host') return S && S.oshiYes >= 2 ? 1 : 0; return 1 }
    if (SPEND.has(plan) && ev !== 'quit' && ev !== 'cat' && ev !== 'granny') return 0
    return (CH[plan] && CH[plan][ev] != null) ? CH[plan][ev] : 1
  }
  // 場面ごとの3〜4択から選ぶ版（実際に遊ぶ人と同じ条件）。欲しい行動が出ていなければ、近い物の順に探す
  const ALT = { run: ['cook', 'study', 'sleep', 'work'], cook: ['study', 'sleep', 'run', 'work'], study: ['work', 'cook', 'sleep', 'run'], work: ['study', 'cook', 'sleep', 'run'], sleep: ['cook', 'study', 'run', 'work'],
    makeup: ['selfie', 'skin', 'supp', 'fast'], skin: ['makeup', 'selfie', 'supp', 'fast'], selfie: ['makeup', 'skin', 'supp', 'fast'], fast: ['supp', 'selfie', 'makeup', 'skin'], supp: ['fast', 'selfie', 'makeup', 'skin'] }
  const ANY = ['sleep', 'cook', 'study', 'run', 'work', 'makeup', 'skin', 'selfie', 'supp', 'fast']
  const first = (S, list) => list.find(a => S.offer.includes(a))
  const nOf = (S, a) => S.n[a] || 0
  // 場面で出た物だけから選ぶ人（plan ごとの癖）
  function balS(S, o = {}) {
    const so = S.soji + S.pend.soji * 2, na = S.naka + S.pend.naka * 2
    const L = so <= na ? ['run', 'cook', 'sleep', 'study', 'work'] : ['study', 'work', 'cook', 'sleep', 'run']
    return first(S, L)
  }
  const PS = {
    kujo: S => balS(S),
    saeki: S => (S.day % 6 === 0 && first(S, ['selfie'])) || balS(S),
    jibun: S => ((nOf(S, 'makeup') + nOf(S, 'skin') < 4 && S.money > 38000 && first(S, ['makeup', 'skin'])) || balS(S)),
    riku: S => first(S, ['run', 'sleep', 'study'].concat(nOf(S, 'cook') < nOf(S, 'run') ? ['cook'] : [], ['skin', 'supp', 'work'])),
    minato: S => first(S, ['cook', 'sleep', 'run', 'selfie', 'skin', 'makeup', 'supp']),
    shikaku: S => first(S, S.day % 2 ? ['study', 'work', 'sleep', 'cook', 'skin'] : ['work', 'study', 'sleep', 'cook', 'skin']),
    tanaka: S => first(S, S.day % 2 === 0 ? ['skin', 'sleep', 'study', 'cook'] : [['study', 'cook', 'run'][S.day % 3], 'study', 'cook', 'run', 'sleep', 'work']),
    takeshi: S => S.offer.filter(a => a !== 'fast' && a !== 'supp').sort((a, b) => nOf(S, a) - nOf(S, b))[0],
    doctor: S => S.hosp === 0 && S.day <= 14 ? (first(S, ['fast']) || first(S, ['sleep', 'selfie', 'makeup', 'skin', 'supp'])) : balS(S),
    ren: S => first(S, ['makeup', 'supp', 'sleep', 'cook', 'skin']),
    kuma: S => first(S, ['sleep', 'supp', 'skin', 'cook', 'makeup']),
    sagi: S => first(S, ['skin', 'makeup', 'selfie', 'supp', 'sleep']),
    tomo: S => first(S, nOf(S, 'skin') <= nOf(S, 'makeup') ? ['skin', 'makeup', 'selfie', 'supp', 'sleep'] : ['makeup', 'skin', 'selfie', 'sleep']),
    kakou: S => first(S, ['selfie', 'makeup', 'skin', 'supp', 'sleep']),
    host: S => first(S, S.money < 8000 ? ['work', 'sleep', 'cook'] : S.spent < 30000 ? ['skin', 'work', 'makeup', 'selfie'] : ['selfie', 'sleep', 'makeup', 'skin']),
    oshi: S => first(S, S.money < 10000 ? ['work', 'sleep', 'selfie'] : ['selfie', 'sleep', 'makeup', 'skin']),
  }
  PS.cat = PS.granny = PS.tanaka
  function pick(plan, S) {
    if (PS[plan]) { const a = PS[plan](S); if (a) return a }
    const want = P[plan](S), off = S.offer
    if (off.includes(want)) return want
    for (const a of (ALT[want] || [])) if (off.includes(a)) return a
    for (const a of ANY) if (off.includes(a)) return a
    return off[0]
  }
  const api = { P, choice, FB, pick }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  root.Plans = api
})(typeof window !== 'undefined' ? window : globalThis)
