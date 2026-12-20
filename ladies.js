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
    return {c,pose,poseKey:''};
  });

  // Document coordinates stay attached during scrolling. Rebuild only on reflow.
  const cards=[...document.querySelectorAll('.design-card')];
  let path=[], duration=0, elapsed=0, last=0, frame=0, measuring=0, motionEnabled=true;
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
    const rect=e=>e.getBoundingClientRect();
    const hero=rect($('.hero')).bottom+scrollY-3;
    const head=rect($('.shop-head'));
    const gridEl=$('#original-designs');
    const right=(gridEl?Math.max(head.right,rect(gridEl).right):head.right)-20;
    to(28,hero,'hero');
    to(Math.min(right,rect($('#campaign-toggle')).left-32),hero,'hero');
    to(Math.min(right-90,rect($('#campaign-toggle')).left-42),head.top+scrollY,'rack','jump');
    to(right,head.top+scrollY,'rack');
    to(right,head.bottom+scrollY,'rack','climb');
    let reverse=true;
    cards.forEach((card,i)=>{
      const r=rect(card);
      if(i && Math.abs(r.top-rect(cards[i-1]).top)<4) return;
      const row=cards.filter(e=>Math.abs(rect(e).top-r.top)<4);
      if(reverse) row.reverse();
      for(const item of row){
        const b=rect(item), name='card-'+(cards.indexOf(item)+1);
        to(reverse?b.right-20:b.left+20,b.top+scrollY,name,'jump');
        to(reverse?b.left+20:b.right-20,b.top+scrollY,name);
      }
      const edge=reverse?head.left:head.right;
      if(i+row.length<cards.length) to(edge,r.bottom+scrollY,'seam','climb');
      reverse=!reverse;
    });
    const roam=document.getElementById('bpn-roam');
    if(roam)roam.style.height=document.documentElement.scrollHeight+'px';
    elapsed=fraction*duration*2;
    paint();
  }
  function paint(){
    if(!duration||path.length<2)return;
    const fleet=window.bpnFleet||[];
    fleet.forEach(veh=>{
      const cycle=((elapsed*veh.factor+veh.lag)%(duration*2)+duration*2)%(duration*2);
      const back=cycle>duration;
      const t=back?duration*2-cycle:cycle;
      const j=path.findIndex((p,k)=>k && p.time>=t);
      if(j<1)return;
      const a=path[j-1], b=path[j];
      const span=b.time-a.time, f=span>0?(t-a.time)/span:0;
      const dxs=b.x-a.x, dys=b.y-a.y;
      const adx=Math.abs(dxs), ady=Math.abs(dys), tot=adx+ady;
      const hShare=tot>0?adx/tot:1;
      const dirx=dxs*(back?-1:1), diry=dys*(back?-1:1);
      let x=a.x, y=a.y, rot=0, flip=1;
      if(tot>0 && f>=hShare){
        const lf=hShare<1?(f-hShare)/(1-hShare):1;
        x=b.x; y=a.y+dys*lf;
        rot=diry>0?90:270;
      } else if(tot>0){
        const lf=hShare>0?f/hShare:1;
        x=a.x+dxs*lf; y=a.y;
        if(dirx<0)flip=-1;
      }
      veh._px=x; veh._py=y;
      const ty=rot===0?y-veh.h+3:y-veh.h/2;
      veh.el.style.opacity='1';
      veh.el.style.transform='translate('+Math.round(x-veh.w/2)+'px,'+Math.round(ty)+'px) rotate('+rot+'deg) scaleX('+flip+')';
    });
    cast.forEach((person,i)=>{
      const {c,pose}=person;
      const cycle=(elapsed+i*1150)%(duration*2);
      const back=cycle>duration;
      const t=back?duration*2-cycle:cycle;
      const j=path.findIndex((p,k)=>k && p.time>=t);
      const a=path[j-1], b=path[j], f=(t-a.time)/(b.time-a.time);
      const s=b.action==='climb'?f*f*(3-2*f):f;
      const x=a.x+(b.x-a.x)*s;
      let lift=b.action==='jump'?104*f*(1-f):0;
      let hopping=false;
      if(b.action==='walk'){
        fleet.forEach(veh=>{
          if(veh._px===undefined)return;
          const dx=Math.abs(x-veh._px), dy=Math.abs((a.y+(b.y-a.y)*s)-veh._py);
          if(dx<52 && dy<34){
            const l=58*Math.cos((dx/52)*(Math.PI/2));
            if(l>lift){lift=l;hopping=true;}
          }
        });
      }
      const y=a.y+(b.y-a.y)*s-lift;
      const dir=(b.x<a.x?-1:1)*(back?-1:1);
      c.style.transform='translate('+Math.round(x-20)+'px,'+Math.round(y-60)+'px) scaleX('+dir+')';
      c.dataset.surface=b.name;
      c.dataset.action=b.action;
      const act=hopping?'jump':b.action;
      const beat=Math.floor(t/85)%4,key=act+':'+beat;
      if(person.poseKey!==key){pose(act,beat);person.poseKey=key}
    });
  }
  function tick(now){
    frame=0;
    if(!motionEnabled||document.hidden)return;
    if(!last)last=now;
    if(now-last>=30&&duration){
      elapsed=(elapsed+Math.min(80,now-last))%(2*duration);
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
  [document.body,$('.hero'),$('.shop-head'),...cards].forEach(e=>observer.observe(e));
  document.addEventListener('visibilitychange',syncAnimation);
  measure();
  // Pixel motion is on by default; the nav button can turn it off.
  motion(true);
  button.addEventListener('click',()=>motion(!motionEnabled));
})();
