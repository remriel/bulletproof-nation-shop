(() => {
  const $ = s => document.querySelector(s);
  const button = $('#motion');
  const roam = $('#bpn-roam');
  const cast = [false,true,false,true].map((dark,index) => {
    const officer=index>=2;
    const c = document.createElement('canvas');
    c.width = 20;
    c.height = 30;
    c.className = 'runner';
    c.setAttribute('aria-hidden','true');
    // Keep runners and vehicles inside the same clipped, non-layout layer.
    (roam || document.body).append(c);
    const g = c.getContext('2d');
    const [hair,shine,skin,shirt,pants] = officer
      ? ['#25313f','#63798e',dark?'#b77c5f':'#e6b28d','#253b55','#192a3e'] : dark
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
        const tone=side===1?pants:officer?'#101f2f':dark?'#302c38':'#781225';
        limb(tone,8,hip,knee,y);
        limb(tone,knee,y,8+dx,foot-2);
        box(ink,8+dx,foot-1,3,3);
        box(ink,8+dx,foot,5,2);
      }
      g.save();
      g.translate(0,hip-16);
      box(hair,6,2,8,officer?5:dark?12:6);
      box(shine,7,1,6,2);
      if(!officer){
        if(dark) limb(hair,6,5,2,10+beat%2);
        else {box(hair,3,1,4,4);box(shine,4,0,3,3);box('#ec2540',6,3,2,2)}
      }
      box(skin,9,4,6,5);box(skin,10,8,3,3);
      box(shine,7,3,5,2);box(ink,13,5,1,2);box('#912737',14,8,1,1);
      limb(skin,11,10,14,13);
      limb(skin,14,13,16,climb?3+beat:air?7:10);
      box(shirt,7,10,7,5);box(shirt,8,14,5,3);
      box(officer?'#152130':dark?'#ee3342':ink,11,12,2,2);
      box(ink,7,16,6,1);box('#f6ba68',11,16,2,1);
      const elbow=5-Math.round(stride*.6);
      limb(skin,7,11,elbow,14);
      limb(skin,elbow,14,elbow+2,climb?6+beat:stride>0?17:10);
      box(shirt,6,10,4,3);
      if(officer){
        // Uniform cap, visor, badge and duty belt in the existing pixel scale.
        box('#253b55',5,0,10,4);box('#63798e',6,0,8,1);
        box('#152130',10,3,7,2);box('#e6c477',11,1,2,2);
        box('#e6c477',11,11,2,2);box('#111b29',7,16,7,2);
      }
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
    }else if(i>=2){
      // Uniformed driver visible through the cruiser's existing side window.
      pixel('#253b55',17,1,4,1);pixel(i===3?'#b77c5f':'#e6b28d',18,2,3,1);
    }else{
      // A tiny brunette profile stays inside the Camaro's front side window.
      pixel('#341821',25,4,3,3);pixel('#743833',25,4,2,1);
      pixel('#ce8059',27,5,2,2);pixel('#211e29',26,7,4,1);
    }
    svg.append(group);veh._seat=group;return group;
  }
  const [bike,car,police,block]=window.bpnFleet;
  const seats=[seatArt(bike,0),seatArt(car,1),seatArt(police,2),seatArt(block,3)];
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
  let travel=0,footClock=0;
  const top=el=>Math.round(el.getBoundingClientRect().top+scrollY);
  const bottom=el=>Math.round(el.getBoundingClientRect().bottom+scrollY);
  const fleet=[bike,car,police,block];
  // Build one continuous serpentine circuit per rendered row. The outward
  // leg alternates top/bottom edges on every pane; the return leg uses the
  // complementary edges. Midpoints on the outside rails are transfer gates.
  function paneRoute(card,index){
    const rect=card.getBoundingClientRect(), inset=3;
    return {index,x:rect.left+inset,y:rect.top+scrollY+inset,
      w:Math.max(1,rect.width-2*inset),h:Math.max(1,rect.height-2*inset)};
  }
  function snakeRoute(panes){
    panes=panes.slice().sort((a,b)=>a.x-b.x);
    const points=[], add=(x,y)=>{
      const previous=points.at(-1);
      // Adjacent panes can have unequal heights. Cross the gutter horizontally,
      // then turn along the next pane's side; never take a diagonal shortcut.
      if(previous&&previous[0]!==x&&previous[1]!==y)points.push([x,previous[1]]);
      points.push([x,y]);
    };
    const edge=(p,low)=>p.y+(low?p.h:0);
    const first=panes[0], last=panes.at(-1);
    add(first.x,first.y+first.h/2);
    panes.forEach((p,i)=>{
      const low=i%2===1;
      add(p.x,edge(p,low));
      add(p.x+p.w,edge(p,low));
      if(i===panes.length-1)add(p.x+p.w,p.y+p.h/2);
      else add(p.x+p.w,edge(p,!low));
    });
    const farIndex=points.length-1;
    for(let i=panes.length-1;i>=0;i--){
      const p=panes[i], low=i%2===0;
      add(p.x+p.w,edge(p,low));
      add(p.x,edge(p,low));
      if(i===0)add(p.x,p.y+p.h/2);
      else add(p.x,edge(p,!low));
    }
    // The borders are right-angle surfaces, not diagonal shortcuts.
    const nodes=points,farNode=farIndex;
    const segments=[];
    let length=0,far=0;
    const gates={};
    const recordGate=(x,y,d)=>{
      if(Math.abs(x-first.x)<.001){
        if(Math.abs(y-first.y)<.001)gates.leftTop=d;
        if(Math.abs(y-first.y-first.h)<.001)gates.leftBottom=d;
      }
      if(Math.abs(x-last.x-last.w)<.001){
        if(Math.abs(y-last.y)<.001)gates.rightTop=d;
        if(Math.abs(y-last.y-last.h)<.001)gates.rightBottom=d;
      }
    };
    for(let i=1;i<nodes.length;i++){
      if(i-1===farNode)far=length;
      const [x,y]=nodes[i-1],dx=nodes[i][0]-x,dy=nodes[i][1]-y;
      recordGate(x,y,length);
      const len=Math.hypot(dx,dy);
      if(len<.001)continue;
      segments.push({x,y,dx,dy,len,start:length});
      length+=len;
    }
    return {length,far,gates,at(distance){
      const d=((distance%length)+length)%length;
      const s=segments.find(s=>d<s.start+s.len)||segments.at(-1);
      const t=(d-s.start)/s.len, x=s.x+s.dx*t,y=s.y+s.dy*t;
      const pane=panes.reduce((best,p)=>{
        const gap=q=>Math.max(q.x-x,0,x-q.x-q.w);
        return gap(p)<gap(best)?p:best;
      },first);
      return [x,y,Math.atan2(s.dy,s.dx),pane.index,t,s.len];
    }};
  }
  const drivers=fleet.map((v,i)=>({v,i,row:0,d:0,x:0,y:0,angle:0,link:null,
    speed:[112,108,104,100][i]*1.4,up:1}));
  const routeFor=(row,i)=>stops[row].routes?.[i%2]||stops[row].route;
  // Both pairs use the same circuit, starting on opposite rails. Alternate
  // rails on successive rows so each pair snakes across every pane.
  function gateFor(row,i,entering){
    const r=routeFor(row,i);
    if(r.divider)return entering?0:r.far;
    const left=(((row+1)%2===1)===(i%2===0));
    // Upper and lower corner gates put every between-row transfer on
    // a horizontal border immediately adjacent to the outside screen rail.
    return r.gates[(entering===left?'left':'right')+(entering?'Top':'Bottom')];
  }
  function onPane(a,r,d){
    // Keep the wheel path on the border throughout the chase.
    const [x,y,angle]=r.at(d);
    return [x,y,angle];
  }
  const lastRow=()=>stops.length-1;
  function dock(i,row){
    if(row===0){
      const x=[Math.max(25,Math.min(42,width-293)),width-43,Math.min(152,width/2-52),Math.max(width-164,width/2+38)][i];
      return [x,hero-17];
    }
    const gap=Math.min(108,(width-88)/3);
    return [width/2+[1.5,.5,-.5,-1.5][i]*gap,stops[row].y-17+2];
  }
  let dividers=[];
  function measure(){
    width=document.documentElement.clientWidth;
    hero=top($('.identity-pixel-ticker'));
    // The top of the ticker and the Rack heading rule are physical roads.
    dividers=[$('.top-pixel-ticker'),$('#shop .shop-head')].map(el=>{
      const r=el.getBoundingClientRect();
      return {left:r.left,right:r.right,y:Math.round(r.top+scrollY)};
    });
    effects.width=width;
    roam.style.height=Math.ceil(footer.getBoundingClientRect().bottom+scrollY)+'px';
    const rows=new Map();
    const figures=document.querySelectorAll('#lookbook-disclosure[open] .look-grid figure');
    [...cards,...figures].forEach((card,i)=>{
      const y=top(card);
      if(!rows.has(y))rows.set(y,[]);
      rows.get(y).push(paneRoute(card,i));
    });
    const next=[{y:hero},{y:dividers[0].y,divider:true,route:dividerRoute(dividers,width,0),routes:[dividerRoute(dividers,width,0),dividerRoute(dividers,width,1)]},...Array.from(rows,([y,panes])=>({y,panes,route:snakeRoute(panes)})),{y:top(footer)}];
    const signature=JSON.stringify([next,dividers]);
    if(signature===measure.signature){choose();return;}
    measure.signature=signature;
    if(catchUp)catchUp={row:target,elapsed:0,plans:null};
    const oldEnd=lastRow();
    const previous=drivers.slice(0,2).map(a=>stops[a.row]?.route&&routeFor(a.row,a.i));
    stops=next;
    if(oldEnd<0){resetOpening();choose();return;}
    drivers.slice(0,2).forEach((a,i)=>{
      if(a.row===oldEnd||a.row>=lastRow())a.row=lastRow();
      if(a.link){
        const dest=a.link.dest===oldEnd?lastRow():Math.min(lastRow(),a.link.dest);
        connect(a,dest,a.link.down);
      }else if(previous[i]&&stops[a.row].route){
        a.d*=routeFor(a.row,i).length/previous[i].length;
      }
    });
    choose();
  }
  let catchUp=null;
  // A scroll-selected stage must catch up even after a small scroll.
  // Only stage changes trigger a bounded transfer; idle laps keep normal speed.
  const syncTime=.9;
  let fastHome=false,fastFooter=false,previousScroll=scrollY,scrollSamples=[];
  const catchDuration=()=>(fastHome||fastFooter)?.32:syncTime;
  // A rapid top return may restart only when the entire previous cast is
  // below the visible area. Never skip a visible character across a gap.
  function resetOpening(){
    intro=0;ending=0;travel=0;footClock=0;catchUp=null;fastHome=fastFooter=false;
    drivers.forEach((a,i)=>{
      [a.x,a.y]=dock(i,0);a.row=0;a.d=0;a.link=null;
      a.angle=a.heading=i%2===0?Math.PI:0;a.up=i%2===0?-1:1;
      delete a.trail;delete a.homeGap;delete a.footerGap;
      delete a.footerParking;delete a.footerParked;
      a.v.el.dataset.pane='0';
    });
    delete roam.dataset.showdown;
  }
  // Mirror the fast top reset at the footer, without skipping visible travel.
  // Set the initial dismount pose immediately and let the full scene play.
  function resetFooter(){
    intro=1.32;ending=Number.EPSILON;footClock=0;catchUp=null;fastHome=fastFooter=false;
    const row=lastRow();
    drivers.forEach((a,i)=>{
      [a.x,a.y]=dock(i,row);a.row=row;a.d=0;a.link=null;
      a.angle=a.heading=i<2?Math.PI:0;a.up=i<2?-1:1;
      delete a.trail;delete a.homeGap;delete a.footerGap;
      delete a.footerParking;delete a.footerParked;
      if(i>=2){a.footerParking=true;a.footerParked=true;a.footerGap=0;}
      a.v.el.dataset.pane='0';
    });
    delete roam.dataset.showdown;
  }
  function choose(event){
    let rapidUp=false,rapidDown=false;
    if(event?.type==='scroll'){
      const now=Number.isFinite(event.timeStamp)?event.timeStamp:performance.now();
      const y=scrollY,delta=y-previousScroll;
      if(delta&&scrollSamples.length&&Math.sign(delta)!==Math.sign(scrollSamples.at(-1).distance))scrollSamples=[];
      scrollSamples=scrollSamples.filter(sample=>now-sample.time<=240);
      if(delta)scrollSamples.push({time:now,distance:delta});
      const distance=scrollSamples.reduce((sum,sample)=>sum+sample.distance,0);
      const threshold=Math.max(120,innerHeight*.45);
      rapidUp=delta<0&&distance<=-threshold;
      rapidDown=delta>0&&distance>=threshold;
      previousScroll=y;
    }
    const line=scrollY+innerHeight*.65;
    const previous=target;
    let next=scrollY>(target===0?28:6)?1:0;
    if(next!==0)for(let i=1;i<lastRow();i++){
      if(stops[i].y<=line+(target>=i?24:0))next=i;
    }
    target=bottom(footer)-innerHeight-scrollY<=(target===lastRow()?28:3)?lastRow():next;
    if(target!==0)fastHome=false;
    else if(rapidUp)fastHome=true;
    if(target!==lastRow())fastFooter=false;
    else if(rapidDown)fastFooter=true;
    const offscreenBelow=drivers.every(a=>a.y-80>scrollY+innerHeight&&a.y>hero+80);
    const offscreenAbove=drivers.every(a=>a.y+80<scrollY&&a.y<stops[lastRow()].y-80);
    if(fastHome&&target===0&&offscreenBelow){
      resetOpening();
      scrollSamples=[];
      if(enabled)paint(0);
    }else if(fastFooter&&target===lastRow()&&offscreenAbove){
      resetFooter();
      scrollSamples=[];
      if(enabled)paint(0);
    }
    const lagging=drivers.slice(0,2).some(a=>a.row!==target||a.link);
    if(lagging&&(target!==previous||(!catchUp&&event?.type==='scroll'))){
      catchUp={row:target,elapsed:0,plans:null};
    }else if(!lagging&&catchUp&&catchUp.row!==target){
      catchUp=null;
    }
    roam.dataset.cue=target===0?'meet':target===lastRow()?'showdown':stops[target].divider?'ticker-rack':'row-'+(target-1);
    schedule();
  }
  // The ticker and Rack heading form one connected serpentine circuit.
  // Both pairs cross the ticker, descend an outside rail, and cross the
  // Rack rule before reaching the exit gate. Each pair starts on its own side.
  const dividerOffset=17;
  // Logical rails are just inside the page; rendering anchors the wheels to
  // the corresponding screen boundary while keeping the whole sprite inside.
  const railInset=19;
  const screenRail=(side,w)=>side?w-railInset:railInset;
  function dividerRoute(roads,pageWidth,side){
    const [ticker,rack]=roads;
    const near=screenRail(side,pageWidth),farX=screenRail(!side,pageWidth);
    const ty=ticker.y-dividerOffset,ry=rack.y-dividerOffset;
    const points=[[near,ty],[farX,ty],[farX,ry],[near,ry],[near,ty]];
    const segments=[];
    let length=0,far=0;
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
      const len=Math.hypot(dx,dy);
      if(len<.001)continue;
      segments.push({x,y,dx,dy,len,start:length});
      length+=len;
      if(i===3)far=length;
    }
    return {divider:true,length,far,at(distance){
      const d=((distance%length)+length)%length;
      const s=segments.find(s=>d<s.start+s.len)||segments.at(-1);
      const t=(d-s.start)/s.len;
      return [s.x+s.dx*t,s.y+s.dy*t,Math.atan2(s.dy,s.dx),-1,t,s.len];
    }};
  }
  // Every transfer between distinct surfaces uses an outside screen rail.
  // Pane gates are on their top/bottom corners, so the approach and departure
  // run horizontally along the continuation of an existing border.
  function surfaceLink(from,to,down,fromStop,toStop,pageWidth){
    const [ax,ay]=from,[x,y]=to;
    const sourceRail=screenRail(ax>=pageWidth/2,pageWidth);
    const destinationRail=screenRail(x>=pageWidth/2,pageWidth);
    // The opening can reach either rail on its banner; the footer can
    // receive either rail on its top border. Keep the same rail between
    // adjacent chase surfaces, including the Rack and first mockup.
    const rail=!fromStop.route?destinationRail:sourceRail;
    return [[rail,ay],[rail,y],[x,y]];
  }
  function connect(a,dest,down){
    const route=stops[dest].route&&routeFor(dest,a.i);
    const d=route?gateFor(dest,a.i,down):0;
    const [x,y]=route?onPane(a,route,d):dock(a.i,dest);
    const points=surfaceLink([a.x,a.y],[x,y],down,stops[a.row],stops[dest],width);
    a.link={dest,d,down,points};
  }
  function advance(a,dt,preview=false){
    let budget=a.speed*dt;
    const turn=(angle)=>{
      a.heading=angle;
      const diff=Math.atan2(Math.sin(angle-a.angle),Math.cos(angle-a.angle));
      a.angle+=Math.max(-dt*8.4,Math.min(dt*8.4,diff));
    };
    if(!a.link&&!stops[a.row].route){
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
      const gate=gateFor(a.row,a.i,!down);
      const reverse=r.divider&&target<a.row;
      const remaining=reverse?(a.d-gate+r.length)%r.length:(gate-a.d+r.length)%r.length;
      // Stop at every corner, even in scroll catch-up. The recorded pursuit
      // trail therefore contains the actual turn instead of cutting across it.
      const epsilon=1e-7;
      const segment=r.at(a.d+(reverse?-epsilon:epsilon));
      const cornerDistance=(reverse?segment[4]:1-segment[4])*segment[5]+epsilon;
      budget=Math.min(budget,cornerDistance);
      const exit=target!==a.row&&remaining<=budget+epsilon;
      a.d=exit?gate:(a.d+(reverse?-budget:budget)+r.length)%r.length;
      const [x,y,angle]=onPane(a,r,a.d);
      const dx=x-a.x,dy=y-a.y;
      a.x=x;a.y=y;turn(Math.hypot(dx,dy)>epsilon?Math.atan2(dy,dx):angle+(reverse?Math.PI:0));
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
      if(len>.001){
        turn(Math.atan2(dy,dx));
        a.x=x;a.y=y;link.points.shift();
        if(link.points.length)return;
      }else link.points.shift();
    }
    a.row=link.dest;a.d=link.d;a.link=null;
  }
  // Sample the actual driven path by distance. A cruiser takes every turn its
  // leader took, even if the reader has already reversed the scroll direction.
  function follow(leader,cop,dt){
    const sample={x:leader.x,y:leader.y,angle:leader.angle,
      pane:paneNumber(leader)};
    const normalGap=leader.i===0?118:136;
    const trail=cop.trail??=[];
    const footerMode=leader.row===lastRow()&&!leader.link&&(target===lastRow()||ending>0);
    // Finish following the recorded route before parking on the footer road.
    if(footerMode){
      cop.footerGap=Math.max(0,(cop.footerGap??normalGap)-dt*cop.speed);
      if(cop.footerParking||Math.abs(cop.y-dock(cop.i,lastRow())[1])<.5){
        cop.footerParking=true;
        const [x,y]=dock(cop.i,lastRow());
        const dx=x-cop.x;
        cop.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*cop.speed);
        cop.y=y;
        cop.angle=cop.heading=dx<0?Math.PI:0;
        cop.footerParked=Math.abs(x-cop.x)<.01;
        cop.v.el.dataset.pane='0';
        return;
      }
    }else if(cop.footerParking){
      // Rejoin the chase from the actual parked position on reverse scroll.
      trail.length=0;
      trail.push({x:cop.x,y:cop.y,angle:cop.angle,pane:'0',s:0},{...sample,s:normalGap});
      delete cop.footerParking;delete cop.footerParked;delete cop.footerGap;
    }else if(cop.footerGap!==undefined){
      cop.footerGap=Math.min(normalGap,cop.footerGap+dt*cop.speed);
      if(cop.footerGap===normalGap)delete cop.footerGap;
    }
    const homeMode=leader.row===0&&!leader.link&&(intro<1.32||target===0);
    if(homeMode)cop.homeGap=Math.max(0,(cop.homeGap??normalGap)-dt*cop.speed);
    else if(cop.homeGap!==undefined){
      cop.homeGap=Math.min(normalGap,cop.homeGap+dt*cop.speed);
      if(cop.homeGap===normalGap)delete cop.homeGap;
    }
    const gap=cop.footerGap??cop.homeGap??normalGap;
    if(!trail.length){
      const [x,y]=dock(cop.i,0);
      cop.x=x;cop.y=y;
      trail.length=0;
      trail.push({x,y,angle:leader.i===0?Math.PI:0,pane:'0',s:0},
                 {...sample,s:gap});
    }
    if(homeMode&&Math.abs(cop.y-dock(cop.i,0)[1])<.01){
      const [x,y]=dock(cop.i,0);
      const dx=x-cop.x;
      // Reaching home must follow the trail first, including the outside rail.
      // Once on the home surface, parking is horizontal only.
      cop.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*cop.speed);cop.y=y;
      cop.angle=leader.i===0?Math.PI:0;
      cop.heading=cop.angle;
      cop.v.el.dataset.pane='0';
      trail[0]={x:cop.x,y:cop.y,angle:cop.angle,s:0,pane:'0'};
      trail[1]={...sample,s:normalGap};
      trail.length=2;
      delete cop.homeGap;
      return;
    }
    const last=trail.at(-1);
    const distance=Math.hypot(sample.x-last.x,sample.y-last.y);
    if(distance>.001)trail.push({...sample,s:last.s+distance});
    const behind=trail.at(-1).s-gap;
    while(trail.length>2&&trail[1].s<=behind)trail.shift();
    const [a,b]=trail;
    const t=clamp((behind-a.s)/Math.max(.001,b.s-a.s));
    cop.x=mix(a.x,b.x,t);
    cop.y=mix(a.y,b.y,t);
    const delta=b.angle-a.angle;
    cop.angle=a.angle+t*Math.atan2(Math.sin(delta),Math.cos(delta));
    // Use the recorded path tangent, not the smoothed visual angle, to
    // detect vertical border travel for the trailing cruiser as well.
    cop.heading=Math.atan2(b.y-a.y,b.x-a.x);
    cop.v.el.dataset.pane=a.pane;
  }
  // On the outer page rails, the screen edge is the road surface.
  // Rotate the sprite to the direction of travel, mirror its wheel side
  // outward, then anchor its wheel baseline to x=0 or x=viewport width.
  function edgePose(x,heading,h,pageWidth){
    if(Math.abs(Math.cos(heading))>1e-4)return null;
    const left=x<=railInset+1,right=x>=pageWidth-railInset-1;
    if(!left&&!right)return null;
    const dir=Math.sin(heading)>=0?1:-1;
    return {x:left?h/2+1:pageWidth-h/2-1,angle:dir*Math.PI/2,up:left?dir:-dir};
  }
  function dividerPose(x,y,heading,h,roads){
    if(Math.abs(Math.sin(heading))>1e-4)return null;
    const road=roads.find(r=>Math.abs(y-(r.y-dividerOffset))<.5&&x>=r.left-1&&x<=r.right+1);
    if(!road)return null;
    const right=Math.cos(heading)>=0;
    return {x,y:road.y-h/2,angle:right?0:Math.PI,up:right?1:-1};
  }
  function paneSurfacePose(x,y,heading,h){
    const horizontal=Math.abs(Math.sin(heading))<1e-4;
    const vertical=Math.abs(Math.cos(heading))<1e-4;
    for(const stop of stops){
      if(!stop.panes)continue;
      for(const p of stop.panes){
        if(horizontal&&(Math.abs(y-p.y)<.6||Math.abs(y-p.y-p.h)<.6)){
          const right=Math.cos(heading)>=0;
          return {x,y:y-h/2,angle:right?0:Math.PI,up:right?1:-1};
        }
        if(vertical&&y>=p.y-.6&&y<=p.y+p.h+.6){
          const left=Math.abs(x-p.x)<.6,right=Math.abs(x-p.x-p.w)<.6;
          if(left||right){
            const dir=Math.sin(heading)>=0?1:-1;
            return {x:x+(left?h/2:-h/2),y,angle:dir*Math.PI/2,up:left?dir:-dir};
          }
        }
      }
    }
    return null;
  }
  // Bound the actual rotated footprint, not just the sprite center. Include
  // the motorcycle rider protruding above its SVG and a pixel rounding guard.
  function insideX(x,angle,up,w,h,roof,pageWidth){
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const extents=[-w/2,w/2].flatMap(dx=>[-h/2-roof,h/2].map(dy=>dx*cos-dy*up*sin));
    const lo=1-Math.min(...extents),hi=pageWidth-1-Math.max(...extents);
    return Math.max(lo,Math.min(hi,x));
  }
  function drawDriver(a){
    const {v}=a;
    // Retain the existing upright behavior off the outside rails.
    const horizontal=Math.cos(a.angle);
    if(Math.abs(horizontal)>1e-6)a.up=Math.sign(horizontal);
    const edge=edgePose(a.x,a.heading??a.angle,v.h,width);
    const roads=[{left:0,right:width,y:hero},...dividers.map((r,i)=>i?{...r,left:0,right:width}:r),{left:0,right:width,y:stops[lastRow()].y+2}];
    const surface=dividerPose(a.x,a.y,a.heading??a.angle,v.h,roads);
    const pane=paneSurfacePose(a.x,a.y,a.heading??a.angle,v.h);
    // Edge pose overrides x and orientation only; retain the live route y.
    const {x,y,angle,up}={...a,...(edge||surface||pane||{})};
    const boundedX=insideX(x,angle,up,v.w,v.h,v===bike?v.h*.8:0,width);
    v.el.style.transform='translate('+(boundedX-v.w/2)+'px,'+(y-v.h/2)+'px) rotate('+(angle*180/Math.PI%360)+'deg) scaleY('+up+')';
    if(a.i>=2)return;
    v.el.dataset.pane=paneNumber(a);
  }
  function paneNumber(a){
    return String(!a.link&&stops[a.row].panes?routeFor(a.row,a.i).at(a.d)[3]+1:0);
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
    if(steps&&stops[target].route)steps+=Math.ceil(180/(quantum*a.speed));
    return {steps,done:0};
  }
  function movePair(i,dt){
    const leader=drivers[i],cop=drivers[i+2];
    const path=catchUp?.plans?.[i];
    if(path?.steps && path.done<path.steps){
      const progress=clamp(catchUp.elapsed/catchDuration());
      const wanted=Math.round(path.steps*(1-(1-progress)**2));
      const maxSteps=Math.max(1,Math.ceil(dt*((fastHome||fastFooter)?3600:1800)/(quantum*leader.speed)));
      const end=Math.min(wanted,path.done+maxSteps);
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
    const boundedX=Math.max(16,Math.min(width-16,x));
    c.style.transform='translate('+Math.round(boundedX-14)+'px,'+Math.round(y-42)+'px) scaleX('+dir+')';
    pose(action,action==='run'?Math.floor(travel*11)%4:0);
  }
  // Reflect at the ends of each rail using elapsed time alone.
  function along(distance,length){
    const leg=Math.floor(distance/length);
    const x=distance-leg*length;
    return leg%2 ? [length-x,-1] : [x,1];
  }
  // Each officer follows the corresponding woman along the hero road.
  // Both pairs reverse naturally at the ends of their own running lanes.
  function openingPose(i){
    const right=i%2===1,officer=i>=2;
    const span=Math.max(1,width/2-42),lag=Math.min(48,span*.32);
    const [distance,dir]=along(footClock*105+(officer?0:lag),span);
    const x=20+distance;
    const chaseX=right?width-x:x;
    const entry=ease(Math.min(intro,1));
    const start=dock(i,0)[0];
    return {x:mix(start,chaseX,entry),dir:(right?-1:1)*dir};
  }
  function paint(dt=0){
    const home=drivers.slice(0,2).every(a=>a.row===0&&!a.link);
    const arrived=drivers.slice(0,2).every(a=>a.row===lastRow()&&!a.link);
    const mid=width/2;
    const homeReady=home&&drivers.slice(2).every(a=>{
      const [x,y]=dock(a.i,0);
      return Math.abs(a.x-x)<.5&&Math.abs(a.y-y)<.5;
    });
    if(homeReady){
      const goal=target===0?1:1.32;
      // Always allow an opening foot chase before a departure. A later scroll
      // can request boarding but cannot skip the four runners' scene.
      const rate=intro<1?.95:target===0?.75:.40;
      const limit=intro<1?1:goal;
      intro+=Math.sign(limit-intro)*Math.min(dt*rate,Math.abs(limit-intro));
      if(intro<=1)footClock+=dt;
    }
    const footerReady=arrived&&drivers.slice(2).every(a=>a.footerParked);
    ending=footerReady&&target===lastRow()?clamp(ending+dt*.30):clamp(ending-dt*(fastHome?3.5:catchUp?1.1:.30));
    const riding=intro>=1.32&&ending===0;
    cast.forEach((a,i)=>{
      a.c.hidden=i<2?riding:ending===0;
      seats[i].setAttribute('visibility',riding?'visible':'hidden');
    });
    if(catchUp&&riding){
      catchUp.plans??=drivers.slice(0,2).map(plan);
      catchUp.elapsed+=dt;
    }
    movePair(0,dt);
    movePair(1,dt);
    if(catchUp&&catchUp.elapsed>=catchDuration()&&catchUp.plans?.every(p=>p.done>=p.steps))catchUp=null;
    if(homeReady&&target===0&&intro===1){catchUp=null;fastHome=false;}
    if(footerReady&&target===lastRow()){catchUp=null;fastFooter=false;}
    const ctx=effects.getContext('2d');
    ctx.clearRect(0,0,width,72);
    if(homeReady&&intro<1.32){
      const p=clamp((intro-1)/.32);
      roam.dataset.scene=p?'boarding':'foot-chase';
      delete roam.dataset.showdown;
      cast.forEach((_,i)=>{
        const run=openingPose(i),parked=dock(i,0)[0];
        const approach=ease(p/.78),jump=clamp((p-.72)/.28);
        const x=mix(run.x,parked,approach);
        const direction=p>0&&Math.abs(parked-run.x)>1?Math.sign(parked-run.x):run.dir;
        // Small depth offset keeps both runners legible at a turnaround.
        const lane=i>=2?6*(1-p):0;
        actor(i,x,hero-lane-24*Math.sin(Math.PI*jump),direction,jump>0?'jump':'run');
      });
    }else if(ending>0){
      roam.dataset.scene='showdown';
      const y=stops[lastRow()].y;
      const exit=clamp(ending/.25);
      const run=clamp((ending-.25)/.50);
      const exchange=ending>=.80;
      const spacing=Math.min(55,width*.13);
      const spread=Math.min(185,width*.30);
      // Both officers cross from their parked cruisers to the opposite side.
      // The women cross in the other direction, passing on a separate depth lane.
      const positions=[mid-spread-spacing*.5,mid-spread+spacing*.5,
                       mid+spread-spacing*.5,mid+spread+spacing*.5];
      effects.style.top=(y-72)+'px';
      roam.dataset.showdown=exit<1?'dismount':run<1?'cross':exchange?'exchange':'ready';
      cast.forEach((_,i)=>{
        const parked=drivers[i].x;
        const dest=Math.max(18,Math.min(width-18,positions[i]));
        const stepOut=parked+Math.sign(dest-parked)*Math.min(18,Math.abs(dest-parked));
        const x=exit<1?mix(parked,stepOut,ease(exit)):mix(stepOut,dest,run);
        const facing=run<1?(dest>=parked?1:-1):i<2?1:-1;
        const depth=i<2?8*Math.sin(Math.PI*run):0;
        actor(i,x,y-20*Math.sin(Math.PI*exit)-depth,facing,
          exit<1?'jump':run<1?'run':'aim');
      });
      if(exchange){
        // Repeating short arcade-style exchange only after all four are in place.
        const beat=(travel*2.5)%2;
        const q=beat%1;
        if(q<.38){
          const shooter=beat<1?1:2,receiver=beat<1?2:1;
          const x=mix(positions[shooter],positions[receiver],q/.38);
          ctx.fillStyle='#ffb323';ctx.fillRect(x-5,41,10,2);
          ctx.fillStyle='#fff2b1';ctx.fillRect(x-2,39,4,6);
        }
      }
    }else {roam.dataset.scene='chase';delete roam.dataset.showdown;}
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
