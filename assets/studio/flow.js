import {ELEMENTS,STAGES} from './flow-catalog.mjs';
import {readPlan} from './blueprint.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const params=new URLSearchParams(location.search),demo=['customer','admin'].includes(params.get('demo'))?params.get('demo'):null;
if(params.has('pitch'))location.replace('yard-editor.html'+location.search);
let api=async(path,body)=>{const r=await fetch(path,{cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});let d;try{d=await r.json()}catch{throw Error('The server did not respond. Please try again.')}if(!r.ok)throw Object.assign(Error(d.error||'Could not finish this request.'),{status:r.status});return d};
if(demo){api=(await import('./flow-demo.mjs?v=go-panorama-landscaping')).demoApi(demo);$('#demo-banner').hidden=false;$('#demo-banner').innerHTML=`<span>Test preview · Simulated projects and sample images. No emails or paid renders.</span><span><a href="?demo=${demo==='admin'?'customer':'admin'}">Switch to ${demo==='admin'?'customer':'administrator'}</a> · <a href="yard-studio.html">Leave preview</a></span>`}
let portal=params.get('portal')==='admin'||demo==='admin'?'admin':'client',dashboardTimer,dashboardData=null;
let profile=null,account=null,current=null,selected=[],chosen=null,view='upload',stage='quote',busy=false,upload=null,uploadFile=null,page=1,projectName='',projectNotes='',sourceKind='blueprint',pollTimer;
const icons={sprout:'M12 25V12M12 17C1 17 3 5 3 5s10 0 9 12Zm0-5C12 3 24 3 24 3s1 10-12 9Z',stone:'M2 5h11v8H2zM16 5h10v8H16zM2 16h8v9H2zM13 16h13v9H13z',gravel:'M5 7l4-2 2 4-4 3-3-2ZM18 6l5 1 2 5-5 1-3-3ZM8 18l5-1 2 5-4 3-5-2ZM22 20l3-1 2 4-4 2Z',leaf:'M7 24C0 9 15 2 26 4 26 19 17 27 7 24ZM6 26 22 8',grass:'M14 27C14 15 6 8 2 10M14 27C7 20 3 20 1 21M14 27C11 13 12 5 14 1M14 27C18 14 23 7 27 8M14 27C22 20 25 20 29 21',tree:'M14 29V16M9 20h-5C-2 14 3 8 7 9 6-3 23-1 23 9 33 12 28 21 21 21h-3',light:'M14 29V14M8 14h12L17 5h-6ZM7 2 4 0M22 2l3-2M3 11H0M28 11h3',dining:'M3 9h24v9H3zM6 18v11M24 18v11M8 4V0M21 4V0M8 27v-5M21 27v-5',chair:'M4 4h15v13H4zM4 17h23v6H4zM7 23v6M24 23v6M27 14v9',pergola:'M2 5h26M4 5v23M25 5v23M2 9h26M8 2v10M14 2v10M20 2v10',deck:'M2 4h26v22H2zM2 10h26M2 16h26M2 22h26M11 4v6M20 10v6M9 16v6',bed:'M2 16h26v12H2zM7 16V6M7 10 2 7M7 8l5-5M21 16V4M21 10l5-5M21 7 17 2',kitchen:'M2 14h26v14H2zM3 7h24v7H3zM7 7V3M13 7V3M19 7V3M15 15v13M4 19h6',fire:'M14 2C16 9 25 11 21 20 18 27 6 26 6 17 6 12 10 9 10 7c0 6 4 6 4-5ZM4 27h22',water:'M14 1C10 8 3 14 4 20c1 11 21 10 21-1 0-6-8-13-11-18ZM9 20c0 3 3 5 6 5',fence:'M3 28V5l4-4 4 4v23M18 28V5l4-4 4 4v23M0 11h29M0 22h29',flower:'M14 28V17M14 22l-6-4M14 24l7-5M14 4C5-5 0 9 8 11 0 20 14 24 15 16c8 9 16-4 8-7 7-8-8-13-9-5Z',path:'M3 23h8v5H3zM11 14h9v6h-9zM18 3h9v6h-9z',play:'M3 28 12 2h5l10 26M8 14h13M9 22h12M14 14v8M3 28h24',drop:'M14 1C10 8 3 14 4 20c1 11 21 10 21-1 0-6-8-13-11-18ZM11 29V15M17 29V15',upload:'M15 21V3M8 10l7-7 7 7M3 20v8h24v-8',hammer:'M3 3h15l8 7-5 5-7-7-4 3-7-3ZM15 10 4 27l5 3 11-17',rake:'M16 2 8 26M5 24l14 5M4 22l-2 7M9 24l-2 7M14 25l-2 7M19 27l-2 5',ruler:'M3 3h8v26H3zM4 8h4M4 13h3M4 18h4M4 23h3'};
const icon=name=>`<svg viewBox="0 0 30 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]||icons.leaf}"/></svg>`;
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').hidden=true,6500)}
function modal(title,html,wide=false){$('#modal-title').textContent=title;$('#modal-body').innerHTML=html;$('#modal').classList.toggle('image-modal',wide);if(!$('#modal').open)$('#modal').showModal()}
$('#modal-close').onclick=()=>$('#modal').close();
function progress(n){$('#steps').innerHTML=['Your yard','Your design','Your project'].map((s,i)=>`<div class="step ${i+1===n?'active':i+1<n?'done':''}" ${i+1===n?'aria-current="step"':''}><span>${i+1<n?'✓':i+1}</span>${s}</div>`).join('')}
function setView(v){view=v;clearTimeout(pollTimer);clearTimeout(dashboardTimer);$('#steps').hidden=false;render();window.scrollTo({top:0,behavior:'instant'})}
function showAccount(mode=portal){
 if(profile){
  modal('Your account',`<p>Signed in as <strong>${esc(profile.email)}</strong></p>
   <p class="muted">${profile.admin?'Project administrator':'Client account'}</p>
   <div class="auth-links">${profile.auth==='email' && account?.emailEnabled?'<button class="primary" id="account-password">Change password</button>':''}
   <button class="secondary" id="signout">Sign out</button></div>`);
  $('#account-password')?.addEventListener('click',()=>showSignInForm(mode,'reset',profile.email));
  $('#signout').onclick=async()=>{
   if(demo){location.href='yard-studio.html';return}
   if(profile.auth==='chatgpt'){location.href='/signout-with-chatgpt?return_to='+encodeURIComponent('/yard-studio.html?portal='+mode);return}
   await api('/api/yard-account',{action:'signout'});
   location.href='yard-studio.html?portal='+mode;
  };
  return;
 }
 showSignInForm(mode);
}

