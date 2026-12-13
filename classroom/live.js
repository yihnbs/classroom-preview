// 시안 A·B(mockups/)를 실제 참가 기록에 붙이는 연결부.
// 쓰는 법: 시안 주소 뒤에 ?s=세션코드 (로컬 모드 시험은 ?s=코드&local).
//   - shared.js의 openStore()로 Firebase(또는 로컬 모드)에 붙어서 sessions/{코드}/participants를 실시간으로 받음
//   - 받은 기록을 시안이 쓰는 SIM 모양({i, name, picks, tp, run, lv, done})으로 바꾸고,
//     새로 고른 영상마다 {type:'pick', p, from, to, run, tp} 이벤트를 하나씩 흘려 줌(그래서 시안의 점프·튕김 연출이 그대로 동작)
//   - 읽기 권한: 규칙상 로그인(익명)한 사람은 participants를 읽을 수 있음(database.rules.json)
import { openStore, normalizePeople, cleanCode } from './shared.js';

export async function connect(rawCode, SIM, { onStatus } = {}) {
  const code = cleanCode(rawCode), say = t => onStatus && onStatus(t);
  if (!code) return say('세션 코드가 없어요');
  const store = await openStore();
  const meta = await store.getMeta(code);
  if (!meta) return say(`세션 ${code}을 찾지 못했어요`);
  const h = SIM.attach(), byId = new Map();
  let seq = 0;
  say(`세션 ${code} · 실시간${store.mode === 'local' ? ' (로컬 모드)' : ''}`);
  return store.watch(code, raw => {
    const P = normalizePeople(raw), events = [], seen = new Set(), now = performance.now();
    for (const q of P) {
      seen.add(q.id);
      let p = byId.get(q.id);
      if (!p) { p = { i: seq++, id: q.id, name: q.display, picks: [], tp: null, run: 0, lv: 0, done: false, at: now }; byId.set(q.id, p); }
      p.name = q.display; p.done = q.done;
      if (q.picks.length < p.picks.length) { p.picks = []; p.tp = null; p.run = 0; p.lv = 0; }   // 기록이 줄면(다시 시작) 처음부터
      for (let k = p.picks.length; k < q.picks.length; k++) {
        const tp = q.picks[k].tp, from = p.lv;
        p.run = p.tp === tp ? p.run + 1 : 1; p.lv = Math.min(5, p.run); p.tp = tp; p.picks.push(tp); p.at = now;
        events.push({ type: 'pick', p, from, to: p.lv, run: p.run, tp });
      }
    }
    for (const id of [...byId.keys()]) if (!seen.has(id)) byId.delete(id);
    h.set([...byId.values()]);
    events.forEach(h.emit);
  }, e => { console.warn(e); say('기록을 읽을 권한이 없어요(Firebase 규칙 확인)'); });
}
