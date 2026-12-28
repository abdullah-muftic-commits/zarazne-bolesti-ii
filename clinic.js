const patterns=[
 ['Vezikularno disanje bez dodatnih šumova','Pojačan, grub disajni šum','Pucketanje pri udahu','Zviždanje pri izdahu'],
 ['Pravilan ritam bez uočljivog šuma','Sistolički šum','Ritam koji se mijenja s disanjem']]
const interpretations=[
 ['Čuje se mekši šum, naglašeniji pri udahu. Ubrzano disanje je moguće i bez dodatnih šumova. Uzmi u obzir temperaturu, bol i stres.',
 'Šum je grublji i izraženiji u obje faze disanja. Razmotri pojačan protok zraka i promjene u disajnim putevima. Sam zvuk ne određuje uzročnika.',
 'Kratki, odvojeni zvukovi pred kraj udaha mogu nastati pri otvaranju manjih disajnih puteva. Procijeni i respiratorni napor, temperaturu i kašalj.',
 'Produžen izdah uz visok kontinuiran zvuk upućuje na otežan protok kroz sužene disajne puteve. Procijeni i napor trbušne muskulature.'],
 ['Prvi i drugi ton se ponavljaju u pravilnim razmacima. Frekvenciju procijeni zasebno, prema vrsti, dobi i stanju životinje.',
 'Između prvog i drugog tona čuje se dodatni šum. Anemija može uzrokovati funkcionalni šum. Za procjenu strukturnih promjena potrebna je dalja kardiološka obrada.',
 'Razmaci između tonova mijenjaju se tokom respiratornog ciklusa. Kod psa u mirovanju respiratorna sinusna aritmija može biti fiziološka. Za potvrdu ritma koristi se EKG.']]