function showSignInForm(mode, action='login', email='', message=''){
 const login=action==='login', reset=action==='reset', admin=mode==='admin';
 const title=login?(admin?'Admin Login':'Client Portal'):reset?'Reset your password':admin?'Set up admin sign-in':'Set up your account';
 const intro=login?(admin?'Sign in with your administrator email and password.':'Sign in to view your projects and quote requests.'):reset?'Open the link in your email to choose a new password.':'Open the verification email to create your password.';
 const submit=login?'Sign in':reset?'Email me a reset link':'Email me a verification link';
 modal(title,`<p>${intro}</p>
  <form id="portal-auth" method="post">
   ${action==='signup'?'<label class="input-label">Your name<input name="name" autocomplete="name" maxlength="80" required></label>':''}
   <label class="input-label">Email address<input name="email" type="email" autocomplete="username" maxlength="254" value="${esc(email)}" required></label>
   ${login?'<label class="input-label">Password<input name="password" type="password" autocomplete="current-password" maxlength="256" required></label>':''}
   <button class="primary" type="submit" ${!login && !account?.emailEnabled?'disabled':''}>${submit}</button>
   <p id="auth-status" role="status">${esc(message||(!login && !account?.emailEnabled?'Email verification is temporarily unavailable.':''))}</p>
  </form>
  <div class="auth-links">${login?`<button type="button" class="text-button" data-auth="signup">${admin?'Create your password':'Create account'}</button><button type="button" class="text-button" data-auth="reset">Forgot password?</button>`:'<button type="button" class="text-button" data-auth="login">Back to sign in</button>'}</div>`);
 const form=$('#portal-auth'), status=$('#auth-status');
 $$('[data-auth]').forEach(button=>button.onclick=()=>showSignInForm(mode,button.dataset.auth,form.elements.email.value));
 form.onsubmit=async event=>{
  event.preventDefault();
  const button=form.querySelector('[type=submit]');button.disabled=true;status.textContent='';
  try{
   const result=await api('/api/yard-account',{action,portal:mode,...Object.fromEntries(new FormData(form))});
   if(login){
    form.elements.password.value='';
    await enterAccount(mode);
   }else{
    status.textContent=result.message;
   }
  }catch(error){status.textContent=error.message}
  finally{button.disabled=false}
 };
}

async function enterAccount(mode){
 account=await api('/api/yard-account');
 profile=account.user;
 if(!profile)throw Error('Your session could not be opened. Allow cookies for this site and sign in again.');
 $('#account').hidden=false;
 $('#modal-body').replaceChildren();
 $('#modal').close();
 if(upload && !params.has('portal') && mode==='client')renderUpload();
 else openPortal(mode);
}

function showVerification(mode,token){
 modal('Create your password',`<p id="password-hint">Use at least 8 characters. Saving signs you in and replaces any previous password for this account.</p>
  <form id="save-password" method="post">
   <label class="input-label">Create password<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="256" aria-describedby="password-hint" required></label>
   <label class="input-label">Confirm password<input name="confirmation" type="password" autocomplete="new-password" minlength="8" maxlength="256" required></label>
   <button class="primary" type="submit">Save password and sign in</button>
   <p id="password-status" role="status"></p>
  </form>`);
 const form=$('#save-password'), button=form.querySelector('button'), status=$('#password-status');
 const {password,confirmation}=form.elements;
 form.oninput=()=>{confirmation.setCustomValidity('');status.textContent=''};
 form.onsubmit=async event=>{
  event.preventDefault();
  if(password.value!==confirmation.value){
   confirmation.setCustomValidity('The passwords must match.');confirmation.reportValidity();return;
  }
  button.disabled=true;
  try{
   await api('/api/yard-account',{action:'verify',token,password:password.value,confirmation:confirmation.value});
  }catch(error){
   if(error.status===400){
    history.replaceState(null,'',location.pathname+location.search);
    account=await api('/api/yard-account').catch(()=>account);
    showSignInForm(mode,'signup','',error.message);
   }else{status.textContent=error.message;button.disabled=false}
   return;
  }
  password.value='';confirmation.value='';
  history.replaceState(null,'',location.pathname+location.search);
  try{await enterAccount(mode)}
  catch{showSignInForm(mode,'login','','Your password was saved. Sign in to open your account.')}
 };
}

