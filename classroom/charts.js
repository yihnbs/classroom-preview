// 14기 피드 실험 · 차트 공통 코드 (발표 화면 screen.html + 결과 대시보드 report.html)
// - drawFlow: 1→5번째 선택 흐름(앨루비얼). 글자 모양은 CSS 클래스 대신 SVG 속성으로 넣어서
//   PNG로 저장할 때도 똑같이 나옵니다.
// - svgToPng: SVG 프레임 → 2배 PNG (SVG → 이미지 → 캔버스)
// d3는 전역(window.d3)을 씁니다.
import { MINP as MAXP, TOPIC, TOPIC_KEYS, isNarrowed } from './shared.js';   // 아래 차트들은 계단 5칸 기준(5번 이상 연속은 맨 위 칸에 모음)

export const FONT = '-apple-system, "Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", sans-serif';
export const INK = '#14171a', SUB = '#5f6670', MUTE = '#9aa0a6', LINE = '#e3e6e8';

// 제목 문장용 숫자: 끝낸 사람 수와 "좁혀짐" 수
export function narrowStats(done) { return { n: done.length, nar: done.filter(p => isNarrowed(p.picks)).length }; }

/* ---------- 선택 흐름 ----------
   svg: d3 selection(<svg> 또는 <g>), P: [{id, picks:[{tp}]}], 크기 W×H 안에 그림.
   opts.s = 글자·막대 배율(발표 화면 1, 1600×900 슬라이드 ≈1.6), opts.animate = false면 바로 그림 */
