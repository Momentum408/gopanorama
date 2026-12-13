const pdfBase=new URL('./pdf/',import.meta.url);
export async function readPlan(file,page=1){
  if(!file||file.size>25*1024*1024)throw Error('Choose a JPG, PNG or PDF under 25 MB.');
  let input,pdfDoc=null,pages=1;
  if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
    const pdf=await import(new URL('pdf.min.mjs',pdfBase).href);pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.mjs',pdfBase).href;
    pdfDoc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;pages=pdfDoc.numPages;
    if(page>pages||page<1){await pdfDoc.destroy();throw Error('Choose a page from 1 to '+pages+'.')}
    try{const p=await pdfDoc.getPage(page),raw=p.getViewport({scale:1}),viewport=p.getViewport({scale:Math.min(2,1400/Math.max(raw.width,raw.height))});
      input=document.createElement('canvas');input.width=Math.ceil(viewport.width);input.height=Math.ceil(viewport.height);
      await p.render({canvasContext:input.getContext('2d'),viewport}).promise;
    }finally{await pdfDoc.destroy()}
  }else{
    if(!['image/png','image/jpeg'].includes(file.type))throw Error('Choose a JPG, PNG or PDF.');
    input=await createImageBitmap(file);
  }
  const sheet=document.createElement('canvas');let ratio=Math.min(1,1350/Math.max(input.width,input.height)),data;
  do{sheet.width=Math.max(1,Math.round(input.width*ratio));sheet.height=Math.max(1,Math.round(input.height*ratio));const ctx=sheet.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,sheet.width,sheet.height);ctx.drawImage(input,0,0,sheet.width,sheet.height);data=sheet.toDataURL('image/jpeg',.73);ratio*=.75;
  }while(data.length>=550000 && sheet.width>100);
  input.close?.();if(data.length>=550000)throw Error('This plan is too large to save.');
  return {image:data,ratio:sheet.width/sheet.height,pages};
}

