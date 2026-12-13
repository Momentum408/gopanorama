/* Fully buffer selected scroll films so seeking never depends on HTTP ranges. */
(() => {
  const bufferedSources=new Map();
  function buffer(source) {
    if(!bufferedSources.has(source)){
      const abort=new AbortController();
      const timeout=setTimeout(()=>abort.abort(),30000);
      const pending=fetch(source,{cache:'force-cache',signal:abort.signal})
        .then(response=>{if(!response.ok)throw new Error('Film download failed');return response.blob();})
        .then(blob=>URL.createObjectURL(new Blob([blob],{type:'video/mp4'})))
        .catch(error=>{bufferedSources.delete(source);throw error;})
        .finally(()=>clearTimeout(timeout));
      // One download/object URL is shared by the stage and detail player.
      bufferedSources.set(source,pending);
    }
    return bufferedSources.get(source);
  }
  window.CenturyFilmSource={load(video,compact){
    if(!video.dataset.src)return;
    const source=(!compact&&video.dataset.srcDesktop)||video.dataset.src;
    delete video.dataset.src;
    video.preload='auto';
    const attach=url=>{delete video.dataset.loading;video.src=url;video.load();};
    if(video.dataset.buffered!=='true'){attach(source);return;}
    video.dataset.loading='true';
    return buffer(source).then(attach,()=>attach(source));
  }};
})();