export function drawFlow(svg, P, { W, H, s = 1, animate = true } = {}) {
  const d3 = window.d3;
  const top = 46 * s, bot = 6, left = 2, right = 96 * s, nodeW = 16 * s, pad = 6 * s;
  // 주제 순서: 전체 선택 수가 많은 순 (같으면 기본 순서)
  const tot = {}; P.forEach(p => p.picks.forEach(q => tot[q.tp] = (tot[q.tp] || 0) + 1));
  const order = TOPIC_KEYS.filter(k => tot[k]).sort((a, b) => tot[b] - tot[a] || TOPIC_KEYS.indexOf(a) - TOPIC_KEYS.indexOf(b));
  const rank = Object.fromEntries(order.map((k, i) => [k, i]));
  const cols = d3.range(MAXP).map(r => {
    const who = P.filter(p => p.picks.length > r), c = {};
    who.forEach(p => c[p.picks[r].tp] = (c[p.picks[r].tp] || 0) + 1);
    const same = r ? who.filter(p => p.picks[r].tp === p.picks[r - 1].tp).length : 0;
    return { r, n: who.length, same, nodes: order.filter(k => c[k]).map(k => ({ r, tp: k, n: c[k] })) };
  });
  const innerH = H - top - bot;
  const k = d3.min(cols.filter(c => c.n), c => (innerH - pad * (c.nodes.length - 1)) / c.n) || 1;
  const x = r => left + r * (W - left - right - nodeW) / (MAXP - 1);
  const nodeMap = {};
  cols.forEach(c => { let y = top; c.nodes.forEach(nd => { nd.x = x(c.r); nd.y = y; nd.h = nd.n * k; y += nd.h + pad; nd.so = 0; nd.to = 0; nodeMap[`${c.r}-${nd.tp}`] = nd; }); });
  // 띠: r번째 → r+1번째 주제 조합별 사람 수
  const links = [];
  for (let r = 0; r < MAXP - 1; r++) {
    const m = {};
    P.filter(p => p.picks.length > r + 1).forEach(p => { const key = p.picks[r].tp + '>' + p.picks[r + 1].tp; m[key] = (m[key] || 0) + 1; });
    Object.entries(m).forEach(([key, n]) => { const [a, b] = key.split('>'); links.push({ r, a, b, n, key: `${r}-${key}` }); });
  }
  d3.groups(links, l => `${l.r}-${l.a}`).forEach(([, ls]) => ls.sort((p, q) => rank[p.b] - rank[q.b]).forEach(l => { const n = nodeMap[`${l.r}-${l.a}`]; l.sy = n.y + n.so; n.so += l.n * k; }));
  d3.groups(links, l => `${l.r + 1}-${l.b}`).forEach(([, ls]) => ls.sort((p, q) => rank[p.a] - rank[q.a]).forEach(l => { const t = nodeMap[`${l.r + 1}-${l.b}`]; l.ty = t.y + t.to; t.to += l.n * k; }));
  const path = l => { const x0 = x(l.r) + nodeW, x1 = x(l.r + 1), xm = (x0 + x1) / 2, h = l.n * k;
    return `M${x0},${l.sy}C${xm},${l.sy} ${xm},${l.ty} ${x1},${l.ty}L${x1},${l.ty + h}C${xm},${l.ty + h} ${xm},${l.sy + h} ${x0},${l.sy + h}Z`; };
  const T = animate ? svg.transition().duration(600).ease(d3.easeCubicOut) : null;
  const tr = sel => T ? sel.transition(T) : sel;
  const exit = ex => T ? ex.transition(T).attr('opacity', 0).remove() : ex.remove();

  tr(svg.selectAll('g.links').data([0]).join('g').attr('class', 'links')
    .selectAll('path').data(links, l => l.key).join(
      en => en.append('path').attr('d', path).attr('opacity', 0),
      up => up, exit)
    .attr('fill', l => TOPIC[l.a][1]))
    .attr('d', path).attr('opacity', l => l.a === l.b ? .55 : .16);

  tr(svg.selectAll('g.nodes').data([0]).join('g').attr('class', 'nodes')
    .selectAll('rect').data(Object.values(nodeMap), d => `${d.r}-${d.tp}`).join(
      en => en.append('rect').attr('x', d => d.x).attr('y', d => d.y).attr('height', d => d.h).attr('opacity', 0),
      up => up, exit)
    .attr('width', nodeW).attr('rx', 3 * s).attr('fill', d => TOPIC[d.tp][1]))
    .attr('x', d => d.x).attr('y', d => d.y).attr('height', d => Math.max(1, d.h)).attr('opacity', 1);

  const fs = 13 * s;
  tr(svg.selectAll('g.labels').data([0]).join('g').attr('class', 'labels')
    .selectAll('text').data(Object.values(nodeMap).filter(d => d.h >= fs + 2), d => `${d.r}-${d.tp}`).join(
      en => en.append('text').attr('x', d => d.x + nodeW + 6 * s).attr('y', d => d.y + d.h / 2).attr('opacity', 0),
      up => up, ex => ex.remove())
    .attr('font-family', FONT).attr('font-size', fs).attr('font-weight', 600)
    .attr('paint-order', 'stroke').attr('stroke', '#fff').attr('stroke-width', 4 * s).attr('stroke-linejoin', 'round')
    .attr('dy', '.35em').attr('fill', d => d3.color(TOPIC[d.tp][1]).darker(.6))
    .text(d => `${TOPIC[d.tp][0]} ${d.n}`))
    .attr('x', d => d.x + nodeW + 6 * s).attr('y', d => d.y + d.h / 2).attr('opacity', 1);

  const hd = svg.selectAll('g.heads').data([0]).join('g').attr('class', 'heads')
    .selectAll('g').data(cols).join(en => { const g = en.append('g'); g.append('text').attr('class', 'colh'); g.append('text').attr('class', 'cols'); return g; })
    .attr('transform', c => `translate(${x(c.r)},${12 * s})`);
  hd.select('.colh').attr('font-family', FONT).attr('font-size', 15 * s).attr('font-weight', 700).attr('fill', INK)
    .text(c => `${c.r + 1}번째 선택`);
  hd.select('.cols').attr('font-family', FONT).attr('y', 18 * s).attr('font-size', 12 * s).attr('fill', SUB)
    .text(c => !c.n ? '' : c.r ? `같은 주제 또 고름 ${Math.round(100 * c.same / c.n)}%` : `${c.n}명 · 주제 ${c.nodes.length}개`);
  return cols;
}

