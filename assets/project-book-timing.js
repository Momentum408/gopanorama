/* Hold each complete comparison before turning to the next. */
(function(root){
  function timeline(progress,reduced=false,count=4){
    const p=Math.max(0,Math.min(1,Number(progress)||0));
    const last=Math.max(0,Math.floor(count)-1);
    if(reduced)return {index:Math.round(p*last),phase:0,turning:false};
    const value=p*(last+.7),index=Math.min(last,Math.floor(value));
    const raw=index<last?Math.max(0,Math.min(1,(value-index-.7)/.3)):0;
    const phase=raw*raw*(3-2*raw);
    return {index,phase,turning:raw>0&&index<last};
  }
  if(typeof module==='object'&&module.exports)module.exports=timeline;
  else root.CenturyBookTimeline=timeline;
})(typeof window==='object'?window:this);
