// 시안용 가짜 참가자 시뮬레이션 (A·B 공통).
// 주소에 ?s=세션코드가 있으면 classroom/live.js가 attach()로 붙어서 가짜 대신 실제 참가 기록(Firebase 또는 ?local)을 흘려 줌.
// 사람 p = {i, name, picks:[주제], tp:지금 주제, run:지금 연속 횟수, lv:min(run,5) = 계단 칸/고리, done:그만 보기 눌렀나}
// 이벤트 = {type:'reset'} | {type:'pick', p, from:이전 lv, to:새 lv, run, tp}
window.SIM = (() => {
  const TOPICS = {
    music: ['음악', '#ff6b8b'], entertainment: ['예능', '#ffb84d'], news: ['뉴스', '#7a8cff'], economy: ['경제', '#2fbf86'],
    science: ['과학', '#36b9f0'], food: ['먹방', '#ff8a3d'], travel: ['여행', '#21c1b0'], arts: ['예술', '#c77dff'],
    sports: ['스포츠', '#7bc043'], gaming: ['게임', '#9b6bff'], history: ['역사', '#d4a72c'], health: ['건강', '#ef5d8a'],
  };
  const KEYS = Object.keys(TOPICS);
  const NAMES = '민지 서연 준호 도윤 하은 지우 서준 예린 시우 유나 건우 수아 현우 지민 채원 태윤 다은 민재 소율 은호 가윤 주원 하린 정우 서아 윤호 나연 지훈 아린 우진'.split(' ');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let people = [], listeners = [], t0 = 0, doneAt = 0, live = false;
  // 속도: 기본은 실제 수업처럼(인트로 도입부 30초~2분 뒤 첫 선택, 영상 하나에 15~45초). 주소에 ?fast를 붙이면 예전처럼 빠르게 훑어봄
  const FAST = new URLSearchParams(location.search).has('fast');
  const FIRST = FAST ? [600, 8000] : [30000, 120000], GAP = FAST ? [2600, 6800] : [15000, 45000];
  function reset(now) {
    t0 = now; doneAt = 0;
    // 실제 규칙처럼 최소 5개, 절반쯤은 5개에서 그만 보기·나머지는 6~15개까지 더 봄
    people = NAMES.map((name, i) => ({ i, name, picks: [], tp: null, run: 0, lv: 0, done: false, goal: 5 + (Math.random() < .5 ? 0 : 1 + Math.floor(Math.random() * 10)), at: now, next: now + rnd(...FIRST) }));
    listeners.forEach(f => f({ type: 'reset' }));
  }
  function tick(now) {
    if (live) return;
    if (!people.length) reset(now);
    for (const p of people) {
      if (p.done || now < p.next) continue;
      // 같은 주제를 이어 고를 확률: 연속이 길수록 더 빠져듦
      const same = p.tp && Math.random() < 0.5 + 0.1 * p.lv;
      const tp = same ? p.tp : pick(KEYS.filter(k => k !== p.tp));
      const from = p.lv;
      p.run = same ? p.run + 1 : 1; p.lv = Math.min(5, p.run);
      p.tp = tp; p.picks.push(tp); p.at = now; p.next = now + rnd(...GAP);
      if (p.picks.length >= p.goal || Math.min(p.run, p.picks.length - 5) >= 5) p.done = true;   // 실제 규칙처럼 기본 5개 뒤로 5번 연속이면 그 자리에서 끝
      listeners.forEach(f => f({ type: 'pick', p, from, to: p.lv, run: p.run, tp }));
    }
    const done = people.every(p => p.done);
    if (done && !doneAt) doneAt = now;
    if (doneAt && now - doneAt > 9000) reset(now);   // 다 끝나면 9초 뒤 처음부터 다시
  }
  return {
    TOPICS, tick, on: f => listeners.push(f), get people() { return people }, get live() { return live },
    // 실제 데이터 연결(classroom/live.js): 가짜 시뮬레이션을 멈추고 사람 목록·이벤트를 바깥에서 넣음
    attach() {
      live = true; people = []; listeners.forEach(f => f({ type: 'reset' }));
      return { set: list => { people = list }, emit: ev => listeners.forEach(f => f(ev)) };
    },
    stats() {
      const n = people.length, started = people.filter(p => p.picks.length).length, done = people.filter(p => p.done).length;
      const five = people.filter(p => p.lv === 5).length;
      return { n, started, done, five };
    },
  };
})();
