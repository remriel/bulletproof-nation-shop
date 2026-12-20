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
  let width,hero,stops=[],target=0,intro=0,ending=0,frame=0,last=0,enabled=false;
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
    // At these four gates the vehicle is tangent to the vertical border.
    return {index,length,x,w,straight:sides[0],downIn:sides[0]+arc,downOut:length/2-arc,
      upIn:length/2+sides[0]+arc,upOut:length-arc,at(distance){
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
  // One persistent cursor per sprite. Only elapsed time moves it. The
  // selected row determines whether to take the next exit or keep lapping.
  const drivers=fleet.map((v,i)=>({v,i,row:0,d:0,x:0,y:0,angle:0,link:null,
    speed:[112,108,104,100][i]*1.4,up:1}));
  const routeFor=(row,i)=> {
    const panes=stops[row].panes;
    // The Camaro alternates between the right and middle panes on wide rows.
    return panes[i%2===0?0:panes.length-1-(panes.length===3&&drivers[i].middle?1:0)];
  };
  function onPane(a,r,d){
    let [x,y,angle]=r.at(d);
    // Choreograph the jump and decoy on the straightaways themselves.
    const u=d/r.straight;
    if(u<1 && a.row===2 && a.i===0){
      y-=16*Math.sin(Math.PI*u)**2;
      angle-=.28*Math.sin(2*Math.PI*u);
    }
    if(u<1 && a.row===Math.min(3,lastRow()-1) && a.i===1){
      angle+=.32*Math.sin(2*Math.PI*u);
    }
    if(a.i===0||a.i===2){
      x=2*r.x+r.w-x;
      angle=Math.PI-angle;
    }
    return [x,y,angle];
  }
  const lastRow=()=>stops.length-1;
  function dock(i,row){
    if(row===0){
      const x=[Math.max(25,Math.min(42,width-293)),width-43,Math.min(152,width/2-52),Math.max(width-164,width/2+38)][i];
      return [x,hero-fleet[i].h/2];
    }
    const gap=Math.min(108,(width-88)/3);
    return [width/2+[1.5,.5,-.5,-1.5][i]*gap,stops[row].y-fleet[i].h/2+2];
  }
  function measure(){
    width=document.documentElement.clientWidth;
    hero=top($('.identity-pixel-ticker'));
    effects.width=width;
    roam.style.height=Math.ceil(footer.getBoundingClientRect().bottom+scrollY)+'px';
    const rows=new Map();
    const figures=document.querySelectorAll('#lookbook-disclosure[open] .look-grid figure');
    [...cards,...figures].forEach((card,i)=>{
      const y=top(card);
      if(!rows.has(y))rows.set(y,[]);
      rows.get(y).push(paneRoute(card,i));
    });
    const next=[{y:hero},...Array.from(rows,([y,panes])=>({y,panes})),{y:top(footer)}];
    const signature=JSON.stringify(next);
    if(signature===measure.signature){choose();return;}
    measure.signature=signature;
    if(catchUp)catchUp={row:target,elapsed:0,plans:null};
    const oldEnd=lastRow();
    const previous=drivers.slice(0,2).map(a=>stops[a.row]?.panes&&routeFor(a.row,a.i));
    stops=next;
    drivers.slice(0,2).forEach((a,i)=>{
      if(oldEnd<0){[a.x,a.y]=dock(i,0);a.angle=i===0?Math.PI:0;return;}
      if(a.row===oldEnd||a.row>=lastRow())a.row=lastRow();
      if(a.link){
        const dest=a.link.dest===oldEnd?lastRow():Math.min(lastRow(),a.link.dest);
        connect(a,dest,a.link.down);
      }else if(previous[i]&&stops[a.row].panes){
        a.d*=routeFor(a.row,i).length/previous[i].length;
      }
    });
    choose();
  }
  let catchUp=null;
  let anchorY=scrollY,anchorTime=performance.now(),fastUntil=0;
  function choose(event){
    const line=scrollY+innerHeight*.75;
    // Leave the banner while it is still visible. Return only near the top.
    let next=scrollY>(target===0?28:6)?1:0;
    for(let i=1;i<lastRow();i++){
      if(stops[i].y<=line+(target>=i?24:0))next=i;
    }
    target=bottom(footer)-innerHeight-scrollY<=(target===lastRow()?28:3)?lastRow():next;
    if(catchUp && catchUp.row!==target)catchUp={row:target,elapsed:0,plans:null};
    if(event?.type==='scroll'){
      const now=performance.now();
      // Net displacement filters out small wheel ticks and trackpad jitter.
      if(Math.abs(scrollY-anchorY)>Math.max(180,innerHeight*.28)){
        if(now-anchorTime<180||Math.abs(scrollY-anchorY)>innerHeight*.65)fastUntil=now+180;
        anchorY=scrollY;anchorTime=now;
      }else if(now-anchorTime>160){
        anchorY=scrollY;anchorTime=now;
      }
      const lagging=drivers.slice(0,2).some(a=>a.row!==target||(a.link&&a.link.dest!==target));
      if(now<fastUntil&&!catchUp&&lagging){
        catchUp={row:target,elapsed:0,plans:null};
      }
    }
    roam.dataset.cue=target===0?'meet':target===lastRow()?'showdown':'row-'+target;
    schedule();
  }
  function connect(a,dest,down){
    const route=stops[dest].panes&&routeFor(dest,a.i);
    const d=route?(down?route.downIn:route.upIn):0;
    const [x,y]=route?onPane(a,route,d):dock(a.i,dest);
    // Cross a gutter only between panels. All long vertical legs hug a rail.
    const gap=down?stops[dest].y-38:stops[a.row].y-38;
    const points=[];
    if(a.row===0&&down){
      const rail=a.x<width/2?19:width-19;
      points.push([rail,a.y],[rail,gap]);
    }else if(dest===0){
      const rail=x<width/2?19:width-19;
      points.push([a.x,gap],[rail,gap],[rail,y]);
    }else if(Math.abs(x-a.x)>1){
      points.push([a.x,gap]);
    }
    if(Math.abs(x-a.x)>1&&dest!==0)points.push([x,gap]);
    points.push([x,y]);
    a.link={dest,d,down,points};
  }
  function advance(a,dt,preview=false){
    let budget=a.speed*dt;
    const turn=(angle)=>{
      const diff=Math.atan2(Math.sin(angle-a.angle),Math.cos(angle-a.angle));
      a.angle+=Math.max(-dt*8.4,Math.min(dt*8.4,diff));
    };
    if(!a.link&&!stops[a.row].panes){
      [a.x,a.y]=dock(a.i,a.row);
      if(a.row===target||(!preview&&(intro<1.32||ending>0))){
        turn(a.row===0?(a.i===0?Math.PI:0):a.i<2?Math.PI:0);
        return;
      }
      const down=a.row===0;
      connect(a,a.row+(down?1:-1),down);
    }
    if(!a.link){
      const r=routeFor(a.row,a.i);
      const down=target>a.row;
      const gate=down?r.downOut:r.upOut;
      const remaining=(gate-a.d+r.length)%r.length;
      // Cross the shared horizontal gutter at a tangent, preserving the chase.
      if(a.i===1&&target===a.row&&stops[a.row].panes.length===3){
        const gate=a.middle?r.straight:r.length/2+r.straight;
        const atCrossing=(gate-a.d+r.length)%r.length<=budget;
        // Complete a lap before switching columns.
        if(atCrossing)a.lapped=!a.lapped;
        if(atCrossing&&!a.lapped){
          [a.x,a.y]=r.at(gate);
          a.middle=!a.middle;
          const next=routeFor(a.row,a.i);
          const d=a.middle?next.length/2:0;
          a.link={dest:a.row,d,down:false,points:[next.at(d)]};
          return;
        }
      }
      const exit=target!==a.row&&remaining<=budget;
      a.d=exit?gate:(a.d+budget)%r.length;
      const [x,y,angle]=onPane(a,r,a.d);
      a.x=x;a.y=y;turn(angle);
      if(exit)connect(a,a.row+(down?1:-1),down);
      return;
    }
    const link=a.link;
    while(link.points.length){
      const [x,y]=link.points[0];
      const dx=x-a.x,dy=y-a.y,len=Math.hypot(dx,dy);
      if(len>budget){
        turn(Math.atan2(dy,dx));
        a.x+=budget*dx/len;a.y+=budget*dy/len;
        return;
      }
      budget-=len;a.x=x;a.y=y;link.points.shift();
    }
    a.row=link.dest;a.d=link.d;a.link=null;
  }
  // Sample the actual driven path by distance. A cruiser takes every turn its
  // leader took, even if the reader has already reversed the scroll direction.
  function follow(leader,cop,dt){
    const sample={x:leader.x,y:leader.y,angle:leader.angle,
      pane:paneNumber(leader)};
    const gap=leader.i===0?118:136;
    const trail=cop.trail??=[];
    if(!trail.length){
      const [x,y]=dock(cop.i,0);
      cop.x=x;cop.y=y;
      trail.length=0;
      trail.push({x,y,angle:leader.i===0?Math.PI:0,pane:'0',s:0},
                 {...sample,s:gap});
    }
    if(!leader.link&&leader.row===0&&intro<1.32){
      const [x,y]=dock(cop.i,0);
      const dx=x-cop.x,dy=y-cop.y;
      const fraction=Math.min(1,leader.speed*dt*(catchUp ? 12 : 1)/Math.max(.001,Math.hypot(dx,dy)));
      cop.x+=dx*fraction;cop.y+=dy*fraction;
      cop.angle=leader.i===0?Math.PI:0;
      cop.v.el.dataset.pane='0';
      trail[0]={x:cop.x,y:cop.y,angle:cop.angle,s:0,pane:'0'};
      trail[1]={...sample,s:gap};
      trail.length=2;
      return;
    }
    const last=trail.at(-1);
    const distance=Math.hypot(sample.x-last.x,sample.y-last.y);
    if(distance>.001)trail.push({...sample,s:last.s+distance});
    const behind=trail.at(-1).s-gap;
    while(trail.length>2&&trail[1].s<=behind)trail.shift();
    const [a,b]=trail;
    const t=clamp((behind-a.s)/(b.s-a.s));
    cop.x=mix(a.x,b.x,t);
    cop.y=mix(a.y,b.y,t);
    const delta=b.angle-a.angle;
    cop.angle=a.angle+t*Math.atan2(Math.sin(delta),Math.cos(delta));
    cop.v.el.dataset.pane=a.pane;
  }
  function drawDriver(a){
    const {v,x,y,angle}=a;
    // Keep the nose aligned with travel and the wheels below the roof.
    // Hold the previous orientation on vertical rails to avoid flicker.
    const horizontal=Math.cos(angle);
    if(Math.abs(horizontal)>1e-6)a.up=Math.sign(horizontal);
    v.el.style.transform='translate('+(x-v.w/2)+'px,'+(y-v.h/2)+'px) rotate('+(angle*180/Math.PI%360)+'deg) scaleY('+a.up+')';
    if(a.i>=2)return;
    v.el.dataset.pane=paneNumber(a);
  }
  function paneNumber(a){
    return String(!a.link&&stops[a.row].panes?routeFor(a.row,a.i).index+1:0);
  }
  // Count small path steps on a private cursor. Both leaders reach the new
  // row together, even when one still has most of a lap before its exit.
  const quantum=.03;
  function plan(a){
    const cursor={...a,link:a.link&&{...a.link,points:a.link.points.slice()}};
    let steps=0;
    while((cursor.row!==target||cursor.link)&&steps<6000){
      advance(cursor,quantum,true);
      steps++;
    }
    // Leave enough trail on the new pane for the entire police car.
    if(steps&&stops[target].panes)steps+=Math.ceil(180/(quantum*a.speed));
    return {steps,done:0};
  }
  function movePair(i,dt){
    const leader=drivers[i],cop=drivers[i+2];
    const path=catchUp?.plans?.[i];
    if(path?.steps && path.done<path.steps){
      const progress=clamp(catchUp.elapsed/.72);
      const end=Math.round(path.steps*(1-(1-progress)**2));
      while(path.done<end){
        advance(leader,quantum);
        follow(leader,cop,quantum);
        path.done++;
      }
    }else{
      advance(leader,dt);
      follow(leader,cop,dt);
    }
    drawDriver(leader);
    drawDriver(cop);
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
  function paint(dt=0){
    const home=drivers.slice(0,2).every(a=>a.row===0&&!a.link);
    const arrived=drivers.slice(0,2).every(a=>a.row===lastRow()&&!a.link);
    const mid=width/2;
    const step=dt*(catchUp ? 8 : .42);
    if(home){
      const goal=target===0?1:1.32;
      intro+=Math.sign(goal-intro)*Math.min(step,Math.abs(goal-intro));
    }
    ending=arrived&&target===lastRow()?clamp(ending+dt*.7):clamp(ending-dt*(catchUp?7:.7));
    const riding=intro>=1.32&&ending===0;
    cast.forEach((a,i)=>{
      a.c.hidden=riding;
      seats[i].setAttribute('visibility',riding?'visible':'hidden');
    });
    if(catchUp&&riding){
      catchUp.plans??=drivers.slice(0,2).map(plan);
      catchUp.elapsed+=dt;
    }
    movePair(0,dt);
    movePair(1,dt);
    if(catchUp&&catchUp.elapsed>=.72&&target!==0)catchUp=null;
    if(home&&target===0&&intro===1)catchUp=null;
    const ctx=effects.getContext('2d');
    ctx.clearRect(0,0,width,72);
    if(home&&intro<1.32){
      const p=clamp((intro-1)/.32);
      roam.dataset.scene=p?'boarding':'meet';
      cast.forEach((a,i)=>{
        const side=i?1:-1;
        const [distance,facing]=along(travel*55,Math.min(90,width*.15));
        const meet=mid+side*(22+distance*ease((intro-.8)/.2));
        const parked=drivers[i].x;
        const jump=clamp((p-.65)/.35);
        const x=mix(mix(parked,meet,ease(intro)),parked,ease((p-.12)/.85));
        actor(i,x,hero-32*Math.sin(Math.PI*jump),p>.12||intro>=1&&facing>0?side:-side,jump?'jump':'run');
      });
    }else if(ending>0){
      roam.dataset.scene='showdown';
      const y=stops[lastRow()].y;
      const exit=ease(ending/.35);
      effects.style.top=(y-72)+'px';
      cast.forEach((_,i)=>{
        const pace=12*Math.sin(travel*1.45+i)*ease((ending-.85)/.15);
        actor(i,drivers[i].x-exit*22+pace,y-16*Math.sin(Math.PI*exit),-1,exit<1?'jump':ending<.9?'aim':'run');
        cast[i].c.style.transformOrigin='center bottom';
        cast[i].c.style.transform+=' scale(.78)';
      });
      if(ending>.4&&ending<.84){
        const shot=(ending-.4)/.22,q=shot%1;
        const x=mix(drivers[1].x-38,drivers[2].x,shot<1?q:1-q);
        ctx.fillStyle='#ffb323';ctx.fillRect(x-8,41,16,3);
        ctx.fillStyle='#fff2b1';ctx.fillRect(x-3,38,6,9);
      }
    }else roam.dataset.scene='chase';
  }
  function tick(now){
    frame=0;
    const seconds=Math.min(.065,(now-(last||now))/1000);
    last=now;
    travel+=seconds;
    paint(seconds);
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
  [document.body,$('.identity-marquee'),$('.hero'),$('#shop'),$('#lookbook'),footer,...cards].forEach(e=>observer.observe(e));
  button.addEventListener('click',()=>motion(!enabled));
  measure();
  motion(true);
})();
