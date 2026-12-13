(() => {
  const menu=document.querySelector('.menu-toggle');
  const navigation=document.getElementById('work-mobile-nav');
  function setMenu(open){navigation.hidden=!open;menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close menu':'Open menu');}
  menu.addEventListener('click',()=>setMenu(navigation.hidden));
  navigation.addEventListener('click',()=>setMenu(false));
  document.addEventListener('click',event=>{if(!navigation.hidden&&!navigation.contains(event.target)&&!menu.contains(event.target))setMenu(false);});
  matchMedia('(min-width:761px)').addEventListener('change',()=>setMenu(false));
  const links=[...document.querySelectorAll('[data-image]')];
  const dialog=document.getElementById('work-lightbox');
  const photo=document.getElementById('lightbox-image');
  const title=document.getElementById('lightbox-title');
  const description=document.getElementById('lightbox-description');
  const project=document.getElementById('lightbox-project');
  const position=document.getElementById('lightbox-position');
  let selected=0,opener=null;
  function show(index){
    selected=(index+links.length)%links.length;
    const link=links[selected],figure=link.closest('figure');
    photo.src=link.href;photo.alt=link.querySelector('img').alt;
    title.textContent=figure.querySelector('h3').textContent;
    description.textContent=figure.querySelector('figcaption p').textContent;
    project.textContent=link.dataset.project;
    position.textContent=`${selected+1} of ${links.length}`;
  }
  links.forEach((link,index)=>link.addEventListener('click',event=>{
    if(typeof dialog.showModal!=='function'||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();opener=link;show(index);dialog.showModal();
    dialog.querySelector('.lightbox-close').focus({preventScroll:true});
  }));
  dialog.querySelector('.lightbox-close').addEventListener('click',()=>dialog.close());
  dialog.querySelector('[data-gallery-prev]').addEventListener('click',()=>show(selected-1));
  dialog.querySelector('[data-gallery-next]').addEventListener('click',()=>show(selected+1));
  dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
  });
  document.addEventListener('keydown',event=>{
    if(dialog.open&&(event.key==='ArrowRight'||event.key==='ArrowLeft')){event.preventDefault();show(selected+(event.key==='ArrowRight'?1:-1));}
    else if(event.key==='Escape'&&!navigation.hidden){setMenu(false);menu.focus();}
  });
})();
