/* A lightweight, reversible page turn. Native scrolling stays in charge. */
(() => {
  const section=document.getElementById('your-landscape');
  const book=document.getElementById('project-book-object');
  if(!section||!book)return;
  const pin=section.querySelector('.project-book-pin');
  const track=section.querySelector('.project-book-track');
  const pages=[...book.querySelectorAll('.book-pages > .book-page')];
  const turns=[...book.querySelectorAll('.book-turn')];
  const button=document.getElementById('project-book-play');
  const range=document.getElementById('project-book-range');
  const hint=document.getElementById('project-book-hint');
  const position=document.getElementById('project-book-position');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const short=matchMedia('(max-height:620px)');
  const stacked=matchMedia('(max-width:1024px) and (orientation:portrait)');
  const kinds=pages.filter((page,i)=>i%2===0).map(page=>page.dataset.bookKind);
  const spreadCount=kinds.length;
  const playbackDuration=(spreadCount-.3)*4800;
  let near=false,visible=false,scrollEnabled=false,progress=0,raf=0,playing=false,manual=false,lastStamp=0,lastY=window.scrollY,lastState='';
  const clamp=n=>Math.max(0,Math.min(1,n));
  section.querySelector('.project-book-controls').hidden=false;
  function render(){
    const state=window.CenturyBookTimeline(progress,reduced.matches,spreadCount);
    const key=`${state.index}:${state.turning}`;
    if(key!==lastState){
      pages.forEach((page,i)=>{
        const isLeft=i%2===0,index=Math.floor(i/2);
        const shown=index===(isLeft?state.index:state.index+(state.turning?1:0));
        page.style.visibility=shown?'visible':'hidden';page.setAttribute('aria-hidden',String(!shown));
      });
      turns.forEach((turn,i)=>{const active=state.turning&&i===state.index;turn.style.visibility=active?'visible':'hidden';turn.style.willChange=active?'transform':'auto';});
      lastState=key;
    }
    if(state.turning){
      const turn=turns[state.index];
      turn.style.transform=stacked.matches?`rotateX(${180*state.phase}deg)`:`rotateY(${-180*state.phase}deg)`;
      turn.style.setProperty('--fold-shade',String(Math.sin(Math.PI*state.phase)*.13));
    }
    range.value=String(Math.round(progress*1000));
    const shown=state.index+(state.phase>.5?1:0);
    range.setAttribute('aria-valuetext',`${kinds[shown]}, project ${shown+1} of ${spreadCount}`);
    position.textContent=`${kinds[shown]} · ${shown+1} / ${spreadCount}`;
    button.textContent=playing?'Pause':'Play';
    button.setAttribute('aria-label',`${playing?'Pause':'Play'} landscape transformations`);
    hint.textContent=scrollEnabled?'Scroll to turn the pages':'Play or drag to turn the pages';
  }
  function stop(){playing=false;lastStamp=0;cancelAnimationFrame(raf);raf=0;render();}
  function tick(stamp){
    raf=0;if(document.hidden)return;
    if(playing&&visible){
      if(lastStamp)progress=clamp(progress+Math.min(80,stamp-lastStamp)/playbackDuration);
      lastStamp=stamp;
      if(progress>=1){playing=false;lastStamp=0;}
    }else if(near&&scrollEnabled&&!manual){
      const travel=track.offsetHeight-pin.offsetHeight;
      progress=travel>0?clamp(-track.getBoundingClientRect().top/travel):0;
    }
    render();if(playing&&visible)queue();
  }
  function queue(){if(!raf)raf=requestAnimationFrame(tick);}
  function configure(){
    stop();scrollEnabled=!reduced.matches&&!short.matches&&'IntersectionObserver' in window;
    section.classList.toggle('is-scroll-book',scrollEnabled);manual=!scrollEnabled;queue();
  }
  button.addEventListener('click',()=>{
    if(playing){stop();return;}
    if(progress>=.999)progress=0;
    manual=true;playing=true;lastStamp=0;render();queue();
  });
  range.addEventListener('input',()=>{const next=Number(range.value)/1000;stop();manual=true;progress=next;render();});
  window.addEventListener('scroll',()=>{
    const y=window.scrollY,changed=Math.abs(y-lastY)>.5;lastY=y;
    if(!near||!scrollEnabled||document.hidden||!changed)return;
    playing=false;lastStamp=0;manual=false;queue();
  },{passive:true});
  window.addEventListener('resize',queue,{passive:true});
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      near=entries[0].isIntersecting;
      if(near){book.querySelectorAll('img').forEach(img=>{img.loading='eager';});queue();}
    },{rootMargin:'700px'}).observe(section);
    new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;
      if(visible)queue();else stop();
    }).observe(book);
  }else{near=true;visible=true;}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else queue();});
  window.addEventListener('pageshow',queue);
  reduced.addEventListener('change',configure);short.addEventListener('change',configure);
  stacked.addEventListener('change',render);
  configure();render();
})();