const clips=[['normal','Uredan ritam','1.1'],['tachy','Sinusna tahikardija','2.1'],['murmur','Sistolički šum kod mitralne insuficijencije','003'],['irregular','Fibrilacija atrija','9.1']]
const archiveLink='https://www.tiho-hannover.de/en/studies-education/centre-for-teaching/e-learning-service/service-materials-and-learning-programs/heartsound-library'
let current=-1,sound=null,stamp=0,scopeToken=0,graphID=0,busy=false,actionStamp=0
function pulsePanel(){
 let restricted=c.t===0
 $('#audioPanel').innerHTML=`<div class="row"><h3>${ic('Stethoscope')} Auskultacija</h3>${c.sp==='dog'&&!restricted?btn('Snimci pasa '+ic('ChevronRight',16),'libraryClips()','link'):''}</div>
 ${restricted?'<small>Procjena s distance. U ovom slučaju nema kontaktnog pregleda.</small>':
 '<div class="switcher">'+['Pluća','Srce'].map((n,i)=>btn(ic(current===i?'Pause':'Play',16)+n+(d.heard?.[i]?' '+ic('Check',15):''),'listen('+i+')',current===i?'playing':'')).join('')+'</div>'}`
}
function libraryClips(){
 stopScope()
 popup('Auskultacija srca psa',`<p>Četiri izvorna klinička snimka za poređenje. Poslušaj svaki primjer i pokušaj prepoznati nalaz prije otkrivanja odgovora.</p>${clips.map(([s,t,k],i)=>`<div class="soundrow"><strong>Primjer ${i+1}</strong><audio controls preload="none" src="audio/${s}.mp3" onplay="solo(this)"></audio><details><summary>Otkrij nalaz</summary>${t} · br. ${k}</details></div>`).join('')}
 <small>K. Vörös, J. Ehlers, C. Kleinsorgen i I. Nolte · veterinarski univerziteti u Hannoveru i Budimpešti, <a href="${archiveLink}" target="_blank">Heartsound Library</a>. Snimci su preuzeti bez izmjena pod licencom <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/" target="_blank">CC BY-NC-ND 4.0</a>.</small>`)
}
function solo(a){document.querySelectorAll('audio').forEach(b=>{if(b!==a)b.pause()})}
document.querySelector('dialog').addEventListener('close',()=>solo(null))
window.breathClock=()=>current>=0&&sound&&!sound.paused?sound.currentTime:null
window.respLevel=(animal,phase)=>{
 let pivot=profile[cases.indexOf(animal)][0]===3?.345:.445
 return .5-.5*Math.cos(Math.PI*(phase<pivot?phase/pivot:1+(phase-pivot)/(1-pivot)))
}
function stopScope(){
 scopeToken++;if(sound){sound.pause();sound=null}
 current=-1;cancelAnimationFrame(graphID);window.focusModel?.(null)
 if($('#monitor')){$('#monitor').hidden=true;$('#monitor').innerHTML=''}
 if(d&&$('#audioPanel'))pulsePanel()
}
function cancelProcedure(){actionStamp++;busy=false;if($('#proc'))$('#proc').hidden=true;stopScope()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){solo(null);if(current>=0)stopScope()}})
function bringPatient(){
 let s=$('#stage');if(!s.classList.contains('big'))s.scrollIntoView({block:'center',behavior:'smooth'})
}
function listen(j){
 if(!c.t||busy)return
 if(j===current)return stopScope()
 stopScope();let key=scopeToken
 current=j;stamp=performance.now();let src='audio/'+(j?'h':'l')+(idx+1)+'.wav'
 let a=sound=new Audio(src);a.loop=true;a.volume=.74
 pulsePanel();bringPatient();window.focusModel?.('scope',j?4:3)
 $('#monitor').hidden=false
 $('#monitor').innerHTML=`<div class="audioname">${ic('AudioLines',21)}<span>${j?'Srce':'Pluća'} <small>· ${species[c.sp].toLowerCase()}, simulacija</small></span><strong id="count">0:00</strong></div><div class="wavebox"><canvas id="wave"></canvas></div><div class="kbd">${btn(ic('Pause',16)+' Zaustavi','stopScope()','stop')}${btn(j?'Slušaj pluća':'Slušaj srce','listen('+(1-j)+')','stop')}</div>`
 let failure=()=>{if(scopeToken===key){stopScope();popup('Reprodukcija nije uspjela','Provjeri zvuk u pregledniku i ponovo pokreni auskultaciju.')}}
 a.play().then(()=>{if(key!==scopeToken){a.pause();return}
 d.heard??=[false,false];d.heard[j]=true;save();pulsePanel();if(!d.finished&&d.step===0)work()
 }).catch(failure)
 let wav=null
 fetch(src).then(r=>r.arrayBuffer()).then(b=>wav=new Int16Array(b,44)).catch(()=>{})
 const cv=$('#wave'),g=cv.getContext('2d');cv.width=660;cv.height=84
 let lastSecond=-1
 function draw(){
  if(key!==scopeToken||!cv.isConnected)return
  let secs=Math.floor((performance.now()-stamp)/1000)
  if(secs>=60){stopScope();return}
  if(lastSecond!==secs){lastSecond=secs;$('#count').textContent='0:'+pad(secs)}
  g.clearRect(0,0,660,84);g.strokeStyle='#69dfcc';g.lineWidth=2;g.beginPath()
  const now=a.currentTime
  for(let i=0;i<660;i++){let k=wav?Math.floor((now-1.8+i/660*1.8)*16000):0
   let amp=wav&&k>=0?wav[k%wav.length]/32768:0;g.lineTo(i,42+amp*45)}
  g.stroke();graphID=requestAnimationFrame(draw)
 }
 draw()
}
function auscultationTask(){
 if(!c.t)return ''
 d.heard??=[false,false];d.aus??=[-1,-1]
 return `<section class="ear"><div class="row"><h3>${ic('Headphones')} Tumačenje auskultacije</h3><small>Samoprovjera</small></div><p class="muted">Poslušaj oba zvuka. Odaberi ono što čuješ, a zatim obrazloži svoj nalaz.</p>
 <div class="ausgrid">${patterns.map((opts,j)=>`<div><div>${btn(ic('Play',15)+(j?' Slušaj srce':' Slušaj pluća'),'listen('+j+')','link')}</div>
 <select aria-label="${j?'Srčani nalaz':'Plućni nalaz'}" onchange="d.aus[${j}]=+this.value;save()" ${d.heard[j]?'':'disabled'}><option value="-1">Odaberi nalaz</option>${opts.map((t,k)=>'<option value="'+k+'" '+(d.aus[j]===k?'selected':'')+'>'+t+'</option>').join('')}</select></div>`).join('')}</div>
 <label for="judgement">Na šta te nalaz upućuje?</label><textarea id="judgement" oninput="d.comment=this.value;save()" maxlength="900" placeholder="Poveži zvuk s anamnezom i kliničkim znakovima…">${esc(d.comment||'')}</textarea></section>`
}
function ausReport(){
 if(!c.t)return ''
 let checks=d.aus||[-1,-1],key=profile[idx]
 return `<div class="result"><h3>Auskultacija · ${checks.filter((v,i)=>v===key[i]).length} / 2</h3>
 ${key.map((v,i)=>`<p><b>${i?'Srce':'Pluća'} · ${patterns[i][v]}</b></p><p>Tvoj odgovor — ${patterns[i][checks[i]]||'Bez odgovora'}</p><p>${interpretations[i][v]}</p>`).join('')}
 ${d.comment?'<p class="answer">Tvoje tumačenje — '+esc(d.comment)+'</p>':''}
 <small>Ova samoprovjera je odvojena od 10 bodova za slučaj.</small></div>`
}
function progress(label,steps,duration,done){
 let id=++actionStamp;busy=true;bringPatient();let t0=performance.now()
 let node=$('#proc');node.hidden=false
 let lastStep=-1
 node.innerHTML='<b>'+label+'</b> · <span></span><div class="progress"><div style="width:100%;transform-origin:left"></div></div>'
 const bar=node.querySelector('.progress div'),caption=node.querySelector('span')
 function tick(){
  if(id!==actionStamp||!node.isConnected)return
  let t=Math.min(1,(performance.now()-t0)/duration)
  const step=Math.min(steps.length-1,Math.floor(t*steps.length))
  if(step!==lastStep){caption.textContent=steps[step];lastStep=step}
  bar.style.transform='scaleX('+t+')'
  if(t<1)return requestAnimationFrame(tick)
  busy=false;node.hidden=true;window.focusModel?.(null);done()
 }
 tick()
}
function examine(j){
 if(busy)return
 stopScope()
 bringPatient()
 window.startObservation(j)
 showFinding(j)
}
window.currentSample=()=>d.s
function sampleChoice(j){
 if(busy)return
 d.s=j;d.collected=-1;work()
}
function collect(){
 if(d.s<0||busy)return
 stopScope();let s=d.s,official=s===7||!c.t
 if(!c.t&&s!==7){return popup('Uzorkovanje obustavljeno','U ovom slučaju izbjegava se direktan kontakt. Za procjenu je nadležna službena veterinarska služba. Izmijeni izbor uzorka.')}
 let phases=official?['Prijava sumnje','Evidencija slučaja','Preuzimanje predmeta']:
 s===2||s===3||s===5?['Priprema brisa','Uzimanje uzorka','Odlaganje u epruvetu','Označavanje']:
 ['Priprema posude','Prikupljanje uzorka','Zatvaranje','Označavanje']
 let point=[7,1,5,6,1,c.sp==='rabbit'?0:5,8,1,7][s]
 window.focusModel?.('sample',point,3.55)
 progress(official?'Službeni postupak':sample[s],phases,3600,()=>{
 d.collected=s;work();step(2)
 })
}
function sampleBox(){
 return `<div class="collect"><div><strong>${d.s<0?'Odaberi uzorak':sample[d.s]}</strong><small>${d.s>=0&&d.s===d.collected?(d.s===7?'Predmet evidentiran':'Uzorak evidentiran')+' · VP-'+pad(idx+1):'Simulacija odabranog postupka'}</small></div>
 ${d.s<0?'':btn(ic('FlaskConical')+(d.collected===d.s?'Ponovi prikaz':d.s===7?'Prijavi slučaj':'Uzmi uzorak'),'collect()','outline')}</div>`
}
