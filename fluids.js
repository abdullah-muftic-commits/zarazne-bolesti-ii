// Drool, nasal and ocular discharge as small 3D fluids.
// viewer.js hands over the posed animal; everything here is in model units (animal height is about 1).
(()=>{
const vs=`#version 300 es
precision highp float;
in vec3 pt;in vec4 across;in vec4 tint;in float fade;
uniform vec4 frame;
out vec4 vA;out vec4 vT;out float vF;
void main(){gl_Position=vec4(frame.xy+pt.xy*frame.zw,-pt.z*.55,1.);vA=across;vT=tint;vF=fade;}`
const fs=`#version 300 es
precision highp float;
in vec4 vA;in vec4 vT;in float vF;out vec4 frag;
void main(){
  float s=clamp(vA.x,-1.,1.),c=sqrt(1.-s*s);
  vec2 side=normalize(vA.yz),along=vec2(side.y,-side.x);
  vec3 N=normalize(vec3(side*s-along*vA.w*.8,c+.08));
  vec3 L=normalize(vec3(-.46,.72,.55)),H=normalize(L+vec3(0.,0.,1.));
  float rim=pow(1.-c,1.6);
  float spec=pow(max(dot(N,H),0.),70.)+.16*pow(max(dot(N,H),0.),10.);
  float glow=pow(max(dot(N,normalize(vec3(.42,-.66,.6))),0.),4.);
  float lit=.66+.42*max(dot(N,L),0.);
  float a=mix(.20+.62*rim,.95-.12*rim,vT.a);
  vec3 col=mix(vT.rgb*(1.-.62*rim)+glow*.3,vT.rgb*lit*(1.-.35*rim)+vT.rgb*glow*.16,vT.a);
  float edge=1.-smoothstep(1.-min(1.,1.6*fwidth(vA.x)),1.,abs(vA.x));
  float shine=min(1.,spec*mix(.95,.6,vT.a));
  float k=edge*vF;
  frag=vec4(min(vec3(1.),col*a+shine)*k,min(1.,a+shine)*k);
}`
const G=5.2, mix=(a,b,t)=>a+(b-a)*t, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const soft=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
const wob=(t,s)=>.5+.27*Math.sin(t*1.13+s*5.1)+.23*Math.sin(t*2.41+s*9.7)

const clear=[.88,.95,.95,.10], serous=[.86,.93,.92,.16], pus=[.86,.80,.50,.84], mucus=[.88,.81,.60,.78], blood=[.47,.035,.04,.86]

// Follow gravity over the skin from a start point. Each step remembers the vertices it rests on, so it moves with the pose.
function runDown(mesh,start,max){
 let best=[];best.len=0
 for(let i=0;i<7&&best.len<.022;i++){const p=follow(mesh,[start[0],start[1]-i*.006,start[2]],max);if(p.len>best.len||!best.length)best=p}
 return best
}
function follow(mesh,start,max){
 const near=[],reach=(max+.06)**2,{base,normal,n}=mesh
 for(let i=0;i<n;i++){const x=base[3*i]-start[0],y=base[3*i+1]-start[1],z=base[3*i+2]-start[2];if(x*x+y*y+z*z<reach)near.push(i)}
 const rest=p=>{
  const best=[]
  for(const i of near){const x=base[3*i]-p[0],y=base[3*i+1]-p[1],z=base[3*i+2]-p[2],q=x*x+y*y+z*z
   if(best.length<7||q<best[6][0]){best.push([q,i]);best.sort((a,b)=>a[0]-b[0]);best.length>7&&best.pop()}}
  let sum=0;const at=[0,0,0],nr=[0,0,0],on=best.map(([q,i])=>{const w=1/(q+2e-5);sum+=w;return[i,w]})
  for(const o of on){o[1]/=sum;for(let k=0;k<3;k++){at[k]+=o[1]*base[3*o[0]+k];nr[k]+=o[1]*normal[3*o[0]+k]}}
  const l=Math.hypot(...nr)||1;return{at,nr:nr.map(v=>v/l),on}
 }
 const path=[rest(start)];let len=0
 while(len<max){
  const c=path[path.length-1],t=[c.nr[0]*c.nr[1],c.nr[1]**2-1,c.nr[2]*c.nr[1]],m=Math.hypot(...t)
  if(m<.3||c.nr[1]<-.62)break
  const q=rest(c.at.map((v,k)=>v+t[k]/m*.007)),step=Math.hypot(...q.at.map((v,k)=>v-c.at[k]))
  if(q.at[1]>c.at[1]-.0008)break
  len+=step;path.push(q)
 }
 path.len=len;return path
}

// A viscous thread: it lengthens, thins, swings with the head, then lets go.
class Strand{
 constructor(o){Object.assign(this,{seed:Math.random()*9,n:14,mass:.35,rest:0},o);this.L=mix(this.min,this.max,.15+.6*Math.random());this.p=null}
 step(dt,root,out,quiet){
  const n=this.n
  if(!this.p||Math.hypot(root[0]-this.p[0][0],root[1]-this.p[0][1],root[2]-this.p[0][2])>.12){
   this.p=Array.from({length:n},(_,i)=>[root[0],root[1]-this.L*i/(n-1),root[2]]);this.q=this.p.map(v=>v.slice())}
  this.age=(this.age||0)+dt
  if(this.rest>0){this.rest-=dt;this.L+=(this.min-this.L)*(1-Math.exp(-11*dt))}
  else{this.L+=this.grow*dt*(.35+1.3*wob(this.age,this.seed))*(quiet?0:1);this.mass=Math.min(1,this.mass+dt*this.fill)}
  if(this.L>this.max&&!quiet)this.snap(out)
  const steps=Math.max(1,Math.round(dt*120)),h=dt/steps,damp=Math.exp(-2.6*h)
  for(let k=0;k<steps;k++){
   for(let i=1;i<n;i++){const p=this.p[i],q=this.q[i];for(let a=0;a<3;a++){const v=(p[a]-q[a])*damp;q[a]=p[a];p[a]+=v}p[1]-=G*h*h}
   const f=(k+1)/steps,r0=this.root||root,r=root.map((v,a)=>mix(r0[a],v,f)),seg=this.L/(n-1)
   for(let it=0;it<9;it++){this.p[0]=r.slice()
    for(let i=1;i<n;i++){const a=this.p[i-1],b=this.p[i],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1e-6,e=(l-seg)/l*(i===1?1:.5)
     for(let c=0;c<3;c++){if(i>1)a[c]+=d[c]*e;b[c]-=d[c]*e}}}
   for(const p of this.p)if(p[1]<.002)p[1]=.002
  }
  this.root=root.slice()
 }
 snap(out){
  const cut=Math.round(mix(3,7,Math.random())),tail=this.p[this.n-1],prev=this.q[this.n-1],top=this.p[cut]
  out.push({at:tail.slice(),v:tail.map((v,a)=>clamp((v-prev[a])*120,-.5,.5)),len:Math.max(.004,top[1]-tail[1]),r:this.bob()*1.02,tint:this.tint})
  const keep=this.L*cut/(this.n-1),old=this.p.map(v=>v.slice())
  for(let i=0;i<this.n;i++){const f=i/(this.n-1)*cut,j=Math.min(cut-1,Math.floor(f)),w=f-j;this.p[i]=old[j].map((v,a)=>mix(v,old[j+1][a],w));this.q[i]=this.p[i].slice()}
  this.L=Math.max(this.min,keep);this.mass=.12;this.rest=.5+Math.random()*1.1
 }
 bob(){return this.r*(.72+.88*Math.cbrt(this.mass))}
 at(u){const f=clamp(u)*(this.n-1),j=Math.min(this.n-2,Math.floor(f));return this.p[j].map((v,a)=>mix(v,this.p[j+1][a],f-j))}
 shape(){
  const R=this.bob(),L=Math.max(this.L,R*1.6),pull=soft(this.min,this.max,this.L),thread=this.r*mix(.74,.30,pull),pts=[]
  for(let i=0;i<=46;i++){
   const u=1-(1-i/46)**1.7,d=(1-u)*L
   let r=thread*(1+.18*Math.sin(u*L*190+this.seed))+this.r*(this.joined?.12:.8)*Math.exp(-u*L/.0065)
   // beads that gather on the thread and slide down it
   for(let b=0;b<2;b++){const w=(this.age*(.16+.07*b)+b*.47+this.seed)%1;r+=this.r*.5*pull*Math.sin(Math.PI*w)*Math.exp(-(((u-w*.9)*L/.0065)**2))}
   const neck=R*Math.exp(-(((d-R*.9)/(R*1.7))**2))*.95,ball=d<2*R?Math.sqrt(Math.max(0,1-((d-R)/R)**2))*R:0
   r=d<R?Math.max(ball,.0002):Math.max(r,ball,d<4.5*R?neck:0)
   if(!this.joined)r*=Math.sqrt(clamp(.12+u*L/.004))
   const p=this.at(u);p[1]-=Math.max(0,R*1.6-this.L)*u;pts.push([p,r])
  }
  return pts
 }
}

window.Fluids=(gl,mesh,xe,t,kind)=>{
 const has=(...l)=>l.includes(t),small={cat:.62,rabbit:.62,dog:.85,sheep:.85,pig:.95}[kind]||1
 if(!has(2,3,8,10,12,13,14,15,22,23,25,26,29))return null
 const main=gl.getParameter(gl.CURRENT_PROGRAM),prog=gl.createProgram(),fe=xe.coords
 for(const [k,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s);gl.deleteShader(s)}
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 const vao=gl.createVertexArray(),buf=gl.createBuffer(),F=12,frame=gl.getUniformLocation(prog,'frame')
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 for(const [name,size,off] of [['pt',3,0],['across',4,3],['tint',4,7],['fade',1,11]]){const l=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,F*4,off*4)}
 gl.bindVertexArray(null)

 const mark=i=>{const q=3*(mesh.n+i);return[fe[q],fe[q+1],fe[q+2]]}
 const place=(s,lift)=>{const p=[0,0,0];for(const [i,w] of s.on)for(let k=0;k<3;k++)p[k]+=w*fe[3*i+k];return p.map((v,k)=>v+s.nr[k]*lift)}
 const strands=[],runs=[],drops=[],pools=[],froth=[]
 const strand=o=>{const s=new Strand(o);strands.push(s);return s}

 if(has(2,14,15)){
  const wet=t===15?1.12:1
  strand({root0:()=>mark(12),r:.0046*wet,min:.03,max:.30,grow:.062,fill:.30,tint:clear})
  strand({root0:()=>mark(13),r:.0036*wet,min:.018,max:.19,grow:.040,fill:.24,tint:clear})
  if(t===15){
   strand({root0:()=>mark(14),r:.0038,min:.03,max:.25,grow:.075,fill:.34,tint:clear})
   for(let i=0;i<42;i++)froth.push({m:12+i%3,d:[(Math.random()-.5)*.026,(Math.random()-.55)*.010,(Math.random()-.6)*.030],r:.003+.005*Math.random()**2,s:Math.random()*9})
  }
 }
 // Discharge that runs over skin: a wet film, beads creeping down it, and a drip where the skin turns under.
 const run=(start,o)=>{
  const path=runDown(mesh,start,o.max),r={path,beads:[],seed:Math.random()*9,age:0,next:0,front:.55+.45*Math.random(),...o}
  if(o.drip)r.end=strand({root0:()=>place(path[path.length-1],o.r*.3),r:o.r*.9,fill:0,joined:true,tint:o.tint,...o.drip})
  runs.push(r)
 }
 if(has(3,8,10,12,22,23,25,26,29)){
  const thick=has(8,25),red=t===29
  xe.nostrilsAt.forEach((s,i)=>run(s,{r:(thick?.0062:red?.0056:.0046)*small*(i?.86:1),max:(thick?.055:.075)*(kind==='horse'||kind==='cow'?1.15:.9),tint:thick?mucus:red?blood:serous,
   speed:thick?.011:red?.034:.040,every:thick?4.6:red?1.7:2.1,film:thick?.92:red?.62:.42,
   drip:thick?{min:.008,max:.075,grow:.008}:red?{min:.006,max:.05,grow:.012}:{min:.004,max:.036,grow:.007}}))
 }
 if(has(8,10,12,13,23,25)){
  const thick=has(8,13,25)
  xe.eyesAt.forEach(([e,rad,nose],i)=>{
   if(t===12&&i)return
   const dx=nose[0]-e[0],dz=nose[2]-e[2],l=Math.hypot(dx,dz)||1
   run([e[0]+dx/l*rad*.75,e[1]-rad*.65,e[2]+dz/l*rad*.75],{r:(thick?.0060:.0036)*small,max:thick?.055:.10,tint:thick?pus:serous,speed:thick?.006:.030,every:thick?6:2.8,film:thick?.95:.40})
  })
 }

 function step(dt,{collapsed}){
  dt=Math.min(dt,.05)
  for(const r of runs){
   r.age+=dt;r.next-=dt
   if(r.front<1)r.front=Math.min(1,r.front+dt*r.speed/r.path.len*.6)
   if(r.next<=0&&!collapsed){r.beads.push({s:0,m:.7+.6*Math.random(),k:Math.random()*9});r.next=r.every*(.6+.8*Math.random())}
   for(const b of r.beads){ // creep, stick, slip
    b.s+=dt*r.speed*(.15+1.9*soft(.35,.8,wob(r.age*1.3,b.k)))*(.5+.7*b.m)
    if(b.s>r.path.len*r.front&&r.front<1)r.front=Math.min(1,b.s/r.path.len)
   }
   r.beads=r.beads.filter(b=>{
    if(b.s<r.path.len)return true
    if(r.end&&!collapsed){r.end.mass=Math.min(1.15,r.end.mass+.34*b.m);r.end.L+=.004*b.m;if(r.end.mass>.98&&r.tint!==mucus&&r.end.rest<=0){r.end.L=Math.max(r.end.L,.014);r.end.snap(drops)}}
    return false})
  }
  for(const s of strands)s.step(dt,s.root0(),drops,collapsed)
  for(let i=drops.length;i--;){const d=drops[i];d.v[1]-=G*dt;for(let a=0;a<3;a++)d.at[a]+=d.v[a]*dt;d.len*=Math.exp(-9*dt)
   if(d.at[1]<=.003){pools.push({x:d.at[0],z:d.at[2],r:d.r*3.1,age:0,tint:d.tint,k:Math.random()*9});if(pools.length>14)pools.shift();drops.splice(i,1)}}
  for(let i=pools.length;i--;){pools[i].age+=dt;if(pools[i].age>9)pools.splice(i,1)}
 }

 let data=new Float32Array(F*6*900)
 function draw(w,h,ox,oy,M,cb,sb,cw,sw){
  let k=0
  const view=([x,y,z])=>{const d=sb*x+cb*z;return[cb*x-sb*z,cw*y-sw*d,cw*d+sw*y]},px=.62/M
  const put=(v,s,sx,sy,sl,tint,fade)=>{data[k++]=v[0];data[k++]=v[1];data[k++]=v[2];data[k++]=s;data[k++]=sx;data[k++]=sy;data[k++]=sl;data[k++]=tint[0];data[k++]=tint[1];data[k++]=tint[2];data[k++]=tint[3];data[k++]=fade}
  const quad=(a,b)=>{
   if(k+F*6>data.length){const g=new Float32Array(data.length*2);g.set(data);data=g}
   for(const [e,s] of [[a,-1],[a,1],[b,-1],[b,-1],[a,1],[b,1]])put([e.v[0]+s*e.w[0],e.v[1]+s*e.w[1],e.v[2]+s*(e.w[2]||0)],s,e.n[0],e.n[1],e.sl,e.tint,e.fade)}
  // a ribbon facing the viewer whose width follows the radius; hairlines fade instead of breaking up
  const ribbon=(pts,tint,alpha=1,lift=0)=>{
   const v=pts.map(([p])=>view(p));let last=null
   v.forEach((c,i)=>{
    const a=v[Math.max(0,i-1)],b=v[Math.min(v.length-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)
    if(l<1e-6){tx=0;ty=-1}else{tx/=l;ty/=l}
    const r=pts[i][1],R=Math.max(r,px),n=[-ty,tx],sl=l<1e-6?0:clamp((pts[Math.min(v.length-1,i+1)][1]-pts[Math.max(0,i-1)][1])/l,-2,2)
    const e={v:[c[0],c[1],c[2]+R*.5+lift],w:[n[0]*R,n[1]*R],n,sl,tint,fade:alpha*(pts[i][2]??1)*Math.min(1,Math.sqrt(r/px))}
    if(last)quad(last,e);last=e})}
  const ball=(p,r,tint,alpha)=>ribbon(Array.from({length:9},(_,i)=>{const f=i/4-1;return[[p[0],p[1]-f*r,p[2]],Math.sqrt(Math.max(0,1-f*f))*r]}),tint,alpha,.003)

  for(const o of pools){ // flat on the ground
   const grow=1-Math.exp(-o.age*16),fade=(1-soft(6,9,o.age))*.8;let last=null
   for(let i=0;i<=14;i++){const f=i/7-1,c=view([o.x+f*o.r*grow,.002,o.z]),q=Math.sqrt(Math.max(0,1-f*f))*o.r*grow*(1+.12*Math.sin(i*1.9+o.k)),s=view([0,0,q])
    const l=Math.hypot(s[0],s[1])||1,e={v:c,w:s,n:[s[0]/l,s[1]/l],sl:0,tint:o.tint,fade};if(last)quad(last,e);last=e}
   if(o.age<.34)for(let i=0;i<5;i++){const a=i*1.26+o.k,d=o.age*(.10+.03*(i%3));ball([o.x+Math.cos(a)*d,.003+Math.max(0,o.age*.42-o.age*o.age*2.2),o.z+Math.sin(a)*d],o.r*.13,o.tint,.8)}
  }
  for(const r of runs){
   const L=r.path.len*r.front,n=r.path.length-1,pts=[]
   if(n<1)continue
   for(let i=0;i<=n*3;i++){
    const u=i/(n*3),s=u*r.path.len;if(s>L)break
    const f=u*n,j=Math.min(n-1,Math.floor(f)),a=place(r.path[j],r.r*.12),b=place(r.path[j+1],r.r*.12)
    let q=r.film*(.72+.28*Math.sin(s*105+r.seed)+.14*Math.sin(s*260+r.seed*3))
    for(const c of r.beads)q+=.62*c.m*Math.exp(-(((s-c.s)/(r.r*(s<c.s?2.6:1.15)))**2))
    const cap=r.end&&r.front>=1?1:Math.sqrt(clamp((L-s)/(r.r*1.3)))
    pts.push([a.map((v,k)=>mix(v,b[k],f-j)),r.r*q*cap*mix(.55,1,soft(0,.008,s))])
   }
   for(let k=0;k<4;k++)for(let i=1;i<pts.length-1;i++)for(let a=0;a<3;a++)pts[i][0][a]=(pts[i-1][0][a]+2*pts[i][0][a]+pts[i+1][0][a])/4
   if(r.end?.p&&r.front>=1&&r.end.mass>.04){ // one body of fluid from the nostril to the hanging drop
    const drip=r.end.shape(),from=pts[pts.length-1]?.[1]||0
    pts.push(...drip.slice(1).map(([p,q],i)=>[p,i<8?mix(from,q,(i+1)/9):q]))
   }
   if(pts.length>1)ribbon(pts,r.tint,1,.0045)
  }
  for(const s of strands)if(s.p&&!s.joined)ribbon(s.shape(),s.tint,1,.003)
  for(const o of froth){const p=mark(o.m),b=.75+.25*Math.sin(o.s+performance.now()*.0011);ball(p.map((v,a)=>v+o.d[a]),o.r*b,[.96,.98,.98,.55],.95)}
  for(const d of drops){const R=d.r,H=Math.max(d.len,R*2.3),pts=[];for(let i=0;i<=14;i++){const u=i/14,y=(1-u)*H,q=y<2*R?Math.sqrt(Math.max(0,1-((y-R)/R)**2))*R:0;pts.push([[d.at[0],d.at[1]+y,d.at[2]],Math.max(q,y>R?R*.9*Math.exp(-(y-R)/(H*.28)):0)*(i?1:.02)])}ribbon(pts,d.tint)}
  if(!k)return
  gl.useProgram(prog);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,k),gl.DYNAMIC_DRAW)
  gl.uniform4f(frame,2*ox/w-1,1-2*oy/h,2*M/w,2*M/h)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
  gl.drawArrays(gl.TRIANGLES,0,k/F)
  gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(main)
 }
 return{runs,strands,step,draw,dispose(){gl.deleteBuffer(buf);gl.deleteVertexArray(vao);gl.deleteProgram(prog)}}
}
})()