$('#account').onclick=()=>showAccount();
$('#my-projects').onclick=()=>openPortal('client');
$('#admin-projects').onclick=()=>openPortal('admin');
function openPortal(mode){
 portal=mode;const url=new URL(location.href);url.searchParams.set('portal',mode);history.replaceState(null,'',url.pathname+url.search);
 clearTimeout(dashboardTimer);
 if(!profile){renderUpload();showAccount(mode);return}
 if(mode==='admin'&&!profile.admin){modal('Admin Login','<p>Your account has client access. Sign in with an authorized administrator email to manage all clients and projects.</p><button class="secondary" id="switch-admin">Switch account</button>');$('#switch-admin').onclick=()=>showSignInForm('admin');return}
 openProjects(mode==='admin');
}
const projectStatus=p=>p.status==='completed'?'Completed':p.status==='design'?(p.active_run?'Rendering design':'In design'):'In progress';
const projectStage=p=>p.status==='design'?STAGES[1]:STAGES.find(s=>p.timeline?.[s.id]?.status==='in_progress')||(p.status==='completed'?STAGES.at(-1):STAGES[2]);
const quoteStatus={new:'New request',contacted:'Contacted',quoted:'Quote provided',closed:'Closed'};
function quoteCards(quotes,admin=false){return quotes.map(q=>`<article class="quote-card"><div class="head-row"><div><span class="status-badge">${quoteStatus[q.status]||'New request'}</span><h3>${esc(q.name)}</h3></div><small>${new Date(q.created_at).toLocaleDateString()}</small></div><div class="quote-contact"><a href="mailto:${esc(q.email)}">${esc(q.email)}</a><a href="tel:${q.phone.replace(/[^+0-9]/g,'')}">${esc(q.phone)}</a></div><p class="quote-description">${esc(q.description)}</p>${admin?`<p class="muted">${q.verified_at?'Email verified':'Email not yet verified'}</p><label class="input-label">Request status<select data-quote-status="${esc(q.id)}" aria-label="Request status for ${esc(q.name)}">${Object.entries(quoteStatus).map(([value,label])=>`<option value="${value}" ${value===q.status?'selected':''}>${label}</option>`).join('')}</select></label>`:''}${q.project_id?`<button class="secondary" data-quote-project="${esc(q.project_id)}">View linked project</button>`:''}</article>`).join('')}
function bindQuoteCards(admin=false){
 $$('[data-quote-project]').forEach(b=>b.onclick=()=>openProject(b.dataset.quoteProject,admin));
 $$('[data-quote-status]').forEach(input=>input.onchange=async()=>{const prior=dashboardData.quotes.find(q=>q.id===input.dataset.quoteStatus);input.disabled=true;try{await api('/api/yard-quotes',{action:'status',id:input.dataset.quoteStatus,status:input.value});prior.status=input.value;adminCards();toast('Quote request updated.')}catch(e){input.value=prior.status;toast(e.message)}finally{input.disabled=false}});
}
function adminCards(){
 const search=($('#project-search').value||'').trim().toLowerCase(),client=$('#client-filter').value,status=$('#status-filter').value;
 const projects=dashboardData.projects.filter(p=>(!client||p.owner_email===client)&&(!status||(status==='current'?p.status!=='completed':p.status===status))&&(!search||[p.name,p.owner_email,p.client_name].join(' ').toLowerCase().includes(search)));
 $('#project-count').textContent=projects.length+' '+(projects.length===1?'project':'projects')+' shown';
 $('#project-cards').innerHTML=projects.map(p=>{const stage=projectStage(p),date=p.timeline?.[stage.id]?.date;return `<button class="project-tile" data-open="${esc(p.id)}"><span class="status-badge">${projectStatus(p)}</span><h3>${esc(p.name)}</h3><strong class="client-name">${esc(p.client_name||p.owner_email)}</strong>${p.client_name?`<small>${esc(p.owner_email)}</small>`:''}<div class="project-stage"><span>${esc(stage.label)}</span><small>${date?'Target: '+esc(date):'No target date set'}</small></div><small>Updated ${new Date(p.updated_at).toLocaleString()}</small><span class="manage-label">Manage project</span></button>`}).join('')||'<div class="empty">No projects match these filters. New client projects appear here automatically.</div>';
 $$('[data-open]').forEach(b=>b.onclick=()=>openProject(b.dataset.open,true));
 const quotes=(dashboardData.quotes||[]).filter(q=>(!client||q.email===client)&&(!search||[q.name,q.email,q.phone,q.description].join(' ').toLowerCase().includes(search)));
 $('#quote-count').textContent=quotes.length+' '+(quotes.length===1?'request':'requests');
 $('#quote-cards').innerHTML=quoteCards(quotes,true)||'<div class="empty">Quote requests will appear here when a visitor submits the contact sheet.</div>';bindQuoteCards(true);
}
function renderAdminDashboard(){
 const projects=dashboardData.projects;$('#steps').hidden=true;
 $('#app').innerHTML=`<div class="head-row"><div><p class="eyebrow">Panorama Yard Studio · Administration</p><h1>All clients. Every project.</h1><p class="subcopy">Manage each garden from the first blueprint through design, quote, construction and completion.</p></div><button class="secondary" id="refresh-dashboard">Refresh projects</button></div><div class="dashboard-stats"><div><strong>${dashboardData.clients.length}</strong><span>Clients</span></div><div><strong>${projects.filter(p=>p.status!=='completed').length}</strong><span>Current projects</span></div><div><strong>${projects.filter(p=>p.status==='completed').length}</strong><span>Completed</span></div></div><div class="dashboard-filters"><label class="input-label">Search clients or projects<input id="project-search" type="search" placeholder="Client name, email or project"></label><label class="input-label">Client<select id="client-filter"><option value="">All clients</option>${dashboardData.clients.map(c=>`<option value="${esc(c.email)}">${esc(c.name||c.email)}${c.name?' · '+esc(c.email):''}</option>`).join('')}</select></label><label class="input-label">Projects<select id="status-filter"><option value="">All projects</option><option value="current">Current projects</option><option value="design">In design</option><option value="project">In progress</option><option value="completed">Completed</option></select></label></div><div class="dashboard-sync"><span id="project-count"></span><span id="dashboard-sync" role="status">Live project records · Refreshes every 20 seconds</span></div><div class="project-grid" id="project-cards"></div><section class="quote-section"><div class="head-row"><div><p class="eyebrow">From your website</p><h2>Quote requests</h2></div><span id="quote-count" class="muted"></span></div><div class="project-grid" id="quote-cards"></div></section>`;
 $('#project-search').oninput=adminCards;$('#client-filter').onchange=adminCards;$('#status-filter').onchange=adminCards;$('#refresh-dashboard').onclick=()=>refreshDashboard();adminCards();
}
async function refreshDashboard(){
 clearTimeout(dashboardTimer);
 if(view!=='admin')return;
 try{const data=await api('/api/yard-projects?admin=1');if(view!=='admin')return;const filter=$('#client-filter').value;dashboardData=data;$('#client-filter').innerHTML='<option value="">All clients</option>'+data.clients.map(c=>`<option value="${esc(c.email)}">${esc(c.name||c.email)}${c.name?' · '+esc(c.email):''}</option>`).join('');$('#client-filter').value=filter;const counts=[data.clients.length,data.projects.filter(p=>p.status!=='completed').length,data.projects.filter(p=>p.status==='completed').length];$$('.dashboard-stats strong').forEach((e,i)=>e.textContent=counts[i]);adminCards();$('#dashboard-sync').textContent='Updated '+new Date().toLocaleTimeString()+' · Refreshes every 20 seconds'}catch(e){if(view==='admin' && e.status===401){view='upload';profile=null;dashboardData=null;$('#account').hidden=true;renderUpload();showSignInForm('admin','login','','Your session expired. Sign in to continue.');return}if(view==='admin')$('#dashboard-sync').textContent='Could not refresh. Your saved projects are safe. Try Refresh projects.'}
 if(view==='admin')dashboardTimer=setTimeout(refreshDashboard,20000);
}
async function openProjects(admin){
 if(!profile){showAccount(admin?'admin':'client');return}
 clearTimeout(pollTimer);clearTimeout(dashboardTimer);
 try{const r=await api('/api/yard-projects'+(admin?'?admin=1':''));
  if(admin){view='admin';dashboardData=r;renderAdminDashboard();dashboardTimer=setTimeout(refreshDashboard,20000);return}
  $('#steps').hidden=false;progress(3);view='list';$('#app').innerHTML=`<div class="head-row"><div><p class="eyebrow">Client Portal</p><h1>Your garden projects.</h1></div><button class="primary" id="new-project">New project</button></div><div class="project-grid">${r.projects.map(p=>`<button class="project-tile" data-open="${esc(p.id)}"><span class="status-badge">${projectStatus(p)}</span><h3>${esc(p.name)}</h3><small>Updated ${new Date(p.updated_at).toLocaleDateString()}</small></button>`).join('')||'<div class="empty">Your first garden project starts with a blueprint or aerial photo.</div>'}</div><section class="quote-section"><div class="head-row"><h2>Your quote requests</h2><a class="secondary" href="contact.html">Request a Quote</a></div><div class="project-grid">${quoteCards(r.quotes||[])||'<div class="empty">Tell our team about your project when you’re ready for a quote.</div>'}</div></section>`;bindQuoteCards();$('#new-project').onclick=()=>{current=null;upload=null;selected=[];setView('upload')};$$('[data-open]').forEach(b=>b.onclick=()=>openProject(b.dataset.open))
 }catch(e){toast(e.message)}
}
async function refresh(){if(current)current=await api('/api/yard-projects?id='+encodeURIComponent(current.project.id))}
async function openProject(id,manage=false){try{current=await api('/api/yard-projects?id='+encodeURIComponent(id));selected=[...current.project.elements];chosen=current.project.selectedRender;const p=current.project;if(manage&&profile.admin){stage=p.status==='design'?'blueprint':projectStage(p).id;setView('timeline')}else if(p.status!=='design'){stage=STAGES.find(s=>p.timeline[s.id]?.status==='in_progress')?.id||'complete';setView('timeline')}else if(p.activeRun){setView('loading')}else if(current.runs.some(r=>r.status==='ready')){setView('gallery')}else setView('elements')}catch(e){toast(e.message)}}
async function action(b){return api('/api/yard-projects',{...b,projectId:current?.project.id})}
function remember(){try{sessionStorage.setItem('century-yard-draft',JSON.stringify({upload,projectName,projectNotes,sourceKind,page}))}catch{}}
function readInputs(){projectName=$('#project-name')?.value||projectName;projectNotes=$('#project-notes')?.value||projectNotes;sourceKind=$('input[name=source-kind]:checked')?.value||sourceKind;remember()}
async function importFile(file,targetPage=1){if(!file)return;readInputs();try{const r=await readPlan(file,targetPage);upload={...r,name:file.name};uploadFile=file;page=targetPage;remember();renderUpload();$('#project-name')?.focus()}catch(e){toast(e.message)}}
function renderUpload(){progress(1);$('#app').innerHTML=`<section class="welcome"><div class="welcome-copy"><p class="eyebrow">A little imagination. A place of your own.</p><h1>Your garden,<br>from the ground up.</h1><p class="subcopy">Start with your space. Choose what belongs in it. We’ll help you see what it can become.</p><div class="upload-card">${upload?`<img class="source-preview" src="${esc(upload.image)}" alt="Your uploaded yard"><div class="upload-summary"><span class="muted">${esc(upload.name)}</span><button id="replace-upload" class="text-button">Replace</button></div>${upload.pages>1?`<label class="input-label">PDF page<select id="pdf-page">${Array.from({length:upload.pages},(_,i)=>`<option value="${i+1}" ${page===i+1?'selected':''}>Page ${i+1}</option>`).join('')}</select></label>`:''}<label class="input-label">Project name<input id="project-name" placeholder="My backyard garden" value="${esc(projectName)}" maxlength="80"></label><div class="type-choice"><label><input type="radio" name="source-kind" value="blueprint" ${sourceKind==='blueprint'?'checked':''}>Blueprint / plan</label><label><input type="radio" name="source-kind" value="aerial" ${sourceKind==='aerial'?'checked':''}>Aerial / drone photo</label></div><details><summary class="muted">Anything we should keep in mind?</summary><label class="input-label">Your notes<textarea id="project-notes" placeholder="Keep the existing oak tree, leave room for the dog…" maxlength="1200">${esc(projectNotes)}</textarea></label></details><button id="continue-upload" class="primary" style="width:100%;margin-top:18px">Choose my garden elements</button><p class="muted">Your upload and designs are saved privately to your account.</p>`:`<div class="upload-zone" id="dropzone">${icon('upload')}<h3>Bring your yard into focus.</h3><p>A blueprint, plan or aerial drone photo.<br>JPG, PNG or PDF · up to 25 MB</p><button class="primary" id="choose-file">Import your yard</button></div>${demo?'<button class="text-button" id="use-sample">Use the sample blueprint</button>':''}<p class="muted">One simple process for plans and aerial photos.</p>`}<input id="yard-file" type="file" accept="image/jpeg,image/png,application/pdf" hidden></div></div><figure class="inspiration"><img src="assets/studio/reference-garden.webp" alt="Sunlit garden with a limestone patio, teak dining furniture and layered planting"><figcaption><strong>A place to gather.<br>A little room to grow.</strong><span>Material inspiration · Warm stone, natural timber, soft greenery.</span></figcaption></figure></section>`;
 $('#yard-file').onchange=e=>importFile(e.target.files[0]);
 if(upload){$('#replace-upload').onclick=()=>$('#yard-file').click();$('#pdf-page')?.addEventListener('change',e=>{if(uploadFile)importFile(uploadFile,Number(e.target.value));else toast('Choose the PDF again to select another page.')});$('#continue-upload').onclick=async()=>{readInputs();if(!projectName.trim()){toast('Give your garden a name first.');$('#project-name').focus();return}if(!profile){showAccount();return}const btn=$('#continue-upload');btn.disabled=true;try{const r=await api('/api/yard-projects',{action:'create',name:projectName,notes:projectNotes,sourceKind,source:{data:upload.image,name:upload.name}});sessionStorage.removeItem('century-yard-draft');await openProject(r.id)}catch(e){toast(e.message);btn.disabled=false}};$('#project-name').oninput=readInputs}
 else{$('#choose-file').onclick=()=>$('#yard-file').click();const drop=$('#dropzone');drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};drop.ondragleave=()=>drop.classList.remove('drag');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');importFile(e.dataTransfer.files[0])};$('#use-sample')?.addEventListener('click',async()=>{const r=await fetch('/assets/studio/sample-blueprint.jpg?v=go-panorama-landscaping');await importFile(new File([await r.blob()],'Sample backyard blueprint.jpg',{type:'image/jpeg'}));projectName='The Willow Garden · sample';renderUpload()})}
}
function renderElements(){progress(2);const p=current.project;$('#app').innerHTML=`<div class="head-row"><div><p class="eyebrow">${esc(p.name)}</p><h1>What’s in your ideal garden?</h1><p class="subcopy">Choose up to 8 elements. We’ll design one yard around your blueprint and choices, then show it from six camera angles.</p></div><div class="count-pill" aria-live="polite"><strong id="element-count">${selected.length}</strong> / 8 selected</div></div><div class="elements-grid">${ELEMENTS.map(e=>`<button class="element" data-element="${e.id}" aria-pressed="${selected.includes(e.id)}"><span class="check" aria-hidden="true">${selected.includes(e.id)?'✓':''}</span>${icon(e.icon)}<strong>${e.label}</strong><small>${e.description}</small></button>`).join('')}</div><div class="sticky-actions"><div class="selected-summary" id="selection-summary"></div><div class="actions">${p.successfulRuns?'<button class="secondary" id="back-gallery">Back to my design</button>':''}<button class="primary" id="generate">${p.successfulRuns?'Regenerate my design & 6 views':'Create my design & 6 views'}</button></div></div><p class="muted">${p.successfulRuns?`${p.regenerationsRemaining} of 2 regenerations remaining.`:'Includes two opportunities to change your elements and regenerate.'} Reselecting elements and regenerating creates a new design and all six views from the same original plan.</p>`;
 const update=()=>{$('#element-count').textContent=selected.length;$('#selection-summary').textContent=selected.length?ELEMENTS.filter(e=>selected.includes(e.id)).map(e=>e.label).join(' · '):'Start with the things you love.';$$('[data-element]').forEach(b=>{const yes=selected.includes(b.dataset.element);b.setAttribute('aria-pressed',yes);b.querySelector('.check').textContent=yes?'✓':'';b.disabled=!yes&&selected.length>=8});$('#generate').disabled=!selected.length||p.successfulRuns>=3};
 $$('[data-element]').forEach(b=>b.onclick=()=>{const id=b.dataset.element;selected=selected.includes(id)?selected.filter(x=>x!==id):selected.length<8?[...selected,id]:selected;update()});update();$('#back-gallery')?.addEventListener('click',()=>setView('gallery'));$('#generate').onclick=async()=>{const b=$('#generate');b.disabled=true;try{const r=await action({action:'start',elements:selected});await refresh();setView('loading');await processRun(r.runId)}catch(e){toast(e.message);if(view==='elements')b.disabled=false}};
}
function building(){return `<div class="building-yard" aria-hidden="true"><div class="build-base"><div class="build-grass"></div><div class="build-pavers">${Array.from({length:6},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</div></div><div class="build-tree"></div><div class="tool hammer">${icon('hammer')}</div><div class="tool rake">${icon('rake')}</div><div class="tool ruler">${icon('ruler')}</div><span class="nails">⊤ ⊤</span><div class="dust">${[0,1,2,3].map(i=>`<i style="--i:${i}"></i>`).join('')}</div></div>`}
function renderLoading(){progress(2);const run=current.runs.find(r=>r.id===current.project.activeRun)||current.runs[0],n=run?.renders.filter(s=>s.status==='ready').length||0;$('#app').innerHTML=`<section class="loading-wrap"><p class="eyebrow">Your ideas are taking shape</p><h1>Building a little possibility.</h1><p>${run?.planStatus==='ready'?(n?'Photographing the same garden from its other angles.':'Creating your overhead layout and placing your selected elements.'):'Reading your yard and shaping one design around your choices.'}</p>${building()}<div class="loading-progress" aria-label="${n} of 6 images ready">${Array.from({length:6},(_,i)=>`<span class="${i<n?'done':busy?'working':''}"></span>`).join('')}</div><p role="status"><strong>${n} of 6 views ready</strong></p><p class="muted">Detailed renders can take a few minutes. Your progress is saved.</p>${!busy?'<button id="resume-render" class="primary">Continue remaining views</button>':''}${!busy&&profile.admin&&!demo?'<button id="retry-team" class="secondary">Retry failed requests</button>':''}<p class="muted">The garden-building animation illustrates the process; each image is counted only when it is ready.</p></section>`;$('#resume-render')?.addEventListener('click',()=>processRun(run.id));$('#retry-team')?.addEventListener('click',async()=>{try{await action({action:'retry'});await refresh();processRun(run.id)}catch(e){toast(e.message)}});if(busy)pollTimer=setTimeout(async()=>{try{await refresh();if(view==='loading')renderLoading()}catch{}},5000)}
async function processRun(runId){
 if(busy)return;busy=true;renderLoading();
 try{
  const plan=await action({action:'plan',runId});
  if(plan.busy){toast('This design is already being prepared. Check back shortly.');return}
  await refresh();let run=current.runs.find(x=>x.id===runId);
  // Finish the master first. The server enforces this dependency too.
  if(run.mode==='views'&&run.renders.find(s=>s.slot===0)?.status!=='ready'){
   const result=await action({action:'render',runId,slot:0});await refresh();
   run=current.runs.find(x=>x.id===runId);
   if(result.busy||run.renders.find(s=>s.slot===0)?.status!=='ready'){toast('Your overhead layout is still being prepared. Continue shortly.');return}
   if(view==='loading')renderLoading();
  }
  const slots=run.renders.filter(s=>s.status!=='ready');let failed=false;
  for(let i=0;i<slots.length;i+=2){
   const results=await Promise.allSettled(slots.slice(i,i+2).map(s=>action({action:'render',runId,slot:s.slot})));
   if(results.some(v=>v.status==='rejected'||v.value?.busy))failed=true;
   await refresh();if(view==='loading')renderLoading();
  }
  if(!current.project.activeRun){chosen=null;setView('gallery')}
  else if(failed)toast('Some views are still waiting. Continue the remaining views to retry.');
 }catch(e){toast(e.message)}finally{busy=false;clearTimeout(pollTimer);if(view==='loading'){await refresh().catch(()=>{});renderLoading()}}
}
function comparison(run){
 const p=current.project,overview=run.renders.find(r=>r.slot===0),label=p.sourceKind==='aerial'?'Original aerial photo':'Original blueprint';
 return `<section class="placement-section" aria-label="Original yard and proposed placement"><div class="head-row"><div><p class="eyebrow">Your space, side by side</p><h2>See where everything belongs.</h2></div><button class="text-button" data-compare>Enlarge comparison</button></div><div class="placement-pair"><figure><button class="placement-image" data-source aria-label="Enlarge ${label.toLowerCase()}"><img src="${esc(p.sourceUrl)}" alt="${label}" loading="lazy"></button><figcaption><strong>${label}</strong><span>Your starting point</span></figcaption></figure><figure><button class="placement-image" data-enlarge="${overview.id}" aria-label="Enlarge proposed overhead layout"><img src="${esc(overview.url)}" alt="Proposed overhead placement of your selected garden elements" loading="lazy"></button><figcaption><strong>Proposed overhead layout</strong><span>Your selected elements, in place</span></figcaption></figure></div><p class="muted">${ELEMENTS.filter(e=>run.elements.includes(e.id)).map(e=>esc(e.label)).join(' · ')}</p></section>`;
}
function bindViewImages(run){
 $$('[data-enlarge]').forEach(b=>b.onclick=()=>{const r=run.renders.find(x=>x.id===b.dataset.enlarge);modal(r.layout.name,`<img class="modal-image" src="${esc(r.url)}" alt="${esc(r.layout.name)}">`,true)});
 $$('[data-source]').forEach(b=>b.onclick=()=>modal('Your original yard',`<img class="modal-image" src="${esc(current.project.sourceUrl)}" alt="Your original uploaded yard plan or aerial photo">`,true));
 $$('[data-compare]').forEach(b=>b.onclick=()=>{
  const overview=run.renders.find(r=>r.slot===0);
  modal('Your plan and proposed placement',`<div class="placement-pair"><figure><img src="${esc(current.project.sourceUrl)}" alt="Original blueprint or aerial photo"><figcaption>Original yard</figcaption></figure><figure><img src="${esc(overview.url)}" alt="Proposed overhead layout"><figcaption>Proposed placement</figcaption></figure></div>`,true);
 });
}
function openAdjustments(run){
 let elements=[...run.elements];const original=[...elements].sort().join(',');
 modal('Adjust your garden',`<form id="adjust-design"><p>Tell us what to change. We’ll update this design and recreate all six views using your original blueprint or aerial photo.</p><label class="input-label" for="adjust-notes">What would you like to adjust?</label><textarea id="adjust-notes" rows="4" maxlength="2000" placeholder="For example: Place the fireplace next to the lounge seats. Keep the lawn and dining area where they are."></textarea><p class="muted">Use the garden elements below to add or remove features. Leave instructions blank if you only want to change elements.</p><details class="adjust-elements"><summary>Garden elements · <span id="adjust-count">${elements.length}</span> of 8 selected</summary><div class="adjust-grid">${ELEMENTS.map(e=>`<button type="button" class="adjust-element" data-adjust-element="${e.id}" aria-pressed="${elements.includes(e.id)}">${esc(e.label)}</button>`).join('')}</div></details><p class="muted">${current.project.regenerationsRemaining} of 2 regenerations remaining. This uses one regeneration after all six images finish.</p><p id="adjust-error" class="adjust-error" role="alert"></p><div class="actions"><button type="button" class="secondary" id="cancel-adjustments">Cancel</button><button class="primary" id="apply-adjustments" disabled>Regenerate design & 6 views</button></div></form>`,true);
 const update=()=>{
  $('#adjust-count').textContent=elements.length;
  $$('[data-adjust-element]').forEach(b=>{const yes=elements.includes(b.dataset.adjustElement);b.setAttribute('aria-pressed',yes);b.disabled=!yes&&elements.length>=8});
  $('#apply-adjustments').disabled=!elements.length||(!$('#adjust-notes').value.trim()&&[...elements].sort().join(',')===original);
 };
 $$('[data-adjust-element]').forEach(b=>b.onclick=()=>{const id=b.dataset.adjustElement;elements=elements.includes(id)?elements.filter(v=>v!==id):[...elements,id];update()});
 $('#adjust-notes').oninput=update;$('#cancel-adjustments').onclick=()=>$('#modal').close();update();
 $('#adjust-design').onsubmit=async e=>{
  e.preventDefault();const button=$('#apply-adjustments');button.disabled=true;$('#adjust-error').textContent='';
  try{
   const result=await action({action:'start',elements,adjustments:$('#adjust-notes').value.trim(),baseRenderId:chosen});
   selected=[...elements];$('#modal').close();await refresh();setView('loading');await processRun(result.runId);
  }catch(e){if($('#modal').open){$('#adjust-error').textContent=e.message;button.disabled=false}else toast(e.message)}
 };
 $('#adjust-notes').focus();
}
function renderGallery(){
 progress(2);const p=current.project,runs=current.runs.filter(r=>r.status==='ready');
 const run=runs.find(r=>r.id===$('#batch-select')?.value)||runs[0];if(!run){setView('elements');return}
 const sameYard=run.mode==='views';if(sameYard||!run.renders.some(r=>r.id===chosen))chosen=run.renders.find(r=>r.slot===0)?.id||run.renders[0].id;
 $('#app').innerHTML=`<div class="head-row"><div><p class="eyebrow">${sameYard?'One garden. Six views.':'Previously saved concepts'}</p><h1>${sameYard?'Your garden, from every angle.':'Your earlier garden concepts.'}</h1><p class="subcopy">${sameYard?'Explore your garden, then continue with the design or tell us what you would like to change.':'These earlier images were created as separate concepts. Use the menu to choose the concept to continue with or adjust. A regeneration creates one garden shown in six views.'}</p></div>${runs.length>1?`<label class="input-label">Design version<select id="batch-select">${runs.map((r,i)=>`<option value="${r.id}" ${r.id===run.id?'selected':''}>Version ${runs.length-i}${i===0?' · Latest':''}</option>`).join('')}</select></label>`:''}</div>${!sameYard?`<label class="input-label" for="legacy-design">Saved concept to continue with</label><select id="legacy-design">${run.renders.map(r=>`<option value="${r.id}" ${chosen===r.id?'selected':''}>${esc(r.layout.name)}</option>`).join('')}</select>`:''}${demo?'<div class="notice">Simulated preview: sample garden photos are reused to show the interface; these are not generated views or verified placement. Live projects create a new design and six new images from your upload, selected elements and adjustment instructions.</div>':''}${run.summary?`<p class="design-summary">${esc(run.summary)}</p>`:''}${run.adjustments?`<p class="revision-note"><strong>Requested adjustments:</strong> ${esc(run.adjustments)}</p>`:''}${sameYard?comparison(run)+'<h2 class="views-heading">Explore the other five views.</h2>':''}<div class="gallery">${run.renders.filter(r=>!sameYard||r.slot!==0).map(r=>`<article class="design-card"><button class="design-image" data-enlarge="${r.id}" aria-label="Enlarge ${esc(r.layout.name)}"><img src="${esc(r.url)}" alt="${esc(r.layout.name)} of your garden" loading="lazy"></button><div class="card-body"><p class="eyebrow">${esc(r.layout.tag)}</p><h3>${esc(r.layout.name)}</h3></div></article>`).join('')}</div><div class="sticky-actions"><div class="selected-summary">${p.regenerationsRemaining} of 2 regenerations remaining</div><div class="actions"><button class="secondary" id="reselect" ${p.regenerationsRemaining===0?'disabled':''}>Reselect elements</button><button class="primary" id="continue-template">Continue with design</button></div></div><p class="muted">${p.regenerationsRemaining} of 2 regenerations remaining. Click an image to enlarge it. Concept images show proposed placement; your project team confirms measurements, materials and construction details.</p>`;
 bindViewImages(run);$('#legacy-design')?.addEventListener('change',e=>chosen=e.target.value);
 $('#batch-select')?.addEventListener('change',()=>{chosen=null;renderGallery()});
 $('#reselect').onclick=()=>openAdjustments(run);
 $('#continue-template').onclick=async()=>{const b=$('#continue-template');b.disabled=true;try{await action({action:'select',renderId:chosen});await refresh();stage='quote';setView('timeline')}catch(e){toast(e.message);b.disabled=false}};
}
function approvedDesign(){
 if(!current.project.selectedRender){const run=current.runs.find(n=>n.status==='ready');return run?'<p class="notice">Awaiting client approval. These are the latest completed design views.</p>'+run.renders.map(r=>`<img class="stage-cover" src="${esc(r.url)}" alt="${esc(r.layout.name)}" loading="lazy">`).join(''):'<p class="notice">The client is preparing their design. Rendered images will appear here when ready.</p>'}
 const r=chosenRender(),run=current.runs.find(n=>n.renders.some(v=>v.id===r?.id));
 if(!r||!run)return '';
 if(run.mode!=='views')return `<img class="stage-cover" src="${esc(r.url)}" alt="Selected garden concept"><h3>${esc(r.layout.name)}</h3>`;
 return comparison(run)+`<div class="gallery project-views">${run.renders.filter(v=>v.slot!==0).map(v=>`<article class="design-card"><button class="design-image" data-enlarge="${v.id}" aria-label="Enlarge ${esc(v.layout.name)}"><img src="${esc(v.url)}" alt="${esc(v.layout.name)}" loading="lazy"></button><div class="card-body"><h3>${esc(v.layout.name)}</h3></div></article>`).join('')}</div>`;
}
const statusText=s=>({upcoming:'Coming up',in_progress:'In progress',complete:'Complete'}[s]||'Coming up');
const asset=id=>current.assets.find(a=>a.id===id);
const chosenRender=()=>current.runs.flatMap(r=>r.renders).find(r=>r.id===current.project.selectedRender);
function renderTimeline(){progress(3);const p=current.project;if(p.status==='design')p.timeline={...p.timeline,blueprint:{status:'complete'},design:{status:'in_progress'}};const s=STAGES.find(x=>x.id===stage),m=p.timeline[stage]||{status:'upcoming'},updates=current.updates.filter(u=>u.stage===stage),r=chosenRender();
 $('#app').innerHTML=`<div class="project-heading"><div><p class="eyebrow">${profile.admin?'Project dashboard':'From first idea to finished garden'}</p><h1>${esc(p.name)}</h1><p class="muted">${profile.admin&&p.ownerEmail?esc(p.ownerEmail)+' · ':''}Your plans, conversations and progress, all in one place.</p></div><div class="actions">${profile.admin?'<button class="secondary" id="back-dashboard">All projects</button>':''}<button class="secondary" id="refresh-project">Refresh</button></div></div><div class="project-shell"><aside class="roadmap-nav" aria-label="Project roadmap">${STAGES.map((v,i)=>`<button class="${v.id===stage?'active':''} ${p.timeline[v.id]?.status||''}" data-stage="${v.id}" ${v.id===stage?'aria-current="step"':''}><span class="stage-dot">${p.timeline[v.id]?.status==='complete'?'✓':i+1}</span><span><strong>${v.label}</strong><small>${statusText(p.timeline[v.id]?.status)}</small></span></button>`).join('')}</aside><section class="stage-panel"><div class="head-row"><div><p class="eyebrow">${esc(s.detail)}</p><h2>${s.label}</h2></div><span class="status-badge ${m.status}">${statusText(m.status)}</span></div>${stage==='blueprint'?`<img class="stage-cover blueprint" src="${esc(p.sourceUrl)}" alt="Original uploaded yard plan"><p class="muted">${p.sourceKind==='aerial'?'Original aerial / drone photo':'Original blueprint / plan'} · Saved at the start of this project.</p>`:stage==='design'?`${approvedDesign()}<p>${ELEMENTS.filter(e=>p.elements.includes(e.id)).map(e=>esc(e.label)).join(' · ')}</p><p class="muted">Selected concept render · The project team will confirm build details.</p>`:`<p>${esc(m.notes)||esc(m.status==='upcoming'?'This stage will hold your documents, updates and decisions as the project moves forward.':'Your project team will keep the details and next steps here.')}</p>${m.date||m.amount!==null&&m.amount!==undefined?`<div class="milestone-meta">${m.date?`<div><span class="muted">Target date</span><strong>${esc(m.date)}</strong></div>`:''}${m.amount!==null&&m.amount!==undefined?`<div><span class="muted">Project quote · USD</span><strong>${Number(m.amount).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})}</strong></div>`:''}</div>`:''}`}${stage==='quote'&&!profile.admin&&p.status==='project'?`<div class="quote-stage-cta"><p>Ready to discuss your design? Send our team your contact details and project brief.</p><a class="primary" href="contact.html?project=${encodeURIComponent(p.id)}">Request a Quote</a></div>`:''}${stage==='complete'?brochurePanel():''}${profile.admin&&STAGES.findIndex(v=>v.id===stage)>=2&&p.status==='project'?`<details class="team-controls"><summary>Update this project stage</summary><form id="stage-form"><div class="fields-row"><label class="input-label">Status<select id="stage-status">${['upcoming','in_progress','complete'].map(x=>`<option value="${x}" ${m.status===x?'selected':''}>${statusText(x)}</option>`).join('')}</select></label><label class="input-label">Target date<input id="stage-date" type="date" value="${esc(m.date)}"></label></div>${stage==='quote'?`<label class="input-label">Quote amount (USD)<input id="quote-amount" type="number" min="0" max="10000000" step="0.01" value="${m.amount??''}"></label>`:''}<label class="input-label">Stage details<textarea id="stage-notes" maxlength="4000">${esc(m.notes)}</textarea></label><button class="primary">Save stage update</button></form></details>`:''}<div class="thread"><h2>Questions, photos & updates</h2>${updates.map(u=>{const a=asset(u.asset_id);return `<article class="comment"><div class="comment-head"><strong>${esc(u.author_name)} ${u.author_role==='admin'?'<span>Project team</span>':''}</strong><span>${new Date(u.created_at).toLocaleString()}</span></div><p>${esc(u.text)}</p>${a?a.mime.startsWith('image/')?`<a href="${esc(a.url)}" target="_blank" rel="noopener"><img src="${esc(a.url)}" alt="${esc(a.name)}" loading="lazy"></a>`:`<a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.name)}</a>`:''}</article>`}).join('')||'<p class="muted">Start the conversation. Add a question, a document or a photo for your project team.</p>'}<form class="comment-form" id="comment-form"><label class="input-label">${profile.admin?'Add a project update':'Your comment or question'}<textarea id="comment-text" maxlength="4000" placeholder="Share a thought, ask a question, or add a photo…"></textarea></label><label class="input-label">Attach an image or document<input id="comment-file" type="file" accept="image/jpeg,image/png,application/pdf"></label><span class="muted">JPG, PNG or PDF · up to 8 MB</span><div style="margin-top:16px"><button class="primary">Post update</button>${demo&&profile.admin&&['review','complete'].includes(stage)?'<button type="button" id="sample-photo" class="secondary">Add sample completion photo</button>':''}</div></form></div></section></div>`;
 if(stage==='design'){const run=current.runs.find(n=>n.renders.some(v=>v.id===p.selectedRender));if(run)bindViewImages(run)}
 $('#back-dashboard')?.addEventListener('click',()=>openPortal('admin'));
 $$('[data-stage]').forEach(b=>b.onclick=()=>{stage=b.dataset.stage;renderTimeline()});$('#refresh-project').onclick=async()=>{await refresh();renderTimeline()};$('#stage-form')?.addEventListener('submit',async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{await action({action:'stage',stage,status:$('#stage-status').value,date:$('#stage-date').value,amount:$('#quote-amount')?.value||null,notes:$('#stage-notes').value});await refresh();renderTimeline();toast('Project stage updated.')}catch(e){toast(e.message);button.disabled=false}});
 $('#comment-form').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{const f=$('#comment-file').files[0];const file=f?await readAttachment(f):null;await action({action:'comment',stage,text:$('#comment-text').value,file});await refresh();renderTimeline();toast('Your update is saved.')}catch(e){toast(e.message);button.disabled=false}};
 $('#sample-photo')?.addEventListener('click',async()=>{try{const blob=await(await fetch('/assets/studio/reference-garden.webp')).blob();const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});await action({action:'comment',stage,text:'Simulated completion photo · supplied garden reference.',file:{name:'Sample completed garden.webp',data}});await refresh();renderTimeline();toast('Sample photo added.')}catch(e){toast(e.message)}});
 $('#create-brochure')?.addEventListener('click',async()=>{const button=$('#create-brochure');const photoIds=$$('[name=brochure-photo]:checked').map(x=>x.value);if(!photoIds.length){toast('Choose at least one finished-garden photo.');return}button.disabled=true;button.textContent='Writing your garden story…';try{await action({action:'brochure',photoIds});await refresh();renderTimeline()}catch(e){toast(e.message);button.disabled=false;button.textContent='Create both brochures'}});
 $$('[data-demo-brochure]').forEach(b=>b.onclick=()=>modal('A garden made for everyday living',`<p class="eyebrow">Simulated ${esc(b.dataset.demoBrochure)} brochure</p><img class="modal-image" src="assets/studio/reference-garden.webp" alt="Sample finished garden"><h3>From a first idea</h3><p>A simple plan became a place for sharing meals, growing vegetables and taking a quiet moment outside.</p><h3>Thoughtfully brought together</h3><p>Warm stone, natural timber and layered planting guided this simulated project from design to completion.</p><p class="muted">Live project brochures use the completed project record and approved completion photos. This preview is sample content.</p>`));
}
function brochurePanel(){const p=current.project;if(p.status!=='completed')return '<div class="notice">Once the garden is complete, your project team will create a shareable story of its transformation.</div>';const ready=current.brochures.filter(b=>profile.admin||b.kind==='customer');if(ready.length)return `<div class="notice"><h3>Your garden has a story.</h3><p>Save a PDF or download a self-contained brochure to share.</p><div class="brochure-options">${ready.map(b=>demo?`<button class="primary" data-demo-brochure="${b.kind}">Open ${b.kind==='portfolio'?'portfolio':'customer'} brochure</button>`:`<a class="primary" href="/api/yard-brochure?id=${encodeURIComponent(b.id)}" target="_blank" rel="noopener">Open ${b.kind==='portfolio'?'portfolio':'customer'} brochure</a>`).join('')}</div></div>`;if(!profile.admin)return '<div class="notice">Your project team is preparing the story of your finished garden.</div>';const photos=current.updates.filter(u=>['review','complete'].includes(u.stage)&&u.author_role==='admin'&&asset(u.asset_id)?.mime.startsWith('image/')).map(u=>asset(u.asset_id));return `<div class="notice"><h3>Tell this garden’s story.</h3><p>Choose up to 6 finished-garden photos approved for sharing. We’ll create a customer keepsake and a portfolio brochure. Contact details, quotes and private comments are excluded.</p><div class="brochure-choose">${photos.map(a=>`<label class="photo-choice"><input type="checkbox" name="brochure-photo" value="${a.id}"><img src="${esc(a.url)}" alt="${esc(a.name)}"></label>`).join('')}</div><button id="create-brochure" class="primary">Create both brochures</button></div>`}
async function readAttachment(f){if(f.size>8_000_000)throw Error('Choose a file under 8 MB.');if(!['image/jpeg','image/png','application/pdf'].includes(f.type))throw Error('Use a JPG, PNG or PDF.');if(f.type.startsWith('image/'))return {name:f.name.replace(/\.(png|jpe?g)$/i,'.jpg'),data:(await readPlan(f)).image};return {name:f.name,data:await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read this file.'));r.readAsDataURL(f)})}}
function render(){if(view==='upload')renderUpload();else if(view==='elements')renderElements();else if(view==='loading')renderLoading();else if(view==='gallery')renderGallery();else if(view==='timeline')renderTimeline()}
try{
 const token=location.hash.startsWith('#verify=')?location.hash.slice(8):null;
 if(token){renderUpload();showVerification(portal,token)}
 else{
 account=await api('/api/yard-account');profile=account.user;$('#account').hidden=!profile;
 if(params.has('portal')||demo==='admin')openPortal(portal);else if(params.get('project'))await openProject(params.get('project'));else{try{const d=JSON.parse(sessionStorage.getItem('century-yard-draft'));if(d){({upload,projectName,projectNotes,sourceKind,page}=d)}}catch{}renderUpload()}
 }
}catch(e){renderUpload();toast(e.message)}
