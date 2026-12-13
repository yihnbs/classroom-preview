/* 발표 세션 모드: 주소에 ?s=코드가 있을 때만 동작한다(없으면 아무것도 안 하고 아무것도 보내지 않음).
   - 기상 화면 전에 이름(선택)을 묻고, 14기 피드 실험(classroom)의 참가자 화면과 똑같이 세션에 쓴다.
     저장소·규칙·닉네임은 classroom/shared.js를 그대로 씀(로컬 모드 = 같은 브라우저 탭끼리, Firebase = 설정했을 때).
   - 쓰는 때: 시작할 때 1번(n:0), 영상을 고를 때마다 1번, '그만 보기'로 끝낼 때 bias·done까지(최소 5개, 최대 20개).
   - 발표자가 '모두 결과 보기'로 마감하면(meta.stop) 고르던 사람도 바로 결과 시트로 넘어감.
     기록 모양: sessions/{코드}/participants/{익명 ID} = {name?, nick, anon, n, picks:[{tp, id}], bias?, done?, ts}
   - 결과 시트에는 "이 결과는 발표 화면에 표시됩니다" 한 줄만 붙임.
   - 저장이 실패해도 체험은 그대로(console.info만). 마지막으로 보낸 기록은 window.IX.lastRun(테스트용). */
