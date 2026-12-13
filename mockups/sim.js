// 시안용 가짜 참가자 시뮬레이션 (A·B 공통). 실제 대시보드에서는 Firebase 데이터로 바뀜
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
  let people = [], listeners = [], t0 = 0, doneAt = 0;
  function reset(now) {
    t0 = now; doneAt = 0;
    people = NAMES.map((name, i) => ({ i, name, picks: [], tp: null, lv: 0, at: now, next: now + rnd(600, 8000) }));
    listeners.forEach(f => f({ type: 'reset' }));
  }
  function tick(now) {
    if (!people.length) reset(now);
    for (const p of people) {
      if (p.picks.length >= 5 || now < p.next) continue;
      // 같은 주제를 이어 고를 확률: 연속이 길수록 더 빠져듦
      const same = p.tp && Math.random() < 0.5 + 0.1 * p.lv;
      const tp = same ? p.tp : pick(KEYS.filter(k => k !== p.tp));
      const from = p.lv;
      p.lv = same ? Math.min(5, p.lv + 1) : 1;
      p.tp = tp; p.picks.push(tp); p.at = now; p.next = now + rnd(2600, 6800);
      listeners.forEach(f => f({ type: 'pick', p, from, to: p.lv, tp }));
    }
    const done = people.every(p => p.picks.length >= 5);
    if (done && !doneAt) doneAt = now;
    if (doneAt && now - doneAt > 9000) reset(now);   // 다 끝나면 9초 뒤 처음부터 다시
  }
  return {
    TOPICS, tick, on: f => listeners.push(f), get people() { return people },
    stats() {
      const n = people.length, started = people.filter(p => p.picks.length).length, done = people.filter(p => p.picks.length >= 5).length;
      const five = people.filter(p => p.lv === 5).length;
      return { n, started, done, five };
    },
  };
})();
