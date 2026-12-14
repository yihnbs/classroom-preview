// 14기 피드 실험 · 공통 코드 (참가자 화면 index.html + 발표 화면 screen.html)
// - 주제·색, 추천 규칙(도입부 prototypes/intro와 같은 규칙), 편향 지수, 닉네임
// - 저장소: Firebase Realtime Database 또는 로컬 모드(BroadcastChannel + localStorage)
import { firebaseConfig } from './firebase-config.js';

// 최소 5개를 고르면 '그만 보기'로 끝낼 수 있고, 계속 고를 수도 있음. MAXP = 저장하는 최대 개수(안전장치, Firebase 규칙과 같게)
export const MINP = 5;
export const MAXP = 20;
// 주제 색: 12색 모두 흰 배경 대비 3:1 이상, 서로(OKLab ΔE×100) 11.5 이상 떨어지게 고름.
// 스포츠는 진한 초록(강조색 #2fb344와 구분), 음악(빨간 장미)·건강(자홍)도 서로 멀게.
export const TOPIC = {music:['음악','#e0245e'],entertainment:['엔터','#bf8300'],news:['뉴스','#6b7280'],economy:['경제','#0a5f6b'],science:['과학','#06a0b8'],food:['음식','#e2560a'],travel:['여행','#2563eb'],arts:['예술','#a77ad8'],sports:['스포츠','#1a6e2e'],gaming:['게임','#5b2fc8'],history:['역사','#8a5634'],health:['건강','#c02aa2']};
export const TOPIC_KEYS = Object.keys(TOPIC);

/* ---------- 작은 도구 ---------- */
export const E = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const thumb = id => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
export const fmtV = n => n >= 1e8 ? `${(n/1e8).toFixed(1)}억회` : n >= 1e4 ? `${Math.round(n/1e4).toLocaleString('ko-KR')}만회` : n >= 1e3 ? `${(n/1e3).toFixed(1)}천회` : `${n}회`;
export const ago = d => { const days = Math.max(0, Math.round((new Date(2026,11,10) - new Date(d+'T00:00'))/864e5)); return days<1?'오늘':days<7?`${days}일 전`:days<30?`${Math.floor(days/7)}주 전`:days<365?`${Math.floor(days/30)}개월 전`:`${Math.floor(days/365)}년 전`; };

let poolP = null;
export function loadPool() { return poolP ||= fetch('pool.json').then(r => r.json()).then(j => j.videos); }

/* ---------- 닉네임 ---------- */
const ADJ = ['졸린','배고픈','신난','수줍은','용감한','느긋한','똑똑한','엉뚱한','다정한','바쁜','조용한','씩씩한','반짝이는','궁금한','꼼꼼한','명랑한','부지런한','심심한'];
const ANI = ['수달','판다','고양이','펭귄','다람쥐','여우','코알라','햄스터','너구리','부엉이','고슴도치','알파카','해달','비버','미어캣','거북이','토끼','고래'];
export const randomNick = () => `${ADJ[Math.floor(Math.random()*ADJ.length)]} ${ANI[Math.floor(Math.random()*ANI.length)]}`;

/* ---------- 이름 ----------
   이름은 선택. 비워 두면 자동 닉네임(형용사+동물)으로 익명 참여(anon: true).
   기록: { name?(1~12자), nick(항상), anon } · 화면에 보이는 이름 = name || nick */
export const NAME_MAX = 12;
export const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim();
// 리허설용 가짜 이름(지어낸 흔한 이름). 가짜 참가자의 약 80%가 이름, 나머지는 익명.
const FAKE_NAMES = ['김민지','이준호','박서연','최지훈','정하은','강도윤','조예린','윤시우','장수아','임건우','한지아','오태민','서유나','신민재','권다인','황준서','안채원','송현우','류지민','홍서준','전하린','고은우','문소율','양지호','손예준','배수빈','백승민','허윤서','남도현','유하윤','김지후','이서윤'];
let nameDeck = [];
// 이름은 겹치지 않게 섞어서 차례로(다 쓰면 다시 섞음 → 그때부터 "(2)"가 생김)
export const fakeIdentity = () => {
  if (Math.random() >= .8) return { nick: randomNick(), anon: true };
  if (!nameDeck.length) nameDeck = shuffle([...FAKE_NAMES]);
  return { name: nameDeck.pop(), nick: randomNick(), anon: false };
};