window.COLLECT=(()=>{
  const qs=new URLSearchParams(location.search);
  const code=String(qs.get('s')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
  if(!code)return {onResult(){},onStop(){},state:'off'};
  const BASE=document.currentScript?.src||location.href,info=(...a)=>console.info('[session]',...a);
  // 배포: /intro/ 안에 classroom/ · 로컬 원본: prototypes/intro 옆에 ../classroom/
  const loadShared=()=>import(new URL('classroom/shared.js',BASE).href).catch(()=>import(new URL('../classroom/shared.js',BASE).href));
  let S=null,store=null,name='',nick='',state='join',q=Promise.resolve();
  const ids=[],ident=()=>name?{name,nick,anon:false}:{nick,anon:true};

  function save(extra){
    const rec={...ident(),...extra};if(window.IX)IX.lastRun=rec;
    q=q.then(()=>store.save(code,store.uid,rec)).catch(e=>info('저장하지 못했어요.',e&&e.message||e));   // 순서대로 하나씩
    return q}

  // 고른 영상의 ID: 채팅 코드가 고를 때마다 부르는 CHAT.onPick(v, src, picks)를 감싸서 받는다(채팅 동작은 그대로).
  function hookPicks(){
    const C=window.CHAT;if(!C||C.__ix)return;const orig=C.onPick;
    C.onPick=function(v,src,picks){try{onPick(v,picks)}catch(e){info(e)}return orig&&orig.apply(this,arguments)};C.__ix=true}
  const rows=picks=>picks.slice(0,S.MAXP).map((p,i)=>({tp:p.tp,id:String(ids[i]||p.id||(IX.POOL.find(x=>x.t===p.t&&x.tp===p.tp)||{}).id||'')}));
  function onPick(v,picks){
    if(state!=='on'||!v)return;
    ids[picks.length-1]=v.id;
    const P=rows(picks);save({n:P.length,picks:P})}
  // 끝낼 때(그만 보기·최대 개수·발표자 마감): 5개 이상이면 done
  function onStop(picks){
    if(state!=='on'||!picks?.length)return;
    const P=rows(picks);save({n:P.length,picks:P,...(P.length>=S.MINP?{bias:S.biasOf(P),done:true}:{})})}

  /* ---------- 이름 묻기 (기상 화면 위에 덮는 작은 창) ---------- */
  const ov=document.createElement('div');ov.className='ixjoin';
  ov.style.cssText='position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(10,4,3,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font:15px/1.5 var(--pf);color:#fff;padding:20px';
  ov.innerHTML=`<form style="word-break:keep-all;width:min(340px,100%);background:#1c1c1e;border-radius:20px;padding:22px 20px 18px;box-shadow:0 20px 60px #0008" novalidate>
    <div style="font-size:12px;color:#9a9aa0">발표 세션 <b style="color:#fff">${code}</b></div>
    <div style="font:700 20px/1.3 var(--pf);margin:4px 0 14px">이름을 적어 주세요</div>
    <input name="n" maxlength="12" autocomplete="off" placeholder="이름 (비워 두면 익명)" style="width:100%;box-sizing:border-box;font:16px var(--pf);padding:12px 14px;border-radius:12px;border:1px solid #3a3a3c;background:#2c2c2e;color:#fff;outline:none">
    <p class="h" style="font-size:12.5px;color:#9a9aa0;margin:8px 2px 14px">이름(또는 닉네임)과 고른 영상이 발표 화면에 표시돼요.</p>
    <p class="e" style="font-size:12.5px;color:#ff6b5b;margin:-6px 2px 10px" hidden></p>
    <button style="width:100%;font:700 16px var(--pf);padding:13px;border:0;border-radius:14px;background:#fff;color:#111;cursor:pointer">시작하기</button>
  </form>`;
  const f=ov.querySelector('form'),inp=f.n,btn=f.querySelector('button'),err=f.querySelector('.e');
  try{inp.value=sessionStorage.getItem('ix:name')||''}catch(e){}
  inp.addEventListener('keydown',e=>e.stopPropagation());   // 기상 화면의 Enter 단축키가 먼저 받지 않게
  // shared.js를 불러온 뒤에만 이름 창을 띄운다. 못 불러오면(예: classroom/ 없이 배포) 창 없이 보통 체험으로.
  const ready=loadShared().then(async m=>{S=m;nick=m.randomNick();
    document.body.appendChild(ov);setTimeout(()=>inp.focus(),50);
    f.querySelector('.h').innerHTML=`이름(또는 닉네임)과 고른 영상이 발표 화면에 표시돼요. 비워 두면 <b style="color:#fff">${m.E(nick)}</b> 같은 익명 닉네임으로 참여해요.`;
    store=await m.openStore();return m});
  ready.catch(e=>{if(!S){state='off';info('classroom/shared.js가 없어 세션 모드를 끕니다.',e&&e.message||e);window.CHAT?.wake?.()}});
  const leave=()=>{ov.remove();window.CHAT?.wake?.();setTimeout(()=>document.querySelector('#go')?.focus({preventScroll:true}),0)};
  const giveUp=msg=>{state='off';btn.disabled=false;btn.textContent='그냥 체험하기';err.textContent=msg;err.hidden=false;f.onsubmit=ev=>{ev.preventDefault();leave()}};
  f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;btn.disabled=true;btn.textContent='연결 중…';err.hidden=true;
    try{
      await ready;
      name=S.cleanName(inp.value);
      if(name.length>S.NAME_MAX){err.textContent=`이름은 ${S.NAME_MAX}자까지 쓸 수 있어요.`;err.hidden=false;btn.disabled=false;btn.textContent='시작하기';return}
      const meta=await store.getMeta(code);
      if(!meta||!meta.active)return giveUp('열려 있는 세션이 아니에요. 결과는 발표 화면에 나오지 않아요.');
      try{sessionStorage.setItem('ix:name',name)}catch(_){}
      state='on';hookPicks();save({n:0});leave();
      // 발표자 마감: 들어온 뒤에 마감이 눌렸을 때만(이미 마감된 세션에 늦게 들어온 사람은 그대로 체험)
      let wasStop=!!meta.stop;store.watchMeta?.(code,m=>{const st=!!(m&&m.stop);if(st&&!wasStop&&state==='on'&&window.IX&&!IX.stopped)IX.finish('host');wasStop=st});
    }catch(x){info('세션에 연결하지 못했어요.',x);giveUp('연결하지 못했어요. 결과는 발표 화면에 나오지 않아요.')}};

  function onResult(sheet){
    if(state!=='on')return;
    const el=document.createElement('div');el.className='ixc';
    el.style.cssText='font-size:11.5px;color:#8a8a90;text-align:center;margin:-4px 4px 12px;line-height:1.5';
    el.textContent='이 결과는 발표 화면에 표시됩니다';
    const go=sheet.querySelector('.go');go?sheet.insertBefore(el,go):sheet.appendChild(el)}

  return {onResult,onStop,code,get state(){return state},get uid(){return store&&store.uid},get flush(){return q}}})();
