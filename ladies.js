(() => {
  const $ = s => document.querySelector(s);
  const button = $('#motion');
  const cast = [false,true].map(dark => {
    const c = document.createElement('canvas');
    c.width = 20;
    c.height = 30;
    c.className = 'runner';
    c.setAttribute('aria-hidden','true');
    document.body.append(c);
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
      const low=action==='land', air=action==='jump', climb=action==='climb';
      const stride=low?2:air?5:[5,1,-5,-1][beat];
      const hip=low?20:16;
      for(const side of [-1,1]){
        const dx=side*stride, knee=9+Math.round(dx*.65)+(low?3:0);
        const y=low?23:dx>2?19:22;
        const foot=air?23:climb&&dx>0?22:dx<0?25:28;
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
      limb(skin,14,13,16,climb?3+beat:air?7:10);
      box(shirt,7,10,7,5);box(shirt,8,14,5,3);
      box(dark?'#ee3342':ink,11,12,2,2);
      box(ink,7,16,6,1);box('#f6ba68',11,16,2,1);
      const elbow=5-Math.round(stride*.6);
      limb(skin,7,11,elbow,14);
      limb(skin,elbow,14,elbow+2,climb?6+beat:stride>0?17:10);
      box(shirt,6,10,4,3);
      g.restore();
    }
    return {c,pose,poseKey:'',state:'foot',phase:null,until:0,start:0};
  });

  // Document coordinates stay attached during scrolling. Rebuild only on reflow.
  const cards=[...document.querySelectorAll('.design-card')];
  let path=[], duration=0, elapsed=0, clock=0, last=0, frame=0, measuring=0, motionEnabled=true, routeWidth=0;
  // Route coordinates represent the actual viewport boundaries (0 and width).
  // Project each sprite's own footprint onto that full span, not a card inset.
  const edgeX=(x,left,right=left)=>left+clamp(x/Math.max(1,routeWidth))*Math.max(0,routeWidth-left-right);
  const random=(min,max)=>min+Math.random()*(max-min);
  const mod=(n,m)=>((n%m)+m)%m;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=n=>Math.max(0,Math.min(1,n));
  function measure(){
    const fraction=duration?(elapsed%(2*duration))/(2*duration):0;
    path=[];
    duration=0;
    function to(x,y,name,action='run'){
      const prev=path[path.length-1];
      if(prev) duration+=action==='jump'?540:action==='land'?130:
        Math.max(200,Math.hypot(x-prev.x,y-prev.y)/(action==='climb'?.26:.34));
      path.push({x,y,name,action,time:duration});
      if(action==='jump') to(x,y,name,'land');
    }
    routeWidth=document.documentElement.clientWidth;
    const lines=[];
    const boundary=(el,edge,name)=>{
      if(!el||!el.getClientRects().length)return;
      const r=el.getBoundingClientRect();
      if(r.width<=0||r.height<=0)return;
      lines.push({y:Math.round(r[edge]+scrollY),name});
    };
    // The path follows only horizontal boundaries of real content. Card rows
    // contribute their top/bottom borders, never an arbitrary internal point.
    boundary($('.hero'),'bottom','hero');
    boundary($('.marquee'),'bottom','marquee');
    boundary($('.shop-head'),'top','rack');
    cards.forEach((card,i)=>{
      boundary(card,'top','card-'+(i+1)+'-top');
      boundary(card,'bottom','card-'+(i+1)+'-bottom');
    });
    boundary($('#shop'),'bottom','rack-end');
    boundary($('#lookbook'),'top','lookbook');
    document.querySelectorAll('#lookbook-disclosure[open] .look-grid figure').forEach((figure,i)=>{
      boundary(figure,'top','lookbook-'+(i+1)+'-top');
      boundary(figure,'bottom','lookbook-'+(i+1)+'-bottom');
    });
    boundary($('body > footer'),'top','footer');
    boundary($('body > footer'),'bottom','page-end');
    // Multiple cards in a row share one lane; skip nearly coincident lines.
    // Every horizontal leg spans the entire screen, every vertical leg is
    // exactly on a screen edge. No diagonal or interior vertical shortcuts.
    const lanes=lines.sort((a,b)=>a.y-b.y).filter((line,i,all)=>i===0||line.y-all[i-1].y>=36);
    let edge=0;
    lanes.forEach((line,i)=>{
      if(i===0)to(edge,line.y,line.name);
      else to(edge,line.y,line.name,'climb');
      edge=edge===0?routeWidth:0;
      to(edge,line.y,line.name);
    });
    const roam=document.getElementById('bpn-roam');
    if(roam)roam.style.height=document.documentElement.scrollHeight+'px';
    elapsed=fraction*duration*2;
    paint();
  }
  // Both actors and vehicles use the same measured, responsive page route.
  function sample(cycle){
    cycle=mod(cycle,duration*2);
    const back=cycle>duration, t=back?duration*2-cycle:cycle;
    const j=path.findIndex((p,k)=>k>0&&p.time>=t);
    const a=path[Math.max(0,j-1)], b=path[j<1?path.length-1:j];
    const f=b.time>a.time?clamp((t-a.time)/(b.time-a.time)):0;
    const smooth=b.action==='climb'?f*f*(3-2*f):f;
    const dx=b.x-a.x, dy=b.y-a.y;
    return {a,b,f,t,back,dx,dy,x:mix(a.x,b.x,smooth),y:mix(a.y,b.y,smooth),dir:(dx<0?-1:1)*(back?-1:1),lift:b.action==='jump'?104*f*(1-f):0};
  }
  function seatArt(veh,i){
    if(veh._seat)return veh._seat;
    const svg=veh.el.querySelector('svg');
    const ns='http://www.w3.org/2000/svg';
    const group=document.createElementNS(ns,'g');
    group.setAttribute('visibility','hidden');
    group.setAttribute('shape-rendering','crispEdges');
    const pixel=(color,x,y,w,h)=>{
      const rect=document.createElementNS(ns,'rect');
      Object.entries({fill:color,x,y,width:w,height:h}).forEach(([k,v])=>rect.setAttribute(k,String(v)));
      group.append(rect);
    };
    if(i===0){
      // Remove the original baked-in red rider so the parked bike is visibly empty.
      svg.querySelectorAll('rect').forEach(rect=>{
        const x=Number(rect.getAttribute('x')), y=Number(rect.getAttribute('y'));
        if(x>=14&&x<=20&&y<=5)rect.setAttribute('visibility','hidden');
      });
      svg.style.overflow='visible';
      pixel('#bf722e',15,-7,5,7);pixel('#ffda78',16,-8,5,3);
      pixel('#ffc592',19,-5,4,4);pixel('#180f17',22,-4,1,1);
      pixel('#fff8ed',16,0,6,6);pixel('#ffc592',21,1,4,2);
      pixel('#ffc592',24,2,4,2);pixel('#180f17',27,3,2,2);
      pixel('#bc122c',16,6,8,3);pixel('#bc122c',22,8,3,5);
      pixel('#180f17',21,12,5,2);pixel('#781225',15,7,3,4);
    }else{
      // A tiny brunette profile stays inside the Camaro's front side window.
      pixel('#341821',25,4,3,3);pixel('#743833',25,4,2,1);
      pixel('#ce8059',27,5,2,2);pixel('#211e29',26,7,4,1);
    }
    svg.append(group);veh._seat=group;return group;
  }
  function paint(){
    if(!duration||path.length<2||!routeWidth)return;
    const fleet=window.bpnFleet||[];
    fleet.forEach(veh=>{
      const cycle=mod(elapsed*veh.factor+veh.lag,duration*2);
      const {a,b,f,back,dx:dxs,dy:dys}=sample(cycle);
      const adx=Math.abs(dxs), ady=Math.abs(dys), tot=adx+ady;
      const hShare=tot>0?adx/tot:1;
      const dirx=dxs*(back?-1:1), diry=dys*(back?-1:1);
      let x=a.x, y=a.y, rot=0, flip=1;
      if(ady>0 && f>=hShare){
        const lf=hShare<1?(f-hShare)/(1-hShare):1;
        x=b.x; y=a.y+dys*lf;
        rot=diry>0?90:270;
      } else if(tot>0){
        const lf=hShare>0?f/hShare:1;
        x=a.x+dxs*lf; y=a.y;
        if(dirx<0)flip=-1;
      }
      // Horizontal sprites meet the edge nose-first; vertical sprites hug
      // that same edge with their rotated footprint. Keep all pixels on-screen.
      const half=rot===0?veh.w/2:veh.h/2;
      const riderExtra=rot!==0&&veh===fleet[0]&&cast[0].state==='ride'?15:0;
      x=edgeX(x,half+(rot===270?riderExtra:0),half+(rot===90?riderExtra:0));
      veh._px=x; veh._py=y; veh._rot=rot; veh._flip=flip; veh._cycle=cycle;
      veh.el.dataset.surface=b.name;
      veh.el.dataset.axis=ady>0?'vertical':'horizontal';
      const ty=rot===0?y-veh.h+3:y-veh.h/2;
      veh.el.style.opacity='1';
      veh.el.style.transform='translate('+Math.round(x-veh.w/2)+'px,'+Math.round(ty)+'px) rotate('+rot+'deg) scaleX('+flip+')';
    });
    cast.forEach((person,i)=>{
      const {c,pose}=person;
      // The first two fleet entries are the motorcycle and Camaro. The police
      // sprite remains independent and is never a boarding target.
      const veh=fleet[i];
      const hasVehicle=veh&&Number.isFinite(veh._px)&&veh.el.querySelector('svg');
      if(person.phase===null){
        person.phase=hasVehicle?veh.lag+(i===0?220:-200):i*1150;
        person.until=clock+random(3000,7000);
      }
      const foot=sample(elapsed+person.phase);
      const footX=edgeX(foot.x,20);
      let x=footX,y=foot.y-foot.lift,dir=foot.dir,act=foot.b.action,clip=0;
      const seat=hasVehicle?seatArt(veh,i):null;
      if(hasVehicle){
        const seatX=veh._px+veh._flip*(i===0?-2:7);
        const seatY=veh._py+(i===0?6:34);
        const roofY=veh._py-22;
        const horizontal=veh._rot===0&&Math.abs(foot.dy)<2&&Math.abs(foot.dx)>2;
        const near=Math.abs(footX-veh._px)<112&&Math.abs(foot.y-veh._py)<18;
        if(person.state==='foot'&&clock>=person.until&&horizontal&&near){
          person.state='enter';person.start=clock;
        }
        if(person.state==='enter'){
          const f=clamp((clock-person.start)/620);
          x=mix(footX,seatX,f);y=mix(foot.y-foot.lift,seatY,f)-176*f*(1-f);
          dir=veh._flip;act=f<.10?'land':'jump';
          if(i===1&&f>.5)clip=Math.max(0,Math.min(60,y-roofY));
          if(f===1){
            person.state='ride';person.until=clock+random(2500,6000);
          }
        }else if(person.state==='ride'){
          if(clock>=person.until&&veh._rot===0&&Math.abs(sample(veh._cycle).dy)<2){
            // Rejoin the same route at the vehicle's present position, not the
            // abandoned pre-ride location. Exit slightly ahead or behind.
            person.phase=veh._cycle-elapsed+(Math.random()<.5?-180:220);
            person.state='exit';person.start=clock;
          }
        }
        if(person.state==='exit'){
          const f=clamp((clock-person.start)/650);
          const target=sample(elapsed+person.phase);
          x=mix(seatX,edgeX(target.x,20),f);y=mix(seatY,target.y-target.lift,f)-176*f*(1-f);
          dir=target.dir;act=f>.86?'land':'jump';
          if(i===1&&f<.5)clip=Math.max(0,Math.min(60,y-roofY));
          if(f===1){person.state='foot';person.until=clock+random(3500,9000);}
        }
        seat.setAttribute('visibility',person.state==='ride'?'visible':'hidden');
      }else if(person.state!=='foot'){
        person.state='foot';person.until=clock+random(3000,7000);
      }
      c.style.visibility=person.state==='ride'?'hidden':'visible';
      c.style.opacity='1';
      c.style.clipPath=clip?'inset(0 0 '+Math.round(clip)+'px 0)':'none';
      c.style.zIndex=person.state==='enter'||person.state==='exit'?'9991':'10';
      x=Math.max(20,Math.min(routeWidth-20,x));
      c.style.transform='translate('+Math.round(x-20)+'px,'+Math.round(y-60)+'px) scaleX('+dir+')';
      c.dataset.surface=foot.b.name;
      c.dataset.axis=Math.abs(foot.dy)>0?'vertical':'horizontal';
      c.dataset.action=person.state==='foot'?act:person.state;
      const beat=Math.floor(clock/85)%4,key=act+':'+beat;
      if(person.poseKey!==key){pose(act,beat);person.poseKey=key;}
    });
  }
  function tick(now){
    frame=0;
    if(!motionEnabled||document.hidden)return;
    if(!last)last=now;
    if(now-last>=30&&duration){
      const dt=Math.min(80,now-last);
      clock+=dt;
      elapsed=(elapsed+dt)%(2*duration);
      last=now;
      paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function syncAnimation(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    last=0;
    if(motionEnabled&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function motion(on){
    const wasOn=motionEnabled;
    motionEnabled=on;
    document.body.classList.toggle('still',!on);
    button.setAttribute('aria-pressed',String(on));
    if(on&&!wasOn)document.dispatchEvent(new Event('restartFleet'));
    syncAnimation();
  }
  const remeasure=()=>{ if(!measuring) measuring=requestAnimationFrame(()=>{measuring=0;measure()}); };
  window.addEventListener('resize',remeasure);
  window.addEventListener('orientationchange',()=>setTimeout(remeasure,60));
  if(window.visualViewport) visualViewport.addEventListener('resize',remeasure);
  window.addEventListener('load',()=>{ remeasure(); setTimeout(remeasure,1000); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>remeasure());
  const observer=new ResizeObserver(()=>{
    if(!measuring)measuring=requestAnimationFrame(()=>{measuring=0;measure()});
  });
  [document.body,$('.hero'),$('.marquee'),$('.shop-head'),$('#shop'),$('#lookbook'),$('body > footer'),...cards].filter(Boolean).forEach(e=>observer.observe(e));
  const lookbook=$('#lookbook-disclosure');
  if(lookbook)lookbook.addEventListener('toggle',remeasure);
  document.addEventListener('visibilitychange',syncAnimation);
  measure();
  // Pixel motion is on by default; the nav button can turn it off.
  motion(true);
  button.addEventListener('click',()=>motion(!motionEnabled));
})();
