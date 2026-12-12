/* 스크린 타임: 이야기 속 하루 동안 폰을 쓴 시간을 기록하고, 설정 → 스크린 타임 화면과 결과 시트에 보여 준다.
   시간 단위는 하루 0시부터의 분(abs). 영상 앱 이름·아이콘은 홈 화면에서 그대로 가져온다(브랜드 이름을 이 파일에 쓰지 않음). */
window.ST=(()=>{
  const segs=[];                 // {app:'video'|'chat'|'photo'|'map'|'note', at:abs분, dur:분}
  let pickups=0,firstPick=null,notifs=0;const nBy={chat:0,video:0,other:0};
  const LASTWEEK=6*60+41;        // 지난주 하루 평균(가상)
  const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
  const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const seg=(app,at,dur)=>{if(dur>0)segs.push({app,at,dur})};
  const notify=(app,n=1)=>{notifs+=n;nBy[app in nBy?app:'other']+=n};
  function pickup(at){pickups++;if(firstPick==null)firstPick=at}
  // 영상과 영상 사이 몇 시간: 30분 단위로 쪼개 대부분은 영상 앱, 조금은 채팅·다른 앱, 나머지는 폰을 내려놓음(밥, 씻기)
  function skip(at,add){
    for(let t=0;t<add;t+=30){
      const b=Math.min(30,add-t),on=Math.max(.25,Math.min(1,.68+(Math.random()-.5)*.5)),s=at+t;
      seg('video',s,b*on*.86);seg('chat',s+b*on*.86,b*on*.1);seg(['photo','map','note'][rnd(0,2)],s+b*on*.96,b*on*.04)}
    pickups+=Math.max(2,Math.round(add/40));notify('chat',rnd(9,20));notify('video',rnd(1,3));notify('other',rnd(0,2))}
  const total=()=>Math.round(segs.reduce((a,s)=>a+s.dur,0));
  const byApp=()=>{const o={};segs.forEach(s=>o[s.app]=(o[s.app]||0)+s.dur);return o};
  function byHour(){const H=[...Array(24)].map(()=>({video:0,chat:0,other:0}));
    for(const s of segs){let a=s.at,left=s.dur;while(left>.01){const h=Math.floor(a/60)%24,room=Math.min(left,(Math.floor(a/60)+1)*60-a);
      H[h][s.app==='video'||s.app==='chat'?s.app:'other']+=room;a+=room;left-=room}}return H}
  const hm=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?`${h}시간${r?` ${r}분`:''}`:`${r}분`};
  const clk=a=>{a=Math.round(a);const h=Math.floor(a/60)%24,m=a%60;return `${h<12?'오전':'오후'} ${h%12||12}:${String(m).padStart(2,'0')}`};

  /* ---------- 화면 ---------- */
  let ov=null,page=null;
  const SB=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${n}</svg>`;
  const G={air:SB('<path d="M3 13l18-6-6 14-3-6z"/>'),wifi:SB('<path d="M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10.2 16.4a3 3 0 0 1 3.6 0"/>'),bt:SB('<path d="M7 7l10 10-5 4V3l5 4L7 17"/>'),
    bell:SB('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20h4"/>'),snd:SB('<path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7"/>'),moon:SB('<path d="M19 14.5A8 8 0 0 1 9.5 5a7 7 0 1 0 9.5 9.5z"/>'),
    hour:SB('<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>'),gear:SB('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
    sun:SB('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>'),ctl:SB('<path d="M5 8h14M5 16h14"/><circle cx="9" cy="8" r="2" fill="#fff"/><circle cx="15" cy="16" r="2" fill="#fff"/>'),pic:SB('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 16l5-5 4 4 2-2 5 5"/>')};
  const row=(c,g,t,r='',k='')=>`<div class="srow2${k?' go':''}"${k?` data-st="${k}" role="button" tabindex="0"`:''}><span class="sico" style="background:${c}">${G[g]}</span><span class="stt">${t}</span><span class="srt">${r}</span><span class="chev">${k||r!==''?'›':''}</span></div>`;
  function ensure(){if(ov&&ov.isConnected)return ov;const sc=document.querySelector('.screen');ov=document.createElement('div');ov.className='ov setv';sc.insertBefore(ov,sc.querySelector('.homebar'));
    ov.addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;const k=b.dataset.st;if(k==='st')showST();else if(k==='back')page==='st'?showRoot():close()});return ov}
  function showRoot(){page='root';ensure().innerHTML=`<div class="snav"><button data-st="back" class="sback">‹</button><span></span></div><div class="sbody"><h1 class="sbig">설정</h1>
    <div class="ssearch">검색</div>
    <div class="sgrp"><div class="sprof"><span class="pav"><svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7" fill="#fff"/><path d="M6 36c1.5-8 7-12 14-12s12.5 4 14 12z" fill="#fff"/></svg></span><div><b>나</b><small>계정, 클라우드, 미디어 및 구입</small></div><span class="chev">›</span></div></div>
    <div class="sgrp">${row('#ff9500','air','에어플레인 모드','<i class="tg"></i>')}${row('#007aff','wifi','Wi-Fi','우리집_5G')}${row('#007aff','bt','블루투스','켬')}</div>
    <div class="sgrp">${row('#ff3b30','bell','알림')}${row('#ff2d55','snd','사운드 및 햅틱')}${row('#5856d6','moon','집중 모드')}${row('#5856d6','hour','스크린 타임','','st')}</div>
    <div class="sgrp">${row('#8e8e93','gear','일반')}${row('#8e8e93','ctl','제어 센터')}${row('#007aff','sun','디스플레이 및 밝기')}${row('#34aadc','pic','배경화면')}</div></div>`;
    ov.classList.add('on');document.querySelector('.screen').classList.add('lt')}
  const CAT={video:['엔터테인먼트','#5e5ce6'],chat:['소셜','#ffcc00'],other:['기타','#8e8e93']};
  function videoName(){return window.CHAT?.videoName?.()||'동영상'}
  function icon(app){
    if(app==='video')return `<span class="stic vid"><i class="ytmark"></i></span>`;
    const k={chat:'chat',photo:'photo',map:'map',note:'note'}[app];const s=document.querySelector(`.launch .ap[data-k="${k}"] span`);
    return `<span class="stic">${s?.querySelector('svg')?.outerHTML||''}</span>`}
  function showST(){page='st';
    const T=total(),H=byHour(),A=byApp(),now=(window.IX?IX.T0+IX.mins:0),max=Math.max(60,...H.map(h=>h.video+h.chat+h.other));
    const top=Math.ceil(max/30)*30,diff=T-LASTWEEK,names={video:videoName(),chat:'채팅',photo:'사진',map:'지도',note:'메모'};
    const rank=Object.entries(A).sort((a,b)=>b[1]-a[1]),r0=rank[0]?.[1]||1;
    const bars=H.map((h,i)=>{const fut=i*60>now;return `<div class="hb${fut?' fut':''}" title="${i}시 ${hm(h.video+h.chat+h.other)}">${['other','chat','video'].map(k=>h[k]>0?`<i style="height:${(h[k]/top*100).toFixed(1)}%;background:${CAT[k][1]}"></i>`:'').join('')}</div>`}).join('');
    const cats=['video','chat','other'].map(k=>[k,H.reduce((a,h)=>a+h[k],0)]);
    ensure().innerHTML=`<div class="snav"><button data-st="back" class="sback">‹ 설정</button><b>스크린 타임</b></div><div class="sbody">
    <p class="scap">오늘, 12월 ${window.DAY?DAY.DATE.d:19}일 ${window.DAY?DAY.DATE.dow:''}</p>
    <div class="sgrp scard"><small class="slab">오늘 스크린 타임</small><div class="stot">${hm(T)}</div>
      <p class="scmp ${diff>0?'up':''}">${diff>0?'▲':'▼'} 지난주 하루 평균(${hm(LASTWEEK)})보다 ${hm(Math.abs(diff))} ${diff>0?'많아요':'적어요'}</p>
      <div class="hchart"><div class="hbars">${bars}</div><div class="hgrid"><span>${top}분</span><span>${top/2}분</span><span>0</span></div>
      <div class="hx"><span>0시</span><span>6시</span><span>12시</span><span>18시</span></div></div>
      <div class="hleg">${cats.map(([k,v])=>`<span><i style="background:${CAT[k][1]}"></i>${CAT[k][0]}<b>${hm(v)}</b></span>`).join('')}</div></div>
    <p class="scap">가장 많이 사용</p>
    <div class="sgrp">${rank.map(([k,v])=>`<div class="arow">${icon(k)}<div class="abar"><span>${E(names[k]||k)}</span><i style="width:${Math.max(2,v/r0*100).toFixed(1)}%;background:${CAT[k==='video'||k==='chat'?k:'other'][1]}"></i></div><em>${hm(v)}</em></div>`).join('')||'<div class="arow"><span class="none">아직 기록이 없어요</span></div>'}</div>
    <p class="scap">집어 든 횟수</p>
    <div class="sgrp scard two"><div><div class="snum">${pickups}회</div><small>처음 집어 든 시간 ${firstPick==null?'-':clk(firstPick)}</small></div></div>
    <p class="scap">알림</p>
    <div class="sgrp scard"><div class="snum">${notifs}개</div>
      <div class="nlist">${[['chat','채팅'],['video',videoName()],['other','기타']].filter(([k])=>nBy[k]).map(([k,n])=>`<span><b>${E(n)}</b>${nBy[k]}개</span>`).join('')}</div></div>
    <p class="sfoot">기록은 이 체험 속 하루 기준이에요.</p></div>`;
    ov.classList.add('on');document.querySelector('.screen').classList.add('lt');ov.scrollTop=0}
  function close(){if(!ov||!ov.classList.contains('on'))return false;ov.classList.remove('on');page=null;
    if(!document.querySelector('.ov.on'))document.querySelector('.screen')?.classList.remove('lt');return true}
  addEventListener('ix:launch',e=>{if(e.detail==='set')showRoot()});
  return {seg,notify,pickup,skip,total,byApp,hm,clk,close,isOpen:()=>!!ov&&ov.classList.contains('on'),get pickups(){return pickups},get notifs(){return notifs}}})();