/* ---------- SVG → PNG ----------
   SVG를 이미지로 그릴 때는 페이지 CSS가 따라가지 않아서, 글자·도형의 계산된 스타일을 속성으로 복사합니다.
   글꼴은 시스템 글꼴(Apple SD Gothic Neo 등)이라 이미지 안에서도 그대로 쓰입니다. */
const STYLE_PROPS = ['font-family', 'font-size', 'font-weight', 'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'paint-order', 'text-anchor', 'dominant-baseline', 'letter-spacing', 'visibility'];
export function svgMarkup(svgEl, W, H) {
  const clone = svgEl.cloneNode(true);
  const src = [svgEl, ...svgEl.querySelectorAll('*')], dst = [clone, ...clone.querySelectorAll('*')];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el), d = dst[i];
    STYLE_PROPS.forEach(p => { const v = cs.getPropertyValue(p); if (v) d.style.setProperty(p, v); });
  });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', W); clone.setAttribute('height', H);
  clone.setAttribute('viewBox', `0 0 ${W} ${H}`);
  clone.style.removeProperty('width'); clone.style.removeProperty('height');
  return new XMLSerializer().serializeToString(clone);
}
export async function svgToPng(svgEl, { W = 1600, H = 900, scale = 2 } = {}) {
  await document.fonts?.ready;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMarkup(svgEl, W, H));
  const img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('SVG 이미지를 만들지 못했어요')); img.src = url; });
  const cv = document.createElement('canvas'); cv.width = W * scale; cv.height = H * scale;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise(ok => cv.toBlob(ok, 'image/png'));
}

/* ---------- 사람별 5번 선택 (발표 화면) ----------
   한 줄 = 한 사람, 점 = 1~5번째 선택. 색은 두 가지만:
   초록 = 그 사람이 마지막(5번째)에 고른 주제, 회색 = 그 밖의 주제.
   같은 주제를 연달아 고른 칸 사이는 굵은 선으로 잇고, 줄 끝에 마지막 주제 이름을 씁니다.
   위에서부터 좁혀짐(끝냄) → 나머지(끝냄) → 고르는 중. 위치는 애니메이션 없이 바로 잡아 겹치지 않게. */
