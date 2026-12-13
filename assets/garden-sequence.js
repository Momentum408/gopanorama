/* A single pinned stage: film → words → particles → the next film. */
(() => {
  const T=CenturyGardenTimeline, C=CenturyFilmCoordinator;
  function createParticles(pin,band,compact) {
    const canvas=document.createElement('canvas');
    canvas.className='garden-particles'; canvas.setAttribute('aria-hidden','true'); pin.append(canvas);
    const ctx=canvas.getContext('2d');
    let points=null, width=0,height=0, cleared=true;
    function reset() { points=null; }
    function seed() {
      width=pin.clientWidth; height=pin.clientHeight;
      const scale=Math.min(compact.matches?1:1.25,devicePixelRatio||1);
      canvas.width=Math.round(width*scale); canvas.height=Math.round(height*scale);
      ctx.setTransform(scale,0,0,scale,0,0);
      const origin=pin.getBoundingClientRect(), candidates=[];
      // Rasterize only the small text mask once per layout, never video frames.
      for(const line of band.querySelectorAll('p')) {
        const rect=line.getBoundingClientRect(), style=getComputedStyle(line), sample=.5;
        const probe=document.createElement('canvas');
        probe.width=Math.max(1,Math.ceil(rect.width*sample));probe.height=Math.max(1,Math.ceil(rect.height*sample));
        const ink=probe.getContext('2d',{willReadFrequently:true});
        ink.font=`${style.fontWeight} ${parseFloat(style.fontSize)*sample}px ${style.fontFamily}`;
        ink.textAlign='center';ink.textBaseline='middle';ink.fillStyle='#fff';
        ink.fillText(line.textContent,probe.width/2,probe.height/2);
        const pixels=ink.getImageData(0,0,probe.width,probe.height).data;
        for(let y=0;y<probe.height;y+=2) for(let x=0;x<probe.width;x+=2) {
          if(pixels[(y*probe.width+x)*4+3]>100) candidates.push({x:rect.left-origin.left+x/sample,y:rect.top-origin.top+y/sample});
        }
      }
      const count=Math.min(compact.matches?170:300,candidates.length);
      points=Array.from({length:count},(_,i)=>{
        const point=candidates[Math.floor(i*candidates.length/count)];
        const random=Math.sin((i+1)*78.233)*43758.5453, r=random-Math.floor(random);
        return {...point,vx:(r-.35)*(compact.matches?150:300),vy:-45-r*130,size:1+r*2,delay:r*.18,phase:r*6.28};
      });
    }
    function draw(progress,reduced) {
      if(!ctx)return;
      if(reduced||progress<=0||progress>=1) {if(!cleared){ctx.clearRect(0,0,width,height);cleared=true;}return;}
      if(!points)seed();
      ctx.clearRect(0,0,width,height);cleared=false;
      for(const point of points) {
        const q=T.clamp((progress-point.delay)/(1-point.delay));
        ctx.globalAlpha=T.ease(0,.13,progress)*(1-q);
        ctx.fillStyle=point.phase>3?'#e8d39c':'#fff4d8';
        const x=point.x+point.vx*q+Math.sin(q*7+point.phase)*12*q;
        const y=point.y+point.vy*q+55*q*q;
        const size=point.size*(1-q*.7);
        ctx.fillRect(x,y,size,size);
      }
      ctx.globalAlpha=1;
    }
    return {draw,reset};
  }
  window.createGardenSequence=(section,{motion,compact})=>{
    const pin=section.querySelector('.garden-sequence-pin');
    const range=section.querySelector('[data-sequence-range]');
    const button=section.querySelector('[data-sequence-play]');
    const label=section.querySelector('[data-sequence-label]');
    const status=section.querySelector('.sequence-status');
    const page=section.closest('main');
    const scenes=Array.from(section.querySelectorAll('[data-garden-scene]')).map(el=>({
      el,video:el.querySelector('video'),heading:el.querySelector('.gallery-heading'),band:el.querySelector('.garden-words'),slot:el.querySelector('.house-word-slot'),
      duration:Number(el.dataset.duration),failed:false,pending:false,visible:false,needsPaint:false
    }));
    scenes.forEach(scene=>{
      // Retain the original architectural backdrop within each shared-stage
      // scene, so it follows the lettering in either scroll direction.
      scene.tracing=document.createElement('div');
      scene.tracing.className='letter-ending-scene';
      scene.tracing.setAttribute('aria-hidden','true');
      scene.el.querySelector('.garden-scene-inner').prepend(scene.tracing);
      scene.particles=createParticles(pin,scene.band,compact);scene.video.muted=true;scene.video.playsInline=true;
    });
    let timeline=T.build(scenes.map(scene=>scene.duration));
    let time=0,frame=0,lastFrame=0,geometry=null,running=false,explicitPause=false,active=-1,lastUI=0,endingExit=0,exitFrom=0;
    let navigationUntil=0,nearby=false,layoutWidth=0,layoutHeight=0;
    let preparedScene=-1,playRevision=0,stalledAt=0,lastPlaybackTime=-1;
    let initialRoutePending=scenes.some(scene=>`#${scene.el.id}`===location.hash);
    const values=new WeakMap();
    function css(el,name,value) {let cache=values.get(el);if(!cache){cache={};values.set(el,cache);}if(cache[name]!==value){el.style.setProperty(name,value);cache[name]=value;}}
    function attr(el,name,value) {value=String(value);if(el.getAttribute(name)!==value)el.setAttribute(name,value);}
    function measure() {
      if(page.hidden){geometry=null;return;}
      if(!geometry){const rect=section.getBoundingClientRect();geometry={top:window.scrollY+rect.top,distance:Math.max(1,section.offsetHeight-pin.offsetHeight)};}
    }
    function load(scene,force=false) {
      if(page.hidden||(!nearby&&!force))return;
      if(scene.video.dataset.src)CenturyFilmSource.load(scene.video,compact.matches);
    }
    function seek(scene,value) {
      if(scene.video.readyState<1||scene.video.seeking)return;
      const target=Math.min(value,scene.duration);
      if(Math.abs(scene.video.currentTime-target)>1/40)scene.video.currentTime=target;
    }
    function repaintVisibleVideo(scene) {
      if(!scene.needsPaint||running||!scene.visible||scene.video.readyState<2||scene.video.seeking)return;
      scene.needsPaint=false;
      // Browsers may retain a hidden video's old compositor surface. Decode
      // one muted frame when it returns during reverse scrubbing, then pause.
      requestAnimationFrame(()=>{
        if(running||!scene.visible)return;
        scene.video.play().then(()=>{
          const pause=()=>{clearTimeout(timeout);if(!running&&!scene.video.paused)scene.video.pause();};
          const timeout=setTimeout(pause,120);
          if(scene.video.requestVideoFrameCallback)scene.video.requestVideoFrameCallback(pause);
          else setTimeout(pause,45);
        }).catch(()=>{});
      });
    }
    function state(name){if(section.dataset.filmState!==name)section.dataset.filmState=name;const text=running?'Pause':time>=timeline.total-.05?'Replay':time>0?'Resume':'Play';if(button.textContent!==text)button.textContent=text;attr(button,'aria-pressed',running);}
    function render(scrub=false) {
      if(page.hidden)return;
      const samples=T.sample(timeline,time);
      const nextActive=Math.max(0,samples.findLastIndex(sample=>sample.local>=0));
      if(nextActive!==active){active=nextActive;label.textContent=`${active+1} / 3 · ${scenes[active].el.querySelector('h3').textContent}`;}
      load(scenes[active]);
      if(motion.matches)scenes.forEach(scene=>load(scene));
      if(scenes[active+1]&&(!compact.matches||scenes[active+1].video.dataset.buffered==='true'||samples[active].video>.55)&&!navigator.connection?.saveData)load(scenes[active+1]);
      if(!running&&!scenes[active].failed)status.textContent=scenes[active].video.dataset.loading?'Loading garden film…':'';
      scenes.forEach((scene,index)=>{
        const sample=samples[index];
        const visible=motion.matches||sample.visible;
        if(visible&&!scene.visible)scene.needsPaint=true;
        scene.visible=visible;
        const interactive=motion.matches||(visible&&index===nextActive);
        if(scene.el.inert===interactive)scene.el.inert=!interactive;
        attr(scene.el,'aria-hidden',!interactive);
        attr(scene.slot,'aria-hidden',!motion.matches&&(sample.reveal<.05||sample.dissolve>.95));
        css(scene.el,'visibility',visible?'visible':'hidden');
        css(scene.el,'opacity',motion.matches?'1':String(sample.opacity));
        css(scene.video,'opacity',motion.matches?'1':String(1-sample.reveal));
        css(scene.slot,'opacity',motion.matches?'1':String(sample.reveal*(1-T.ease(0,.78,sample.dissolve))));
        css(scene.tracing,'opacity',motion.matches||!visible?'0':String(sample.reveal*(1-T.ease(0,1,sample.dissolve))));
        css(scene.heading,'opacity',motion.matches?'1':String(1-T.ease(.15,.85,sample.reveal)));
        if((!visible||scrub||index!==active||sample.local>=scene.duration)&&!scene.video.paused)scene.video.pause();
        if(visible&&scrub&&!motion.matches){seek(scene,sample.video*scene.duration);repaintVisibleVideo(scene);}
        scene.particles.draw(sample.dissolve,motion.matches||!visible);
      });
      const stamp=performance.now();
      if(scrub||stamp-lastUI>32||time===timeline.total){lastUI=stamp;range.value=String(Math.round(time/timeline.total*1000));range.setAttribute('aria-valuetext',`${label.textContent}, ${Math.round(time/timeline.total*100)}% complete`);section.dataset.filmProgress=(time/timeline.total).toFixed(4);}
    }
    function align(){measure();if(geometry&&!motion.matches){const target=geometry.top+time/timeline.total*geometry.distance;if(Math.abs(window.scrollY-target)>.75)window.scrollTo({top:target,behavior:'instant'});}}
    function stop(user=false) {
      running=false;playRevision++;cancelAnimationFrame(frame);frame=0;scenes.forEach(s=>{s.pending=false;s.video.pause();});C.release(player);if(user)explicitPause=true;state(user?'paused':'scrub');
    }
    function playMedia(scene) {
      if(scene.pending||!scene.video.paused||scene.failed)return;
      const revision=playRevision;
      scene.pending=true;
      scene.video.play().then(()=>{if(revision!==playRevision)return;scene.pending=false;if(!running||scenes[active]!==scene)scene.video.pause();}).catch(error=>{
        if(revision!==playRevision)return;
        scene.pending=false;if(error.name==='AbortError')return;
        stop(true);status.textContent='Press Play to continue, or scroll through the gardens.';
      });
    }
    function tick(stamp) {
      frame=0;
      if(!running||!C.owns(player)||page.hidden||C.blocked()){stop(false);return;}
      const dt=Math.max(0,(stamp-lastFrame)/1000);lastFrame=stamp;
      if(endingExit){
        const q=T.ease(0,900,stamp-endingExit);
        const target=geometry.top+geometry.distance+pin.offsetHeight;
        window.scrollTo({top:exitFrom+(target-exitFrom)*q,behavior:'instant'});
        if(q===1){stop(false);state('complete');C.schedule();return;}
      }else{
        const index=Math.max(0,timeline.scenes.findLastIndex(scene=>time>=scene.start));
        const scene=scenes[index], segment=timeline.scenes[index], local=time-segment.start;
        load(scene);
        if(local<scene.duration-.025&&!scene.failed){
          // Seek once when entering/resuming a film. During playback its native
          // clock is authoritative, even when a rendering frame arrives late.
          if(preparedScene!==index&&scene.video.readyState>=1&&!scene.video.seeking){preparedScene=index;seek(scene,local);}
          if(scene.video.readyState>=2&&!scene.video.seeking){
            playMedia(scene);
            time=Math.max(time,segment.start+Math.min(scene.duration,scene.video.currentTime));
            if(scene.video.ended||scene.video.currentTime>=scene.duration-.025)time=segment.start+scene.duration;
            status.textContent='';
          }else status.textContent='Loading garden film…';
          state('playing');
          if(Math.abs(time-lastPlaybackTime)>.001){lastPlaybackTime=time;stalledAt=stamp;}
          else if(stamp-stalledAt>12000){stop(true);status.textContent=`The film is taking longer to load. Press ${button.textContent} to retry, or keep scrolling.`;return;}
        }else{
          // Keep lettering at its intended duration on slower displays. Stop
          // at the next film so a delayed frame never skips an entire scene.
          time=Math.min(timeline.scenes[index+1]?.start??timeline.total,time+dt);
          stalledAt=stamp;lastPlaybackTime=time;state(local>=segment.dissolveStart?'dissolving':'lettering');
        }
        render();align();
        if(time>=timeline.total){
          if(!compact.matches){endingExit=stamp;exitFrom=window.scrollY;state('advancing');}
          else{stop(false);state('complete');return;}
        }
      }
      frame=requestAnimationFrame(tick);
    }
    function start(automatic=false) {
      if(motion.matches||(automatic&&!player.canAuto()))return;
      stop(false);explicitPause=false;endingExit=0;preparedScene=-1;stalledAt=performance.now();lastPlaybackTime=-1;
      if(time>=timeline.total-.05)time=0;
      nearby=true;C.claim(player);running=true;render(true);state('playing');
      if(scenes[active].failed){scenes[active].failed=false;scenes[active].video.load();}
      if(scenes[active].video.readyState>=1&&!scenes[active].video.seeking){seek(scenes[active],time-timeline.scenes[active].start);preparedScene=active;}
      // Keep the first play request inside the tap handler for iOS media policy.
      if(time-timeline.scenes[active].start<scenes[active].duration)playMedia(scenes[active]);
      lastFrame=performance.now();frame=requestAnimationFrame(tick);
    }
    function goTo(id) {
      const index=scenes.findIndex(scene=>scene.el.id===id);if(index<0)return false;
      if(motion.matches){scenes[index].el.scrollIntoView();return true;}
      stop(false);nearby=true;explicitPause=false;navigationUntil=performance.now()+200;time=timeline.scenes[index].start+(index?1.5:0);render(true);align();C.schedule();return true;
    }
    const player={section,start,stop,measure,preload(){load(scenes[0],true);},pause(){stop(false);},open(){goTo(scenes[0].el.id);},goTo,
      canAuto(){measure();return !initialRoutePending&&!compact.matches&&!motion.matches&&!explicitPause&&!running&&!page.hidden&&!C.blocked()&&time<timeline.total-.1&&geometry&&geometry.top-window.scrollY<=innerHeight*.2&&geometry.top+geometry.distance-window.scrollY>=0;},
      followScroll(scroll=window.scrollY){
        if(page.hidden||motion.matches||C.owns(player)||performance.now()<navigationUntil)return;measure();
        const next=T.clamp((scroll-geometry.top)/geometry.distance)*timeline.total;
        if(Math.abs(next-time)>.008||active<0){time=next;render(true);}
      }
    };
    range.addEventListener('input',()=>{stop(true);time=Number(range.value)/1000*timeline.total;render(true);align();state(time>=timeline.total?'complete':'paused');});
    button.addEventListener('click',()=>running?stop(true):start(false));
    function reset(){
      const pinned=geometry&&!page.hidden&&window.scrollY>=geometry.top&&window.scrollY<=geometry.top+geometry.distance;
      geometry=null;
      const width=pin.clientWidth,height=pin.clientHeight;
      if(width!==layoutWidth||height!==layoutHeight){
        layoutWidth=width;layoutHeight=height;scenes.forEach(scene=>scene.particles.reset());
        // Keep the same frame when browser chrome or orientation changes size.
        if(pinned&&!motion.matches){navigationUntil=performance.now()+200;align();}
      }
      C.invalidate();render(!running);
    }
    function mode(){stop(false);section.classList.toggle('ready',!motion.matches);scenes.forEach(scene=>{scene.video.controls=motion.matches;});reset();}
    new ResizeObserver(reset).observe(pin);
    window.addEventListener('resize',reset,{passive:true});document.fonts?.ready.then(reset);
    motion.addEventListener('change',mode);compact.addEventListener('change',reset);
    scenes.forEach(scene=>{
      const syncReadyFrame=()=>{
        if(running||motion.matches)return;
        const sample=T.sample(timeline,time)[scenes.indexOf(scene)];
        if(sample.visible){seek(scene,sample.video*scene.duration);repaintVisibleVideo(scene);}
      };
      scene.video.addEventListener('loadedmetadata',()=>{scene.duration=Math.max(.01,scene.video.duration-1/24);timeline=T.build(scenes.map(s=>s.duration));render(!running);});
      scene.video.addEventListener('seeked',syncReadyFrame);
      scene.video.addEventListener('loadeddata',syncReadyFrame);
      scene.video.addEventListener('canplay',syncReadyFrame);
      scene.video.addEventListener('progress',syncReadyFrame);
      scene.video.addEventListener('error',()=>{scene.failed=true;if(running&&scenes[active]===scene)stop(true);status.textContent=`This film could not load. Press ${button.textContent} to retry, or keep scrolling.`;});
    });
    new IntersectionObserver(([entry])=>{nearby=entry.isIntersecting;if(nearby)render(!running);else if(running)stop(false);C.schedule();},{rootMargin:compact.matches?'500px 0px':'1000px 0px'}).observe(section);
    document.addEventListener('click',event=>{
      const link=event.target.closest('a[href^="#"]');if(!link)return;
      const id=link.getAttribute('href').slice(1);if(!scenes.some(scene=>scene.el.id===id))return;
      event.preventDefault();history.pushState(null,'',`#${id}`);goTo(id);
    });
    window.addEventListener('hashchange',()=>{if(!page.hidden)goTo(location.hash.slice(1));});
    C.register(player);mode();
    const initialRoute=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      initialRoutePending=false;if(!page.hidden)goTo(location.hash.slice(1));C.schedule();
    }));
    if(document.readyState==='complete')initialRoute();else window.addEventListener('load',initialRoute,{once:true});
    return player;
  };
})();
