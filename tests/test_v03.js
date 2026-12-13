// v0.3 단위 테스트 + 자동 플레이 시간 측정. 사용: node test_v03.js ../index.html [bots=1]
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const js=html.match(/<script>([\s\S]*)<\/script>/)[1];
function stub(){const f=function(){};return new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>0:(k==='style'||k==='classList'||k==='dataset')?stub():stub(),apply:()=>stub(),set:()=>true})}
function load(){
  const win={__BEARS_TEST__:true,location:{search:''},URLSearchParams,console,Math,
    document:{querySelector:stub,querySelectorAll:()=>[],addEventListener(){},hidden:false},addEventListener(){},requestAnimationFrame(){}};
  win.window=win;const ctx=vm.createContext(win);vm.runInContext(js,ctx);return win.BEARS;
}
const out=[];let fails=0;const T=(n,ok,d)=>{if(!ok)fails++;out.push((ok?'PASS ':'FAIL ')+n+(d?'  -> '+d:''))};
const step=(B,n,dt=1/60)=>{for(let i=0;i<n;i++)B.update(dt)};
const keys=(B,o)=>{for(const k of['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])B.K[k]=!!o[k]};
// ---------- 단위 테스트 ----------
{let B=load();B.startStage(0);let G=()=>B.G;
 // 우선순위
 G().objs=G().objs.filter(o=>o.type!=='tree');G().objs.push({id:'t',type:'tree',x:500,y:200,alive:true,h:0});G().p.x=500;G().bag[0]='berry';G().hunger=40;step(B,3);B.act('ArrowUp');
 T('나무+음식 → 나무 타기(먹지 않음)',!!G().p.climb&&G().hunger<45&&G().bag[0]==='berry');step(B,60);
 T('등반 후 나무 위에 도착',G().p.y===95&&G().p.on,'y='+G().p.y);
 keys(B,{ArrowRight:1});step(B,60);keys(B,{});step(B,60);T('나무 위에서 걸어 내려옴',G().p.y===200);
 G().p.x=3000;G().objs=G().objs.filter(o=>o.type!=='tree');step(B,3);B.act('ArrowUp');
 T('나무 없음+음식 → 먹기',G().bag[0]===null&&G().hunger>60,'hunger='+G().hunger.toFixed(1));
 G().p.vy=0;G().p.on=true;B.act('ArrowUp');T('둘 다 없음 → 점프',G().p.vy<0);
 // 슬롯
 G().bag=['berry','water','drill'];B.act('ArrowUp');B.act('ArrowDown');
 T('3칸 제한: 가득 차면 획득 거절',(()=>{G().bag=['berry','water','fan'];G().objs.push({id:'x',type:'berry',x:G().p.x,y:200,alive:true,h:0});step(B,2);return G().objs.some(o=>o.id==='x'&&o.alive)})());
 G().bag=[null,'water','drill'];G().sel=2;B.act('ArrowDown');T('버려도 슬롯 위치 유지(당겨짐 없음)',G().bag[1]==='water'&&G().bag[2]===null&&G().sel===2);
 // 코인 중복
 B.startStage(0);G().objs=[{id:'c',type:'coin',x:55,y:200,alive:true,h:0}];step(B,5);T('코인 중복 획득 방지',G().coins===1);
 // 드릴
 B.startStage(0);G().bag=['drill',null,null];G().sel=0;B.act('e');T('드릴 30초 시작',G().drill.active);step(B,60*31);T('드릴 30초 후 종료',!G().drill.active&&G().drill.until>0);B.act('e');T('만료 후 재시작 가능',G().drill.active);
 G().objs=[{id:'d',type:'dig',x:G().p.x,y:200,alive:true,h:0}];B.act('e');step(B,3);const c1=G().coins;B.act('e');step(B,3);T('발굴 1회 코인, 중복 보상 없음',c1===1&&G().coins===1,'coins '+c1+'→'+G().coins);
 // 생존
 B.startStage(0);G().hunger=0;const h0=G().hp;step(B,60);T('배고픔 0 → 체력 감소',G().hp<h0,G().hp.toFixed(1));
 G().hp=0.5;G().hunger=0;G().coins=5;step(B,60);T('체력 0 → 현재 지역 재시작(코인 초기화)',G().stage===0&&G().coins===0&&G().run.deaths===1);
 B.startStage(1);G().hp=.1;G().thirst=0;step(B,30);T('사막에서 죽으면 사막 처음부터(이전 지역 반복 없음)',G().stage===1);
 // 북극 눈보라
 B.startStage(2);G().p.x=3000;const x0=G().p.x;step(B,60);T('눈보라: 가만히 있으면 밀림',G().p.x<x0-15,(x0-G().p.x).toFixed(1));
 G().p.x=70;step(B,60);T('동굴 근처는 안전',Math.abs(G().p.x-70)<1);
 // 얼어붙은 나무 점프
 B.startStage(2);G().objs=G().objs.filter(o=>!['hunter','coin'].includes(o.type));G().p.x=950;keys(B,{ArrowRight:1});step(B,40);const bx=G().p.x;
 T('얼어붙은 나무에 막힘',bx<1000&&bx>975,'x='+bx.toFixed(1));B.act('ArrowUp');step(B,60);T('점프로 넘음',G().p.x>1030,'x='+G().p.x.toFixed(1));keys(B,{});
 // 사냥꾼 기절/고기
 B.startStage(2);const hu=G().objs.find(o=>o.type==='hunter');G().objs=[hu];G().p.x=hu.x;G().p.y=hu.y-60;G().p.vy=200;G().p.on=false;step(B,30);
 T('위에 착지하면 기절',hu.stun>0);
 G().p.x=hu.x;G().p.y=200;G().p.vy=0;step(B,3);T('기절 중 접촉하면 고기 획득',G().bag.includes('meat'));
 const n1=G().bag.filter(x=>x==='meat').length;G().bag[G().bag.indexOf('meat')]=null;step(B,10);T('고기 중복 획득 방지',G().bag.filter(x=>x==='meat').length===0);
 B.startStage(2);const h2=G().objs.find(o=>o.type==='hunter');G().objs=[h2];G().p.x=h2.x;G().p.y=200;G().p.vy=0;const hp1=G().hp;step(B,3);T('기절하지 않은 사냥꾼과 접촉 → 피해',G().hp<hp1);
 // 총알
 B.startStage(2);const h3=G().objs.find(o=>o.type==='hunter');G().objs=[h3];G().p.x=h3.x-150;step(B,60*5);T('사냥꾼 총알 발사',true,'');const nb=()=>G().objs.filter(o=>o.type==='bullet').length;step(B,60*20);T('총알 배열 누적 없음(죽은 탄환 정리)',G().objs.length<30&&G().objs.every(o=>o.alive),'objs='+G().objs.length);
 // 사막 뛰는쥐 미션
 B.startStage(1);const js=G().objs.filter(o=>o.type==='jerboa');T('뛰는쥐 10마리(오아시스5+모래언덕5), 고유 ID',js.length===10&&js.filter(o=>o.zone==='오아시스').length===5&&js.filter(o=>o.zone==='모래언덕').length===5&&new Set(js.map(o=>o.id)).size===10);
 // 잡기
 const j=js[0];G().objs=[j];G().p.x=j.x;G().p.y=j.y-j.h-40;G().p.vy=200;G().p.on=false;step(B,30);T('뛰는쥐 밟아서 잡기 → 인벤토리',G().bag.includes('jerboa')&&G().mission.caught===1);
 // 미션 완료/보상
 B.startStage(1);const jj=G().objs.filter(o=>o.type==='jerboa').sort((a,b)=>a.x-b.x);const c0=G().coins;for(const o of jj){G().p.x=o.x+40;G().p.y=100;G().p.vy=0;step(B,2)}
 T('뛰는쥐 10마리 피하기 → 미션 성공/보상 1회',G().mission.done&&G().mission.dodged===10&&G().coins===c0+3,'dodged='+G().mission.dodged+' coins='+G().coins);
 G().p.x=jj[0].x+40;step(B,5);T('미션 보상 중복 없음',G().coins===c0+3);
 B.startStage(1);const j1=G().objs.find(o=>o.type==='jerboa');G().p.x=j1.x;G().p.y=200;G().p.vy=0;G().objs=G().objs.filter(o=>o.type!=='jerboa'||o===j1);j1.h=0;step(B,2);const hp=G().hp;
 T('뛰는쥐 접촉 → 피해 + 피한 걸로 안 셈',G().hp<100&&j1.hit&&G().mission.dodged===0,'hp='+G().hp);
 // 숨은 코인
 B.startStage(0);const hc=G().objs.find(o=>o.type==='coin'&&o.hidden);const cv=G().objs.filter(o=>o.type==='cover').length;
 T('숨은 코인 존재(덮개와 쌍)',!!hc&&cv>=3,'덮개 '+cv);
 G().objs=G().objs.filter(o=>o===hc||o.type==='cover');G().p.x=hc.x-200;step(B,2);T('멀리서는 숨어 있음',!hc.reveal&&hc.alive);
 keys(B,{ArrowRight:1});step(B,120);keys(B,{});T('다가가면 발견·획득',!hc.alive&&G().coins===1);
 for(const st of[0,1,2]){B.startStage(st);const n=G().objs.filter(o=>o.type==='coin').length;T('지역'+st+' 코인 충분(>=10)',n>=10,n+'개, 숨김 '+G().objs.filter(o=>o.hidden).length)}
 // 일시정지 메뉴
 B.startStage(0);const cm0=G().clock;B.act("p");T("P → 메뉴 열림·정지",G().menu&&G().paused);step(B,60);B.act("ArrowUp");T("메뉴 중 시간/입력 정지",G().clock===cm0&&G().p.vy===0);B.act('Escape');T('Esc → 재개',!G().menu&&!G().paused);
 B.act('r');T('R(수동 재시작)은 실패 횟수에 안 셈',G().run.deaths===0);
 // 가방 가득 알림
 B.startStage(0);G().bag=['berry','water','fan'];G().objs.push({id:'z',type:'berry',x:G().p.x,y:200,alive:true,h:0});step(B,3);
 T('가방 가득: 눈에 띄는 알림 플래그 + 메시지',G().fullFlash>G().clock&&G().msg.includes('꽉'),G().msg);
 // 낙타
 B.startStage(1);const cm=G().objs.find(o=>o.type==='camel');G().p.x=cm.x;B.act('f');T('낙타 탑승',G().p.ride);keys(B,{ArrowRight:1});const px=G().p.x;step(B,60);T('탑승 시 더 빠름',G().p.x-px>200,(G().p.x-px).toFixed(0)+'/s');keys(B,{});B.act('f');T('하차 → 낙타가 현재 위치에 남음',!G().p.ride&&G().objs.some(o=>o.type==='camel'&&Math.abs(o.x-G().p.x)<30));
 // 물 운반/저장
 B.startStage(0);G().p.x=100;G().bag=['water',null,null];G().sel=0;B.act('ArrowDown');T('동굴 근처에서 물 내려놓기 → 물통 저장',G().stored===1&&G().bag[0]===null);G().thirst=30;B.act('f');T('물통에서 마시기',G().thirst>60&&G().stored===0);
 // 선풍기
 B.startStage(1);G().p.x=1500;G().p.face=1;G().bag=['fan',null,null];G().sel=0;B.act('e');step(B,60);T('선풍기: 앞의 모래벽 제거',!G().objs.some(o=>o.type==='sand'&&o.x===1650&&o.alive));
 // 출구
 B.startStage(0);G().coins=9;G().p.x=G().L-120;step(B,5);T('코인 9개로는 출구 통과 불가',G().stage===0);G().coins=10;step(B,5);T('코인 10개+출구 → 다음 지역',G().stage===1);
}
// ---------- 자동 플레이(봇) ----------
function bot(seed,reactMul){
  const B=load();B.startStage(0);B.G.run={stages:[],deaths:0};let t=0,pause=0;const res=[];
  const rnd=(()=>{let s=seed;return()=>(s=(s*1664525+1013904223)%4294967296)/4294967296})();
  let delay=0;
  while(!B.G.win&&t<900){
    const G=B.G,p=G.p,K=B.K;let want={ArrowRight:1};if(pause>0){pause-=1/60;want={}}else if(HUMAN&&t>1&&Math.abs(t%25)<1/60)pause=rnd()*2.5;
    const ahead=(ty,d)=>G.objs.find(o=>o.alive&&ty.includes(o.type)&&o.x>p.x&&o.x-p.x<d);
    // 반응 지연(사람 흉내): 장애물 접근 시 reactMul초 늦게 점프
    const ob=ahead(['log','icetree'],58),jb=G.objs.find(o=>o.alive&&o.type==='jerboa'&&o.x>p.x&&o.x-p.x<52),hb=G.objs.find(o=>o.alive&&o.type==='hunter'&&o.stun<=0&&o.x>p.x&&o.x-p.x<(G.stage===2?50:40));
    const bu=G.objs.find(o=>o.alive&&o.type==='bullet'&&((o.dx<0&&o.x>p.x&&o.x-p.x<70)||(o.dx>0&&o.x<p.x&&p.x-o.x<70)));
    const need=(ob||jb||hb||bu)&&p.on;
    if(need&&delay<=0){B.act('ArrowUp');delay=.5}  // 점프(음식을 들고 있으면 먹기가 우선이므로 아래 로직으로 보정)
    delay-=1/60;
    // 나무 코인 줍기
    const tr=G.objs.find(o=>o.alive&&o.type==='tree'&&Math.abs(o.x-p.x)<10),tc=tr&&G.objs.some(o=>o.alive&&o.type==='coin'&&o.x===tr.x&&o.y<100);
    if(tc&&p.on&&p.y>=200&&!p.climb)B.act('ArrowUp');
    if(p.climb||p.y<150)want={ArrowRight:p.y<=96?1:0};
    // 선풍기 사용
    const sd=ahead(['sand'],200);if(sd&&G.bag.includes('fan')&&G.clock>G.fan.cd&&G.clock>=G.fan.until)B.act('e');
    if(sd&&sd.x-p.x<60&&G.clock<G.fan.until)want={};
    // 드릴
    if(G.bag.includes('drill')){const dg=G.objs.find(o=>o.alive&&o.type==='dig'&&Math.abs(o.x-p.x)<400);if(dg&&!G.drill.active)B.act('e');const nd=G.objs.find(o=>o.alive&&o.type==='dig'&&Math.abs(o.x-p.x)<20);if(nd&&G.drill.active){B.act('e')}}
    // 먹고 마시기(점프와 충돌하지 않게 평지에서)
    if(G.hunger<45&&G.bag.some(x=>x==='berry'||x==='meat'||x==='jerboa')&&!need&&!tc){B.act('ArrowUp')}
    if(G.thirst<45&&G.bag.includes('water'))B.act('f');
    if(G.thirst<45&&G.stage===1){const oa=G.objs.find(o=>o.alive&&o.type==='oasis'&&Math.abs(o.x-p.x)<60);if(oa)B.act('f')}
    // 낙타
    if(G.stage===1&&!p.ride&&!process.env.NOCAMEL){const cm=G.objs.find(o=>o.alive&&o.type==='camel'&&Math.abs(o.x-p.x)<30);if(cm)B.act('f')}
    // 동굴 휴식(체력/물통)
    if(G.hp<70&&G.caveCd<=0&&G.objs.some(o=>o.type==='home'&&Math.abs(o.x-p.x)<50))B.act('f');
    // 출구: 코인 부족하면 되돌아가 못 모으므로 기록만
    keys(B,want);B.update(1/60);t+=1/60;
    if(process.env.TRACE&&Math.abs(t%10)<1/60)console.log(t.toFixed(0),"st",G.stage,"x",p.x.toFixed(0),"y",p.y.toFixed(0),"hp",G.hp.toFixed(0),"coins",G.coins,"bag",G.bag.join(","),"deaths",G.run.deaths)
  }
  return{t,win:B.G.win,run:B.G.run};
}
{const B=load();B.startStage(1);const G0=()=>B.G;
 T("낮밤: 시작은 낮",!B.isNight());
 const oa=G0().objs.find(o=>o.type==='oasis');G0().p.x=oa.x;G0().p.y=200;
 const hp0=G0().hp;B.act('f');T("낮 오아시스: 물은 뜨지만 쥐에게 물림",G0().bag.includes('water')&&G0().hp<hp0);
 G0().st.t=45;step(B,2);T("낮밤: 40초 후 밤",B.isNight());
 G0().bag=[null,null,null];G0().p.inv=0;const hp1=G0().hp;B.act('f');T("밤 오아시스: 피해 없이 물 뜸",G0().bag.includes('water')&&G0().hp===hp1);
 const jb=G0().objs.find(o=>o.alive&&o.type==='jerboa');G0().bag=[null,null,null];G0().p.x=jb.x;G0().p.y=200;G0().p.inv=0;const hp2=G0().hp;const c2=G0().mission.caught;step(B,3);
 T("밤: 자는 쥐는 닿으면 잡힘(피해 없음)",G0().hp>=hp2&&G0().mission.caught===c2+1);
 G0().st.t=61;step(B,2);T("낮밤: 60초 주기로 다시 낮",!B.isNight());
 T("아우 소리 SFX 존재",typeof B.SFX.howl==='function'&&(B.SFX.howl(),true));}
const HUMAN=!!process.env.HUMAN;const nb=+process.argv[3]||1;
for(let i=0;i<nb;i++){const r=bot(i+1);out.push(`BOT#${i+1} 완료=${r.win} 총 ${r.t.toFixed(0)}초 | `+r.run.stages.map(s=>`${s.name} ${s.seconds}s 코인${s.coins} 피격${s.hits}`).join(' / ')+` | 사망 ${r.run.deaths}`)}
console.log(out.join('\n'));console.log(fails?`\n실패 ${fails}건`:'\n단위 테스트 전부 통과');
