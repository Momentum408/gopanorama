/* A brief, one-time particle formation; ordinary page scrolling stays native. */
(() => {
  const section=document.getElementById('approach');
  if(!section)return;
  const steps=[...section.querySelectorAll('.process-step')];
  // Keep the category buttons exclusive in browsers without details[name].
  steps.forEach(step=>step.addEventListener('toggle',()=>{
    if(step.open)steps.forEach(other=>{if(other!==step)other.open=false;});
  }));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(motion.matches||!('IntersectionObserver' in window))return;
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  canvas.className='approach-particles';canvas.setAttribute('aria-hidden','true');
  section.append(canvas);
  const compact=matchMedia('(max-width: 620px)');
  const pieces=[...section.querySelectorAll('[data-formation]')].map(el=>({el,start:0,done:false,points:[]}));
  let frame=0,width=0,height=0;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
  function fit(){
    const w=section.clientWidth,h=section.clientHeight;
    if(w===width&&h===height)return;
    width=w;height=h;
    const scale=Math.min(devicePixelRatio||1,compact.matches?1:1.25);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    pieces.forEach(piece=>{if(piece.start&&!piece.done)piece.points=seed(piece);});
  }
  function seed(piece){
    const origin=section.getBoundingClientRect(),box=piece.el.getBoundingClientRect();
    const left=box.left-origin.left,top=box.top-origin.top,candidates=[];
    const photo=piece.el.querySelector('img');
    if(photo){
      const probe=document.createElement('canvas');probe.width=32;probe.height=32;
      const ink=probe.getContext('2d',{willReadFrequently:true});
      let pixels=null;
      if(ink&&photo.complete&&photo.naturalWidth){
        try{ink.drawImage(photo,0,0,32,32);pixels=ink.getImageData(0,0,32,32).data;}catch{}
      }
      for(let y=1;y<32;y+=2)for(let x=1;x<32;x+=2){
        const index=(y*32+x)*4;
        candidates.push({x:left+x/32*box.width,y:top+y/32*box.height,color:pixels?`rgb(${pixels[index]},${pixels[index+1]},${pixels[index+2]})`:'#a39163'});
      }
    }else{
      const scale=.45,mask=document.createElement('canvas');
      mask.width=Math.max(1,Math.ceil(box.width*scale));mask.height=Math.max(1,Math.ceil(box.height*scale));
      const ink=mask.getContext('2d',{willReadFrequently:true});
      if(ink){
        const walker=document.createTreeWalker(piece.el,NodeFilter.SHOW_TEXT);
        while(walker.nextNode()){
          const node=walker.currentNode,text=node.textContent.trim();
          if(!text||node.parentElement.closest('svg'))continue;
          const range=document.createRange();range.selectNodeContents(node);
          const rect=range.getBoundingClientRect(),style=getComputedStyle(node.parentElement);
          if(!rect.width||!rect.height)continue;
          ink.font=`${style.fontStyle} ${style.fontWeight} ${parseFloat(style.fontSize)*scale}px ${style.fontFamily}`;
          ink.fillStyle=style.color;ink.textBaseline='middle';
          ink.fillText(text,(rect.left-box.left)*scale,(rect.top-box.top+rect.height*.5)*scale,rect.width*scale);
        }
        const data=ink.getImageData(0,0,mask.width,mask.height).data;
        for(let y=0;y<mask.height;y+=2)for(let x=0;x<mask.width;x+=2){
          const index=(y*mask.width+x)*4;
          if(data[index+3]>90)candidates.push({x:left+x/scale,y:top+y/scale,color:`rgb(${data[index]},${data[index+1]},${data[index+2]})`});
        }
      }
      const tool=piece.el.querySelector('.process-tool');
      if(tool){const rect=tool.getBoundingClientRect();for(let n=0;n<22;n++)candidates.push({x:rect.left-origin.left+(n%6)/5*rect.width,y:rect.top-origin.top+Math.floor(n/6)/4*rect.height,color:n%2?'#b99b60':'#648465'});}
    }
    const count=Math.min(candidates.length,photo?(compact.matches?70:150):(compact.matches?35:75));
    return Array.from({length:count},(_,i)=>{
      const target=candidates[Math.floor(i*candidates.length/count)];
      const noise=Math.sin((i+1)*73.39)*438.9,r=noise-Math.floor(noise);
      return {...target,dx:(r-.5)*(compact.matches?110:190),dy:30+r*75,size:1.2+r*2.4,delay:r*.16};
    });
  }
  function finish(piece){piece.done=true;piece.points=[];piece.el.style.removeProperty('--form-opacity');piece.el.style.removeProperty('--form-offset');observer.unobserve(piece.el);piece.el.dispatchEvent(new Event('century:formed'));}
  function tick(stamp){
    frame=0;ctx.clearRect(0,0,width,height);
    let active=false;
    for(const piece of pieces){
      if(piece.done||!piece.start)continue;
      const progress=clamp((stamp-piece.start)/(compact.matches?1150:1450));
      if(progress===1){finish(piece);continue;}
      active=true;
      piece.el.style.setProperty('--form-opacity',ease((progress-.18)/.7).toFixed(3));
      piece.el.style.setProperty('--form-offset',`${(1-ease(progress))*8}px`);
      for(const point of piece.points){
        const q=ease((progress-point.delay)/(1-point.delay));
        ctx.globalAlpha=ease(progress/.15)*(1-ease((progress-.68)/.32))*.8;
        ctx.fillStyle=point.color;
        const size=point.size*(1+(1-q)*.65);
        ctx.fillRect(point.x+point.dx*(1-q),point.y+point.dy*(1-q),size,size);
      }
    }
    ctx.globalAlpha=1;
    if(active)frame=requestAnimationFrame(tick);
  }
  const observer=new IntersectionObserver(entries=>{
    fit();
    entries.forEach(entry=>{
      const piece=pieces.find(p=>p.el===entry.target);
      if(piece.done)return;
      if(entry.isIntersecting&&!piece.start){piece.start=performance.now();piece.points=seed(piece);}
      else if(!entry.isIntersecting&&piece.start)finish(piece);
    });
    if(!frame&&pieces.some(p=>p.start&&!p.done))frame=requestAnimationFrame(tick);
  },{threshold:.08,rootMargin:'0px 0px -4% 0px'});
  pieces.forEach(piece=>{piece.el.style.setProperty('--form-opacity','0');piece.el.style.setProperty('--form-offset','8px');observer.observe(piece.el);});
  section.classList.add('formation-enabled');fit();
  new ResizeObserver(fit).observe(section);
  section.addEventListener('focusin',event=>{const piece=pieces.find(p=>p.el.contains(event.target));if(piece&&!piece.done)finish(piece);});
  motion.addEventListener('change',()=>{
    if(!motion.matches)return;
    pieces.forEach(finish);cancelAnimationFrame(frame);frame=0;ctx.clearRect(0,0,width,height);
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pieces.filter(p=>p.start&&!p.done).forEach(finish);cancelAnimationFrame(frame);frame=0;ctx.clearRect(0,0,width,height);}
  });
})();
