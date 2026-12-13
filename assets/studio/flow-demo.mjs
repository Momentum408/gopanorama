import {VIEWS,STAGES,remainingRegenerations,validElements} from './flow-catalog.mjs';
const key='century.yardstudio.guided-demo.v2';
const source='/assets/studio/sample-blueprint.jpg?v=go-panorama-landscaping';
const photos=['/assets/studio/reference-garden.webp','/assets/studio/reference-lounge.webp','/assets/studio/reference-dining.webp','/assets/studio/reference-dining.webp','/assets/studio/reference-beds.webp','/assets/studio/reference-garden.webp'];
const elements=['lawn','stone','gravel','shrubs','grasses','dining','lounge','raised-beds'];
const timeline=()=>Object.fromEntries(STAGES.map((s,i)=>[s.id,{status:i<2?'complete':i===2?'in_progress':'upcoming',notes:'',date:'',amount:null}]));
export function demoApi(role){
 let data;try{data=JSON.parse(sessionStorage.getItem(key))}catch{}
 const persist=()=>sessionStorage.setItem(key,JSON.stringify(data));
 const init=()=>{data={project:{id:'demo-project',name:'The Willow Garden · sample',sourceKind:'blueprint',sourceUrl:source,elements:[],status:'design',selectedRender:null,successfulRuns:0,regenerationsRemaining:2,activeRun:null,timeline:{},notes:'A welcoming garden for dining and relaxing.',createdAt:Date.now(),updatedAt:Date.now()},runs:[],updates:[],assets:[],brochures:[]};persist()};
 const newRun=(ids,adjustments='',baseRenderId=null)=>{const id='demo-run-'+data.runs.length;const run={id,status:'building',elements:ids,mode:'views',adjustments,baseRenderId,summary:'One sample garden with warm limestone, natural timber and layered planting.',planStatus:'pending',renders:VIEWS.map((l,i)=>({id:id+'-'+i,run_id:id,slot:i,status:'pending',url:null,layout:l}))};data.runs.unshift(run);data.project.activeRun=id;data.project.elements=ids;return run};
 if(!data)init();
 if(role==='admin'&&data.project.status==='design'&&!data.runs.length){const r=newRun(elements);r.renders.forEach((s,i)=>Object.assign(s,{status:'ready',url:photos[i]}));r.status='ready';r.planStatus='ready';Object.assign(data.project,{successfulRuns:1,activeRun:null,status:'project',selectedRender:r.renders[0].id,timeline:timeline()});persist()}
 return async(path,body)=>{
  if(path.includes('yard-account'))return {user:{name:role==='admin'?'Sample project team':'Sample customer',email:role==='admin'?'team@example.test':'customer@example.test',admin:role==='admin',auth:'demo'},emailEnabled:true,renderEnabled:true};
  if(path.includes('yard-quotes'))return {ok:true};
  if(!body){if(new URL(path,location.origin).searchParams.has('id'))return structuredClone(data);return {quotes:[],projects:[{id:data.project.id,name:data.project.name,status:data.project.status,owner_email:'customer@example.test',updated_at:Date.now(),client_name:'Sample customer',timeline:data.project.timeline}],clients:[{email:'customer@example.test',name:'Sample customer'}]}}
  const p=data.project;
  if(body.action==='create'){init();Object.assign(data.project,{name:body.name,sourceKind:body.sourceKind,sourceUrl:body.source.data,notes:body.notes});persist();return {id:data.project.id}}
  if(body.action==='start'){if(p.activeRun)return {runId:p.activeRun};if(!validElements(body.elements))throw Error('Choose up to 8 elements.');if(p.successfulRuns>=3)throw Error('Both regenerations have been used.');const r=newRun(body.elements,body.adjustments||'',body.baseRenderId||null);persist();return {runId:r.id}}
  if(body.action==='plan'){await new Promise(r=>setTimeout(r,650));data.runs.find(r=>r.id===body.runId).planStatus='ready'}
  if(body.action==='render'){const active=data.runs.find(r=>r.id===body.runId);if(body.slot!==0&&active.renders[0].status!=='ready')throw Error('Create the overhead layout first.');await new Promise(r=>setTimeout(r,900));const run=data.runs.find(r=>r.id===body.runId);Object.assign(run.renders[body.slot],{status:'ready',url:photos[body.slot]});if(run.renders.every(r=>r.status==='ready')&&run.status!=='ready'){run.status='ready';p.successfulRuns++;p.regenerationsRemaining=remainingRegenerations(p.successfulRuns);p.activeRun=null}}
  if(body.action==='select'){const selected=data.runs.find(r=>r.renders.some(v=>v.id===body.renderId));p.elements=[...selected.elements];p.selectedRender=body.renderId;p.status='project';p.timeline=timeline()}
  if(body.action==='comment'){const id='demo-file-'+data.assets.length;if(body.file)data.assets.push({id,url:body.file.data,name:body.file.name,mime:body.file.data.split(';')[0].slice(5)});data.updates.push({id:'demo-comment-'+data.updates.length,stage:body.stage,author_name:role==='admin'?'Project team':'Sample customer',author_role:role,text:body.text,asset_id:body.file?id:null,created_at:Date.now()})}
  if(body.action==='stage'){if(role!=='admin')throw Error('Administrator access is required.');const i=STAGES.findIndex(s=>s.id===body.stage);if(body.status==='complete'&&STAGES.slice(2,i).some(s=>p.timeline[s.id].status!=='complete'))throw Error('Complete earlier stages first.');if(body.stage==='quote'&&body.status==='complete'&&!body.amount)throw Error('Add the quote amount.');if(body.stage==='complete'&&body.status==='complete'&&!data.updates.some(u=>['review','complete'].includes(u.stage)&&u.asset_id&&u.author_role==='admin'))throw Error('Add a finished-garden photo first.');p.timeline[body.stage]={status:body.status,notes:body.notes,date:body.date,amount:body.amount};if(body.status==='complete'&&STAGES[i+1])p.timeline[STAGES[i+1].id].status='in_progress';if(body.stage==='complete'&&body.status==='complete')p.status='completed'}
  if(body.action==='brochure'){if(p.status!=='completed')throw Error('Complete the project first.');data.brochures=[{id:'demo-customer',kind:'customer'},{id:'demo-portfolio',kind:'portfolio'}]}
  persist();return {ok:true};
 };
}
