/* 단톡방 "우리 다섯": 잠금화면 알림으로 깨우고, 폰을 집으면 채팅부터 열린다.
   친구 4명은 각자 다른 피드 주제(경제·LCK·먹방·아이돌)를 갖고, 내 선택에 반응하며, 한 명은 다른 주제 영상 링크를 보낸다.
   index.html 안쪽 코드와는 window.IX(시간·영상·선택)로만 이야기한다. 영상 앱 이름은 이 파일에 쓰지 않는다. */
window.CHAT=(()=>{
  const $=s=>document.querySelector(s);
  const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait=ms=>new Promise(r=>setTimeout(r,RM?Math.min(ms,60):ms));
  const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
  const pickOne=a=>a[Math.floor(Math.random()*a.length)];
  const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ROOM='우리 다섯';
  /* 알림음: 직접 만든 짧은 '띠링'(WebAudio, 외부 음원 없음). 브라우저 정책상 첫 터치·키 입력 뒤부터 소리남. */
  const SND=(()=>{let ac=null,last=0,on=true;try{on=localStorage.getItem('ix:snd')!=='0'}catch(e){}
    function unlock(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}}
    function ding(){if(!on||!ac||ac.state!=='running')return;const t=ac.currentTime;if(t-last<.22)return;last=t;
      [[1318.5,0,.16],[1975.5,.085,.12]].forEach(([f,d,v])=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;
        g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(v,t+d+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d+.42);
        o.connect(g).connect(ac.destination);o.start(t+d);o.stop(t+d+.45)})}
    return {unlock,ding,get on(){return on},set on(v){on=!!v;try{localStorage.setItem('ix:snd',on?'1':'0')}catch(e){}}}})();
  addEventListener('pointerdown',()=>{const first=!SND.ready;SND.ready=true;SND.unlock();if(first&&$('#intro'))setTimeout(()=>SND.ding(),120)},{capture:true});
  addEventListener('keydown',()=>{SND.ready=true;SND.unlock()},{capture:true});
  const TP={economy:['경제','#1e9e6a'],gaming:['게임','#6d4aff'],food:['음식','#ff6a2b'],music:['음악','#ff2e6e'],science:['과학','#0b8aa0']};
  const tpName=k=>(window.IX?.TOPIC?.[k]||TP[k]||[k])[0],tpCol=k=>(window.IX?.TOPIC?.[k]||TP[k]||[0,'#999'])[1];
  // 친구: 이름·피드 주제·말풍선 옆 점 색. 프사는 assets/friends/1~4 (.jpg → .png → .svg 그림), 없으면 회색 원
  const F=[
    {n:'민지',tp:'economy',lab:'경제',kw:/코스피|주식|증시|금리|환율|경제|투자|부동산/},
    {n:'준호',tp:'gaming',lab:'LCK',sb:'롤·e스포츠',kw:/LCK|T1|젠지|결승|월즈|페이커|롤/i},
    {n:'서연',tp:'food',lab:'먹방',sb:'먹방',kw:/먹방|mukbang|ASMR/i},
    {n:'도윤',tp:'music',lab:'아이돌',sb:'케이팝',kw:/M\/V|MV|무대|STAGE|Performance|아이돌/i}];
  F.forEach((f,i)=>{f.i=i;f.img=null;
    const tryLoad=ext=>{const im=new Image();im.onload=()=>{f.img=im.src;document.querySelectorAll(`.fav[data-f="${i}"]`).forEach(addImg)};
      im.onerror=()=>{if(ext==='jpg')tryLoad('png');else if(ext==='png')tryLoad('svg')};im.src=`assets/friends/${i+1}.${ext}`};tryLoad('jpg')});
  const SIL=`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="15.5" r="7" fill="#fff"/><path d="M6.5 37c1.3-8 6.8-12.5 13.5-12.5S32.2 29 33.5 37z" fill="#fff"/></svg>`;
  function addImg(el){const f=F[+el.dataset.f];if(!f.img||el.querySelector('img'))return;const im=document.createElement('img');im.src=f.img;im.alt='';el.appendChild(im)}
  const fav=(i,cls='')=>`<span class="fav ${cls}" data-f="${i}">${SIL}${F[i].img?`<img src="${E(F[i].img)}" alt="">`:''}</span>`;
  const ga=n=>{const c=n.charCodeAt(n.length-1)-0xAC00;return n+(c>=0&&c<11172&&c%28?'이':'가')};
  const dot=i=>`<i class="tdot" style="background:${tpCol(F[i].tp)}" title="${E(F[i].n)}의 피드: ${E(F[i].lab)}"></i>`;
  const ICON=`<svg viewBox="0 0 60 60" aria-hidden="true"><defs><linearGradient id="gchat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#f5c518"/></linearGradient></defs><rect width="60" height="60" fill="url(#gchat)"/><rect x="12" y="15" width="36" height="25" rx="11" fill="#fff"/><path d="M20 38l-3 8 10-6z" fill="#fff"/>${[23,30,37].map(x=>`<circle cx="${x}" cy="27.5" r="2.3" fill="#5b5346"/>`).join('')}</svg>`;
  let vname=null;const videoName=()=>{const l=$('#openyt .lab');if(l)vname=l.textContent;return vname||'동영상'};

  /* ---------- 기록 ---------- */
  const now=()=>window.IX?IX.T0+IX.mins:612;
  const clk=a=>{a=Math.round(a);const h=Math.floor(a/60)%24,m=a%60;return `${h<12?'오전':'오후'} ${h%12||12}:${String(m).padStart(2,'0')}`};
  const log=[];   // {w:친구 번호|-1(나), t, at, link?, unread, rc}
  const received=[]; // 알림 센터용 {w,t,at}
  let open=false,phase='wake',scriptDone=false,friendV=null,friendWatched=false,lastReplyAt=-1,ov=null;
  function add(w,t,o={}){const m={w,t,at:o.at??now(),link:o.link||null,unread:w>=0&&!open,rc:o.rc??(w<0?4:3)};log.push(m);
    if(w>=0&&!open){received.push(m);window.ST?.notify('chat');SND.ding()}
    if(open)appendMsg(m,log.length-1);badge();return m}
  const unread=()=>log.filter(m=>m.unread).length;

  /* ---------- 잠금화면(기상) ---------- */
  const WAKE=[[[1,'야 다들 일어남?',-4],[2,'주말인데 뭐함',-2],[3,'@너 살아있냐',0]],
    [[0,'너 그거 봤어?',1],[1,'뭐를',2],[2,'얘 아직 자나 봄 ㅋㅋ',3]],
    [[3,'@너 일어나면 답장해라',1],[0,'@너 너도 봤지?',3],[1,'ㅋㅋㅋ 아무도 대답 안 함',4]]];
  /* 알림이 한 번에 뜨지 않고 하나씩 '띠링' 하며 쌓이게: 큐에 넣고 1초 안팎 간격으로 꺼냄 */
  const queue=[];let qT=null;
  function drip(items,base,first=500){items.forEach(([w,t,d],k)=>queue.push({w,t,at:base+d,delay:k?rnd(850,1500):first}));if(!qT)next()}
  function next(){const q=queue.shift();if(!q){qT=null;return}
    qT=setTimeout(()=>{qT=null;add(q.w,q.t,{at:q.at});renderStack(true);next()},RM?60:q.delay)}
  function flush(){clearTimeout(qT);qT=null;let n=0;while(queue.length){const q=queue.shift();add(q.w,q.t,{at:q.at});n++}if(n)renderStack(false)}
  function wakeInit(){const st=$('#nstack');if(!st)return;const base=now();
    // 소리 켜기 안내(첫 터치 전에는 브라우저가 소리를 막음)
    // (소리 켜기·끄기는 화면 오른쪽 위 스피커 아이콘이 맡음. 첫 터치 때 소리가 풀림)
    drip(WAKE[0],base,900)}
  const ignoreMins=n=>[0,3,4][n]||3;
  function ignore(n){drip(WAKE[n]||[],now()-ignoreMins(n),250)}
  function renderStack(anim){const st=$('#nstack');if(!st)return;const ms=log.filter(m=>m.w>=0).slice().reverse(),cur=now();
    const show=ms.slice(0,3),more=ms.length-show.length;
    st.innerHTML=show.map((m,i)=>`<div class="ncard${anim&&i===0?' new':''}">${fav(m.w,'rd')}<div class="nb"><div class="nh"><b>${E(F[m.w].n)}</b><small>${cur-m.at<1?'지금':`${Math.round(cur-m.at)}분 전`}</small></div><span class="nr">${E(ROOM)}</span><p>${E(m.t)}</p></div></div>`).join('')
      +(more>0?`<div class="nmore"><span></span><span></span><em>${E(ROOM)} 알림 ${more}개 더</em></div>`:'');
    const c=$('#ncount');if(c)c.textContent=`알림 ${ms.length}개`}

  /* ---------- 채팅 화면 ---------- */
  function ensure(){if(ov&&ov.isConnected)return ov;const sc=$('.screen');ov=document.createElement('div');ov.className='ov chatv';sc.insertBefore(ov,sc.querySelector('.homebar'));
    ov.addEventListener('click',onClick);return ov}
  function shell(){ensure().innerHTML=`<div class="chd"><button class="cbk" data-c="back" aria-label="뒤로">‹</button><div class="cti"><b>${E(ROOM)} <small>5</small></b></div>
      <span class="cic"><svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z" fill="currentColor"/></svg><svg viewBox="0 0 24 24"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z" fill="currentColor"/></svg></span></div>
    <div class="clog" id="clog"><div class="cday"><span>2026년 12월 ${window.DAY?DAY.DATE.d:19}일 ${window.DAY?DAY.DATE.dow:'토요일'}</span></div></div>
    <div class="cfoot" id="cfoot"></div>`;
    log.forEach((m,i)=>appendMsg(m,i,true));foot()}
  function bubble(m){
    if(m.link){const v=m.link,used=friendWatched;
      return `<button class="clink${used?' used':''}" data-c="link"><span class="ctn"><img src="${E(window.IX?.thumb?IX.thumb(v.id):'')}" alt="" loading="lazy"><i class="cplay"></i></span>
        <span class="cmeta"><b>${E(v.t)}</b><small>${E(v.ch)}</small><em>${used?'봤어요':'눌러서 영상 앱에서 보기'}</em></span></button>`}
    return `<span class="bub">${E(m.t).replace(/@너/g,'<b class="men">@너</b>')}</span>`}
  function appendMsg(m,i,silent){const lg=$('#clog');if(!lg)return;const p=log[i-1],cont=p&&p.w===m.w&&m.at-p.at<3&&!p.link;
    if(p&&!cont&&m.w===p.w&&lg.lastElementChild)lg.lastElementChild.classList.add('last');
    const el=document.createElement('div');el.className=`cm ${m.w<0?'me':'fr'}${cont?' cont':''}${silent?'':' in'}`;
    const rc=`<span class="cside"><em class="rc">${m.rc||''}</em><time>${clk(m.at)}</time></span>`;
    el.innerHTML=m.w<0?`${rc}${bubble(m)}`:`${cont?'<span class="fsp"></span>':fav(m.w)}<div class="cbody">${cont?'':`<span class="cname">${E(F[m.w].n)}</span>`}<div class="crow">${bubble(m)}${rc}</div></div>`;
    if(p&&cont){const pt=lg.lastElementChild?.querySelector('time');if(pt&&pt.textContent===clk(m.at))pt.textContent=''}
    lg.appendChild(el);el.querySelectorAll('.fav').forEach(addImg);
    const em=el.querySelector('.rc');m.rc>0?readDown(m,em,silent):em.textContent='';
    lg.scrollTop=lg.scrollHeight}
  function readDown(m,em,silent){const step=()=>{if(m.rc<=0){em.textContent='';return}m.rc--;em.textContent=m.rc||'';if(m.rc>0)setTimeout(step,silent?300:rnd(500,1400))};setTimeout(step,silent?250:rnd(500,1200))}
  let choices=null;
  function foot(){const f=$('#cfoot');if(!f)return;
    f.innerHTML=choices?`<div class="cchoice">${choices.map((c,i)=>`<button data-c="r${i}">${E(c)}</button>`).join('')}</div>`:'';
    f.insertAdjacentHTML('beforeend',`<div class="cin"><span class="cplus">+</span><span class="cfield">메시지 입력</span><span class="csend"></span></div>`);
    const lg=$('#clog');if(lg)lg.scrollTop=lg.scrollHeight}   // 답장 버튼이 생기며 대화창이 줄어도 마지막 말풍선이 가리지 않게
  let typingEl=null;
  function typing(w,on){const lg=$('#clog');if(typingEl){typingEl.remove();typingEl=null}if(!on||!lg)return;
    typingEl=document.createElement('div');typingEl.className='cm fr typ';typingEl.innerHTML=`${fav(w)}<div class="cbody"><span class="cname">${E(F[w].n)}</span><span class="bub"><i></i><i></i><i></i></span></div>`;
    lg.appendChild(typingEl);typingEl.querySelectorAll('.fav').forEach(addImg);lg.scrollTop=lg.scrollHeight}
  async function say(w,t,o={}){if(open){typing(w,true);await wait(Math.min(1500,650+String(t).length*22))}typing(w,false);
    if(window.IX&&!IX.busy){IX.setTime(IX.mins+1);window.ST?.seg('chat',now()-1,1)}
    add(w,t,o);await wait(o.link?500:360)}
  function show(){shell();open=true;ensure().classList.add('on');$('.screen').classList.add('lt');window.IX?.pause();
    log.forEach(m=>m.unread=false);badge();$('#clog').scrollTop=1e5}
  function close(){if(!open)return false;open=false;typing(0,false);ov.classList.remove('on');if(!document.querySelector('.ov.on'))$('.screen')?.classList.remove('lt');
    if(phase==='first'){phase='free';window.IX?.tipYT()}return true}
  function onClick(e){const b=e.target.closest('[data-c]');if(!b)return;const k=b.dataset.c;
    if(k==='back')close();
    else if(k==='link')watchFriend();
    else if(k[0]==='r')reply(+k.slice(1))}
  function watchFriend(){if(!friendV||!window.IX||IX.busy)return;if(friendWatched){return}
    if(IX.stopped)return;
    friendWatched=true;const was=phase;phase='free';close();if(was==='first')window.IX?.tip('');IX.pick(friendV,'friend')}

  /* ---------- 첫 대화: 폰을 집자마자 ---------- */
  const REPLIES=['나 이제 일어났다..','ㅇㅇ 방금 깸','(읽고 무시)'];
  const ASKQ='@너 넌 피드에 뭐 뜸?';   // 첫 대화 마지막 질문(답장 버튼을 이 질문에 맞게 바꾸는 데 씀)
  let replyFn=null;
  function ask(opts,fn){choices=opts;replyFn=fn;foot()}
  async function reply(i){const c=choices?.[i];if(c==null)return;choices=null;foot();const fn=replyFn;replyFn=null;
    if(!c.startsWith('(')){add(-1,c);if(window.IX&&!IX.busy){IX.setTime(IX.mins+1);window.ST?.seg('chat',now()-1,1)}}
    lastReplyAt=log.length;fn&&fn(i,c)}
  const cut=(t,n=22)=>{t=String(t).replace(/["'“”‘’]/g,'').replace(/\s+/g,' ').replace(/[#|｜].*$/,'').trim();return t.length>n?t.slice(0,n).trim()+'…':t};
  function titleFor(f){const P=(window.IX?.POOL||[]).filter(v=>v.tp===f.tp&&v.f!=='shorts');if(!P.length)return null;
    let c=P.filter(v=>(!f.sb||v.sb===f.sb)&&f.kw.test(v.t));if(c.length<3)c=P.filter(v=>!f.sb||v.sb===f.sb);if(c.length<3)c=P;
    c.sort((a,b)=>b.v-a.v);return pickOne(c.slice(0,6))}
  /* 친구가 말할 때: 제목 대신 '사람 이름 + 짧은 내용'. 채널이 사람 이름일 때만 이름을 씀 */
  const PERSON={'슈카월드':'슈카','tzuyang쯔양':'쯔양','히밥heebab':'히밥','광마니':'광마니','T1 Faker':'페이커','테스터훈 TesterHoon':'테스터훈','침착맨':'침착맨','오선의 미국 증시 라이브':'오선'};
  const GROUP=[[/투모로우바이투게더|TXT/,'투바투'],[/에스파|aespa/i,'에스파'],[/에이티즈|ATEEZ/i,'에이티즈'],[/엔하이픈|ENHYPEN/i,'엔하이픈'],[/트레저|TREASURE/,'트레저'],[/투어스|TWS/,'투어스'],[/리센느|RESCENE/,'리센느'],[/NCT DREAM|엔시티 드림/i,'엔시티 드림'],[/피원하모니|P1Harmony/i,'피원하모니'],[/아이브|IVE\b/,'아이브'],[/르세라핌|LE SSERAFIM/i,'르세라핌'],[/뉴진스|NewJeans/i,'뉴진스'],[/세븐틴|SEVENTEEN/i,'세븐틴'],[/라이즈|RIIZE/i,'라이즈'],[/보이넥스트도어|BOYNEXTDOOR/i,'보넥도'],[/엑소|EXO/,'엑소'],[/트와이스|TWICE/i,'트와이스'],[/블랙핑크|BLACKPINK/i,'블핑'],[/NAYEON|나연/,'나연'],[/JISOO|지수/,'지수']];
  const songOf=t=>{const m=t.match(/[‘'"“]([^’'"”]{1,20})[’'"”]/);return m?m[1].trim():''};
  const pool=()=>(window.IX?.POOL||[]).filter(v=>v.f!=='shorts');
  const top=c=>pickOne(c.sort((a,b)=>b.v-a.v).slice(0,5));
  function gist(t,pairs,dflt){for(const [re,w] of pairs)if(re.test(t))return w;return dflt}
  function refEcon(){const c=pool().filter(v=>v.tp==='economy'&&PERSON[v.ch]);const v=c.length?top(c):null;if(!v)return '어제 경제 유튜브';
    return `어제 ${PERSON[v.ch]} 영상 ${gist(v.t,[[/코스피|증시|주식/,'코스피 얘기'],[/AI|데이터센터|엔비디아/,'AI 버블 얘기'],[/집값|부동산|세법/,'집값 얘기'],[/테슬라/,'테슬라 얘기']],'경제 얘기')}`}
  function refLck(){const P=pool().filter(v=>v.tp==='gaming');
    const f=P.filter(v=>PERSON[v.ch]==='페이커');if(f.length&&Math.random()<.35)return '페이커 방송';
    const c=P.filter(v=>v.ch==='LCK'&&/(\w+) vs (\w+).*(결승|4강|8강)/.test(v.t));if(c.length){const v=top(c),m=v.t.match(/(\w+) vs (\w+).*?(결승|4강|8강)/);return `${m[1]} vs ${m[2]} ${m[3]==='결승'?'결승':m[3]} 하이라이트`}
    return '롤드컵 하이라이트'}
  function refFood(){const c=pool().filter(v=>v.tp==='food'&&PERSON[v.ch]);const v=c.length?top(c):null;if(!v)return '먹방';
    return `${PERSON[v.ch]} ${gist(v.t,[[/라멘/,'라멘집'],[/국밥/,'국밥'],[/고기|야키니쿠|우설/,'고기'],[/라면/,'라면'],[/만두|칼국수/,'만두'],[/어묵/,'어묵탕'],[/꼬치/,'꼬치'],[/매운|스코빌/,'매운맛 도전'],[/해산물|랍스타/,'해산물']],'')} 먹방`.replace('  ',' ')}
  const MEM={'투바투':'수빈 연준 범규 태현 휴닝카이','에스파':'카리나 윈터 지젤 닝닝','에이티즈':'홍중 성화 윤호 여상 산 민기 우영 종호','엔하이픈':'정원 희승 제이 제이크 성훈 선우 니키',
    '트레저':'지훈 요시 준규 아사히 도영 하루토','투어스':'신유 도훈 영재 한진 지훈 경민','리센느':'원이 리브 미나미 메이 제나','엔시티 드림':'마크 런쥔 제노 해찬 재민 천러 지성',
    '피원하모니':'기호 테오 지웅 인탁 소울 종섭','아이브':'안유진 가을 레이 장원영 리즈 이서','르세라핌':'김채원 사쿠라 허윤진 카즈하 홍은채','뉴진스':'하니 다니엘 해린 혜인',
    '세븐틴':'에스쿱스 정한 조슈아 호시 원우 우지 도겸 민규 승관 버논 디노','라이즈':'쇼타로 은석 성찬 원빈 소희 앤톤','보넥도':'성호 리우 명재현 태산 이한 운학',
    '엑소':'카이 세훈','트와이스':'나연 정연 모모 사나 지효 미나 다현 채영 쯔위','블핑':'지수 제니 로제 리사','나연':'나연','지수':'지수'};
  function refIdol(){const P=pool().filter(v=>v.tp==='music');
    const fan=[],other=[];
    for(const v of P){const g=GROUP.find(([re])=>re.test(v.t));if(!g)continue;const song=songOf(v.t),ms=(MEM[g[1]]||'').split(' ').filter(Boolean);
      if(/직캠|fancam/i.test(v.t)){const mem=ms.find(m=>v.t.includes(m))||(v.t.match(new RegExp(g[1]+'\\s+([가-힣]{2,3})'))||[])[1];fan.push({v:v.v,s:`${mem||g[1]}${song?' '+song:''} 직캠`,mem:mem||pickOne(ms)||''})}
      else if(song)other.push({v:v.v,s:`${g[1]} ${song} ${/M\/?V|뮤직비디오/i.test(v.t)?'뮤비':'무대'}`,mem:ms.find(m=>v.t.includes(m))||pickOne(ms)||''})}
    const use=fan.length&&(!other.length||Math.random()<.4)?fan:other;
    return use.length?top(use):{s:'아이돌 무대',mem:''}}
  function pickFriendVideo(){const P=(window.IX?.POOL||[]).filter(v=>v.f!=='shorts');
    for(const [tp,sb] of [['science','과학·우주'],['history','역사'],['science',null],['travel',null]]){
      const c=P.filter(v=>v.tp===tp&&(!sb||v.sb===sb)&&v.v>3e4).sort((a,b)=>b.v-a.v);if(c.length)return pickOne(c.slice(0,6))}return null}
  let started=false;
  // 잠금화면을 쓸어 올린 뒤: 홈 화면에서 채팅 앱에 배지를 보여 주고 눌러 보라고만 제안
  function invite(){flush();badge();$('.launch .ap[data-k="chat"]')?.classList.add('cue');window.IX?.tip('단톡방에 안 읽은 메시지가 와 있어요 · 채팅 앱을 눌러 보세요')}
  async function start(){if(started)return openFree();started=true;flush();$('.launch .ap.cue')?.classList.remove('cue');
    phase='first';window.ST?.pickup(now());show();
    // 읽으면 바로 "1"이 사라지고 친구들이 알아챔
    await wait(650);await say(pickOne([0,1,3]),'오 읽었다 ㅋㅋ');
    if(Math.random()<.6)await say(2,pickOne(['@너 답장 ㄱㄱ','읽었으면 대답해라 ㅋㅋ']));
    window.IX?.tip('단톡방에 답장을 골라 보세요');
    ask(REPLIES,async i=>{
      const R=[refEcon(),refLck(),refFood(),refIdol()];friendV=pickFriendVideo();
      window.IX?.tip('');
      if(i===2){await say(1,'읽고 씹는 거 다 보임 ㅋㅋ');await say(2,'읽씹 ㄷㄷ')}else await say(2,i===0?'ㅋㅋ 이제 일어남?':'굿모닝 ㅋㅋ');
      await say(0,'그래서 너 그거 봤어?');
      await say(1,'뭐를');
      await say(0,`${R[0]} ㄹㅇ 무서움`);
      await say(1,'??? 그게 뭔데 ㅋㅋ');
      await say(1,`난 어제 ${R[1]}만 세 번 돌려봄`);
      await say(2,'니들 피드 뭐임… 내 피드 온통 먹방');
      await say(2,`새벽에 ${R[2]} 보다가 배고파서 깸 ㅠ`);
      await say(3,`난 ${R[3].s}만 계속 뜨던데 ㅋㅋ`);
      if(R[3].mem)await say(3,pickOne([`${R[3].mem} 얼굴 미쳤음`,`${R[3].mem} 얼굴 ㄹㅇ 미쳤음`,`아니 ${R[3].mem} 얼굴 실화냐`]));
      await say(0,'같은 앱인데 다 딴 거 보네 ㅋㅋ');
      if(friendV){await say(3,`근데 이건 진짜 봐봐. 형이 보내준 건데 내 피드엔 절대 안 뜨는 거`);await say(3,'',{link:friendV})}
      await say(2,ASKQ);
      scriptDone=true;if(open)replyTo(log[log.length-1]);   // 질문 바로 아래에 답장 버튼
      if(open)window.IX?.tip(friendV?'친구가 보낸 링크를 눌러 보거나, ‹ 로 나가 보세요':'‹ 로 나가 보세요')});
  }

  /* ---------- 고르는 동안: 배너, 반응 ---------- */
  let bannerEl=null,bannerT=0,lastPickTp=null,run=0;
  function banner(m){const sc=$('.screen');if(!sc||open)return;bannerEl?.remove();
    const b=document.createElement('button');b.className='nbanner';b.type='button';
    b.innerHTML=`${fav(m.w,'rd')}<span class="nb"><span class="nh"><b>${E(F[m.w].n)}</b><small>지금</small></span><span class="nr">${E(ROOM)}</span><span class="np">${E(m.link?'링크를 보냈어요':m.t)}</span></span>`;
    b.onclick=()=>{b.remove();openFree()};sc.appendChild(b);bannerEl=b;b.querySelectorAll('.fav').forEach(addImg);
    requestAnimationFrame(()=>requestAnimationFrame(()=>b.classList.add('on')));clearTimeout(bannerT);
    bannerT=setTimeout(()=>{b.classList.remove('on');setTimeout(()=>b.remove(),400)},5200)}
  async function openFree(){flush();const had=unread()>0,last=log[log.length-1],need=last&&last.w>=0&&lastReplyAt<log.length;show();window.IX?.tip('');
    if(had&&scriptDone){await wait(500);if(!open)return;await say(pickOne([0,1,2,3]),'오 읽었다 ㅋㅋ')}
    if(need)replyTo(last)}
  function replyTo(last){
    // "넌 피드에 뭐 뜸?"에 답할 때는 질문에 맞는 답장: 아직 안 봤으면 "이제 켜 볼게", 봤으면 지금 보는 주제로
    if(last.t===ASKQ){const P=window.IX?.picks||[],tp=P.length?P[P.length-1].tp:null;
      if(!tp)return ask(['아직 안 봄 ㅋㅋ 이제 켜 볼게','몰라 맨날 바뀜','(읽고 무시)'],async i=>{if(i<2)await say(2,i===0?'뭐 뜨는지 알려줘 ㅋㅋ':'ㅋㅋ 그게 제일 무서운 거임')});
      return ask([`요즘 ${tpName(tp)} 보는 중 ㅋㅋ`,'그냥 뜨는 거 봄','(읽고 무시)'],async i=>{if(i<2)await say(2,i===0?'ㅋㅋ 그거 한번 보면 계속 뜨지':'그게 알고리즘이지 ㅋㅋ')})}
    // 그 밖의 말(고르는 동안 친구 반응 등)에는 공용 답장
    ask(['ㅋㅋ 그냥 뜨길래 봄','알고리즘이 이거만 줌','(읽고 무시)'],async i=>{if(i<2)await say(pickOne([0,1,2,3]),pickOne(['ㅋㅋ 인정','그게 알고리즘이지','나도 그럼 ㅋㅋ']))})}
  function reaction(v,src,picks){const k=picks.length,prev=picks[k-2],own=F.find(f=>f.tp===v.tp);
    if(src==='friend')return [3,pickOne(['오 내가 보낸 거 봤네 ㅋㅋ 신기하지?','봤냐 ㅋㅋ 그거 은근 빠짐'])];
    // 분류 이름("경제", "엔터") 대신 채널 이름이나 친구끼리 쓸 법한 말로
    const ch=String(v.ch||'').replace(/\s*\(.*\)$/,'').slice(0,14);
    if(prev&&prev.tp===v.tp){run++;const w=own?own.i:rnd(0,3);
      return [w,run>=2?pickOne(['알고리즘한테 완전 잡혔네 ㅋㅋ','아직도 폰 보냐 ㅋㅋ 그거 계속 뜨지?','이제 니 피드 그거밖에 안 뜰 듯 ㅋㅋ'])
        :pickOne(ch?[`${ch} 정주행 각이네 ㅋㅋ`,`ㅋㅋㅋ 아직도 ${ch} 보는 중이지`]:['ㅋㅋ 그거 또 보는 중이지','하나 보면 계속 뜨지 ㅋㅋ'])]}
    run=0;
    if(own&&k>1)return [own.i,pickOne(ch?[`헐 ${ch} 나도 맨날 봄 ㅋㅋ`,'오 그거 나도 어제 뜨던데 ㅋㅋ']:['오 그거 나도 어제 뜨던데 ㅋㅋ'])];
    if(k>1&&Math.random()<.6)return [rnd(0,3),'그건 또 어디서 뜬 거임 ㅋㅋ'];
    return null}
  function onPick(v,src,picks){if(!picks.length)return;const r=reaction(v,src,picks);
    setTimeout(async()=>{
      if(window.IX?.stopped)return;
      if(!r){const u=log.filter(m=>m.unread&&m.w>=0);if(u.length)banner(u[u.length-1]);return}
      for(let i=0;i<8&&window.IX?.busy;i++)await wait(600);
      const m=add(r[0],r[1]);banner(m)},2800)}
  // '그만 보기'로 끝냈을 때(결과 시트가 뜬 뒤) 단톡방 마지막 인사
  function onStop(){setTimeout(()=>{const m=add(1,'다들 잘 자라 ㅋㅋ 오늘 하루 순삭');banner(m)},2400)}
  const CHATTER=[[12.8,2,'점심 뭐 먹음?'],[12.9,1,'라면 ㅋㅋ'],[15.3,0,'주말 순삭 중..'],[18.6,2,'저녁 먹을 사람?'],[18.7,3,'난 배달 시킴'],[21.4,1,'아 결승 다시보기 또 봄'],[23.1,0,'다들 내일 뭐 함'],[23.25,3,'일요일은 쉬어야지 ㅋㅋ']];
  function onSkip(from,add_){CHATTER.forEach(([h,w,t])=>{const a=h*60;if(a>from&&a<=from+add_)add(w,t,{at:a,rc:0})})}

  /* ---------- 결과 시트 ---------- */
  function resultExtra(sheet,picks){
    sheet.querySelectorAll('.path li').forEach((li,i)=>{if(picks[i]?.src==='friend'){const em=li.querySelector('em');if(em){em.textContent='친구 링크';em.className='f'}}});
    if(!friendV)return;const box=document.createElement('div');box.className='box fbox'+(friendWatched?'':' off');
    const tn=tpName(friendV.tp),col=tpCol(friendV.tp);
    box.innerHTML=friendWatched?`<div class="fh">${fav(3,'sm')}<b>친구 덕분에 새 주제 1개</b></div><p><i class="tdot" style="background:${col}"></i>${E(ga(F[3].n))} 보낸 <b>${E(tn)}</b> 영상 · ${E(cut(friendV.t,26))}</p><small>알고리즘은 본 걸 더 좁혀 주고, 친구는 다른 걸 보여 줬어요.</small>`
      :`<div class="fh">${fav(3,'sm')}<b>친구가 보낸 링크 1개, 안 열어 봄</b></div><p><i class="tdot" style="background:${col}"></i>${E(ga(F[3].n))} 보낸 <b>${E(tn)}</b> 영상은 내 추천 목록에 없던 주제였어요.</p>`;
    const first=sheet.querySelector('.box');first?first.after(box):sheet.appendChild(box);box.querySelectorAll('.fav').forEach(addImg)}

  /* ---------- 홈 화면 배지, 앱 열기 ---------- */
  function badge(){const s=$('.launch .ap[data-k="chat"] span');if(!s)return;s.querySelector('.lbadge')?.remove();const n=unread();if(n)s.insertAdjacentHTML('beforeend',`<b class="lbadge">${n}</b>`)}
  addEventListener('ix:launcher',()=>{videoName();badge()});
  addEventListener('ix:launch',e=>{if(e.detail==='chat')started?openFree():start()});
  // 발표 세션(?s=코드)이면 이름 창이 닫힌 뒤(collect.js가 CHAT.wake() 호출)에 알림을 하나씩 쌓기 시작. 아니면 바로.
  let woke=false;const wake=()=>{if(woke)return;woke=true;wakeInit()};
  if(!String(new URLSearchParams(location.search).get('s')||'').replace(/[^A-Za-z0-9]/g,'')){document.addEventListener('DOMContentLoaded',wake);if(document.readyState!=='loading')wake()}

  return {wake,snd:SND,ICON,videoName,ignoreMins,ignore,start,invite,open:openFree,close,isOpen:()=>open,onPick,onStop,onSkip,resultExtra,
    received:()=>received.slice(),friend:i=>F[i],fav,ROOM,clk,get friendWatched(){return friendWatched}}})();
