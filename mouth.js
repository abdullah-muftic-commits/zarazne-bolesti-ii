// The cow model is one closed skin with no mouth inside it. For a calf that breathes through an open mouth
// this cuts the skin along the real lip line under the muzzle, and adds a lining and a tongue.
// Returns a new mesh: `jaw` says how far each vertex drops with the lower jaw, `flare` how nostrils widen.
window.openMouth=mesh=>{
 const {base,normal,uv,f,occlusion}=mesh,n0=mesh.n
 // Muzzle frame: s runs across the head, f forwards along it.
 const yaw=.3178,fx=Math.sin(yaw),fz=Math.cos(yaw),at=[.146,.70,.80]
 const side=p=>(p[0]-at[0])*fz-(p[2]-at[2])*fx, ahead=p=>(p[0]-at[0])*fx+(p[2]-at[2])*fz
 const world=(s,y,a)=>[at[0]+s*fz+a*fx,y,at[2]-s*fx+a*fz]
 // The lip line seen from below is a rounded U, open towards the throat.
 const mid=.001,half=.049,back=-.035,long=.0605,round=2.4
 const inside=(s,a)=>1-Math.abs((s-mid)/half)**round-Math.max(0,(a-back)/long)**round
 const drop=a=>{const x=Math.max(0,(a-back)/long);return x*x*1.2/(x+.2)}

 const pos=Array.from(base.subarray(0,n0*3)),nor=Array.from(normal.subarray(0,n0*3)),tex=Array.from(uv.subarray(0,n0*2)),ao=Array.from(occlusion.subarray(0,n0))
 const jaw=new Array(n0).fill(0),paint=new Array(n0*3).fill(1),tris=[]
 const point=i=>[pos[3*i],pos[3*i+1],pos[3*i+2]]
 const add=(p,nr,t,o,j,c=[1,1,1])=>{pos.push(...p);nor.push(...nr);tex.push(...t);ao.push(o);jaw.push(j);paint.push(...c);return jaw.length-1}

 const level=new Float32Array(n0).fill(NaN)
 for(let i=0;i<n0;i++){
  const p=point(i),a=ahead(p)
  if(p[1]>.71||a<back-.02||a>.075||Math.abs(side(p))>.08)continue
  level[i]=inside(side(p),a)||1e-6
  if(level[i]>0)jaw[i]=drop(a)
 }
 // Split every triangle that the lip line crosses. Each crossing gets one vertex for each lip.
 const cuts=new Map(),rim=[]
 const cut=(i,j)=>{
  const key=i<j?i*1e6+j:j*1e6+i;let c=cuts.get(key);if(c)return c
  const P=point(i),Q=point(j),up=level[i]>0;let lo=0,hi=1
  for(let k=0;k<12;k++){const m=(lo+hi)/2,p=P.map((v,q)=>v+(Q[q]-v)*m);if(inside(side(p),ahead(p))>0===up)lo=m;else hi=m}
  const t=(lo+hi)/2,mix=(l,k,w)=>Array.from({length:w},(_,q)=>l[k?j*w+q:i*w+q]),blend=(l,w)=>{const a=mix(l,0,w),b=mix(l,1,w);return a.map((v,q)=>v+(b[q]-v)*t)}
  const p=blend(pos,3),nr=blend(nor,3),m=Math.hypot(...nr)||1,args=[p,nr.map(v=>v/m),blend(tex,2),blend(ao,1)[0]]
  rim.push(p);c={upper:add(...args,0),lower:add(...args,drop(ahead(p)))};cuts.set(key,c);return c
 }
 for(let k=0;k<f.length;k+=3){
  const v=[f[k],f[k+1],f[k+2]],inn=v.map(i=>level[i]>0)
  if(v.some(i=>Number.isNaN(level[i]))||inn[0]===inn[1]&&inn[1]===inn[2]){tris.push(...v);continue}
  while(!(inn[0]!==inn[1]&&inn[0]!==inn[2])){v.push(v.shift());inn.push(inn.shift())}
  const [a,b,c]=v,p=cut(a,b),q=cut(a,c),mine=inn[0]?'lower':'upper',rest=inn[0]?'upper':'lower'
  tris.push(a,p[mine],q[mine],p[rest],b,c,p[rest],c,q[rest])
 }

 // The scan has almost no chin under the lip. Give the lower jaw some depth away from its edge.
 for(let i=0;i<n0;i++)if(jaw[i]>0){const x=Math.min(1,level[i]/.42),b=Math.min(1,jaw[i]/.45);pos[3*i+1]-=.013*x*(2-x)*b*b*(3-2*b)}

 // Everything inside the mouth takes its colour from one spot of pink skin beside the nostril.
 let skin=0,best=9
 for(let i=0;i<n0;i++){const p=point(i),d=Math.hypot(side(p)+.02,p[1]-.721,ahead(p)-.045);if(d<best){best=d;skin=i}}
 const pink=[uv[2*skin],uv[2*skin+1]]
 const height=(s,a)=>{let w=0,y=0;for(const p of rim){const q=1/((side(p)-s)**2+(ahead(p)-a)**2+2e-6)**2;w+=q;y+=q*p[1]}return y/w}
 const N=56,edge=[]
 for(let i=0;i<=N;i++){
  const t=Math.PI*i/N,c=Math.cos(t),k=2/round
  const s=mid-half*Math.sign(c)*Math.abs(c)**k,a=back+long*Math.sin(t)**k
  edge.push([s,a,height(s,a)])
 }
 // Lining: rings from the lip inwards. The floor drops with the jaw, the palate stays with the skull.
 const roof=[[1.004,0,.6],[.95,.0035,.46],[.84,.0065,.3],[.55,.008,.18],[0,.009,.12]]
 const floor=[[1.004,-.0012,.5],[.955,-.0014,.46],[.89,.002,.3],[.6,.007,.17],[0,.007,.1]]
 const line=(up)=>{
  let last=null
  for(const [r,deep,tone] of up?roof:floor){
   const row=edge.map(([s,a,y])=>{
    const S=mid+(s-mid)*r,A=back+(a-back)*r,wall=Math.min(1,(A-back)/.012)
    return add(world(S,y+(up?deep:-deep)*wall,A),[0,up?-1:1,0],pink,235,up?0:drop(A),[tone,tone*.72,tone*.74])
   })
   if(last)for(let i=0;i<N;i++)tris.push(last[i],row[i],last[i+1],last[i+1],row[i],row[i+1])
   last=row
  }
 }
 line(true);line(false)
 // Tongue: a low, soft mound resting on the floor of the mouth, behind the lower lip.
 const U=20,V=10,tongue=[]
 for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
  const t=2*Math.PI*i/U,h=Math.PI/2*j/V,r=Math.cos(h),s=mid+.026*r*Math.cos(t),a=-.012+.027*r*Math.sin(t),groove=.0016*Math.exp(-(((s-mid)/.004)**2))
  const w=[Math.cos(t)*r,Math.sin(h),Math.sin(t)*r],shade=.34+.28*Math.sin(h)
  tongue.push(add(world(s,height(mid,back+long)-.008+.0062*Math.sin(h)-groove*Math.sin(h),a),[w[0]*fz+w[2]*fx,w[1],w[2]*fz-w[0]*fx],pink,240,drop(a),[shade,shade*.9,shade*.96]))
 }
 for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=tongue[j*(U+1)+i],b=tongue[j*(U+1)+i+1],c=tongue[(j+1)*(U+1)+i],d=tongue[(j+1)*(U+1)+i+1];tris.push(a,b,c,b,d,c)}

 // Each nostril widens around its own opening, so the rest of the muzzle keeps its shape.
 const n=jaw.length,flare=new Float32Array(n*3)
 for(let i=0;i<n0;i++)for(const c of [[.192,.719,.815],[.124,.721,.837]]){
  const d=point(i).map((v,k)=>v-c[k]),w=Math.exp(-(d[0]**2+d[1]**2+d[2]**2)/.02**2)
  if(w>.01)for(let k=0;k<3;k++)flare[3*i+k]+=d[k]*w
 }
 return {...mesh,n,base:new Float32Array(pos),normal:new Float32Array(nor),uv:new Float32Array(tex),occlusion:new Uint8Array(ao),f:n>65535?new Uint32Array(tris):new Uint16Array(tris),
  jaw:new Float32Array(jaw),flare,paint:new Float32Array(paint),forward:[fx,fz]}
}