export const ROW_ON = '#1a7f37', ROW_OFF = '#c9ced3';
export function drawRows(svg, P, { W, H, s = 1 } = {}) {
  const grp = p => p.done ? (isNarrowed(p.picks) ? 0 : 1) : 2;
  const tail = p => { let n = 1; for (let i = p.picks.length - 1; i > 0 && p.picks[i - 1].tp === p.picks[i].tp; i--) n++; return n; };
  const rows = P.filter(p => p.picks.length).map(p => ({ p, g: grp(p), t: tail(p), last: p.picks.at(-1).tp }))
    .sort((a, b) => a.g - b.g || (a.g < 2 ? b.t - a.t : b.p.picks.length - a.p.picks.length) || a.p.ts - b.p.ts);
  const GN = ['좁혀짐', '나머지', '고르는 중'], cnt = [0, 0, 0]; rows.forEach(r => cnt[r.g]++);
  const top = 26 * s, gapG = 18 * s, nG = cnt.filter(Boolean).length;
  const left = 170 * s, right = 120 * s, cw = (W - left - right) / (MAXP - 1);
  const step = Math.min(26 * s, (H - top - gapG * (nG - 1)) / Math.max(rows.length, 1));
  const rad = Math.max(2.5, Math.min(7 * s, step * .32)), fs = Math.max(9, Math.min(14 * s, step * .62));
  let y = top, prev = -1;
  rows.forEach(r => { if (prev >= 0 && r.g !== prev) y += gapG; r.y = y + step / 2; r.first = r.g !== prev; prev = r.g; y += step; });
  const cx = i => left + cw * i;

  svg.selectAll('g.heads').data([0]).join('g').attr('class', 'heads').selectAll('text').data(d3.range(MAXP)).join('text')
    .attr('x', cx).attr('y', 12 * s).attr('text-anchor', 'middle')
    .attr('font-family', FONT).attr('font-size', 14 * s).attr('font-weight', 700).attr('fill', INK).text(r => `${r + 1}번째`);
  svg.selectAll('g.groups').data([0]).join('g').attr('class', 'groups').selectAll('text').data(rows.filter(r => r.first), r => r.g).join('text')
    .attr('x', 0).attr('y', r => r.y + fs * .35).attr('font-family', FONT).attr('font-size', 15 * s).attr('font-weight', 700)
    .attr('fill', r => r.g === 0 ? ROW_ON : SUB).text(r => `${GN[r.g]} ${cnt[r.g]}명`);

  const g = svg.selectAll('g.rows').data([0]).join('g').attr('class', 'rows').selectAll('g.row').data(rows, r => r.p.id)
    .join(en => { const e = en.append('g').attr('class', 'row').attr('opacity', 0); e.transition().duration(400).attr('opacity', 1); return e; })
    .attr('transform', r => `translate(0,${r.y})`);
  g.attr('data-tip', r => `${r.p.display} · ${r.p.picks.map(q => TOPIC[q.tp][0]).join(' → ')}`);
  g.selectAll('text.nm').data(r => [r]).join('text').attr('class', 'nm')
    .attr('x', left - 18 * s).attr('dy', '.35em').attr('text-anchor', 'end').attr('font-family', FONT)
    .attr('font-size', fs).attr('fill', r => r.p.anon ? MUTE : SUB).text(r => step >= 11 ? r.p.display : '');
  // 연결선: 같은 주제를 연달아 고르면 굵게(초록이면 초록), 아니면 가는 회색
  g.selectAll('line').data(r => r.p.picks.slice(1).map((q, i) => ({ i, same: q.tp === r.p.picks[i].tp, on: q.tp === r.last }))).join('line')
    .attr('x1', d => cx(d.i)).attr('x2', d => cx(d.i + 1)).attr('y1', 0).attr('y2', 0)
    .attr('stroke', d => d.same ? (d.on ? ROW_ON : ROW_OFF) : '#e3e6e8')
    .attr('stroke-width', d => d.same ? rad * 1.5 : 1.5).attr('stroke-linecap', 'round');
  g.selectAll('circle').data(r => r.p.picks.map((q, i) => ({ i, on: q.tp === r.last }))).join('circle')
    .attr('cx', d => cx(d.i)).attr('r', rad).attr('fill', d => d.on ? ROW_ON : ROW_OFF);
  g.selectAll('text.tp').data(r => [r]).join('text').attr('class', 'tp')
    .attr('x', r => cx(r.p.picks.length - 1) + rad + 10 * s).attr('dy', '.35em').attr('font-family', FONT)
    .attr('font-size', fs).attr('font-weight', 700).attr('fill', r => r.g === 0 ? INK : SUB)
    .text(r => step >= 9 ? `${TOPIC[r.last][0]}${r.t > 1 ? ' ×' + r.t : ''}` : '');
  return { rows, cnt };
}

/* ---------- 연속 계단 (발표 화면) ----------
   한 칸 = 지금 같은 주제를 몇 번 연속 보고 있나(1~5, 5번 이상은 맨 위 칸. 기본 5개 뒤로 5번 연속이면 체험이 끝남), 이름표 = 한 사람.
   같은 주제를 또 고르면 한 칸 위로, 다른 주제를 고르면 1칸으로 떨어집니다.
   이름표는 HTML로 그리고(한글 줄바꿈·잘림이 쉬움), 칸이 바뀌면 원래 자리에서 미끄러져 옵니다(FLIP). */
