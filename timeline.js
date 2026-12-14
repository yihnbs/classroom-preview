/* 결과 시트의 "오늘 하루 타임라인": 10:00~24:00(자정 넘게 봤으면 그 시각까지) 한 줄에 고른 영상(주제 색 블록), 단톡방을 연 때(점), 눈 뜬 때(선)를 보여 준다.
   기록: 영상 선택 시각은 picks[i].at, 시간 건너뛰기는 DAY.log, 단톡방 열고 닫은 시각은 여기서 직접 기록한다. 시간 단위는 하루 0시부터의 분(abs). */
window.TL=(()=>{
  const S=600;let EN=1440,W=EN-S;                   // 10:00 ~ 24:00, 자정을 넘기면 render에서 끝을 늘림
  const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const now=()=>window.IX?IX.T0+IX.mins:S;
  const hhmm=a=>{a=Math.round(a);return `${String(Math.floor(a/60)%24).padStart(2,'0')}:${String(a%60).padStart(2,'0')}`};
  const dur=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?`${h}시간${r?` ${r}분`:''}`:`${r}분`};
  const pct=a=>Math.max(0,Math.min(100,(a-S)/W*100));

  // 단톡방 세션 기록: 채팅 화면(.ov.chatv)에 on 클래스가 붙고 떨어지는 때
  const chats=[];let openAt=null;
  function watch(){const sc=document.querySelector('.screen');if(!sc)return;
    new MutationObserver(()=>{const on=!!sc.querySelector('.ov.chatv.on');
      if(on&&openAt==null)openAt=now();
      else if(!on&&openAt!=null){chats.push({from:openAt,to:Math.max(openAt,now())});openAt=null}
    }).observe(sc,{subtree:true,attributes:true,attributeFilter:['class'],childList:true})}
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',watch):watch();

  function render(sheet,picks){
    if(!window.IX||!picks.length)return;
    const end=now(),wake=IX.T0+(IX.wakeM||0),log=window.DAY?.log||[],T=IX.TOPIC;
    EN=Math.max(1440,Math.ceil(end/60)*60);W=EN-S;
    const HR=[];for(let h=12;h*60<EN-60;h+=3)HR.push(h);   // 끝 시각 라벨과 겹치지 않게 1시간 앞까지만   // 눈금: 12, 15, 18, 21, (0, 3시…)
    const sess=[...chats];if(openAt!=null)sess.push({from:openAt,to:end});
    // 영상 블록: 고른 시각부터, 그 뒤 시간 건너뛰기가 있으면 건너뛴 만큼, 없으면 다음 선택까지
    const blocks=picks.map((p,i)=>{const from=p.at??wake,sk=log.find(l=>l.k===i+1),to=sk?sk.from+sk.add:(picks[i+1]?.at??end);
      return {p,from,to:Math.max(from,Math.min(to,end))}});
    const used=[...new Set(picks.map(p=>p.tp))];
    const box=document.createElement('div');box.className='box tl';
    box.innerHTML=`<div class="tlh"><b>오늘 하루 타임라인</b><span>${hhmm(wake)} 눈 뜸 → ${end>=1440?'새벽 ':''}${hhmm(end)} ${IX.stopped?'폰 내려놓음':'아직 폰'}</span></div>
    <div class="tlw"><span class="tlwake" style="left:${pct(wake)}%" data-k="w" role="button" tabindex="0" aria-label="눈 뜸 ${hhmm(wake)}"><em>눈 뜸 ${hhmm(wake)}</em></span></div>
    <div class="tltr">${HR.map(h=>`<i class="tlg" style="left:${pct(h*60)}%"></i>`).join('')}
      ${blocks.map((b,i)=>`<span class="tlb" data-k="b${i}" role="button" tabindex="0" style="left:${pct(b.from)}%;width:${pct(b.to)-pct(b.from)}%;background:${T[b.p.tp][1]}${b.to-b.from<5?';z-index:1':''}" aria-label="${E(b.p.t)} ${hhmm(b.from)}–${hhmm(b.to)}"></span>`).join('')}</div>
    <div class="tlc">${sess.map((c,i)=>`<span class="tld" data-k="c${i}" role="button" tabindex="0" style="left:${pct((c.from+c.to)/2)}%" aria-label="단톡방 ${hhmm(c.from)}"></span>`).join('')}</div>
    <div class="tlx"><span style="left:0">10:00</span>${HR.map(h=>`<span class="m" style="left:${pct(h*60)}%">${h%24}</span>`).join('')}<span style="right:0">${hhmm(EN)}</span></div>
    <div class="tll">${used.map(k=>`<span style="--a:${T[k][1]}">${E(T[k][0])}</span>`).join('')}<span class="c">단톡방</span><span class="w">눈 뜸</span></div>
    <div class="tlt" hidden></div>`;
    const tip=box.querySelector('.tlt');let shown=null;
    const text=k=>{if(k==='w')return `<b>눈 뜸</b>${hhmm(wake)} · 알림 소리에 깸`;
      const i=+k.slice(1);if(k[0]==='b'){const b=blocks[i];return `<b>${E(b.p.t)}</b>${i+1}번째 선택 · ${b.to-b.from<1?`${hhmm(b.from)} · 잠깐 보고 다음 영상`:`${hhmm(b.from)}–${hhmm(b.to)} (${dur(b.to-b.from)})`}`}
      const c=sess[i];return `<b>단톡방 우리 다섯</b>${hhmm(c.from)}${c.to-c.from>=1?`–${hhmm(c.to)} (${dur(c.to-c.from)})`:''}`};
    function show(el){const k=el.dataset.k;shown=k;tip.innerHTML=text(k);tip.hidden=false;
      box.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));el.classList.add('sel');
      const br=box.getBoundingClientRect(),r=el.getBoundingClientRect(),sc=br.width/box.offsetWidth||1;   // 폰 화면이 scale돼 있어도 box 좌표로
      const cx=(r.left+r.width/2-br.left)/sc,tw=tip.offsetWidth;
      tip.style.left=Math.max(6,Math.min(box.clientWidth-tw-6,cx-tw/2))+'px';tip.style.top=((r.top-br.top)/sc-tip.offsetHeight-6)+'px'}
    function hide(){shown=null;tip.hidden=true;box.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'))}
    box.addEventListener('pointerover',e=>{const el=e.target.closest('[data-k]');if(el&&e.pointerType==='mouse')show(el)});
    box.addEventListener('pointerout',e=>{const el=e.target.closest('[data-k]');if(el&&e.pointerType==='mouse'&&!el.contains(e.relatedTarget))hide()});
    box.addEventListener('click',e=>{const el=e.target.closest('[data-k]');if(!el)return hide();e.stopPropagation();shown===el.dataset.k&&e.pointerType!=='mouse'?hide():show(el)});
    box.addEventListener('focusin',e=>{const el=e.target.closest('[data-k]');if(el)show(el)});
    box.addEventListener('focusout',hide);
    const first=sheet.querySelector('.box');first?first.after(box):sheet.appendChild(box)}
  // 결과 시트의 시간별 스크린 타임 막대용: 영상마다 [시작, 끝] (하루 0시부터의 분)
  function blocks(picks){const end=now(),wake=IX.T0+(IX.wakeM||0),log=window.DAY?.log||[];
    return picks.map((p,i)=>{const from=p.at??wake,sk=log.find(l=>l.k===i+1),to=sk?sk.from+sk.add:(picks[i+1]?.at??end);
      return {p,from,to:Math.max(from,Math.min(to,end))}})}
  return {render,blocks,now,chats:()=>chats.slice()}})();
