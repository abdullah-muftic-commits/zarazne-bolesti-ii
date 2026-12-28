// Who is using the app, and the record of what they do that the teacher sees on admin.html.
// Everything waits in localStorage until the server confirms it, so a lost connection loses nothing.
const NAME=/^\p{L}[\p{L}\p{M} .'’-]{1,39}$/u
let me=null,log={queue:[],open:{},last:0},sending=false
try{me=JSON.parse(localStorage.getItem('vet3me'));log={...log,...JSON.parse(localStorage.getItem('vet3log'))}}catch{}
const tidyName=s=>s.normalize('NFC').trim().replace(/\s+/g,' ')
const progressKey=u=>'vet3:'+(u.first+' '+u.last).toLowerCase()
const initials=()=>me?esc(me.first[0]+me.last[0]).toUpperCase():''
function keepLog(){try{localStorage.setItem('vet3log',JSON.stringify(log))}catch{}}
function record(type,more){
 if(!me)return
 const id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')
 log.last=Date.now()
 log.queue=[...log.queue,{id,type,at:log.last,first:me.first,last:me.last,...more}].slice(-400)
 keepLog();send()
}
async function send(){
 if(sending||!log.queue.length)return
 sending=true
 const {first,last}=log.queue[0],batch=log.queue.filter(e=>e.first===first&&e.last===last).slice(0,20),now=Date.now()
 let done=false
 try{
  const r=await fetch('/api/events',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({first,last,events:batch.map(({id,type,at,n,score,data})=>({id,type,age:now-at,n,score,data}))})})
  // A 400 will never succeed, so it must not block what comes after it.
  done=(await r.json()).ok===true||r.status===400
 }catch{}
 if(done){log.queue=log.queue.filter(e=>!batch.some(b=>b.id===e.id));keepLog()}
 sending=false
 if(done)send()
}
addEventListener('online',send)
setInterval(send,60000)

// The case counts as started at the first decision in it, not when it is merely on screen.
function recordStart(){
 if(d.finished||log.open[idx]||!(d.seen.length||d.dx||d.dd.length||d.s>=0||d.t>=0))return
 log.open[idx]=1;record('start',{n:idx+1})
}
function recordFinish(){
 delete log.open[idx]
 const points=score()
 record('finish',{n:idx+1,score:points.reduce((a,b)=>a+b),data:{points,dx:d.dx,dd:d.dd,sample:sample[d.s],plan:plans[d.t][0],note:d.note,observed:d.observed,comment:d.comment,
  aus:c.t&&d.aus&&!d.aus.includes(-1)?d.aus.map((v,i)=>patterns[i][v]):null,ausOk:d.aus?d.aus.filter((v,i)=>v===profile[idx][i]).length:0}})
}

function requireName(start){
 if(me){
  if(Date.now()-log.last>18e5)record('visit');else send()
  return start()
 }
 document.documentElement.dataset.view='name'
 $('main').innerHTML=`<form class="gate" novalidate><span class="mark">${ic('PawPrint',30)}</span><h1>Dobro došli</h1><p>Upiši svoje ime i prezime da otvoriš kliničke slučajeve.</p>
<label for="first">Ime</label><input id="first" autocomplete="given-name" maxlength="40" aria-describedby="nameError">
<label for="last">Prezime</label><input id="last" autocomplete="family-name" maxlength="40" aria-describedby="nameError">
<p id="nameError" role="alert"></p><button class="primary">Uđi u simulaciju ${ic('ArrowRight')}</button>
<p class="muted">Nastavnik vidi tvoje ime, kada koristiš aplikaciju, te odgovore, bilješke i bodove za svaki slučaj.</p></form>`
 $('#first').focus()
 $('.gate').onsubmit=e=>{
  e.preventDefault()
  const first=tidyName($('#first').value),last=tidyName($('#last').value),bad=!NAME.test(first)?'first':!NAME.test(last)?'last':''
  for(const f of ['first','last'])$('#'+f).setAttribute('aria-invalid',f===bad)
  if(bad){$('#nameError').textContent=bad==='first'?'Upiši ime, najmanje dva slova.':'Upiši prezime, najmanje dva slova.';return $('#'+bad).focus()}
  me={first,last}
  try{
   localStorage.setItem('vet3me',JSON.stringify(me))
   const earlier=localStorage.getItem(progressKey(me))
   if(earlier){localStorage.setItem('vet3',earlier);localStorage.removeItem(progressKey(me));loadProgress()}
  }catch{}
  record('join');start()
 }
}
function account(){popup(esc(me.first+' '+me.last),`<p>Rezultati se bilježe pod ovim imenom i vidi ih nastavnik.</p><p>Ako ovo nisi ti, upiši svoje ime. Napredak ove osobe ostaje sačuvan u ovom pregledniku.</p><div class="actions">${btn('Promijeni osobu','switchPerson()','outline')}${btn('Nastavi','closePop()','primary')}</div>`)}
function switchPerson(){
 cancelProcedure()
 try{localStorage.setItem(progressKey(me),JSON.stringify(db));localStorage.removeItem('vet3');localStorage.removeItem('vet3me')}catch{}
 log.open={};keepLog();location.reload()
}
