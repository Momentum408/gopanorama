/* Centered script is drawn through SVG masks; mobile retains its clean dissolve. */
(() => {
  let drawingId = 0;
  const svgNS = 'http://www.w3.org/2000/svg';
  const svgNode = (name, attributes = {}) => {
    const node = document.createElementNS(svgNS,name);
    for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
    return node;
  };
  const ease = (start, end, value) => {
    const t = Math.max(0, Math.min(1, (value-start)/(end-start)));
    return t*t*(3-2*t);
  };
  window.createLetterEnding = ({pin, video, slot, band}) => {
    const page = pin.closest('main');
    const lines = Array.from(band.querySelectorAll('p'));
    const words = lines.map(line => line.textContent.trim());
    const desktop = window.matchMedia('(min-width:761px)');
    const drawings = [];
    const strokes = [];
    const scene = document.createElement('div');
    scene.className = 'letter-ending-scene';
    scene.setAttribute('aria-hidden','true');
    pin.prepend(scene);
    lines.forEach((line,index) => {
      const layers = ['word-depth','word-outline word-outline--black','word-outline word-outline--gold','word-face'].map((name,n) => {
        const span = document.createElement('span');
        span.className = name;
        span.textContent = words[index];
        span.setAttribute('aria-hidden','true');
        return span;
      });
      const accessible = document.createElement('span');
      accessible.className = 'sr-only';
      accessible.textContent = words[index];
      line.replaceChildren(accessible,...layers);
      const shape = window.CenturyHandwriting?.[words[index]];
      if (!shape) return;
      line.classList.add('has-handwriting');
      const maskId = `century-ink-${++drawingId}`;
      const [x,y,width,height] = shape.viewBox;
      const svg = svgNode('svg',{class:'handwriting-word',viewBox:shape.viewBox.join(' '),'aria-hidden':'true',focusable:'false'});
      svg.style.width = `${width/shape.units}em`;
      svg.style.height = `${height/shape.units}em`;
      const defs = svgNode('defs');
      const mask = svgNode('mask',{id:maskId,maskUnits:'userSpaceOnUse',x,y,width,height,'mask-type':'luminance'});
      const ink = svgNode('g',{mask:`url(#${maskId})`});
      for (const glyph of shape.glyphs) {
        const brush = svgNode('path',{d:glyph.d,pathLength:1,fill:'white','fill-opacity':0,stroke:'white','stroke-width':shape.units*.048,'stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':1,'stroke-dashoffset':1});
        mask.append(brush);
        strokes.push({node:brush,weight:glyph.weight,start:0,end:0});
        for (const [stroke,width] of [['#070d09',.032],['#d4b573',.014]]) {
          ink.append(svgNode('path',{d:glyph.d,fill:'#fff6df',stroke,'stroke-width':shape.units*width,'stroke-linejoin':'round','paint-order':'stroke fill'}));
        }
      }
      defs.append(mask); svg.append(defs,ink); line.append(svg);
      drawings.push({line,shape});
    });
    const totalWeight = strokes.reduce((sum,stroke)=>sum+stroke.weight,0);
    let writtenWeight = 0;
    for (const stroke of strokes) {
      stroke.start = writtenWeight/totalWeight*.82;
      stroke.end = Math.min(1,stroke.start+.18);
      writtenWeight += stroke.weight;
    }
    let latest = -1, staticMode = false, pending = 0, fitted = false;
    const cssValues = new WeakMap();
    function css(element,name,value) {
      let values = cssValues.get(element);
      if (!values) { values={}; cssValues.set(element,values); }
      if (values[name] !== value) { element.style.setProperty(name,value); values[name]=value; }
    }
    function fitTypography() {
      if (fitted || page?.hidden) return;
      const width = band.clientWidth;
      if (!width) return;
      const style = getComputedStyle(band);
      const paddingX = parseFloat(style.paddingLeft)+parseFloat(style.paddingRight);
      const paddingY = parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
      const gap = parseFloat(style.rowGap)||0;
      const available = Math.max(80,width-paddingX-2);
      if (desktop.matches && drawings.length === lines.length) {
        const widest = Math.max(...drawings.map(({shape})=>shape.viewBox[2]/shape.units));
        const size = Math.min(132,window.innerHeight*.17,Math.min(860,window.innerWidth*.66,available)/widest);
        lines.forEach(line=>{line.style.fontSize=size.toFixed(2)+'px';});
        fitted = true;
        return;
      }
      lines.forEach(line => { line.style.fontSize='100px'; });
      const sizes = lines.map(line => available/Math.max(1,line.getBoundingClientRect().width)*100);
      const header = pin.querySelector('.gallery-heading')?.offsetHeight||0;
      const controls = pin.querySelector('.gallery-controls')?.offsetHeight||0;
      const edge = Math.max(header+38,controls+38);
      const room = Math.max(48,Math.max(90,window.innerHeight-edge*2)-paddingY-gap*(lines.length-1));
      const scale = Math.min(1,room/sizes.reduce((sum,size)=>sum+size*1.02,0));
      lines.forEach((line,index) => { line.style.fontSize=(sizes[index]*scale).toFixed(2)+'px'; });
      fitted = true;
    }
    function paint() {
      pending = 0;
      if (document.hidden || page?.hidden) return;
      const progress = Math.max(0,latest);
      const dissolve = ease(0,1,progress);
      const handwriting = desktop.matches && drawings.length === lines.length;
      const visible = staticMode ? 1 : handwriting ? ease(0,.16,progress) : dissolve;
      fitTypography();
      // Complementary opacity produces one clean dissolve, including when
      // scrolling backwards. Neither layer jumps or waits for playback to end.
      css(video,'opacity',staticMode?'':String(1-dissolve));
      css(band,'--letter-type-opacity',visible.toFixed(4));
      css(pin,'--letter-scene-opacity',staticMode?'0':dissolve.toFixed(4));
      if (handwriting) for (const stroke of strokes) {
        const amount = staticMode ? 1 : ease(stroke.start,stroke.end,progress);
        css(stroke.node,'stroke-dashoffset',(1-amount).toFixed(4));
        css(stroke.node,'fill-opacity',ease(.55,1,amount).toFixed(4));
      }
      pin.classList.toggle('letter-ending-active',!staticMode && progress>0);
      pin.classList.toggle('letter-ending-complete',!staticMode && progress>=.999);
      slot.setAttribute('aria-hidden',String(!staticMode && progress<=.02));
    }
    function schedule() { if (!pending) pending=requestAnimationFrame(paint); }
    function resetLayout() { fitted=false; schedule(); }
    new ResizeObserver(resetLayout).observe(pin);
    window.addEventListener('resize',resetLayout,{passive:true});
    desktop.addEventListener('change',resetLayout);
    document.fonts?.ready.then(resetLayout);
    document.addEventListener('visibilitychange',schedule);
    video.addEventListener('seeked',schedule);
    video.addEventListener('loadeddata',schedule);
    return {
      prepare:fitTypography,
      update(progress,reduced) {
        const next = Math.max(0,Math.min(1,progress));
        if (next===latest && reduced===staticMode) return;
        latest=next; staticMode=reduced;
        // The slot is centered absolutely, so opening it never changes scroll geometry.
        css(slot,'--word-track',(reduced||next>0)?'1fr':'0fr');
        css(slot,'--word-open',(reduced||next>0)?'1':'0');
        schedule();
      }
    };
  };
})();
