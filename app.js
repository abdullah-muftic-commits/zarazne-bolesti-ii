const refs=[["MSD · Parvoviroza pasa","https://www.msdvetmanual.com/digestive-system/infectious-diseases-of-the-gastrointestinal-tract-in-small-animals/canine-parvovirus-infection-parvoviral-enteritis-in-dogs"],["MSD · Panleukopenija","https://www.msdvetmanual.com/digestive-system/infectious-diseases-of-the-gastrointestinal-tract-in-small-animals/feline-panleukopenia"],["MSD · Respiratorne infekcije goveda","https://www.msdvetmanual.com/respiratory-system/bovine-respiratory-disease-complex/viral-infections-associated-with-bovine-respiratory-disease-complex-in-cattle"],["MSD · Proljev teladi","https://www.msdvetmanual.com/digestive-system/intestinal-diseases-in-ruminants/diarrhea-in-neonatal-ruminants"],["MSD · Influenca konja","https://www.msdvetmanual.com/respiratory-system/respiratory-diseases-of-horses/equine-influenza"],["MSD · Infektivna anemija kopitara","https://www.msdvetmanual.com/generalized-conditions/equine-infectious-anemia/equine-infectious-anemia"],["MSD · Virusne bolesti kunića","https://www.msdvetmanual.com/exotic-and-laboratory-animals/rabbits/viral-diseases-of-rabbits"],["iCatCare · FIP","https://icatcare.org/resources/fip-caregiver-brochure.pdf"]]
const $=s=>document.querySelector(s), pad=n=>String(n).padStart(2,'0'), esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let idx=0,c,d,page=0,filter='',db={records:{},drafts:{}}
function loadProgress(){try{db=JSON.parse(localStorage.getItem('vet3'))||db;idx=db.idx||0}catch{}}
loadProgress()
const calm=matchMedia('(prefers-reduced-motion:reduce)')
// Animate from a starting look to the normal one. Nothing depends on it finishing.
function enter(el,from,duration=340,delay=0){if(el&&!calm.matches)el.animate([from,{}],{duration,delay,easing:'cubic-bezier(.2,.9,.25,1)',fill:'backwards'})}
const rise={opacity:0,translate:'0 14px'}
let shown={key:'',on:[]}
// Only what changed since the last render moves: a new step slides in, a new choice pops.
function settle(k){
 const key=idx+':'+k,first=shown.key!==key,marks=[...document.querySelectorAll('.work .option.active,.work .tab.done')],id=e=>e.getAttribute('onclick')
 if(first)enter($('.work .content'),rise)
 else marks.filter(e=>!shown.on.includes(id(e))).forEach(e=>enter(e.querySelector('.num'),{scale:.3},420))
 const graded=first&&k==='report'&&shown.key.startsWith(idx+':')
 shown={key,on:marks.map(id)}
 if(graded)countUp($('.score b'))
}
function countUp(el){
 if(calm.matches)return
 const total=+el.textContent,t0=performance.now()
 enter($('.score'),{scale:.8,opacity:0},520)
 const tick=()=>{if(!el.isConnected)return;const t=Math.min(1,(performance.now()-t0)/800);el.textContent=Math.round(total*(1-(1-t)**3));if(t<1)requestAnimationFrame(tick)}
 tick();setTimeout(()=>el.textContent=total,900)
}
function save(){db.idx=idx;try{localStorage.setItem('vet3',JSON.stringify(db))}catch{}}
function btn(t,fn,cl='',label=''){return '<button class="'+cl+'" onclick="'+fn+'" '+(label?'aria-label="'+label+'" title="'+label+'"':'')+'>'+t+'</button>'}
function popup(title,html){$('#modal').innerHTML=`<div class="actions" style="margin:0 0 16px"><h2>${title}</h2>${btn(ic('X'),'closePop()','square','Zatvori')}</div>${html}`;$('dialog').showModal()}
function closePop(){$('dialog').close()}
function help(){popup('Kako riješiti slučaj?',`<p>Otvori sliku iz anamneze. Podaci o trajanju bolesti, kontaktima i vakcinaciji dostupni su zasebno. Kliničke znakove procijeni posmatranjem pacijenta.</p><p>Otvori sva tri prikaza pregleda. Nazivi zavise od slučaja. Povlačenjem okreni životinju. Animaciju možeš zaustaviti i ponoviti. Dodirni mali prikaz uz model da ga povećaš. Obrati pažnju i na zvukove pacijenta. U slučaju propisanih ograničenja pregled se obavlja s distance.</p><p>Na laboratorijskom prikazu zelena traka označava referentni raspon. Pokazivač prikazuje relativni položaj rezultata. Ultrazvučni i termalni prikazi su simulirani. Na prikazu mliječnosti uporedi raniju i sadašnju količinu.</p><p>Za auskultaciju odaberi pluća ili srce. Zabilježi ono što čuješ u kartici Pregled. Zvukovi pacijenta su simulirani. Slike prikazuju izmišljene slučajeve. Dob i izgled životinje mogu se razlikovati između krupnog plana i modela.</p><p>Odredi radnu dijagnozu i dvije alternative, odaberi uzorak ili službeno uzorkovanje te predloži postupak. Pretpostavi da se sumnja na zaraznu bolest prijavljuje odmah, ne čekajući rezultat vježbe.</p><p>Od 10 bodova, 2 se odnose na radnu dijagnozu, po 1 na svaku alternativu, 2 na uzorkovanje i 4 na postupak. Recept možeš ispisati i dati nastavniku na pregled. Rezultate i odgovore vidi nastavnik.</p>${btn('Nastavni i stručni izvori '+ic('ChevronRight'),'sources()','link')}`)}
function sources(){popup('Izvori i opseg vježbe',`<p>UNSA, Veterinarski fakultet · Zarazne bolesti životinja s epizootiologijom II, 2025/26. Izbor od 30 izmišljenih kliničkih slučajeva. Prikazani parametri nisu referentni intervali.</p><p>Pravni okvir za vježbu u FBiH</p><a href="https://www.paragraf.ba/propisi/fbih/zakon-o-veterinarstvu.html" target="_blank">Zakon o veterinarstvu FBiH</a>${Object.values(laws).map(([a,b])=>'<p><a target="_blank" href="'+b+'">'+a+'</a></p>').join('')}<p>Zvukovi u pojedinačnim slučajevima su simulirani i prilagođeni veličini životinje. Uz slučajeve sa psima, za vježbu slušanja dostupni su i nemodificirani <a target="_blank" href="${archiveLink}">snimci srca pasa iz Hannovera i Budimpešte</a>.</p><p><a href="https://www.msdvetmanual.com/circulatory-system/diagnosis-of-heart-disease/diagnosis-of-heart-disease-in-animals" target="_blank">MSD · Auskultacija srca</a></p><p>Stručna literatura</p>${refs.map(([n,u])=>'<p><a target="_blank" href="'+u+'">'+n+'</a></p>').join('')}<p>3D modeli · Grab3D, CC0</p>${Object.entries({...species,puppy:'Štene',kitten:'Mače'}).map(([k,v])=>'<a target="_blank" href="https://grab3d.com/models/animals/'+k+'/">'+v+'</a>').join(' · ')}<p>Za štene i mače korišteni su zasebni modeli. Kod mladih preživara i prasadi prilagođene su proporcije osnovnog modela vrste. Dob i pasmina mogu odstupati od prikaza. Pokreti i vidljivi klinički znakovi su simulirani. Prateće slike su generirane ilustracije. Služe za opažanje u simulaciji. Ne predstavljaju kliničke snimke životinja.</p><p><a href="three.txt">Three.js</a> · <a href="lucide.txt">Lucide</a> · <a href="fonts/lexend-LICENSE.txt">Lexend</a></p>`)}
function nav(p){cancelProcedure();page=p;Object.assign(document.documentElement.dataset,{view:['case','list','progress'][p],sp:p?'':c.sp});$('nav').innerHTML=btn('<span>'+ic('PawPrint',26)+'</span><strong>Zarazne bolesti životinja<br>s epizootiologijom II</strong>','go(idx)','logo')+'<div class="mainnav">'+['Simulacija','Slučajevi','Moj napredak'].map((n,i)=>btn(ic(['Stethoscope','BookOpen','ChartNoAxesColumn'][i],22)+'<span>'+n+'</span>',['go(idx)','catalog(1)','catalog(2)'][i],i===p?'on':'')).join('')+'</div>'+btn('<b>'+initials()+'</b>','account()','me','Prijavljena osoba')+btn(ic('CircleHelp')+'<span>Upute</span>','help()','help');scrollTo(0,0)}
function shuffle(){go((idx+1+Math.floor(Math.random()*(cases.length-1)))%cases.length)}
const cutout=i=>`<img src="cutouts/${i+1}.webp" alt="" loading="lazy">`
const status=i=>db.records[i]?'done':db.drafts[i]?'open':''
function chips(){
 const kinds=[['','Sve životinje',cases.length],...Object.entries(species).map(([k,v])=>[k,v,cases.filter(x=>x.sp===k).length])]
 return `<div class="chips" role="group" aria-label="Vrsta životinje">${kinds.map(([k,v,n])=>`<button class="chip ${k?'sp-'+k:''}" aria-pressed="${k===filter}" onclick="filter='${k}';catalog(1)">${v} <i>${n}</i></button>`).join('')}</div>`
}
function caseCard(x,i){
 const r=db.records[i],s=status(i)
 return btn(`<b class="no">${pad(i+1)}</b>${cutout(i)}<span class="who"><strong>${species[x.sp]}</strong><small>${x.age}</small></span>${s?`<em class="state ${s}">${r?r.score+' / 10':'U toku'}</em>`:''}`,'go('+i+')','item sp-'+x.sp)
}
function catalog(p){nav(p);const rec=Object.values(db.records),n=rec.length
const avg=n?(rec.reduce((s,r)=>s+r.score,0)/n).toFixed(1).replace('.',','):'—'
$('main').innerHTML=`<div class="bar"><h1>${p===1?'Klinički slučajevi':'Moj napredak'}</h1>${btn(ic('Shuffle')+' Nasumično','shuffle()','outline')}</div>`+(p===1?
chips()+`<div class="list">${cases.map((x,i)=>filter&&x.sp!==filter?'':caseCard(x,i)).join('')}</div>`:
`<div class="summary"><div class="big"><b>${n}<i> / ${cases.length}</i></b><span>riješenih slučajeva</span><div class="progress"><div style="width:${100*n/cases.length}%"></div></div></div><div class="big"><b>${avg}<i> / 10</i></b><span>prosjek posljednjih pokušaja</span>${n?'':btn('Započni vježbu '+ic('ArrowRight'),'go(idx)','primary')}</div></div>
<div class="bykind">${Object.entries(species).map(([k,v])=>{const all=cases.map((x,i)=>i).filter(i=>cases[i].sp===k),ok=all.filter(i=>db.records[i]).length
return `<div class="kind sp-${k}"><h2>${v}<small>${ok} / ${all.length}</small></h2><div class="tiles">${all.map(i=>{const r=db.records[i],s=status(i),t=r?r.score+' / 10':s?'U toku':'Nije započeto'
return `<button class="tile ${s}" onclick="${r?'review':'go'}(${i})" aria-label="Slučaj ${pad(i+1)}, ${t}" title="${t}"><b>${pad(i+1)}</b>${s?`<small>${r?r.score+'/10':'u toku'}</small>`:''}</button>`}).join('')}</div></div>`}).join('')}</div>
<p class="muted">Napredak se čuva u ovom pregledniku, a rezultate vidi i nastavnik. Odaberi riješen slučaj za pregled ili ponavljanje.</p>`)
;[...document.querySelectorAll('.item,.kind,.summary .big')].slice(0,16).forEach((e,i)=>enter(e,{opacity:0,translate:'0 18px'},380,i*24))
enter($('.summary .progress div'),{scale:'0 1'},800,200)}
const currentAreas=()=>window.examAreas(idx+1)
const contextData=[
'1 dan|Jedna doza vakcine|Dolazak iz legla prije 7 dana|Još jedno štene u leglu',
'Od jutros|Još 4 krave|Susjedna farma',
'2 dana|Povratak s takmičenja|Propuštena revakcinacija|Više konja',
'Azil|Nevakcinisano|2 uginuća',
'2 dana|3 uginuća|Divlje svinje u okolini|Potvrda u toku',
'Više janjadi|Jedna ovca u laktaciji',
'Od jutros|Još dva teleta u grupi',
'Nevakcinisan|Udomljen prije 3 sedmice',
'Boravak vani|Brojni komarci|Još jedan kunić',
'Dolazak novih junica prije 5 dana|Više životinja',
'Od jučer|Kraj ljeta|Stajaća voda|Jedan konj',
'Nakon preseljenja|Slična epizoda prošle godine',
'Više legala|Kontakt s farmom na kojoj je potvrđen pestivirus',
'Kasno ljeto|Brojni insekti u sumrak',
'Kontakt s lisicom prije mjesec dana|Vakcinacija nepoznata',
'1 sedmica|Više teladi u istom objektu',
'2 dana|Cijelo leglo|2 uginuća|Više legala u prasilištu',
'Više mačaka u domaćinstvu|Bez odgovora na antibiotik',
'Ljeto|Mnogo obada|Skrining na retrovirus kopitara (+)',
'3 sedmice|Čest kontakt s drugim mladim psima',
'Nekoliko mjeseci|Još dvije starije ovce|Bez odgovora na antibiotike',
'2 dana|Gotovo cijela grupa|Bez uginuća',
'Jedan slučaj u stadu|Janjenje u susjednom objektu',
'Nekoliko mjeseci|Izlazi vani|Prvi test na p27 (+)',
'Po dolasku novih životinja|Nepoznato porijeklo|2 uginuća',
'Dolazak novih konja|Dva gubitka gravidnosti u posljednjem tromjesečju',
'Više legala|Uzgajalište i prasilište|Obje kuge svinja prethodno isključene',
'Postepen tok|Raniji skrining stada na BLV (+)',
'Od jutros|2 uginuća|Nova životinja u grupi|Nevakcinisani',
'Proširenje stada|Više ovaca|Među njima i janjad']
function story(){popup('Anamneza','<div class="story-detail">'+historyPicture(idx+1,true)+'</div>')}
function extra(){ $('#extra').innerHTML=btn(ic(d.extra?'Minus':'Plus',17)+(d.extra?'Sakrij podatke':'Dodatni podaci'),'d.extra=!d.extra;save();extra()','link')+(d.extra?'<div class="story-points">'+contextData[idx].split('|').map(t=>'<span>'+t+'</span>').join('')+'</div>':'')}
function showFinding(j){if(!d.seen.includes(j))d.seen.push(j);work()}

