/* The sticky track scrubs the film and leaves room to see the finished garden. */
(() => {
  const video=document.getElementById('approach-timelapse');
  if(!video)return;
  const frame=video.closest('.approach-film');
  const track=frame.closest('.approach-film-track');
  const section=track.closest('#approach');
  const button=document.getElementById('approach-film-play');
  const range=document.getElementById('approach-film-range');
  const clock=document.getElementById('approach-film-time');
  const hint=document.getElementById('approach-film-hint');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=matchMedia('(max-width:760px), (pointer:coarse)');
  const supportsPinnedFilm = "IntersectionObserver" in window && CSS.supports("position", "sticky");
  const finalFrameHold = .2;
  let visible=false,wantPlayback=!motion.matches,scrolling=false;
  let lastProgress=null,pendingTime=null,seekFrame=0,idleTimer=0,playAttempt=0,starting=false;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const duration=()=>Number.isFinite(video.duration)?Math.max(0,video.duration-1/24):0;
  video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=false;

  function sync(){
    frame.dataset.playback=visible?(scrolling?'scrolling':(video.paused?'paused':'playing')):'offscreen';
    const time=pendingTime===null?video.currentTime:pendingTime,total=duration();
    range.value=String(total?Math.round(time/total*1000):0);
    range.setAttribute('aria-valuetext',`${Math.floor(time)} of ${Math.round(total)} seconds`);
    clock.textContent=`0:${String(Math.floor(time||0)).padStart(2,'0')}`;
    const label=video.error?'Retry':wantPlayback?(video.readyState<2?'Loading':'Pause'):'Play';
    if(button.textContent!==label)button.textContent=label;
    button.setAttribute('aria-label',`${label==='Loading'?'Pause':label} construction timelapse`);
    hint.textContent=section.classList.contains('approach-scrub')?'Scroll to build':'Construction timelapse';
  }
  function load(){
    if(video.dataset.src)window.CenturyFilmSource.load(video,compact.matches);
  }
  function pause(){
    playAttempt++;starting=false;
    if(!video.paused)video.pause();
  }
  function play(){
    if(!visible||document.hidden||!wantPlayback||scrolling||pendingTime!==null||video.seeking||video.readyState<2||video.error||starting||!video.paused)return;
    // Starting while the particle reveal hides the video can trigger a browser pause.
    if(frame.style.getPropertyValue('--form-opacity'))return;
    const attempt=++playAttempt;
    starting=true;
    const promise=video.play();
    if(promise&&promise.then)promise.then(()=>{
      if(attempt===playAttempt){starting=false;sync();}
    },()=>{
      if(attempt===playAttempt){starting=false;wantPlayback=false;sync();}
    });
    else starting=false;
  }
  function seek(){
    seekFrame=0;
    if(pendingTime===null||!duration()||video.seeking)return;
    const time=clamp(pendingTime,0,duration());pendingTime=null;
    if(Math.abs(video.currentTime-time)>.025){try{video.currentTime=time;}catch{pendingTime=time;}}
    sync();
    play();
  }
  function queueSeek(){if(!seekFrame)seekFrame=requestAnimationFrame(seek);}
  function stopScroll(){
    clearTimeout(idleTimer);idleTimer=0;scrolling=false;pendingTime=null;
    cancelAnimationFrame(seekFrame);seekFrame=0;
  }
  function ready(){
    if(video.readyState>=2)frame.classList.add('is-ready');
    if(video.readyState>=2)updateScrub();
    if(pendingTime!==null)queueSeek();else play();
    sync();
  }
  ['loadedmetadata','loadeddata','canplay','seeked'].forEach(name=>video.addEventListener(name,ready));
  frame.addEventListener('century:formed',ready);
  video.addEventListener('timeupdate',sync);
  video.addEventListener('pause',sync);
  video.addEventListener('ended',()=>{wantPlayback=false;sync();});
  video.addEventListener('error',()=>{wantPlayback=false;pause();sync();});
  button.addEventListener('click',()=>{
    wantPlayback=!wantPlayback;stopScroll();
    if(wantPlayback){load();if(video.error)video.load();if(video.ended || (duration() && video.currentTime>=duration()-.025))video.currentTime=0;play();}
    else pause();
    sync();
  });
  range.addEventListener('input',()=>{
    wantPlayback=false;stopScroll();pause();load();
    pendingTime=Number(range.value)/1000*duration();queueSeek();sync();
  });
  function updateScrub(){
    if(!visible || document.hidden || !section.classList.contains('approach-scrub'))return;
    const inset=parseFloat(getComputedStyle(frame).top);
    const runway=track.offsetHeight-frame.offsetHeight;
    if(!(runway>0) || !Number.isFinite(inset))return;
    const progress=clamp((inset-track.getBoundingClientRect().top)/(runway*(1-finalFrameHold)),0,1);
    if(lastProgress===null && progress===0){lastProgress=0;return;}
    if(progress===lastProgress || !duration())return;
    lastProgress=progress;
    scrolling=true;pause();
    pendingTime=progress*duration();queueSeek();
    clearTimeout(idleTimer);
    if(progress===1){
      wantPlayback=false;
    }else{
      idleTimer=setTimeout(()=>{scrolling=false;play();sync();},650);
    }
    sync();
  }
  function updateLayout(){
    section.classList.toggle('approach-scrub',supportsPinnedFilm && !motion.matches);
  }
  updateLayout();
  window.addEventListener('scroll',updateScrub,{passive:true});
  window.addEventListener('resize',updateScrub);
  if('IntersectionObserver' in window){
    const preload=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){load();preload.disconnect();}
    },{rootMargin:'350px'});
    preload.observe(frame);
    new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting&&entries[0].intersectionRatio>=.2;
      if(visible){load();updateScrub();play();}else{stopScroll();pause();}
      sync();
    },{threshold:[0,.2]}).observe(frame);
  }else{
    // Older browsers retain an ordinary, explicitly controlled inline film.
    visible=true;wantPlayback=false;load();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stopScroll();pause();}else{updateScrub();play();}
  });
  motion.addEventListener('change',()=>{
    stopScroll();pause();wantPlayback=!motion.matches;lastProgress=null;updateLayout();updateScrub();play();sync();
  });
  sync();
})();
