(() => {
  const $ = s => document.querySelector(s);
  const button = $('#motion');
  const roam = $('#bpn-roam');
  const cast = [false,true].map(dark => {
    const c = document.createElement('canvas');
    c.width = 20;
    c.height = 30;
    c.className = 'runner';
    c.setAttribute('aria-hidden','true');
    // Keep runners and vehicles inside the same clipped, non-layout layer.
    (roam || document.body).append(c);
    const g = c.getContext('2d');
    const [hair,shine,skin,shirt,pants] = dark
      ? ['#341821','#743833','#ce8059','#211e29','#484353']
      : ['#bf722e','#ffda78','#ffc592','#fff8ed','#bc122c'];
    const ink = '#180f17';
    function box(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
    function limb(color,x,y,u,v){
      const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<=n;i++) box(color,Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),3,3);
    }
    function pose(action,beat){
      g.clearRect(0,0,20,30);
      const low=action==='land', air=action==='jump', climb=action==='climb', idle=action==='idle';
      const stride=idle?2:low?2:air?5:[5,1,-5,-1][beat];
      const hip=low?20:16;
      for(const side of [-1,1]){
        const dx=side*stride, knee=9+Math.round(dx*.65)+(low?3:0);
        const y=idle?22:low?23:dx>2?19:22;
        const foot=idle?28:air?23:climb&&dx>0?22:dx<0?25:28;
        const tone=side===1?pants:dark?'#302c38':'#781225';
        limb(tone,8,hip,knee,y);
        limb(tone,knee,y,8+dx,foot-2);
        box(ink,8+dx,foot-1,3,3);
        box(ink,8+dx,foot,5,2);
      }
      g.save();
      g.translate(0,hip-16);
      box(hair,6,2,8,dark?12:6);
      box(shine,7,1,6,2);
      if(dark) limb(hair,6,5,2,10+beat%2);
      else {box(hair,3,1,4,4);box(shine,4,0,3,3);box('#ec2540',6,3,2,2)}
      box(skin,9,4,6,5);box(skin,10,8,3,3);
      box(shine,7,3,5,2);box(ink,13,5,1,2);box('#912737',14,8,1,1);
      limb(skin,11,10,14,13);
      limb(skin,14,13,idle?12:16,idle?18:climb?3+beat:air?7:10);
      box(shirt,7,10,7,5);box(shirt,8,14,5,3);
      box(dark?'#ee3342':ink,11,12,2,2);
      box(ink,7,16,6,1);box('#f6ba68',11,16,2,1);
      const elbow=5-Math.round(stride*.6);
      limb(skin,7,11,elbow,14);
      limb(skin,elbow,14,elbow+2,idle?18:climb?6+beat:stride>0?17:10);
      box(shirt,6,10,4,3);
      g.restore();
    }
    return {c,pose,poseKey:'',state:'foot',phase:null,until:0,start:0,policeContacts:new Map()};
  });

  // Two deliberately staged chapters. Scroll position is the story clock.
  // Existing sprite art is reused; no procedural wandering or repeated chase.
  const fleet=window.bpnFleet||[];
  const bike=fleet[0],camaro=fleet[1],police=fleet[2];
  const hero=$('.hero'),footer=$('body > footer');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>{const t=clamp(n);return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;
  let enabled=true,frame=0,lastY=-1,lastTime=0,intro=0,beatClock=0,idleFrames=0;
  let width=0,footerTop=0,footerBottom=0,heroBottom=0,viewHeight=0,maxScroll=0;
  // Only one police car takes part. Leave the two spare models dormant.
  fleet.slice(3).forEach(v=>{v.el.style.display='none';});
  // Park the motorcycle without its original baked-in rider.
  if(bike){
    bike.el.querySelectorAll('svg rect').forEach(rect=>{
      const x=Number(rect.getAttribute('x')),y=Number(rect.getAttribute('y'));
      if(x>=14&&x<=20&&y<=5)rect.setAttribute('visibility','hidden');
    });
  }
  function measure(){
    width=document.documentElement.clientWidth;
    viewHeight=window.innerHeight;
    footerTop=footer.getBoundingClientRect().top+scrollY;
    footerBottom=footer.getBoundingClientRect().bottom+scrollY;
    heroBottom=hero.getBoundingClientRect().bottom+scrollY;
    // The absolute layer must never contribute to its own height.
    roam.style.height=Math.ceil(footerBottom)+'px';
    maxScroll=Math.max(1,Math.ceil(footerBottom)-viewHeight);
  }
  function car(v,x,y,rot=0,dir=1,show=true){
    if(!v)return;
    v.el.style.visibility=show?'visible':'hidden';
    v.el.style.opacity=show?'1':'0';
    v.el.style.transform='translate('+Math.round(x-v.w/2)+'px,'+Math.round(rot===0?y-v.h+3:y-v.h/2)+'px) rotate('+rot+'deg) scaleX('+dir+')';
  }
  function person(actor,x,y,dir,action,beat){
    actor.c.style.transform='translate('+Math.round(x-20)+'px,'+Math.round(y-60)+'px) scaleX('+dir+')';
    actor.c.dataset.action=action;
    actor.c.dataset.surface=roam.dataset.scene;
    const key=action+':'+beat;
    if(actor.poseKey!==key){actor.pose(action,beat);actor.poseKey=key;}
  }
  function paint(now){
    if(!width||!viewHeight)return;
    const sy=Math.max(0,scrollY),raw=clamp(sy/maxScroll);
    const dt=lastTime?Math.min(80,now-lastTime):0;
    lastTime=now;
    const delta=lastY<0?0:Math.abs(sy-lastY);
    lastY=sy;
    // A brief opening motion establishes the chase even before the first scroll.
    if(raw>0.005||reduced.matches)intro=1;
    else intro=clamp(intro+dt*.70/1450);
    if(delta>0||intro<1){beatClock+=dt*.70;idleFrames=0;}else idleFrames++;
    const moving=delta>0||intro<1||idleFrames<3;
    const p=.035*intro+(1-.035*intro)*raw;
    // Finale begins within the last screenful rather than at a fixed card number.
    // Expanding/collapsing the lookbook automatically moves the ending.
    const arrival=clamp(1-(maxScroll-sy)/Math.min(maxScroll*.32,viewHeight*.86));
    const meet=ease(arrival);
    const finale=arrival>0;
    const end=maxScroll-sy<=2;
    roam.dataset.scene=finale?'rendezvous':'pursuit';
    roam.dataset.progress=String(raw.toFixed(4));
    roam.dataset.ended=String(end);
    const startScreen=Math.min(heroBottom-4,viewHeight-18);
    const base=Math.min(footerTop-3,sy+mix(startScreen,viewHeight-14,ease(p/.32)));
    const railX=width-22,railIn=width-66;
    const policeW=police?police.w:88;
    const startPolice=policeW/2+5;
    const startA=Math.min(width-67,startPolice+policeW/2+24);
    const startB=Math.min(width-22,startA+44);
    const run=ease(p/.16),turn=ease((p-.16)/.10),peel=ease((p-.53)/.17);
    const runA=mix(startA,railIn,run),runB=mix(startB,railX,run);
    let ax=mix(runA,railX,turn),bx=runB;
    let ay=base-66*turn,by=base;
    // Chapter 2: they move from the edge to a fixed reunion point at the footer.
    const center=width/2,spread=Math.min(24,width*.075);
    ax=mix(ax,center-spread,meet);bx=mix(bx,center+spread,meet);
    // Stay within the visible stage until the actual footer comes into view.
    ay=mix(ay,base,meet);by=base;
    const beat=Math.floor(beatClock/85)%4;
    const action=end||!moving?'idle':(turn>.95&&!finale?'climb':'run');
    person(cast[0],Math.max(20,Math.min(width-20,ax)),ay,end?1:finale?-1:1,action,action==='idle'?0:beat);
    person(cast[1],Math.max(20,Math.min(width-20,bx)),by,end?-1:finale?-1:1,action,action==='idle'?0:beat);
    // A single trailing patrol exits the scene before the two women regroup.
    const px=mix(mix(startPolice,Math.max(startPolice,railIn-20-policeW/2-8),run),railX,turn);
    car(police,mix(px,width+policeW,peel),base-132*turn,90*turn*(1-peel),1,peel<.999&&!finale);
    // Parked vehicles belong to the footer scene, never roam over merchandise.
    car(bike,(bike?.w||66)/2+5,footerTop-3,0,1,finale);
    car(camaro,width-(camaro?.w||88)/2-5,footerTop-3,0,-1,finale);
  }
  function tick(now){
    frame=0;
    if(!enabled||document.hidden)return;
    paint(now);
    // No idle animation loop: settle the pose and stop drawing until scrolling.
    if(intro<1||idleFrames<3)schedule();
  }
  function schedule(){if(enabled&&!document.hidden&&!frame)frame=requestAnimationFrame(tick);}
  function refresh(){measure();if(enabled&&!document.hidden)paint(performance.now());schedule();}
  function motion(on){
    enabled=on;
    document.body.classList.toggle('still',!on);
    button.setAttribute('aria-pressed',String(on));
    if(frame)cancelAnimationFrame(frame);
    frame=0;lastTime=0;
    if(on)refresh();
  }
  function onScroll(){if(enabled&&!document.hidden){paint(performance.now());schedule();}}
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',refresh,{passive:true});
  window.addEventListener('orientationchange',refresh);
  if(window.visualViewport)visualViewport.addEventListener('resize',refresh);
  window.addEventListener('load',refresh);
  if(document.fonts)document.fonts.ready.then(refresh);
  const observer=new ResizeObserver(refresh);
  [hero,$('#shop'),$('#lookbook'),footer].filter(Boolean).forEach(e=>observer.observe(e));
  $('#lookbook-disclosure')?.addEventListener('toggle',refresh);
  document.addEventListener('visibilitychange',()=>{lastTime=0;if(!document.hidden)refresh();});
  reduced.addEventListener('change',schedule);
  measure();motion(true);
  button.addEventListener('click',()=>motion(!enabled));
})();