function go(i){idx=(i+cases.length)%cases.length;c=cases[idx];nav(0);d=db.drafts[idx]??={seen:[],extra:false,step:0,dx:'',dd:[],s:-1,t:-1,note:'',finished:false};save()
$('main').innerHTML=`<div class="hero"><div class="bar"><h1><span>Klinički slučaj</span> <b>${pad(idx+1)}</b></h1><div class="row">${btn(ic('Shuffle')+' Nasumični slučaj','shuffle()','outline shuffle')}${btn(ic('ChevronLeft'),'go(idx-1)','square','Prethodni slučaj')}<span class="counter">${pad(idx+1)} / ${cases.length}</span>${btn(ic('ChevronRight'),'go(idx+1)','square','Sljedeći slučaj')}</div></div>
<div class="grid"><div class="patient"><div id="stage"><canvas tabindex="0" role="img" aria-label="3D model · ${species[c.sp]}. Koristi strelice za rotaciju."></canvas><div class="loading"><i></i>Učitavanje 3D modela…</div>${btn(ic('ScanLine',18)+' Oznake','togglePins()','mode','Prikaži ili sakrij oznake pregleda')}${btn(ic('Search',17)+' '+currentAreas()[0].label,'viewHead()','mode face',currentAreas()[0].title)}${currentAreas().map(({title},j)=>btn(ic('Plus'), 'examine('+j+')','pin',title)).join('')}${btn(ic('Maximize'),'expand()','expand','Proširi ili smanji prikaz')}<div class="hint">${ic('Rotate3D')} Povuci za rotaciju</div><div id="monitor" hidden></div><div id="proc" hidden></div><div class="tools">${btn(ic('Rotate3D'),'turntable()','turntable','Automatska rotacija')}${btn(ic('Plus'),'adjust(.15)','','Približi')}${btn(ic('Minus'),'adjust(-.15)','','Udalji')}${btn(ic('RotateCcw'),'adjust(0)','reset','Vrati pogled')}</div></div><div class="quick" role="group" aria-label="Prikazi pregleda"></div></div>
<div class="card info"><div class="ident"><div><h2>${species[c.sp]===c.name?c.name:species[c.sp]+' · '+c.name.toLowerCase()}</h2><small>${c.age}, ${c.kg} kg</small></div></div><section class="story">${btn(historyPicture(idx+1)+ic('Maximize'),'story()','storyshot','Povećaj prikaz iz anamneze')}<div><h3>${ic('BookOpen')} Anamneza</h3><div id="extra"></div></div></section><section class="vitalbox" style="--beat:${60/c.v[1]||0}s"><h3>${ic('Activity')} Vitalni parametri</h3><div class="vitals">${['Temperatura','Puls','Disanje'].map((n,j)=>`<div class="vital"><small>${ic(['Thermometer','HeartPulse','Wind'][j],16)}${n}</small><b>${c.v[j]} <i>${j?'/min':'°C'}</i></b></div>`).join('')}</div>${c.v[0]==='–'?'<p>Pregled samo izdaleka zbog rizika od izlaganja.</p>':''}</section><section id="audioPanel"></section></div></div></div>
<div class="card work"></div>`
extra();pulsePanel();showModel(c);shown.key='';work();enter($('.info'),rise);document.querySelectorAll('.quick button').forEach((e,i)=>enter(e,rise,340,60+i*50))}
function togglePins(){if($('#stage .face').classList.contains('active'))window.viewHead();let on=$('#stage').classList.toggle('markers');$('#stage .mode').classList.toggle('active',on);$('#stage .mode').setAttribute('aria-pressed',on)}
function expand(){$('#stage').classList.toggle('big')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open)$('#stage')?.classList.remove('big')})
const choices=()=>[...new Set([c.dx,...c.dd,...cases.filter(x=>x.sp===c.sp).map(x=>x.dx),'Salmoneloza','Trovanje','Pastereloza','Bakterijska bronhopneumonija','Leptospiroza'])].sort((a,b)=>a.localeCompare(b,'bs'))
function selectDx(i){const v=choices()[i];if(!d.dx){d.dd=d.dd.filter(x=>x!==v);d.dx=v}else if(d.dx===v)d.dx='';else if(d.dd.includes(v))d.dd=d.dd.filter(x=>x!==v);else if(d.dd.length<2)d.dd.push(v);else return popup('Već su odabrane dvije alternative','Ukloni jednu od označenih dijagnoza prije novog odabira.');work()}
function step(j){cancelProcedure();d.step=j;work();$('.work').scrollIntoView({block:'start',behavior:'smooth'})}
function option(n,fn,on,flag=''){return btn('<div class="num">'+(flag||(on?ic('Check',16):''))+'</div><span>'+n+'</span>',fn,'option '+(on?'active':''))}
function work(){save();recordStart();document.querySelectorAll('.pin').forEach((p,i)=>{let on=d.seen.includes(i);p.classList.toggle('seen',on);p.innerHTML=ic(on?'Check':'Plus',17)})
$('.quick').innerHTML=currentAreas().map(({label,title},i)=>btn(ic(d.seen.includes(i)?'Check':'Play',16)+'<span>'+label+'</span>','examine('+i+')','watch '+(d.seen.includes(i)?'seen':''),title)).join('')
if(d.finished)return report()
const k=d.step,ok=[d.seen.length===3,d.dx&&d.dd.length===2,d.s>=0&&d.collected===d.s,d.t>=0]
let body=''
if(k===0)body=`<div class="bar" style="margin:0"><h2>Klinički pregled</h2><small>${d.seen.length} / 3 prikaza</small></div><p class="muted">Odaberi dio pregleda. Klikni na detalj uz životinju da ga povećaš.</p><div class="findings">${currentAreas().map(({title},i)=>option(title+'<small>'+(d.seen.includes(i)?'Ponovi prikaz':'Pokreni pregled')+'</small>','examine('+i+')',d.seen.includes(i),d.seen.includes(i)?'':ic('Plus',16))).join('')}</div>`
if(k===0)body+='<label for="observed" class="obslabel">Šta uočavaš na pacijentu?</label><textarea id="observed" placeholder="Tvoje bilješke…" maxlength="1200" oninput="d.observed=this.value;save()">'+esc(d.observed||'')+'</textarea>'+auscultationTask()
if(k===1)body=`<h2>Diferencijalna dijagnoza</h2><p>Prvo odaberi najvjerovatniju dijagnozu (1), zatim dvije alternative (2 i 3). Ponovni klik uklanja odabir.</p><div class="options">${choices().map((v,i)=>option(v,'selectDx('+i+')',v===d.dx||d.dd.includes(v),v===d.dx?'1':d.dd.includes(v)?d.dd.indexOf(v)+2:'')).join('')}</div>`
if(k===2)body=`<h2>Odabir uzorka</h2><p>Koji uzorak predlažeš za etiološku dijagnozu? Ako je potrebna službena intervencija, odaberi odgovarajući postupak.</p><div class="options">${sample.map((v,i)=>option(v,'sampleChoice('+i+')',i===d.s)).join('')}</div>`
if(k===2)body+=sampleBox()
if(k===3)body=`<h2>Terapija i mjere</h2><p>Odaberi prioritetni postupak za ovog pacijenta.</p><div class="options">${[0,1,2,3,4,5,6,7,8,9,10,13,11,12].map(i=>option(plans[i][0],'d.t='+i+';work()',i===d.t)).join('')}</div>${d.t>=0?'<div class="notice">'+plans[d.t][1]+'</div>':''}<h3><label for="rx">Recept ili obrazloženje odluke</label></h3><p class="muted">Za raspravu s nastavnikom. Navedi lijek, dozu, put primjene, interval i trajanje ili obrazloži zašto ne propisuješ lijek. Tekst se ne boduje automatski.</p><textarea id="rx" maxlength="2400" oninput="d.note=this.value;save()" placeholder="Upiši svoj prijedlog…">${esc(d.note)}</textarea>`
$('.work').innerHTML='<div class="tabs">'+['Pregled','Dijagnoza','Uzorak','Terapija'].map((n,j)=>btn('<span class="num">'+(ok[j]?ic('Check',15):j+1)+'</span>'+n,'step('+j+')','tab '+(j===k?'on':ok[j]?'done':''))).join('')+'</div><div class="content">'+body+'<div class="actions">'+(k?btn(ic('ArrowLeft')+' Nazad','step('+(k-1)+')','outline'):'<small>Korak 1 od 4</small>')+btn(['Dijagnoza','Odabir uzorka','Terapija','Predaj odluke'][k]+ic('ArrowRight'),'next()','primary')+'</div></div>';settle(k)}
function next(){if(busy)return;stopScope();if(d.step===2&&d.s>=0&&d.collected!==d.s)return collect();let missing=[d.seen.length<3,!d.dx||d.dd.length!==2,d.s<0||d.collected!==d.s,d.t<0];let j=d.step===3?missing.indexOf(true):missing[d.step]?d.step:-1
if(j>=0){step(j);return popup('Dovrši korak', ['Pregledaj sva tri prikaza.','Odaberi radnu dijagnozu i dvije alternative.','Odaberi uzorak i pokreni simulaciju uzorkovanja ili prijavi slučaj.','Odaberi terapijski postupak.'][j])}
if(d.step<3)return step(d.step+1)
if(c.t&&!d.omitAudio&&(!d.aus||d.aus.includes(-1)))return popup('Auskultacija nije završena','<p>Vrati se na pregled i zabilježi nalaze ili završi slučaj bez zvučne samoprovjere.</p><div class="actions">'+btn('Bez zvuka','closePop();d.omitAudio=true;next()','outline')+btn('Na pregled','closePop();step(0)','primary')+'</div>')
recordFinish();d.finished=true;db.records[idx]={score:score().reduce((a,b)=>a+b),...d};work();$('.work').scrollIntoView()
if(c.t===0&&(d.t!==0||d.note.trim()))popup(d.t!==0?'Upozorenje · terapija zaustavljena':'Provjeri obrazloženje odluke',warning()+btn('Pregledaj rezultat','closePop()','primary'))}
function score(){return [d.dx===c.dx?2:c.dd.includes(d.dx)?1:0,d.dd.filter(a=>[c.dx,...c.dd].includes(a)).length,c.s.includes(d.s)?2:0,d.t===c.t?4:0]}
function warning(){let l=laws[c.dx];return '<div class="notice warning">'+(l?`<b>Propisane mjere imaju prednost.</b> Pri sumnji odmah obavijestiti veterinarskog inspektora i spriječiti premještanje. Nakon službene potvrde na ovoj farmi inspektor nalaže usmrćivanje ${l[2]} pod službenim nadzorom. Liječenje umjesto naložene mjere nije dopušteno. <a target="_blank" href="${l[1]}">${l[0]}</a>.`:'<b>Ne započinjati samostalno liječenje.</b> U ovom scenariju prvo prijavi sumnju i slijedi službene upute. To samo po sebi ne znači da je svaka potporna terapija zakonom zabranjena.')+'</div>'}
function report(){let points=score(),total=points.reduce((a,b)=>a+b)
$('.work').innerHTML=`<div class="content"><div class="verdict"><div class="score"><b>${total}</b><span>/ 10<br>bodova</span></div><div><h2>${c.dx}</h2><p>${c.why}</p></div></div>${c.t===0?warning():ausReport()}
${['Radna dijagnoza','Diferencijalna dijagnoza','Uzorak ili postupak','Terapija i mjere'].map((v,i)=>`<div class="result ${points[i]===[2,2,2,4][i]?'':'warning'}"><h3>${v} · ${points[i]} / ${[2,2,2,4][i]}</h3><p>Tvoj odgovor — ${[d.dx,d.dd.join(', '),sample[d.s],plans[d.t][0]][i]}</p><b>${['Predviđena dijagnoza — '+c.dx,'Moguće alternative — '+c.dd.join(', '),c.s.map(x=>sample[x]).join(' ili '),plans[c.t][0]][i]}</b>${i===3?'<p>'+plans[c.t][1]+'</p>':''}</div>`).join('')}
${d.observed?'<h3>Zapažanja pri pregledu</h3><p class="answer">'+esc(d.observed)+'</p>':''}
${d.note?'<h3>Za pregled s nastavnikom</h3><p class="answer">'+esc(d.note)+'</p>':''}<p class="muted">Bodovi se odnose na ponuđene odgovore u ovoj vježbi. Klinička sumnja zahtijeva potvrdu.</p>
<div class="actions">${btn(ic('RotateCcw')+' Ponovi','retry()','outline')}${btn(ic('Printer')+' Ispiši','print()','link')}${btn('Sljedeći slučaj '+ic('ArrowRight'),'go(idx+1)','primary')}</div></div>`;settle('report')}
function review(i){let draft=db.drafts[i];if(!draft||draft.finished)return go(i);popup('Ponavljanje je u toku','<p>Prethodni rezultat je '+db.records[i].score+' / 10. Možeš nastaviti novi pokušaj.</p>'+btn('Nastavi','closePop();go('+i+')','primary'))}
function retry(){delete db.drafts[idx];go(idx)}
requireName(()=>go(idx))
