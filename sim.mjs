// 遊び方ごとの分布。node sim.mjs  （ブラウザを開かない）
import { createRequire } from 'node:module'
globalThis.window = globalThis
const require = createRequire(import.meta.url)
await import('./data.js')
const Sim = require('./sim.js'), Plans = require('./plans.js'), { P, choice, FB } = Plans
const D = globalThis.D
export function run(plan, seed, pick, ch, strict) {
  const S = Sim.create(D, seed)
  let guard = 0
  while (!S.done && guard++ < 200) {
    if (S.choice) { Sim.choose(D, S, ch ? ch(S.choice) : choice(plan, S.choice, S)); continue }
    let a = pick ? pick(S) : (strict ? Plans.pick(plan, S) : P[plan](S))
    let o = Sim.act(D, S, a)
    if (!o.ok) o = Sim.act(D, S, FB[plan] || 'sleep')
  }
  return { S, who: Sim.judge(D, S) }
}
// 猫・おばあちゃんは、その回にその客が来る種を選ぶ
export function seedFor(plan, base) {
  for (let k = 0; k < 500; k++) { const s = (base + Math.imul(k, 2654435761)) >>> 0; const S = Sim.create(D, s); if (plan === 'cat' && S.threads.cat && !S.threads.granny) return s; if (plan === 'granny' && S.threads.granny && !S.threads.cat) return s; if (plan !== 'cat' && plan !== 'granny' && !S.threads.cat && !S.threads.granny) return s }
  return base
}
if (import.meta.url === 'file://' + process.argv[1]) {
  let bad = 0
  for (const plan of Object.keys(P)) {
    const c = {}; let ex = null
    for (let i = 0; i < 12; i++) { const { who, S } = run(plan, seedFor(plan, 1000 + i * 37)); c[who] = (c[who] || 0) + 1; ex = S }
    if ((c[plan] || 0) < 10) bad++
    console.log(plan.padEnd(8), (c[plan] || 0) + '/12', JSON.stringify(c), `素地${ex.soji} 中身${ex.naka} 丸max${ex.maxChain} 会う${ex.dates.join(',')} ${ex.money}円`)
  }
  // 場面の3〜4択に出た物からしか選べない版（実際に遊ぶ人と同じ条件）
  let bad2 = 0
  for (const plan of Object.keys(P)) {
    const c = {}
    for (let i = 0; i < 12; i++) { const { who } = run(plan, seedFor(plan, 1000 + i * 37), null, null, true); c[who] = (c[who] || 0) + 1 }
    if ((c[plan] || 0) < 3) bad2++
    console.log('strict', plan.padEnd(8), (c[plan] || 0) + '/12', JSON.stringify(c))
  }
  console.log(bad2 ? `STRICT NG ${bad2}` : 'STRICT OK')
  // 場面の選択肢だけで、見せかけ（すぐ効く方・サプリ）ばかり選ぶ人と、地道な方ばかり選ぶ人
  const GOOD = new Set(['kujo', 'saeki', 'riku', 'minato', 'shikaku', 'jibun', 'tanaka'])
  for (const [nm, easy] of [['strictEasy', true], ['strictSlow', false]]) {
    const c = {}; let good = 0, N = 300
    for (let i = 0; i < N; i++) {
      let r = i * 17 + 3
      const pk = S => { r = (r * 1103515245 + 12345) & 0x7fffffff; const l = S.offer.filter(a => easy ? !Sim.isSlow(a) : Sim.isSlow(a)); const m = (l.length ? l : S.offer).filter(a => a !== 'fast'); return m[r % m.length] || S.offer[0] }
      const { who } = run('x', (9000 + i * 7919) >>> 0, pk, () => 1)
      c[who] = (c[who] || 0) + 1; if (GOOD.has(who)) good++
    }
    console.log(nm.padEnd(10), `良い相手 ${good}/${N}`, JSON.stringify(c))
    if (easy && good > 0) { bad2++; console.log('NG: 見せかけだけで良い相手に届いた') }
    if (!easy && good < N * 0.8) { bad2++; console.log('NG: 地道に積んでも良い相手に届かない') }
  }
  // 適当に押す人（ランダム）
  const rnd = {}, keys = Object.keys(D.ACT)
  for (let i = 0; i < 300; i++) { let r = i * 7 + 1; const pick = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return keys[r % keys.length] }; const { who } = run('x', 5000 + i, pick, () => (r & 1)); rnd[who] = (rnd[who] || 0) + 1 }
  console.log('random  ', JSON.stringify(rnd))
  // すぐ効く方だけ（楽な方を毎日ランダム）と、しんどい方だけ（ランダム）
  const fastK = ['makeup', 'skin', 'selfie'], slowK = ['run', 'cook', 'study', 'work', 'sleep']
  for (const [nm, ks] of [['fastOnly', fastK], ['slowOnly', slowK]]) {
    const c = {}; let so = 0, na = 0
    for (let i = 0; i < 300; i++) { let r = i * 13 + 5; const pick = S => { r = (r * 1103515245 + 12345) & 0x7fffffff; let a = ks[r % ks.length]; if (S.hp < 25) a = 'sleep'; if (Sim.cost(D, S, a) + S.money < 0) a = nm === 'slowOnly' ? 'work' : 'makeup'; return a }; const { who, S } = run('x', 7000 + i, pick, () => 1); c[who] = (c[who] || 0) + 1; so += S.soji; na += S.naka }
    console.log(nm.padEnd(8), JSON.stringify(c), `平均 素地${(so / 300).toFixed(0)} 中身${(na / 300).toFixed(0)}`)
  }
  console.log(bad ? `NG ${bad}` : 'ALL 12/12')
}
