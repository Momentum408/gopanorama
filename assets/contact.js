(() => {
 const form=document.getElementById('contact-form');if(!form)return;
 const status=document.getElementById('contact-status'),button=form.querySelector('[type=submit]');
 const fields=form.elements;
 const scopes=Array.from(form.querySelectorAll('[name="scope"]'));
 function fillName(value){
  if(!value||fields.firstName.value||fields.lastName.value)return;
  const [first,...rest]=value.trim().split(/\s+/);
  fields.firstName.value=first;fields.lastName.value=rest.join(' ');
 }
 function validateScope(){
  scopes[0].setCustomValidity(scopes.some(box=>box.checked)?'':'Select at least one project scope.');
 }
 scopes.forEach(box=>box.addEventListener('change',validateScope));
 validateScope();
 fields.phone.addEventListener('blur',()=>{
  const digits=fields.phone.value.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');
  if(digits.length===10)fields.phone.value='('+digits.slice(0,3)+') '+digits.slice(3,6)+'-'+digits.slice(6);
 });
 form.addEventListener('input',event=>{
  if(event.target===fields.firstName||event.target===fields.lastName)fields.lastName.setCustomValidity('');
  if(event.target===fields.phone)fields.phone.setCustomValidity('');
 });
 const params=new URLSearchParams(location.search);
 let requestId=crypto.randomUUID(),sent=false;const projectId=params.get('project')||null;
 if(params.get('brief')==='1'){
  try{
   const brief=JSON.parse(sessionStorage.getItem('century-quote-brief'));
   if(typeof brief?.name==='string'&&typeof brief.description==='string'){
    fillName(brief.name);
    form.elements.description.value=brief.description;
   }
   sessionStorage.removeItem('century-quote-brief');
  }catch{/* The quote form also works when browser storage is unavailable. */}
 }
 const request=async(path,body)=>{const response=await fetch(path,{cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});const data=await response.json();if(!response.ok)throw Error(data.error||'Please try again.');return data};
 request('/api/yard-account').then(({user})=>{if(user){fillName(user.name);if(!form.elements.email.value)form.elements.email.value=user.email}}).catch(()=>{});
 if(projectId)request('/api/yard-projects?id='+encodeURIComponent(projectId)).then(({project})=>{const note=document.getElementById('quote-project-note');note.hidden=false;note.textContent='For your project: '+project.name}).catch(()=>{status.textContent='Sign in to link this request to your saved project.'});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(sent||button.disabled)return;
  for(const name of ['firstName','lastName','email','phone','address','city','description'])form.elements[name].value=form.elements[name].value.trim();
  const name=fields.firstName.value+' '+fields.lastName.value;
  fields.lastName.setCustomValidity(name.length>80?'Please keep your full name within 80 characters.':'');
  const digits=fields.phone.value.replace(/\D/g,'');
  fields.phone.setCustomValidity(/^1?\d{10}$/.test(digits)&&/^[+()\d.\s-]+$/.test(fields.phone.value)?'':'Enter a 10-digit US phone number.');
  validateScope();
  if(!form.reportValidity())return;
  button.disabled=true;button.textContent='Sending your request…';status.textContent='';
  try{
   const answers=new FormData(form);
   const description=[
    'Property: '+answers.get('address')+', '+answers.get('city')+', '+answers.get('state')+' '+answers.get('zip'),
    'Budget: '+(answers.get('budget')||'Not provided'),
    'Scope: '+answers.getAll('scope').join('; '),
    'Referral: '+answers.get('referral'),
    'Project details: '+answers.get('description')
   ].join('\n');
   const values={name,email:answers.get('email'),phone:answers.get('phone'),description};
   const data=await request('/api/yard-quotes',{action:'create',id:requestId,...values,projectId});
   sent=true;form.hidden=true;document.getElementById('quote-success-message').textContent=data.message;const success=document.getElementById('quote-success');success.hidden=false;success.tabIndex=-1;success.focus();
  }catch(error){status.textContent=error.message||'We could not confirm your request. Please try again.';button.disabled=false;button.textContent='Request a Quote'}
 });
})();
