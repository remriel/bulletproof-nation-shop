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
    return {c,pose,poseKey:'',state:'foot',phase:null,until:0,start:0,policeContacts:new Map()};
  });

  // Document coordinates stay attached during scrolling. Rebuild only on reflow.
  const cards=[...document.querySelectorAll('.design-card')];
  let lanes=[], elapsed=6000, clock=0, last=0, frame=0, measuring=0, motionEnabled=true, routeWidth=0;
  // Each vehicle/character pair has its own continuously generated route.
  const tracks=Array.from({length:5},(_,index)=>({index,path:[],sweep:1,horizontals:0}));
  // Route coordinates represent the actual viewport boundaries (0 and width).
  // Project each sprite's own footprint onto that full span, not a card inset.
  const edgeX=(x,left,right=left)=>left+clamp(x/Math.max(1,routeWidth))*Math.max(0,routeWidth-left-right);
  const random=(min,max)=>min+Math.random()*(max-min);
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=n=>Math.max(0,Math.min(1,n));
  function measure(){
    const oldWidth=routeWidth;
    routeWidth=document.documentElement.clientWidth;
    if(!routeWidth)return;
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
    const nextLanes=lines.sort((a,b)=>a.y-b.y).filter((line,i,all)=>i===0||line.y-all[i-1].y>=36);
    if(nextLanes.length<2)return;
    const changed=oldWidth!==routeWidth||JSON.stringify(lanes)!==JSON.stringify(nextLanes);
    lanes=nextLanes;
    if(changed){
      // Preserve the route's current progress on resize/rotation. Reattach
      // existing nodes to the corresponding measured border at the new size.
      for(const track of tracks){
        if(!track.path.length){
          // Split the opening chase across the top and bottom of the page.
          // Seed only once; reflow must not restart the patrols.
          const bottom=track.index===1||track.index===3;
          const line=bottom?lanes[lanes.length-1]:lanes[track.index===4?1:0];
          const fleet=window.bpnFleet||[];
          const lag=fleet[track.index]?.lag||0;
          const lead=track.index<2?200:0;
          track.sweep=bottom?-1:1;
          track.path.push({x:track.index===4?routeWidth:0,y:line.y,name:line.name,action:'run',time:elapsed+lag-lead});
        }else{
          for(const p of track.path){
            const line=lanes.find(l=>l.name===p.name)||lanes.reduce((best,l)=>Math.abs(l.y-p.y)<Math.abs(best.y-p.y)?l:best);
            p.x=p.x===0?0:routeWidth;p.y=line.y;p.name=line.name;
          }
        }
      }
    }
    // The layer contributes to scrollHeight, so using scrollHeight here feeds
    // its old height back into itself after content collapses. Use the actual
    // in-flow footer instead, including fractional layout coordinates.
    const footer=$('body > footer');
    if(roam&&footer){
      const height=Math.max(0,Math.ceil(footer.getBoundingClientRect().bottom+scrollY));
      const value=height+'px';
      if(roam.style.height!==value)roam.style.height=value;
    }
    paint();
  }
  // A ladder graph: rungs are actual content borders; rails are viewport
  // edges. Decisions are made at nodes only. No fixed snake or diagonal turn.
  function extend(track,until){
    const path=track.path;
    while(path[path.length-1].time<until){
      const a=path[path.length-1], prev=path[path.length-2];
      const i=lanes.findIndex(l=>l.name===a.name);
      const arrivedHorizontal=prev&&a.x!==prev.x;
      let cross=!prev;
      if(prev){
        // A small chance of doubling back across a border. On a rail, mostly
        // cross the next rung, but sometimes continue past it or change level.
        cross=arrivedHorizontal
          ?track.horizontals<2&&Math.random()<.17
          :Math.random()<.72;
      }
      // Police prefer the recent trail of one of the women, with independent
      // decisions at real junctions. The third patrol alternates its target.
      if(prev&&track.index>=2&&Math.random()<.78){
        const k=track.index===4?Math.floor(a.time/18000)%2:track.index-2;
        const target=cast[k],fleet=window.bpnFleet||[];
        const phase=target.state==='ride'?fleet[k]?.lag:target.phase;
        const delay=[1800,2400,3700][track.index-2];
        const when=a.time-(fleet[track.index]?.lag||0)+(phase??fleet[k]?.lag??0)-delay;
        const trail=sample(tracks[k],Math.max(0,when));
        const goal=trail.b;
        const options=[{cross:true,x:a.x===0?routeWidth:0,y:a.y}];
        if(i>0)options.push({cross:false,sweep:-1,x:a.x,y:lanes[i-1].y});
        if(i<lanes.length-1)options.push({cross:false,sweep:1,x:a.x,y:lanes[i+1].y});
        const score=o=>Math.abs(o.x-goal.x)+Math.abs(o.y-goal.y)+
          (prev&&o.x===prev.x&&o.y===prev.y?36:0)+random(0,24);
        const best=options.map(o=>({...o,cost:score(o)})).sort((u,v)=>u.cost-v.cost)[0];
        cross=best.cross;
        if(!cross)track.sweep=best.sweep;
      }
      if(cross){
        track.horizontals++;
        const x=a.x===0?routeWidth:0;
        path.push({x,y:a.y,name:a.name,action:'run',time:a.time+Math.max(200,Math.abs(x-a.x)/.34)});
      }else{
        track.horizontals=0;
        if(i<=0)track.sweep=1;
        else if(i>=lanes.length-1)track.sweep=-1;
        else if(arrivedHorizontal&&track.index<2&&Math.random()<.19)track.sweep*=-1;
        else if(arrivedHorizontal&&track.index>=2&&Math.random()<.08)track.sweep*=-1;
        const next=lanes[i+track.sweep];
        path.push({x:a.x,y:next.y,name:next.name,action:'climb',time:a.time+Math.max(200,Math.abs(next.y-a.y)/.26)});
      }
    }
    // Keep enough history for vehicle delays and dismount offsets.
    while(path.length>3&&path[1].time<elapsed-30000)path.shift();
  }
  function sample(track,cycle){
    extend(track,cycle+1200);
    const path=track.path;
    const t=Math.max(path[0].time,cycle);
    const j=path.findIndex((p,k)=>k>0&&p.time>=t);
    const a=path[Math.max(0,j-1)],b=path[j<1?path.length-1:j];
    const f=b.time>a.time?clamp((t-a.time)/(b.time-a.time)):0;
    const dx=b.x-a.x,dy=b.y-a.y;
    const action=dy!==0?'climb':'run';
    const smooth=action==='climb'?f*f*(3-2*f):f;
    return {a,b:{...b,action},f,t,back:false,dx,dy,x:mix(a.x,b.x,smooth),y:mix(a.y,b.y,smooth),dir:dx<0?-1:1,lift:0};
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
  // Obstacle clearance is measured against the police sprite's real footprint.
  // Horizontal passes jump upward; on a vertical rail the runner vaults inward
  // around the car and lands back on that same rail. Never affect a seated rider.
  function policeVault(person,foot,footX,police){
    if(person.state!=='foot'||!police||!Number.isFinite(police._px))return null;
    let contact=person.policeContacts.get(police);
    if(!contact){contact={hop:null,gap:null};person.policeContacts.set(police,contact);}
    const vertical=Math.abs(foot.dy)>0;
    const policeVertical=police._rot!==0;
    const axis=vertical?'vertical':'horizontal';
    const gap=vertical?foot.y-police._py:footX-police._px;
    const crossGap=vertical?Math.abs(footX-police._px):Math.abs(foot.y-police._py);
    const core=vertical?(policeVertical?police.w:police.h)/2+30:
      (policeVertical?police.h:police.w)/2+20;
    const radius=core+42;
    const sameLane=crossGap<(vertical?35:28);
    const prior=contact.gap;
    const approaching=prior&&prior.axis===axis&&clock>prior.clock&&
      (Math.abs(prior.gap)-Math.abs(gap))/(clock-prior.clock)>.055;
    contact.gap={axis,gap,clock};
    if(contact.hop&&(contact.hop.axis!==axis||!sameLane||Math.abs(gap)>=radius)){
      contact.hop=null;
    }
    if(!contact.hop&&sameLane&&Math.abs(gap)<radius&&approaching){
      contact.hop={axis};
    }
    if(!contact.hop)return null;
    // Smooth rise before the overlap, full clearance until the far bumper
    // passes, and smooth descent. Distance, rather than a timer, sets the arc.
    const f=clamp((radius-Math.abs(gap))/(radius-core));
    const lift=f*f*(3-2*f);
    if(vertical)return {dx:(footX<routeWidth/2?1:-1)*58*lift,dy:0};
    return {dx:0,dy:-58*lift};
  }
  function paint(){
    if(lanes.length<2||!routeWidth)return;
    const fleet=window.bpnFleet||[];
    fleet.forEach((veh,i)=>{
      const track=tracks[i];
      if(!track)return;
      const cycle=elapsed+veh.lag;
      const {a,b,f,back,dx:dxs,dy:dys}=sample(track,cycle);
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
      // Only the first two fleet entries are boarding targets.
      const veh=fleet[i];
      const hasVehicle=veh&&Number.isFinite(veh._px)&&veh.el.querySelector('svg');
      if(person.phase===null){
        person.phase=hasVehicle?veh.lag+(i===0?220:420):i*1150;
        person.until=clock+random(3000,7000);
      }
      const track=tracks[i];
      const foot=sample(track,elapsed+person.phase);
      const footX=edgeX(foot.x,20);
      let x=footX,y=foot.y-foot.lift,dir=foot.dir,act=foot.b.action,clip=0;
      const seat=hasVehicle?seatArt(veh,i):null;
      // Check every identical police car separately. If two overlap, use the
      // strongest clearance rather than adding jumps into an oversized leap.
      if(person.state!=='foot')person.policeContacts.clear();
      let vault=null;
      for(const police of fleet.slice(2)){
        const v=policeVault(person,foot,footX,police);
        if(v&&(!vault||Math.hypot(v.dx,v.dy)>Math.hypot(vault.dx,vault.dy)))vault=v;
      }
      if(hasVehicle){
        const seatX=veh._px+veh._flip*(i===0?-2:7);
        const seatY=veh._py+(i===0?6:34);
        const roofY=veh._py-22;
        const horizontal=veh._rot===0&&Math.abs(foot.dy)<2&&Math.abs(foot.dx)>2;
        const near=Math.abs(footX-veh._px)<112&&Math.abs(foot.y-veh._py)<18;
        if(person.state==='foot'&&!vault&&clock>=person.until&&horizontal&&near){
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
          if(clock>=person.until&&veh._rot===0&&Math.abs(sample(track,veh._cycle).dy)<2){
            // Rejoin the same route at the vehicle's present position, not the
            // abandoned pre-ride location. Exit slightly ahead or behind.
            person.phase=veh._cycle-elapsed+(Math.random()<.5?-180:220);
            person.state='exit';person.start=clock;
          }
        }
        if(person.state==='exit'){
          const f=clamp((clock-person.start)/650);
          const target=sample(track,elapsed+person.phase);
          x=mix(seatX,edgeX(target.x,20),f);y=mix(seatY,target.y-target.lift,f)-176*f*(1-f);
          dir=target.dir;act=f>.86?'land':'jump';
          if(i===1&&f<.5)clip=Math.max(0,Math.min(60,y-roofY));
          if(f===1){person.state='foot';person.until=clock+random(3500,9000);}
        }
        seat.setAttribute('visibility',person.state==='ride'?'visible':'hidden');
      }else if(person.state!=='foot'){
        person.state='foot';person.until=clock+random(3000,7000);
      }
      const vaulting=person.state==='foot'&&vault;
      if(vaulting){x+=vault.dx;y+=vault.dy;act='jump';}
      c.style.visibility=person.state==='ride'?'hidden':'visible';
      c.style.opacity='1';
      c.style.clipPath=clip?'inset(0 0 '+Math.round(clip)+'px 0)':'none';
      c.style.zIndex=vaulting||person.state==='enter'||person.state==='exit'?'9991':'10';
      c.dataset.obstacle=vaulting?'police':'none';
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
    if(now-last>=30&&lanes.length>1){
      // One shared simulation clock keeps runners, vehicles, pursuit and hops synchronized.
      const dt=Math.min(80,now-last)*0.70;
      clock+=dt;
      elapsed+=dt;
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
