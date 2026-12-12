/* 폰 화면 제스처 (390×844 화면 좌표 기준, 확대·축소 비율을 되돌려 계산)
   - 아래 홈 바: 누르거나 위로 밀면 홈 화면
   - 위 오른쪽(다이내믹 아일랜드 오른쪽)에서 아래로: 제어 센터
   - 위 가운데·왼쪽에서 아래로: 알림 센터 */
window.GES=(()=>{
  const $=s=>document.querySelector(s);
  const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sc=$('.screen');if(!sc)return {};
  const W=390,H=844,TOP=44,BOT=34;
  const pt=e=>{const r=sc.getBoundingClientRect(),k=r.width/W;return {x:(e.clientX-r.left)/k,y:(e.clientY-r.top)/k}};
  const ready=()=>$('#hold')?.classList.contains('on')&&window.IX&&!IX.busy&&!$('#eyetxt')?.classList.contains('on')&&!$('.splash')&&!$('.lockx');
  let g=null,suppress=false;
  sc.addEventListener('pointerdown',e=>{
    if(e.button>0||!ready()||panel)return;const p=pt(e);
    if(p.y<=TOP)g={kind:p.x>W*.655?'cc':'nc',x:p.x,y:p.y,id:e.pointerId};
    else if(p.y>=H-BOT)g={kind:'home',x:p.x,y:p.y,id:e.pointerId,bar:Math.abs(p.x-W/2)<W*.18+20};
    else return;
    try{sc.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()},true);
  sc.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;const p=pt(e),dy=p.y-g.y;
    if((g.kind==='cc'||g.kind==='nc')&&dy>28){const k=g.kind;g=null;suppress=true;k==='cc'?openCC():openNC()}
    else if(g.kind==='home'&&dy<-26){g=null;suppress=true;goHome()}},true);
  const end=e=>{if(!g||e.pointerId!==g.id)return;const p=pt(e),k=g;g=null;
    if(k.kind==='home'&&k.bar&&Math.hypot(p.x-k.x,p.y-k.y)<8){suppress=true;goHome()}};
  sc.addEventListener('pointerup',end,true);sc.addEventListener('pointercancel',()=>{g=null},true);
  sc.addEventListener('click',e=>{if(suppress){suppress=false;e.stopPropagation();e.preventDefault()}},true);

  /* ---------- 홈으로 ---------- */
  let homing=false;
  async function goHome(){if(homing)return;const ovOn=document.querySelector('.ov.on'),launch=$('#app .launch');
    if(!ovOn&&launch)return;homing=true;const t=ovOn||$('#app');t.classList.add('shrink');
    await new Promise(r=>setTimeout(r,230));
    window.CHAT?.close();window.ST?.close();t.classList.remove('shrink');
    if(!$('#app .launch'))IX.home();homing=false}

  /* ---------- 공통 패널 ---------- */
  let panel=null;
  function mount(cls,html){closePanel(true);const el=document.createElement('div');el.className='gp '+cls;el.innerHTML=html;sc.appendChild(el);panel=el;
    requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));
    let s=null;
    el.addEventListener('pointerdown',e=>{if(e.target.closest('.sld'))return;s={y:pt(e).y,id:e.pointerId}});
    el.addEventListener('pointermove',e=>{if(!s||e.pointerId!==s.id)return;if(pt(e).y-s.y<-40){s=null;suppress=false;closePanel()}});
    el.addEventListener('pointerup',()=>{s=null});
    return el}
  function closePanel(now){const el=panel;if(!el)return;panel=null;el.classList.remove('on');setTimeout(()=>el.remove(),now?0:320)}

  /* ---------- 제어 센터 ---------- */
  const S={air:false,cell:true,wifi:true,bt:true,rot:true,mir:false,focus:false,flash:false,timer:false,calc:false,cam:false,bright:.8,vol:.6};
  const I=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC={air:I('<path d="M3 13l18-6-6 14-3-6z"/>'),cell:I('<path d="M5 18v-3M9.5 18v-6M14 18V9M18.5 18V6"/>'),wifi:I('<path d="M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10.2 16.4a3 3 0 0 1 3.6 0"/>'),bt:I('<path d="M7 7l10 10-5 4V3l5 4L7 17"/>'),
    rot:I('<rect x="8" y="9" width="8" height="7" rx="1.5"/><path d="M10 9V7a2 2 0 0 1 4 0v2"/><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/>'),mir:I('<rect x="3" y="5" width="13" height="10" rx="2"/><rect x="9" y="10" width="12" height="9" rx="2"/>'),
    focus:I('<path d="M19 14.5A8 8 0 0 1 9.5 5a7 7 0 1 0 9.5 9.5z"/>'),flash:I('<path d="M8 3h8l-1 5H9zM9 8h6v13H9zM12 12v3"/>'),timer:I('<circle cx="12" cy="13" r="8"/><path d="M12 13V9M10 2h4"/>'),
    calc:I('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h1M12 11h1M16 11h0M8 15h1M12 15h1M16 15v3"/>'),cam:I('<path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    sun:I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    spk:I('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>'),play:'<svg viewBox="0 0 24 24"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z" fill="currentColor"/></svg>'};
  const tg=(k,cls='')=>`<button class="tgl ${cls}${S[k]?' on':''}" data-t="${k}" aria-pressed="${S[k]}">${IC[k]}</button>`;
  function openCC(){
    const np=window.IX?.nowTitle?.();
    const el=mount('ccp',`<div class="ccbg"></div><div class="cch"><span>${S.air?'에어플레인 모드':'SKT 5G'}</span><span>${E(S.wifi?'home_5G':'Wi-Fi 끔')}</span></div>
    <div class="ccg">
      <div class="cct conn">${tg('air','or')}${tg('cell','gr')}${tg('wifi','bl')}${tg('bt','bl')}</div>
      <div class="cct npt"><small>${np?'지금 보는 중':'음악'}</small><b>${E(np||'재생 중 아님')}</b><div class="npc"><span>‹‹</span><button class="npb" data-t="np">${np&&IX.playing?.()?IC.pause:IC.play}</button><span>››</span></div></div>
      ${tg('rot','sq wt')}${tg('mir','sq')}
      <div class="sld" data-s="bright" style="--v:${S.bright}"><i></i>${IC.sun}</div>
      <div class="sld" data-s="vol" style="--v:${S.vol}"><i></i>${IC.spk}</div>
      <button class="cct fc${S.focus?' on':''}" data-t="focus">${IC.focus}<span>집중 모드<small>${S.focus?'켬':''}</small></span></button>
      ${tg('flash','sm')}${tg('timer','sm')}${tg('calc','sm')}${tg('cam','sm')}
    </div><div class="gbar"></div>`);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-t]');
      if(!b){if(e.target===el||e.target.classList.contains('ccbg')||e.target.classList.contains('ccg'))closePanel();return}
      const k=b.dataset.t;if(k==='np'){IX.togglePlay?.();setTimeout(()=>{const p=el.querySelector('.npb');if(p)p.innerHTML=IX.playing?.()?IC.pause:IC.play},250);return}
      S[k]=!S[k];if(k==='air'&&S.air){S.wifi=false;S.cell=false;S.bt=false}
      if(['air','wifi','cell','bt'].includes(k)){el.querySelectorAll('.conn .tgl').forEach(t=>{t.classList.toggle('on',S[t.dataset.t]);t.setAttribute('aria-pressed',S[t.dataset.t])});
        el.querySelector('.cch').innerHTML=`<span>${S.air?'에어플레인 모드':'SKT 5G'}</span><span>${S.wifi?'home_5G':'Wi-Fi 끔'}</span>`;return}
      b.classList.toggle('on',S[k]);b.setAttribute('aria-pressed',S[k]);if(k==='focus')b.querySelector('small').textContent=S[k]?'켬':''});
    el.querySelectorAll('.sld').forEach(sl=>{
      const set=e=>{const r=sl.getBoundingClientRect();const v=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height));S[sl.dataset.s]=v;sl.style.setProperty('--v',v);apply(sl.dataset.s)};
      sl.addEventListener('pointerdown',e=>{e.stopPropagation();try{sl.setPointerCapture(e.pointerId)}catch(_){}set(e);sl.onpointermove=set});
      sl.addEventListener('pointerup',()=>{sl.onpointermove=null})})}
  function apply(k){if(k==='vol')window.IX?.setVolume?.(Math.round(S.vol*100));
    if(k==='bright')sc.style.setProperty('--dim',(1-S.bright)*.7)}

  /* ---------- 알림 센터 ---------- */
  function openNC(){
    const R=(window.CHAT?.received?.()||[]).slice().reverse(),now=window.IX?IX.T0+IX.mins:612,clk=window.CHAT?.clk||(a=>a);
    const hm=a=>{a=Math.round(a);return `${Math.floor(a/60)%24}:${String(a%60).padStart(2,'0')}`};
    const gen=[[8*60,'날씨','오늘 서울 맑음 · 최고 4° 최저 -6°','wx'],[9*60+30,'사진','1년 전 오늘의 추억을 확인해 보세요','photo']];
    const ago=a=>now-a<1?'지금':now-a<60?`${Math.round(now-a)}분 전`:clk(a);
    const ico=k=>{const s=document.querySelector(`.launch .ap[data-k="${k}"] span svg`);return s?s.outerHTML:''};
    const chatIco=window.CHAT?.ICON||'';
    const el=mount('ncp',`<div class="ncd">12월 ${window.DAY?.DATE?.d??19}일 ${window.DAY?.DATE?.dow??'토요일'}</div><div class="nct">${hm(now)}</div>
    <div class="ncl"><p class="nch">알림 센터</p>
      ${R.map(m=>{const f=CHAT.friend(m.w);return `<button class="ncn" data-ch="1">${CHAT.fav(m.w,'rd')}<span class="nb"><span class="nh"><b>${E(f.n)}</b><small>${ago(m.at)}</small></span><span class="nr">${E(CHAT.ROOM)}</span><span class="np">${E(m.link?'링크를 보냈어요':m.t)}</span></span></button>`}).join('')}
      ${gen.filter(([a])=>a<=now).map(([a,n,t,k])=>`<div class="ncn gen"><span class="gi">${ico(k)}</span><span class="nb"><span class="nh"><b>${n}</b><small>${clk(a)}</small></span><span class="np">${t}</span></span></div>`).join('')}
      ${R.length?'':'<p class="nce">새로운 알림 없음</p>'}
    </div><div class="gbar"></div>`);
    el.addEventListener('click',e=>{if(e.target.closest('[data-ch]')){closePanel();window.CHAT?.open();return}if(e.target.classList.contains('gbar'))closePanel()})}
  addEventListener('keydown',e=>{if(e.key==='Escape'&&panel){closePanel();e.stopPropagation()}},true);
  return {openCC,openNC,close:closePanel,home:goHome,isOpen:()=>!!panel}})();