/* ---------- 추천 규칙 (prototypes/intro/index.html의 genNext와 같은 규칙) ----------
   - 고를 때마다 기존 주제 가중치 ×0.6, 고른 주제 +1
   - 다음 추천 12개: 대부분 가중치 높은 주제의 인기 영상(조회수 순)
   - 새 주제 칸은 [0,3,2,1,0][고른 횟수]개, 목록 맨 아래에 조회수 낮은 영상으로 */
export function newState() { return { weights: {}, seen: new Set(), cur: null, picks: [] }; }

export function firstFeed(pool, N = 12) {
  // 처음 피드: 주제가 골고루 섞인 인기 영상 (주제별로 돌아가며 1개씩)
  const g = {};
  shuffle(pool.filter(v => v.f !== 'shorts')).forEach(v => (g[v.tp] ||= []).push(v));
  for (const k in g) { g[k].sort((a,b) => b.v - a.v); g[k] = shuffle(g[k].slice(0, 20)); }
  const ks = shuffle(Object.keys(g)), o = [];
  for (let i = 0; o.length < N && i < 50; i++) for (const k of ks) if (g[k][i] && o.length < N) o.push(g[k][i]);
  return o;
}

export function applyPick(st, v) {
  st.picks.push({ tp: v.tp, id: v.id });
  st.seen.add(v.id);
  for (const k in st.weights) st.weights[k] *= .6;
  st.weights[v.tp] = (st.weights[v.tp] || 0) + 1;
  st.cur = v;
}

export function nextList(pool, st, N = 12) {
  const n = st.picks.length, nNew = [0,3,2,1,0][n] ?? 0, o = [], cur = st.cur;
  const ws = Object.entries(st.weights).filter(([,w]) => w > .05), tot = ws.reduce((a,[,w]) => a + w, 0);
  const ok = v => v.f !== 'shorts' && !st.seen.has(v.id) && !o.includes(v);
  for (let g = 0; o.length < N - nNew && g < 200; g++) {
    let x = Math.random() * tot, tp = ws[0][0];
    for (const [k,w] of ws) { if ((x -= w) <= 0) { tp = k; break; } }
    let c = pool.filter(v => ok(v) && v.tp === tp && (Math.random() < .5 ? v.sb === cur.sb : true));
    if (!c.length) c = pool.filter(v => ok(v) && v.tp === tp);
    c.sort((a,b) => b.v - a.v);
    const v = c[Math.floor(Math.random() * Math.min(c.length, 15))]; if (v) o.push(v);
  }
  o.sort((a,b) => b.v - a.v);
  for (const k of shuffle(TOPIC_KEYS.filter(k => !st.weights[k]))) {
    if (o.length >= N) break;
    const c = pool.filter(v => ok(v) && v.tp === k).sort((a,b) => a.v - b.v);
    const v = c[Math.floor(Math.random() * Math.max(1, c.length * .35))]; if (v) o.push(v);
  }
  return o;
}

