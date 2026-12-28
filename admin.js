// The teacher's page: who joined, and what each student did. Student text is only ever set as text, never as HTML.
const $=s=>document.querySelector(s),main=$('main')
function el(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!=null));return e}
const when=t=>new Date(t).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})
const decimal=n=>n==null?'—':n.toFixed(1).replace('.',',')
const caseName=n=>{const x=cases[n-1];return 'Slučaj '+String(n).padStart(2,'0')+(x?' · '+species[x.sp]:'')}
const plain=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
const problems={
 secret:'Lozinka nije postavljena. U Cloudflare postavkama dodaj tajnu ADMIN_PASSWORD s najmanje 10 znakova.',
 password:'Lozinka nije tačna.',wait:'Previše pokušaja. Pokušaj ponovo za 15 minuta.'}
const offline='Server ne odgovara. Provjeri vezu i pokušaj ponovo.'
let students=[]

async function call(path,options){
 let body
 try{body=await(await fetch('/api/admin/'+path,options)).json()}catch{throw Error(offline)}
 if(body.ok)return body
 if(body.error==='login'){loginForm();throw Error('login')}
 throw Error(problems[body.error]||offline)
}

function loginForm(message=''){
 $('#logout').hidden=true;if($('dialog').open)$('dialog').close()
 const input=el('input',{id:'password',type:'password',autocomplete:'current-password'}),error=el('p',{id:'nameError',textContent:message})
 error.setAttribute('role','alert')
 const button=el('button',{className:'primary',textContent:'Prijavi se'})
 const form=el('form',{className:'gate'},el('h1',{textContent:'Pregled studenata'}),el('p',{textContent:'Ova stranica je samo za nastavnika.'}),el('label',{htmlFor:'password',textContent:'Lozinka'}),input,error,button)
 form.onsubmit=async e=>{
  e.preventDefault();button.disabled=true;error.textContent=''
  try{await call('login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:input.value})});await load()}
  catch(x){error.textContent=x.message;button.disabled=false;input.select()}
 }
 main.replaceChildren(form);input.focus()
}

async function load(){
 students=(await call('students')).students
 $('#logout').hidden=false
 const solved=students.reduce((s,x)=>s+x.attempts,0),day=Date.now()-864e5
 const total=(n,label)=>el('div',{},el('b',{textContent:n}),label)
 const search=el('input',{className:'search',type:'search',placeholder:'Traži po imenu',oninput:rows})
 search.setAttribute('aria-label','Traži po imenu')
 main.replaceChildren(
  el('div',{className:'bar'},el('h1',{textContent:'Studenti'}),el('div',{className:'row'},el('button',{className:'outline',textContent:'Osvježi',onclick:guard(load)}),el('button',{className:'outline',textContent:'Preuzmi CSV',onclick:guard(download)}))),
  el('div',{className:'totals'},total(students.length,'prijavljenih'),total(students.filter(s=>s.seen>day).length,'aktivnih u 24 sata'),total(solved,'predanih rješenja')),
  search,el('div',{className:'scroll',id:'table'}))
 rows()
}
const guard=fn=>async(...a)=>{try{await fn(...a)}catch(x){if(x.message!=='login')show('Nije uspjelo',el('p',{textContent:x.message}))}}

function rows(){
 const q=plain($('.search').value.trim()),list=students.filter(s=>plain(s.first+' '+s.last).includes(q))
 if(!list.length)return $('#table').replaceChildren(el('p',{className:'empty muted',textContent:students.length?'Nema studenta s tim imenom.':'Još se niko nije prijavio. Studenti se pojavljuju ovdje čim upišu ime i prezime.'}))
 const head=el('tr',{},...[['Ime i prezime'],['Prijava','hide'],['Posljednja aktivnost'],['Riješeno','count'],['Pokušaji','count hide'],['Prosjek','count']].map(([t,c=''])=>el('th',{textContent:t,className:c})))
 $('#table').replaceChildren(el('table',{},el('thead',{},head),el('tbody',{},...list.map(s=>el('tr',{},
  el('td',{},el('button',{className:'link',textContent:s.first+' '+s.last,onclick:guard(()=>open(s))})),
  el('td',{className:'hide',textContent:when(s.joined)}),el('td',{textContent:when(s.seen)}),
  el('td',{className:'count',textContent:s.solved+' / '+cases.length}),el('td',{className:'count hide',textContent:s.attempts}),el('td',{className:'count',textContent:decimal(s.average)}))))))
}

function show(title,...kids){
 $('#modal').replaceChildren(el('div',{className:'actions'},el('h2',{textContent:title}),el('button',{className:'outline',textContent:'Zatvori',onclick:()=>$('dialog').close()})),...kids)
 if(!$('dialog').open)$('dialog').showModal()
}
function answers(e){
 const x=e.data;if(!x)return null
 const c=cases[e.case_no-1],p=x.points||[],pair=(k,v)=>v?[el('div',{},el('dt',{textContent:k}),el('dd',{textContent:v}))]:[]
 return el('details',{},el('summary',{textContent:'Odgovori'}),el('dl',{},
  ...pair(`Radna dijagnoza · ${p[0]} / 2`,x.dx+(c&&c.dx!==x.dx?'\nTačno: '+c.dx:'')),
  ...pair(`Alternative · ${p[1]} / 2`,x.dd?.join(', ')),...pair(`Uzorak · ${p[2]} / 2`,x.sample),...pair(`Terapija i mjere · ${p[3]} / 4`,x.plan),
  ...pair(`Auskultacija · ${x.ausOk} / 2`,x.aus?.join('\n')),...pair('Tumačenje auskultacije',x.comment),...pair('Zapažanja pri pregledu',x.observed),...pair('Recept ili obrazloženje',x.note)))
}
async function open(s){
 const {events}=await call('students/'+s.id)
 const text=e=>({join:'Upis imena i ulazak u aplikaciju',visit:'Ponovni dolazak',start:caseName(e.case_no)+' · započet',finish:caseName(e.case_no)+' · '+e.score+' / 10'})[e.type]
 const remove=el('button',{className:'link danger',textContent:'Obriši studenta',onclick:()=>show('Obrisati studenta?',
  el('p',{textContent:`${s.first} ${s.last}: ime i sva zabilježena aktivnost bit će trajno obrisani.`}),
  el('div',{className:'actions'},el('button',{className:'outline',textContent:'Odustani',onclick:guard(()=>open(s))}),el('button',{className:'primary',textContent:'Obriši trajno',onclick:guard(async()=>{await call('students/'+s.id,{method:'DELETE'});$('dialog').close();await load()})})))})
 show(s.first+' '+s.last,el('p',{className:'muted',textContent:`Riješeno ${s.solved} od ${cases.length} slučajeva. Prosjek posljednjih pokušaja: ${decimal(s.average)}.`}),
  el('ul',{className:'feed'},...events.map(e=>el('li',{},el('div',{className:'line'},el('strong',{textContent:text(e)}),el('small',{textContent:when(e.at)})),answers(e)))),remove)
}

async function download(){
 const {attempts}=await call('attempts')
 // A leading = + - @ would run as a formula when the file is opened in Excel.
 const cell=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}
 const lines=[['Ime','Prezime','Prijava','Posljednja aktivnost','Slučaj','Predano','Bodovi','Dijagnoza','Alternative','Uzorak','Terapija','Zapažanja','Recept ili obrazloženje'],
  ...attempts.map(a=>[a.first,a.last,when(a.joined),when(a.seen),a.case_no,a.at?when(a.at):'',a.score,a.data?.dx,a.data?.dd?.join(', '),a.data?.sample,a.data?.plan,a.data?.observed,a.data?.note])]
 // Excel with Bosnian settings expects semicolons, and the mark at the start makes it read č, ć, š, ž and đ.
 const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(l=>l.map(cell).join(';')).join('\r\n')],{type:'text/csv'}))
 el('a',{href:url,download:'studenti.csv'}).click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
$('#logout').onclick=guard(async()=>{await call('logout',{method:'POST'});loginForm()})
load().catch(x=>{if(x.message!=='login')loginForm(x.message)})
