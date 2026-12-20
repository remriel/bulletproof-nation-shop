(() => {
  const $ = s => document.querySelector(s);
  const button = $('#motion');
  const cast = [false,true].map(dark => {
    const c = document.createElement('canvas');
    c.width = 20;
    c.height = 30;
    c.className = 'runner';
    c.setAttribute('aria-hidden','true');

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
    return {c,pose};
  });
  const {bike,camaro,pal}=window.storyArt;
  const panels=document.querySelectorAll('.panel canvas');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const night='#171228',cream='#ffebbc',red='#fe3456';
  const clamp=t=>Math.min(1,Math.max(0,t));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
  let g;
  function box(color,x,y,w,h){
    g.fillStyle=color;
    g.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function vehicle(rows,x,y,parked=false){
    g.save();
    g.translate(Math.round(x),y);
    if(rows===camaro)g.scale(-1,1);
    rows.forEach((row,j)=>[...row].forEach((pixel,i)=>{
      if(parked&&rows===bike&&i>=14&&i<=21&&j<=7)return;
      if(pal[pixel])box(pal[pixel],i-row.length/2,j-rows.length,1,1);
    }));
    g.restore();
  }
  function sign(text,x,y,w,color){
    box(night,x-w/2,y,w,15);
    box(color,x-w/2+1,y+1,w-2,13);
    box(night,x-w/2+2,y+2,w-4,11);
    g.font='bold 9px monospace';
    g.textAlign='center';
    g.fillStyle=color;
    g.fillText(text,x,y+10);
  }
  function sky(dusk){
    const colors=dusk?[night,'#32204b','#70325c','#d34e65']:['#a84569','#e56559','#ff9757','#ffc568'];
    colors.forEach((c,i)=>box(c,0,i*14,240,14));
    for(let j=-12;j<=12;j++){
      const r=Math.round(Math.sqrt(144-j*j));
      if(j<4||j%3)box(cream,dusk?48-r:173-r,24+j,2*r,1);
    }
    for(let i=0;i<240;i+=3){
      const y=39+5*Math.sin(i/11)+4*Math.sin(i/7);
      box('#592347',i,y,3,30);
    }
    box(night,0,54,240,66);
    box('#423347',0,68,240,52);
    box('#e69369',0,67,240,1);
  }
  function highway(t){
    sky(false);
    for(let i=0;i<13;i++){
      const x=i*22-Math.floor(44*t)%22;
      box('#683042',x,54,4,12);
      box('#153038',x-8,47,20,11);
      box('#357054',x-5,43,14,10);
      box('#839543',x-3,43,9,3);
      box('#f3ab55',x+4,50,2,2);
    }
    for(let i=0;i<10;i++)box(cream,i*30-60*t,92,16,2);
    box(cream,134,32,2,33);box(cream,156,32,2,33);
    sign('CALIFORNIA',145,23,66,cream);
    const marker=70-30*t;
    box(night,marker,41,3,25);
    sign('TIGER & ROSE',Math.round(marker),30,74,'#ffac58');
    vehicle(bike,23+173*t,87);
    vehicle(camaro,215-169*t,114);
  }
  function motel(t){
    sky(true);
    for(let i=0;i<36;i++)box(cream,(i*67)%240,(i*i*13)%32,1,1);
    box('#9a3d51',0,35,240,32);
    box(night,0,33,240,5);
    box(red,0,34,240,2);
    for(let i=0;i<6;i++){
      const x=i*42;
      box(night,x,40,20,20);
      box('#ff9656',x+2,42,16,16);
      for(let j=0;j<5;j++)box('#ba4c44',x+2,43+j*3,16,1);
      box(night,x+23,40,15,27);box('#224157',x+25,42,11,25);
      box(cream,x+33,54,2,2);
    }
    box(night,116,18,6,17);
    sign('NO VACANCY',119,7,68,red);
    sign('12',115,39,16,cream);
    for(let i=0;i<7;i++)box('#926171',i*40,76,2,41);
    const drive=ease(t/.42),walk=ease((t-.42)/.5);
    vehicle(bike,21+37*drive,101,drive===1);
    vehicle(camaro,216-34*drive,101,true);
    if(drive<1)return;
    cast.forEach(({c,pose},i)=>{
      const x=Math.round(68+38*walk);
      pose(walk===0||walk===1?'idle':'run',Math.floor(walk*12)%4);
      g.save();
      g.translate(i?240-x:x,107);
      if(i)g.scale(-1,1);
      g.drawImage(c,-10,-30);
      g.restore();
    });
    // The bag stays closed. The last few pixels lower it to the pavement.
    const x=Math.round(78+42*walk),y=96+Math.round(5*ease((t-.92)/.08));
    box(night,x-4,y-3,8,4);box('#423347',x-2,y-2,4,2);
    box(night,x-10,y,20,9);box('#ac2035',x-9,y+1,18,6);
    box(red,x-8,y+1,16,2);
    for(const dx of [-6,4])box(night,x+dx,y,2,8);
    box(cream,x+7,y+2,2,2);
  }
  const hero=$('.hero');
  const opening=document.createElement('canvas');
  opening.width=240;opening.height=24;
  opening.style.cssText='position:absolute;bottom:0;left:0;width:min(100%,540px);image-rendering:pixelated;pointer-events:none;z-index:3';
  opening.setAttribute('aria-hidden','true');
  if(panels.length)hero.append(opening);
  function paint(){
    if(!panels.length)return;
    const still=document.body.classList.contains('still');
    const bounds=hero.getBoundingClientRect();
    g=opening.getContext('2d');
    g.clearRect(0,0,240,24);
    if(!still)vehicle(bike,24+245*ease(-bounds.top/bounds.height),22);
    panels.forEach((canvas,i)=>{
      const rect=canvas.getBoundingClientRect();
      // Each shot settles while the corresponding garment is still visible.
      const t=still?1:ease((innerHeight-rect.top)/(innerHeight*.78));
      g=canvas.getContext('2d');
      (i?motel:highway)(t);
    });
  }
  function motion(on){
    document.body.classList.toggle('still',!on);
    button.setAttribute('aria-pressed',String(on));
    document.querySelectorAll('.rackvid').forEach(video=>{
      if(on)video.play().catch(()=>{});
      else video.pause();
    });
    paint();
  }
  button.addEventListener('click',()=>motion(document.body.classList.contains('still')));
  reduced.addEventListener('change',()=>motion(!reduced.matches));
  window.addEventListener('scroll',paint,{passive:true});
  window.addEventListener('resize',paint);
  new ResizeObserver(paint).observe(document.body);
  motion(!reduced.matches);
})();