/* ---------- 지표 ---------- */
// 편향 지수 = 100·(1 − H/ln K), H = 고른 영상들의 주제 분포 엔트로피, K = min(고른 개수, 주제 수 12) (도입부와 같은 식)
// 본 개수가 달라도 0(골고루)~100(한 주제만)이 되게 나눔. 5개면 예전 식(ln 5)과 같음
export const BIAS_RULE = '100 × (1 − 주제 엔트로피 ÷ ln K), K = 고른 개수(12개 넘으면 12)';
export function biasOf(picks) {
  const N = picks.length, K = Math.min(N, TOPIC_KEYS.length), cnt = {};
  if (K < 2) return 100;
  picks.forEach(p => cnt[p.tp] = (cnt[p.tp] || 0) + 1);
  let H = 0; for (const k in cnt) { const p = cnt[k] / N; H -= p * Math.log(p); }
  return Math.round(100 * (1 - H / Math.log(K)));
}
// 가장 길게 같은 주제를 연속으로 고른 횟수 (도입부 결과 유형·발표 화면 제목의 기준)
// 처음 5개(기본)는 빼고, 6번째부터 센 '끝에서부터 같은 주제 연속 횟수'. 이게 5가 되면 체험이 끝남
export function postRun(picks) {
  let n = 0; const L = picks.length;
  for (let i = L - 1; i >= MINP && picks[i].tp === picks[L - 1].tp; i--) n++;
  return n;
}
export function longestRun(picks) {
  let best = 0, n = 0;
  picks.forEach((p, i) => { n = i && picks[i - 1].tp === p.tp ? n + 1 : 1; best = Math.max(best, n); });
  return best;
}
export function topCount(picks) {
  const cnt = {}; let best = null;
  picks.forEach(p => { cnt[p.tp] = (cnt[p.tp] || 0) + 1; if (!best || cnt[p.tp] > cnt[best]) best = p.tp; });
  return { tp: best, n: best ? cnt[best] : 0 };
}
// "좁혀짐" 기준: 3·4·5번째 선택이 모두 같은 주제
export const NARROW_RULE = '3·4·5번째 선택이 모두 같은 주제면 "좁혀짐"으로 셉니다';
export const isNarrowed = picks => picks.length >= MINP && picks[2].tp === picks[3].tp && picks[3].tp === picks[4].tp;

/* ---------- 세션 코드 ---------- */
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 4 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

/* ---------- 저장소 ----------
   데이터 모양: sessions/{code}/meta = {active, owner, created}
               sessions/{code}/participants/{id} = {name?, nick, anon, n, picks:[{tp,id}], bias?, done?, ts}
   - 읽기: participants 전체는 세션 주인(meta.owner = 발표 화면의 익명 ID)만, 참가자는 자기 기록만.
   - 참가자는 시작할 때 1번, 고를 때마다 1번(진행 중 표시용), 끝날 때 1번(bias, done) 씁니다. */
const forceLocal = new URLSearchParams(location.search).has('local');
export const MODE = (!forceLocal && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('PASTE')) ? 'firebase' : 'local';

export async function openStore() { return MODE === 'firebase' ? firebaseStore() : localStore(); }

function localStore() {
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('ebt-classroom') : null;
  const subs = new Set();
  const key = (code, rest) => `ebt:${code}:${rest}`;
  const readAll = code => {
    const out = {}, pre = key(code, 'p:');
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(pre)) { try { out[k.slice(pre.length)] = JSON.parse(localStorage.getItem(k)); } catch (e) {} }
    }
    return out;
  };
  const notify = code => { subs.forEach(s => s.code === code && s.cb(readAll(code))); bc && bc.postMessage({ code }); };
  const onRemote = code => subs.forEach(s => s.code === code && s.cb(readAll(code)));
  if (bc) bc.onmessage = e => onRemote(e.data.code);
  addEventListener('storage', e => { const m = /^ebt:([^:]+):/.exec(e.key || ''); if (m) onRemote(m[1]); });
  let pid = sessionStorage.getItem('ebt:pid');
  if (!pid) { pid = 'L' + Math.random().toString(36).slice(2, 12); sessionStorage.setItem('ebt:pid', pid); }
  return {
    mode: 'local', uid: pid,
    async getMeta(code) { const m = localStorage.getItem(key(code, 'meta')); return m ? JSON.parse(m) : null; },
    async createSession(code) { localStorage.setItem(key(code, 'meta'), JSON.stringify({ active: true, owner: pid, created: Date.now() })); notify(code); },
    async stopAll(code) { const m = JSON.parse(localStorage.getItem(key(code, 'meta')) || 'null'); if (m) { localStorage.setItem(key(code, 'meta'), JSON.stringify({ ...m, stop: true })); notify(code); } },
    watchMeta(code, cb) { const s = { code, cb: () => this.getMeta(code).then(cb) }; subs.add(s); s.cb(); return () => subs.delete(s); },
    async closeSession(code) {
      // 로컬 모드는 기록도 지웁니다(Firebase 모드는 규칙상 삭제 불가 → 닫기만)
      Object.keys(localStorage).filter(k => k.startsWith(`ebt:${code}:`)).forEach(k => localStorage.removeItem(k));
      notify(code);
    },
    async save(code, id, data) { localStorage.setItem(key(code, 'p:' + id), JSON.stringify({ ...data, ts: Date.now() })); notify(code); },
    watch(code, cb) { const s = { code, cb }; subs.add(s); cb(readAll(code)); return () => subs.delete(s); }
  };
}

