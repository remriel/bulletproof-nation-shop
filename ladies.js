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
      const stride=action==='idle'||action==='aim'?2:low?2:air?5:[5,1,-5,-1][beat];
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
      if(action==='aim'){
        box(skin,11,11,7,2);box(ink,16,10,4,2);box(ink,16,12,2,2);
      }
      g.restore();
    }
    return {c,pose};
  });
  const cards=[...document.querySelectorAll('.design-card')];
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
  const [bike,car,police,block]=window.bpnFleet;
  const seats=[seatArt(bike,0),seatArt(car,1)];
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const footer=$('body > footer');
  const effects=document.createElement('canvas');
  effects.style.cssText='position:absolute;left:0;height:72px;image-rendering:pixelated;pointer-events:none';
  effects.height=72;
  roam.append(effects);
  let width,hero,stops=[],target=0,time=0,frame=0,last=0,enabled=false;
  // Scene time follows Rack rows. Travel continues between row changes.
  let travel=0;
  const top=el=>Math.round(el.getBoundingClientRect().top+scrollY);
  const bottom=el=>Math.round(el.getBoundingClientRect().bottom+scrollY);
  const fleet=[bike,car,police,block];
  // Cache each card's rounded perimeter in document coordinates. The tangent
  // turns through a quarter circle at each corner without changing speed.
  function paneRoute(card,index){
    const rect=card.getBoundingClientRect();
    const radius=36, inset=3;
    const x=rect.left+inset, y=rect.top+scrollY+inset;
    const w=rect.width-2*inset, h=rect.height-2*inset;
    const arc=Math.PI*radius/2;
    const sides=[w,h,w,h].map(size=>size-2*radius);
    const length=2*(w+h-4*radius)+4*arc;
    const starts=[[x+radius,y],[x+w,y+radius],[x+w-radius,y+h],[x,y+h-radius]];
    return {index,length,at(distance){
      let d=distance%length;
      for(let i=0;i<4;i++){
        const [sx,sy]=starts[i], angle=i*Math.PI/2;
        const dx=Math.cos(angle),dy=Math.sin(angle);
        if(d<sides[i])return [sx+dx*d,sy+dy*d,angle];
        d-=sides[i];
        if(d<arc||i===3){
          const turn=angle+d/radius;
          return [sx+dx*sides[i]+radius*(Math.sin(turn)-dy),
                  sy+dy*sides[i]+radius*(dx-Math.cos(turn)),turn];
        }
        d-=arc;
      }
    }};
  }
  function circlePanes(panes){
    fleet.forEach((v,i)=>{
      const column=i%panes.length;
      const route=panes[column];
      const count=Math.ceil((fleet.length-column)/panes.length);
      const phase=Math.floor(i/panes.length)/count+column*.11;
      const [x,y,angle]=route.at(travel*108+phase*route.length);
      v.el.dataset.pane=String(route.index+1);
      v.el.style.transform='translate('+(x-v.w/2)+'px,'+(y-v.h/2)+'px) rotate('+angle+'rad)';
    });
  }
  function measure(){
    width=document.documentElement.clientWidth;
    hero=bottom($('.hero'));
    effects.width=width;
    roam.style.height=Math.ceil(footer.getBoundingClientRect().bottom+scrollY)+'px';
    const rows=new Map();
    cards.forEach((card,i)=>{
      const y=top(card);
      if(!rows.has(y))rows.set(y,[]);
      rows.get(y).push(paneRoute(card,i));
    });
    stops=Array.from(rows,([y,panes],i)=>({y,panes,name:['getaway','roadblock','decoy'][i]||'pursuit'}));
    if(rows.size===2)stops.push({y:Math.max(...cards.map(bottom)),name:'decoy',panes:stops[1].panes});
    const look=$('#lookbook-disclosure[open]');
    if(look){
      for(const y of new Set([...look.querySelectorAll('.look-grid figure')].map(top))){
        if(y>stops.at(-1).y+86&&y<top(footer)-100)stops.push({y,name:'pursuit'});
      }
    }
    stops.push({y:top(footer),name:'showdown'});
    time=Math.min(time,stops.length+1);
    choose();
    if(enabled)paint();
  }
  function choose(){
    // Scroll chooses a scene only. A small buffer prevents trackpad jitter
    // around a row boundary from repeatedly reversing the transition.
    const remaining=bottom(footer)-innerHeight-scrollY;
    const line=scrollY+innerHeight*.75;
    let next=1;
    stops.forEach(({y,name},i)=>{
      const active=target>=i+2;
      if(name==='showdown' ? remaining<=(active?28:3) : y<=line+(active?24:0))next=i+2;
    });
    target=next;
    roam.dataset.cue=target===1?'meet':stops[target-2].name;
    schedule();
  }
  function vehicle(v,x,y,dir=1,vertical=false,tilt=0){
    if(v.el.dataset.pane)delete v.el.dataset.pane;
    const angle=vertical?90*dir:tilt;

    v.el.style.transform='translate('+Math.round(x-v.w/2)+'px,'+
      Math.round(y-(vertical?v.h/2:v.h-3))+'px) rotate('+angle+'deg) scaleX('+(vertical?1:dir)+')';
    v.el.dataset.axis=vertical?'vertical':'horizontal';
  }
  function actor(i,x,y,dir,action){
    const {c,pose}=cast[i];
    c.hidden=false;
    c.style.transformOrigin='center';
    c.dataset.action=action;
    c.style.transform='translate('+Math.round(x-20)+'px,'+Math.round(y-60)+'px) scaleX('+dir+')';
    pose(action,action==='run'?Math.floor(travel*11)%4:0);
  }
  // Reflect at the ends of each rail using elapsed time alone.
  function along(distance,length){
    const leg=Math.floor(distance/length);
    const x=distance-leg*length;
    return leg%2 ? [length-x,-1] : [x,1];
  }
  function paint(){
    const ctx=effects.getContext('2d');
    ctx.clearRect(0,0,width,72);

    const riding=time>1.32&&time<=stops.length+.56;
    cast.forEach((a,i)=>{
      if(a.c.hidden!==riding){
        a.c.hidden=riding;
        seats[i].setAttribute('visibility',riding?'visible':'hidden');
      }
    });
    const mid=width/2;
    // A second cruiser patrols the opposite rail and cuts in for the roadblock.
    const patrol=(v,x,base,phase)=>{
      const [d,dir]=along(travel*83+phase,152);
      vehicle(v,x,base-222+d,dir,true);
    };
    const wave=travel*1.45;
    if(time<=1.32){
      fleet.forEach(v=>v.el.style.opacity="1");
      const p=clamp((time-1)/.32);
      roam.dataset.scene=p?'boarding':'meet';
      vehicle(bike,42,hero);
      vehicle(car,width-46,hero);
      patrol(police,19,hero,0);
      patrol(block,width-19,hero,152);
      cast.forEach((a,i)=>{
        const side=i?1:-1;
        const stride=Math.min(90,width*.15);
        const [distance,facing]=along(travel*55,stride);
        const meet=mid+side*(22+distance*ease((time-.8)/.2));
        const parked=i?width-46:42;
        const approach=ease(time);
        const jump=clamp((p-.65)/.35);
        const x=mix(mix(parked,meet,approach),parked,ease((p-.12)/.85));
        actor(i,x,hero-32*Math.sin(Math.PI*jump),p>.12||time>=1&&facing>0?side:-side,
          jump?'jump':'run');
      });
      return;
    }

    // Each integer time is a settled scene. Vehicles first leave along the
    // previous border, descend the outer rail, then turn onto the new border.
    const n=Math.ceil(time)-2;
    const {y,name}=stops[n];
    const prev=n?stops[n-1].y:hero;
    const dir=n%2?1:-1;
    const X=d=>dir===1?d:width-d;
    const p=n?time-n-1:(time-1.32)/.68;
    const gap=Math.min(110,Math.max(88,(width-132)/2));
    const range=Math.max(0,mid-gap-45);
    const [distance,heading]=along(travel*Math.min(160,range*2),Math.max(1,2*range));
    const drift=distance-range;
    const offset=[gap,0,-gap];
    roam.dataset.scene=name;
    roam.dataset.row=String(n+1);
    // Briefly fade at the handoff between the row stunt and the card laps.
    const nearest=Math.round(time);
    const route=stops[nearest-2];
    const distanceToCue=Math.abs(time-nearest);
    const looping=route?.panes&&distanceToCue<.07;
    const fade=route?.panes ? clamp(Math.abs(distanceToCue-.07)/.055) : 1;
    fleet.forEach(v=>v.el.style.opacity=String(fade));
    if(looping){
      roam.dataset.scene=route.name;
      roam.dataset.row=String(nearest-1);
      circlePanes(route.panes);
      return;
    }
    const finale=name==='showdown';
    const phase=finale?Math.min(1,p/.56):p;
    const lane=t=>ease((t-.46)/.54);
    const barrier=mix(38,mid+gap,.58);
    if(name==='roadblock'&&p<.74){
      vehicle(block,X(mix(barrier,block.w/2,ease((p-.55)/.19))),y,-dir);
    }else{
      patrol(block,X(width-19),mix(prev,y,ease(phase*1.5)),152);
    }
    [bike,car,police].forEach((v,i)=>{
      const t=clamp((phase-i*.13)/.74);
      const start=n?mid-offset[i]-drift:[width-42,46,width-22][i];
      const edge=v.w/2+2;
      // The bike clears the barricade first. The Camaro brakes before it.
      let dest=mid+offset[i]+(finale?0:drift);
      if(name==='roadblock'&&i===1)dest-=Math.min(38,gap*.35)*Math.sin(Math.PI*lane(t));
      if(t<.24){
        if(!n&&i===2)vehicle(v,mix(22,width-edge,ease(t/.24)),hero-52,1);
        else vehicle(v,X(mix(start,edge,ease(t/.24))),prev,-dir);
      }else if(t<.46){
        const rail=v.h/2+(i===0?16:2);
        vehicle(v,X(rail),mix(prev+12,y-30,(t-.24)/.22),1,true);
      }else{
        let q=lane(t),lift=0,tilt=0;
        if((name==='roadblock'||(name==='pursuit'&&n%2===0))&&i===0){
          const jump=clamp((q-.14)/.86);
          lift=64*Math.sin(Math.PI*jump);
          tilt=-dir*22*Math.sin(2*Math.PI*jump);
        }
        if(name==='decoy'||(name==='pursuit'&&n%2)){
          // The Camaro feints down the lane and reverses into formation.
          if(i===1)dest+=gap*.8*Math.sin(Math.PI*q);
          if(i===2)tilt=dir*180*Math.sin(Math.PI*q);
        }
        vehicle(v,X(mix(edge,dest,q)),y-lift,dir*(q===1&&!finale?heading:1),false,tilt);
      }
    });
    if(finale&&p>.56){
      const exit=ease((p-.56)/.15);
      effects.style.top=(y-72)+'px';
      cast.forEach((_,i)=>{
        const pace=12*Math.sin(wave+i)*ease((p-.91)/.09);
        const x=X(mid+offset[i]-exit*22+pace);
        actor(i,x,y-16*Math.sin(Math.PI*exit),-dir,exit<1?'jump':p<.96?'aim':'run');
        cast[i].c.style.transformOrigin='center bottom';
        cast[i].c.style.transform+=' scale(.78)';
      });
      // Two short, silent exchanges at the footer, then pace beside the vehicles.
      if(p>.72&&p<.94){
        const shot=(p-.72)/.11;
        const q=shot%1;
        const x=X(mix(mid-42,mid+offset[2],shot<1?q:1-q));
        ctx.fillStyle='#ffb323';ctx.fillRect(x-8,41,16,3);
        ctx.fillStyle='#fff2b1';ctx.fillRect(x-3,38,6,9);
      }
    }
  }
  function tick(now){
    frame=0;
    const seconds=Math.min(.065,(now-(last||now))/1000);
    last=now;
    travel+=seconds;
    // Skip completely offscreen rows on long jumps instead of fast-forwarding.
    if(Math.abs(target-time)>1.5){
      const current=time<=1 ? hero : stops[Math.ceil(time)-2].y;
      if(current<scrollY || current>scrollY+innerHeight){
        time=target-Math.sign(target-time);
      }
    }
    const delta=target-time;
    const step=seconds*.42;
    time+=Math.sign(delta)*Math.min(step,Math.abs(delta));
    paint();
    schedule();
  }
  function schedule(){
    if(enabled&&!document.hidden&&!frame)frame=requestAnimationFrame(tick);
  }
  function motion(on){
    enabled=on;
    document.body.classList.toggle('still',!on);
    button.setAttribute('aria-pressed',String(on));
    if(frame)cancelAnimationFrame(frame);
    frame=last=0;
    if(on){paint();schedule();}
  }
  window.addEventListener('scroll',choose,{passive:true});
  window.addEventListener('resize',measure);
  window.addEventListener('load',measure);
  document.addEventListener('visibilitychange',()=>{last=0;schedule()});
  const observer=new ResizeObserver(measure);
  [document.body,$('.hero'),$('#shop'),$('#lookbook'),footer,...cards].forEach(e=>observer.observe(e));
  button.addEventListener('click',()=>motion(!enabled));
  measure();
  motion(true);
})();
