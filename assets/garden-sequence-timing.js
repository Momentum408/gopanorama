/* All three scenes share one scroll clock, including overlapping dissolves. */
window.CenturyGardenTimeline = {
  clamp: value => Math.max(0,Math.min(1,value)),
  ease(start,end,value) { const t=this.clamp((value-start)/(end-start)); return t*t*(3-2*t); },
  build(durations) {
    let start=0;
    const scenes=durations.map(duration=>{
      // A 2.6-second full-opacity hold gives each phrase time to be read.
      const scene={start,duration,revealStart:duration-.45,revealEnd:duration+1.7,dissolveStart:duration+4.3,end:duration+5.8};
      start+=scene.dissolveStart;
      return scene;
    });
    return {scenes,total:scenes.at(-1).start+scenes.at(-1).end};
  },
  sample(timeline,time) {
    return timeline.scenes.map((scene,index)=>{
      const local=time-scene.start;
      return {
        local,video:this.clamp(local/scene.duration),
        reveal:this.ease(scene.revealStart,scene.revealEnd,local),
        dissolve:this.clamp((local-scene.dissolveStart)/1.5),
        opacity:local<0?0:index?this.ease(0,1.5,local):1,
        visible:local>=0 && local<=scene.end,
      };
    });
  }
};
