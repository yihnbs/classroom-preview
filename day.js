/* 주말 하루 시간 흐름: 토요일 12/19 오전 10:12에 깨서, 영상을 5개 고르는 동안 밤(22시쯤)까지 간다.
   5개를 넘겨 계속 보면 한 편마다 20~45분씩 더 흘러 자정을 넘어 새벽으로 간다(하늘은 23시 밤하늘 그대로).
   index.html의 setTime(m)은 m = 깨어난 뒤 흐른 분. 여기서 시각별 하늘·햇빛·방 조명 값을 준다. */
window.DAY=(()=>{
  const T0=10*60+12;                        // 10:12 (이야기 시작 시각)
  const DATE={y:2026,m:12,d:19,dow:'토요일'};
  // 시각(시) → 창밖·방 조명. sky=하늘, sun=햇빛 색, sunI=햇빛 세기, disc=해/달 색, discY=해/달 높이(-2면 지평선 아래)
  // hz=지평선 쪽 하늘색(위에서 아래로 그라데이션), hemi=전체 밝기, lamp=협탁 스탠드, shade=스탠드 갓 빛, beam=빛줄기, out=창밖 건물·나무 밝기
  const K=[
    [ 9.5,{hz:'#fff0d2',sky:'#ffe0b6',sun:'#ffdcae',sunI:1.35,disc:'#fff1b8',discY:3.6,hemi:.6 ,lamp:.3 ,shade:.3 ,beam:.09,out:1  }],
    [12  ,{hz:'#dcf0ff',sky:'#9fd6ff',sun:'#fff0d0',sunI:1.65,disc:'#fff6d8',discY:6.2,hemi:.75,lamp:.12,shade:.15,beam:.05,out:1  }],
    [15  ,{hz:'#dcedfa',sky:'#a6d2f4',sun:'#ffe4bc',sunI:1.5 ,disc:'#fff1c8',discY:4.8,hemi:.7 ,lamp:.15,shade:.15,beam:.06,out:1  }],
    [17  ,{hz:'#ffd8a0',sky:'#ffc48a',sun:'#ffb070',sunI:1.15,disc:'#ffd08a',discY:2.4,hemi:.56,lamp:.35,shade:.3 ,beam:.09,out:.9 }],
    [18  ,{hz:'#ffb27a',sky:'#ee8a6c',sun:'#ff8a50',sunI:.7 ,disc:'#ff9a5a',discY:.6 ,hemi:.42,lamp:.6 ,shade:.45,beam:.07,out:.7 }],
    [19  ,{hz:'#e8806a',sky:'#55468a',sun:'#8a7ac0',sunI:.3 ,disc:'#ff9a5a',discY:-2.5,hemi:.3,lamp:.9 ,shade:.6 ,beam:.02,out:.42}],
    [20.5,{hz:'#3c3a74',sky:'#1c2450',sun:'#6a78b0',sunI:.16,disc:'#dfe6ff',discY:3.2,hemi:.12,lamp:1.05,shade:.7,beam:0  ,out:.24}],
    [23  ,{hz:'#15193c',sky:'#080c24',sun:'#5868a0',sunI:.12,disc:'#e8eeff',discY:4.2,hemi:.07,lamp:1.15,shade:.75,beam:0  ,out:.16}],
  ];
  const C={};const col=h=>C[h]||(C[h]=new THREE.Color(h));
  function light(m){
    const h=(T0+m)/60;let i=0;while(i<K.length-2&&h>K[i+1][0])i++;
    const [h0,a]=K[i],[h1,b]=K[i+1],t=Math.max(0,Math.min(1,(h-h0)/(h1-h0))),o={};
    for(const k in a)o[k]=typeof a[k]==='string'?col(a[k]).clone().lerp(col(b[k]),t):a[k]+(b[k]-a[k])*t;
    return o}
  // 영상을 k번째로 고른 뒤 흐르는 시간: 자동재생으로 몇 편 더 보다 보면 몇 시간이 지나 있다
  const TARGET={2:13*60+5,3:15*60+55,4:19*60+25,5:22*60+10};
  const log=[];   // 시간 건너뛰기 기록 {k:몇 번째 선택 뒤, from:시작 abs분, add:건너뛴 분} (결과 시트 타임라인용)
  const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
  function skip(k,mins){
    const now=T0+mins;
    const add=TARGET[k]?Math.max(rnd(25,45),TARGET[k]-now+rnd(-8,8)):rnd(20,45);   // 6번째부터: 한 편 더 = 20~45분
    window.ST?.skip(now,add);window.CHAT?.onSkip(now,add);
    log.push({k,from:now,add});
    return add}
  const label=add=>{const h=Math.floor(add/60),m=add%60;return `…${h?h+'시간 ':''}${m||!h?m+'분 ':''}뒤`};
  const sub=add=>add>=90?`자동재생으로 ${Math.max(2,Math.round(add/28))}편쯤 더 봤어요`:'';
  return {T0,DATE,light,skip,label,sub,log}})();