async function firebaseStore() {
  const V = '10.12.2';
  const [{ initializeApp }, auth, db] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-database.js`)
  ]);
  const app = initializeApp(firebaseConfig);
  const a = auth.getAuth(app);
  const cred = await auth.signInAnonymously(a); // 콘솔에서 "익명" 로그인을 켜 두어야 합니다
  const uid = cred.user.uid;
  const d = db.getDatabase(app);
  const r = p => db.ref(d, p);
  return {
    mode: 'firebase', uid,
    async getMeta(code) { const s = await db.get(r(`sessions/${code}/meta`)); return s.exists() ? s.val() : null; },
    async createSession(code) { await db.set(r(`sessions/${code}/meta`), { active: true, owner: uid, created: db.serverTimestamp() }); },
    async closeSession(code) { await db.update(r(`sessions/${code}/meta`), { active: false }); },
    // 발표자가 '모두 결과 보기'로 마감: meta.stop = true → 참가자 화면(collect.js)이 보고 결과 시트로 넘어감
    async stopAll(code) { await db.update(r(`sessions/${code}/meta`), { stop: true }); },
    watchMeta(code, cb) { return db.onValue(r(`sessions/${code}/meta`), s => cb(s.val()), e => console.warn(e)); },
    async save(code, id, data) { await db.set(r(`sessions/${code}/participants/${id}`), { ...data, ts: db.serverTimestamp() }); },
    // 규칙상 세션 주인만 읽을 수 있습니다. 다른 기기·브라우저에서 열면 onError가 불립니다.
    watch(code, cb, onError) { return db.onValue(r(`sessions/${code}/participants`), s => cb(s.val() || {}), e => onError ? onError(e) : console.warn(e)); }
  };
}

/* ---------- 가짜 참가자 (리허설·캡처용) ----------
   실제 추천 규칙(nextList)을 그대로 돌립니다. 대부분은 목록 위쪽(인기 영상)을 고르고,
   사람마다 "맨 아래 새 주제 칸"을 고를 확률(호기심)을 다르게 줍니다. */
export function simulatePerson(pool) {
  const st = newState();
  const curious = Math.random() < .25 ? .45 + Math.random() * .35 : Math.random() * .15;
  let list = firstFeed(pool);
  // 최소 5개, 더 보는 사람도 있게(절반쯤은 5개에서 그만, 나머지는 6~15개)
  const total = MINP + (Math.random() < .5 ? 0 : 1 + Math.floor(Math.random() * 10));
  for (let i = 0; i < total; i++) {
    const nNew = [0,3,2,1,0][i] ?? 0;
    let v;
    if (i === 0) v = list[Math.floor(Math.random() * list.length)];
    else if (nNew && Math.random() < curious) v = list[list.length - 1 - Math.floor(Math.random() * nNew)];
    else v = list[Math.floor(Math.random() * Math.min(5, list.length))];
    applyPick(st, v);
    if (postRun(st.picks) >= MINP) break;   // 기본 5개 뒤로 같은 주제 5번 연속이면 그 자리에서 끝(실제 체험과 같은 규칙)
    if (i < total - 1) list = nextList(pool, st);
  }
  return st.picks;
}

/* ---------- 결과 내보내기 (발표 화면 → JSON/CSV, report.html이 읽음) ---------- */
const arr = x => Array.isArray(x) ? x : x ? Object.values(x) : [];
// 같은 이름이 여럿이면 표시할 때만 " (2)"를 붙입니다(저장된 값은 그대로). 순서는 id 순이라 실시간으로 바뀌지 않습니다.
export function withDisplayNames(P) {
  const c = {};
  [...P].sort((a, b) => String(a.id).localeCompare(String(b.id))).forEach(p => {
    const b = p.name || p.nick || '이름 없음'; c[b] = (c[b] || 0) + 1;
    p.display = c[b] > 1 ? `${b} (${c[b]})` : b;
  });
  return P;
}
// 저장소의 원본 기록 {id: {...}} → 정리된 사람 목록
export function normalizePeople(raw) {
  return withDisplayNames(Object.entries(raw || {}).map(([id, p]) => {
    const name = cleanName(p.name).slice(0, NAME_MAX);
    const picks = arr(p.picks).filter(q => q && TOPIC[q.tp]).slice(0, MAXP).map(q => ({ tp: q.tp, id: String(q.id || ''), ...(q.title ? { title: q.title } : {}) }));
    return { id, name, nick: String(p.nick || ''), anon: !name, done: !!p.done && picks.length >= MINP, ts: +p.ts || 0, picks };
  }));
}
export function toResults({ code, meta, raw, pool, mode }) {
  const byId = new Map((pool || []).map(v => [v.id, v.t]));
  const P = normalizePeople(raw);
  return {
    app: 'ebutuoy-classroom', version: 1, exportedAt: new Date().toISOString(),
    session: { code, mode, active: !!meta?.active, created: +meta?.created || null, createdAt: meta?.created ? new Date(+meta.created).toISOString() : null },
    rule: { narrowed: NARROW_RULE, bias: BIAS_RULE, longest: '가장 길게 같은 주제를 연속으로 고른 횟수' },
    participants: P.map(p => ({
      id: p.id, name: p.name || null, nick: p.nick, anon: p.anon, display: p.display, done: p.done, n: p.picks.length,
      picks: p.picks.map((q, i) => ({ round: i + 1, tp: q.tp, topic: TOPIC[q.tp][0], id: q.id, title: q.title || byId.get(q.id) || null })),
      bias: p.done ? biasOf(p.picks) : null, longest: p.picks.length ? longestRun(p.picks) : null, narrowed: p.done ? isNarrowed(p.picks) : null,
      ts: p.ts || null, time: p.ts ? new Date(p.ts).toISOString() : null
    }))
  };
}
export function toCSV(res) {
  const q = v => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const K = Math.max(MINP, ...res.participants.map(p => p.picks.length));   // 가장 많이 고른 사람에 맞춰 pick 칸 수
  const head = ['name', 'anonymous', 'n', ...Array.from({ length: K }, (_, i) => `pick${i + 1}`), 'longest', 'bias', 'narrowed'];
  const rows = res.participants.map(p => [p.display, p.anon ? 'yes' : 'no', p.n, ...Array.from({ length: K }, (_, i) => p.picks[i]?.topic ?? ''),
    p.longest ?? '', p.bias ?? '', p.narrowed == null ? '' : p.narrowed ? 'yes' : 'no']);
  return '\ufeff' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n') + '\r\n'; // BOM: 엑셀에서 한글 깨짐 방지
}
export function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type }));
  a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