export function streakOf(picks) {
  let n = 0;
  for (let i = picks.length - 1; i >= 0 && picks[i].tp === picks.at(-1).tp; i--) n++;
  return n;
}
export function drawStairs(el, P, { onHover, onLeave } = {}) {
  const d3 = window.d3;
  const people = P.filter(p => p.picks.length).map(p => { const run = streakOf(p.picks); return { p, run, lv: Math.min(run, MAXP), tp: p.picks.at(-1).tp }; });
  // 처음 그릴 때 칸 5개를 만듦 (위 = 5번 연속)
  if (!el.querySelector('.stair')) {
    el.innerHTML = '';
    for (let lv = MAXP; lv >= 1; lv--) {
      const row = document.createElement('div'); row.className = 'stair'; row.dataset.lv = lv;
      row.innerHTML = `<div class="st-h"><span class="st-steps">${'<i></i>'.repeat(lv)}</span><b>${lv === MAXP ? '5번 이상 연속' : lv === 1 ? '새 주제' : lv + '번 연속'}</b><em></em></div><div class="st-chips"></div>`;
      el.append(row);
    }
  }
  // 이동 전 위치 기록 (FLIP)
  const before = new Map(); // 칸이 바뀐 이름표만 움직임. 같은 칸 안에서 밀리는 건 바로 자리 잡음(덜 어지럽게)
  el.querySelectorAll('.chip').forEach(c => before.set(c.dataset.id, { r: c.getBoundingClientRect(), lv: c.dataset.lv }));
  const byLv = d3.group(people, d => d.lv);
  el.querySelectorAll('.stair').forEach(row => {
    const lv = +row.dataset.lv, list = (byLv.get(lv) || []).sort((a, b) => (b.p.done - a.p.done) || a.p.ts - b.p.ts);
    row.querySelector('em').textContent = list.length ? `${list.length}명` : '';
    row.style.flexGrow = 2 + list.length;
    d3.select(row.querySelector('.st-chips')).selectAll('.chip').data(list, d => d.p.id)
      .join(en => { const c = en.append('span').attr('class', 'chip'); c.append('b'); c.append('small'); return c; })
      .attr('data-id', d => d.p.id).attr('data-lv', d => d.lv)
      .classed('anon', d => d.p.anon).classed('live', d => !d.p.done).classed('top', d => d.lv === MAXP)
      .style('--c', d => TOPIC[d.tp][1])
      .call(c => c.select('b').text(d => d.p.display))
      .call(c => c.select('small').text(d => d.run > 1 ? `${TOPIC[d.tp][0]} ×${d.run}` : TOPIC[d.tp][0]))
      .on('mouseenter mousemove', (e, d) => onHover && onHover(e, d.p)).on('mouseleave', () => onLeave && onLeave())
      .order();
  });
  // 칸 안에 다 들어가게 글자 크기 조정 (최대 17px, 최소 11px)
  let fs = 17;
  const fits = () => [...el.querySelectorAll('.st-chips')].every(c => c.scrollHeight <= c.clientHeight + 1);
  do { el.style.setProperty('--fs', fs + 'px'); } while (!fits() && --fs >= 11);
  // FLIP: 새 자리에서 원래 자리만큼 되돌렸다가 0으로
  el.querySelectorAll('.chip').forEach(c => {
    const o = before.get(c.dataset.id), b = c.getBoundingClientRect();
    if (o && o.lv === c.dataset.lv) return;
    // 한 칸 올라간 사람은 잠깐 반짝여서 "방금 또 골랐다"가 눈에 띄게
    if (o && +c.dataset.lv > +o.lv) c.animate([{ boxShadow: '0 0 0 0 var(--c)' }, { boxShadow: '0 0 0 6px transparent' }], { duration: 900, delay: 500, easing: 'ease-out' });
    const a = o && o.r;
    if (!a) { c.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' }); return; }
    const dx = a.left - b.left, dy = a.top - b.top;
    if (Math.abs(dx) + Math.abs(dy) > 1) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
  return { counts: d3.range(1, MAXP + 1).map(lv => (byLv.get(lv) || []).length) };
}
