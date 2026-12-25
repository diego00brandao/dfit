/* D.fit · Corpo 3D (Etapa 9)
   1) Boneco paramétrico montado a partir das SUAS medidas (altura, pescoço, cintura, abdômen, quadril, braço, coxa).
      É uma representação proporcional, não um escaneamento.
   2) Esqueleto 3D com os pontos do RX (worldLandmarks do MediaPipe; a profundidade é estimada pela rede). */
let T3=null,c3={mode:'boneco',cmp:'',dt:'',yaw:.5,pitch:.08,zoom:1,auto:false,raf:0,R:null};
async function t3Load(){if(!T3)T3=await import(new URL('vendor/three/three.min.mjs',document.baseURI).href);return T3}
function c3Stop(){if(c3.raf)cancelAnimationFrame(c3.raf);c3.raf=0;c3.auto=false;if(c3.R){try{c3.R.renderer.dispose();c3.R.renderer.forceContextLoss()}catch(e){}c3.R=null}}
const C3MED=[['altura','Altura'],['pescoco','Pescoço'],['peito','Peito'],['cintura','Cintura'],['abdomen','Abdômen'],['quadril','Quadril'],['braco','Braço'],['coxa','Coxa']];
function c3Meds(d){const ev=[...S.evo].sort((a,b)=>a.d<b.d?-1:1),upto=ev.filter(e=>!d||e.d<=d),last=k=>{const e=[...upto].reverse().find(x=>num(x[k])!=null);return e?num(e[k]):null};
 const h=num(S.perfil.altura)||175,m={altura:h,pescoco:last('pescoco'),cintura:last('cintura'),abdomen:last('abdomen'),quadril:last('quadril'),braco:last('braco'),coxa:last('coxa')},est={};
 const def=(k,v)=>{if(m[k]==null){m[k]=Math.round(v);est[k]=1}};
 def('cintura',h*.5);def('abdomen',m.cintura);def('quadril',Math.max(m.cintura,m.abdomen)*1.05);def('pescoco',m.cintura*.4);def('coxa',m.quadril*.56);def('braco',m.pescoco*.85);
 m.peito=Math.round(Math.max(m.cintura*1.04,m.quadril*.96));est.peito=1;return {m,est}}
function ellB(C,k){/* Ramanujan: perímetro de elipse com a=k·b */const p=b=>{const a=k*b;return Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)))};return C/p(1)}
function c3Mann(T,M,mat){const g=new T.Group(),H=M.altura/100,cm=v=>v/100;
 const rings=[[.465,M.quadril*.9,1.25,0],[.53,M.quadril,1.32,0],[.585,M.abdomen,1.22,.18],[.625,M.cintura,1.28,.1],[.68,(M.cintura+M.peito)/2,1.36,.04],[.735,M.peito,1.42,0],[.785,M.peito*.98,1.62,-.02],[.815,M.peito*.84,1.9,-.03],[.845,M.pescoco*1.12,1.08,-.02],[.87,M.pescoco,1.05,-.02]];
 const seg=40,pos=[],idx=[];rings.forEach(([f,C,k,fz],ri)=>{const b=ellB(cm(C),k),a=k*b;for(let i=0;i<seg;i++){const t=i/seg*Math.PI*2,z=Math.sin(t)*b;pos.push(Math.cos(t)*a,f*H,z+(z>0?fz*b:0))}});
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<seg;i++){const a=r*seg+i,b=r*seg+(i+1)%seg,c=(r+1)*seg+i,d=(r+1)*seg+(i+1)%seg;idx.push(a,c,b,b,c,d)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();g.add(new T.Mesh(geo,mat));
 const capB=(f,C,k)=>{const b=ellB(cm(C),k),m=new T.Mesh(new T.SphereGeometry(1,24,12),mat);m.scale.set(k*b,.02*H,b);m.position.y=f*H;return m};g.add(capB(.465,M.quadril*.9,1.25));
 const limb=(p1,p2,r1,r2)=>{const v=new T.Vector3().subVectors(p2,p1),L=v.length(),m=new T.Mesh(new T.CylinderGeometry(r2,r1,L,20,1),mat);m.position.copy(p1).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());g.add(m);[[p1,r1],[p2,r2]].forEach(([p,r])=>{const s=new T.Mesh(new T.SphereGeometry(r,16,10),mat);s.position.copy(p);g.add(s)})};
 const hipW=ellB(cm(M.quadril),1.32)*1.32,rT=cm(M.coxa)/(2*Math.PI),rA=cm(M.braco)/(2*Math.PI),shW=ellB(cm(M.peito*.84),1.9)*1.9;
 [-1,1].forEach(s=>{const hp=new T.Vector3(s*hipW*.5,.47*H,0),kn=new T.Vector3(s*hipW*.42,.285*H,.01),an=new T.Vector3(s*hipW*.4,.045*H,-.01);limb(hp,kn,rT,rT*.58);limb(kn,an,rT*.62,rT*.33);
  const ft=new T.Mesh(new T.BoxGeometry(.055*H/1.75,.03*H/1.75*1.4,.15*H/1.75),mat);ft.position.set(an.x,.018*H,an.z+.045*H/1.75);g.add(ft);
  const sh=new T.Vector3(s*shW*.5,.805*H,-.01),el=new T.Vector3(s*(shW*.5+.04*H),.625*H,-.02),wr=new T.Vector3(s*(shW*.5+.055*H),.475*H,.02);limb(sh,el,rA,rA*.82);limb(el,wr,rA*.8,rA*.5);
  const hd=new T.Mesh(new T.SphereGeometry(rA*.75,14,10),mat);hd.scale.set(.8,1.5,1);hd.position.set(wr.x,wr.y-.04*H,wr.z);g.add(hd)});
 const neck=new T.Mesh(new T.CylinderGeometry(cm(M.pescoco)/(2*Math.PI)*.95,cm(M.pescoco)/(2*Math.PI),.04*H,20),mat);neck.position.y=.885*H;g.add(neck);
 const head=new T.Mesh(new T.SphereGeometry(.062*H,28,20),mat);head.scale.set(.85,1.1,.95);head.position.set(0,.935*H,.01);g.add(head);return g}
function c3Skel(T,av){const g=new T.Group(),w=(av.pts3||{}).frente||Object.values(av.pts3||{})[0];if(!w)return null;const vis=(av.pts.frente||Object.values(av.pts)[0]).map(p=>p[2]);
 const P=i=>new T.Vector3(w[i][0],-w[i][1],-w[i][2]);let minY=1e9;for(let i=0;i<33;i++)minY=Math.min(minY,P(i).y);const off=-minY;
 const stOf=k=>{const r=av.resultados.find(r=>r.k===k&&r.foto==='frente');return r?r.st:'ok'},col=st=>st==='acentuado'?0xff5d5d:st==='leve'?0xffb547:0x3ddc97;
 const bone=new T.MeshStandardMaterial({color:0x6d97ff,roughness:.5}),jm=new T.MeshStandardMaterial({color:0xffffff,roughness:.4});
 const cyl=(a,b,r,m)=>{const p1=P(a).setY(P(a).y+off),p2=P(b).setY(P(b).y+off),v=new T.Vector3().subVectors(p2,p1),c=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),12),m);c.position.copy(p1).addScaledVector(v,.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());g.add(c)};
 RXCONN.forEach(([a,b])=>{if(vis[a]<.3||vis[b]<.3)return;const k=(a===11&&b===12)?'ombros':(a===23&&b===24)?'pelve':null;cyl(a,b,k?.014:.009,k?new T.MeshStandardMaterial({color:col(stOf(k)),roughness:.5}):bone)});
 [0,7,8,11,12,13,14,15,16,23,24,25,26,27,28,29,30,31,32].forEach(i=>{if(vis[i]<.3)return;const s=new T.Mesh(new T.SphereGeometry(i===0?.03:.017,14,10),jm);s.position.copy(P(i)).setY(P(i).y+off);g.add(s)});
 const hd=new T.Mesh(new T.SphereGeometry(.09,20,14),new T.MeshStandardMaterial({color:0x6d97ff,transparent:true,opacity:.25}));hd.position.copy(P(0)).setY(P(0).y+off+.02);g.add(hd);return g}
function c3Show(){const el=sheetEl('c3');shCur=()=>c3Show();const ev=[...S.evo].filter(e=>e.cintura||e.quadril||e.abdomen).sort((a,b)=>a.d<b.d?1:-1),avs=(S.aval||[]).filter(a=>a.tipo==='postura'&&a.pts3).sort((a,b)=>a.data<b.data?1:-1);
 if(c3.mode==='rx'&&!c3.dt&&avs[0])c3.dt=avs[0].id;
 const {m,est}=c3Meds(c3.mode==='boneco'?c3.dt:''),cmpM=c3.cmp?c3Meds(c3.cmp).m:null;
 el.innerHTML=`<div class="in"><div class="sh-top"><button class="ibtn" aria-label="Voltar" onclick="libClose()">‹</button><div class="grow"><div class="eyebrow">Corpo 3D</div><div class="nm" style="font-weight:800;font-size:17px">${c3.mode==='rx'?'Esqueleto do RX':'Boneco pelas medidas'}</div></div></div>
 <div class="pill seg" style="margin-bottom:10px"><button class="${c3.mode!=='rx'?'on':''}" onclick="c3.mode='boneco';c3.dt='';c3Show()">Pelas medidas</button><button class="${c3.mode==='rx'?'on':''}" onclick="c3.mode='rx';c3.dt='';c3.cmp='';c3Show()">Esqueleto do RX</button></div>
 ${c3.mode==='rx'&&!avs.length?`<div class="card warn">Faça uma avaliação no RX postural (com a foto de frente) para ver o esqueleto 3D. Avaliações feitas antes desta versão não guardaram os pontos 3D.</div>`:`
 <div class="c3wrap"><canvas id="c3cv"></canvas><div id="c3msg" class="c3msg">Carregando 3D…</div></div>
 <div class="row" style="gap:6px;justify-content:center;margin:8px 0">${[['Frente',0],['Lado',Math.PI/2],['Costas',Math.PI]].map(([n,y])=>`<button class="btn sm" onclick="c3.yaw=${y};c3.pitch=.05;c3.auto=false;c3Draw()">${n}</button>`).join('')}<button class="btn sm" onclick="c3.auto=!c3.auto;c3Loop()">Girar</button></div>
 <div class="muted" style="text-align:center">Arraste para girar · pinça ou roda do mouse para aproximar</div>`}
 ${c3.mode==='boneco'?`<div class="card" style="margin-top:12px"><div class="grid2"><div><label class="f">Data</label><select onchange="c3.dt=this.value;c3Show()"><option value="">Mais recente</option>${ev.map(e=>`<option value="${e.d}" ${c3.dt===e.d?'selected':''}>${brD(e.d)}</option>`).join('')}</select></div><div><label class="f">Comparar com</label><select onchange="c3.cmp=this.value;c3Show()"><option value="">—</option>${ev.map(e=>`<option value="${e.d}" ${c3.cmp===e.d?'selected':''}>${brD(e.d)}</option>`).join('')}</select></div></div>
  ${cmpM?'<div class="muted" style="margin-top:6px">Contorno laranja transparente = data comparada. Onde ele aparece por fora, você diminuiu.</div>':''}
  <div style="margin-top:8px">${C3MED.map(([k,n])=>`<div class="vcmp" style="grid-template-columns:1fr auto auto"><span>${n}${est[k]?' <span class="muted">(estimado)</span>':''}</span><b>${fmt(m[k])} cm</b><span class="muted" style="min-width:64px">${cmpM&&!est[k]&&k!=='altura'?((m[k]-cmpM[k])>0?'+':'')+fmt(Math.round((m[k]-cmpM[k])*10)/10)+' cm':''}</span></div>`).join('')}</div>
  <div class="muted" style="margin-top:8px">Boneco proporcional montado com as suas medidas da Evolução. Medidas que faltam são estimadas (marcadas). Não é um escaneamento: serve para ver proporção e mudança entre datas.</div></div>`
 :avs.length?`<div class="card" style="margin-top:12px"><label class="f">Avaliação</label><select onchange="c3.dt=this.value;c3Show()">${avs.map(a=>`<option value="${a.id}" ${c3.dt===a.id?'selected':''}>${brD(a.data)}</option>`).join('')}</select>
  <div class="muted" style="margin-top:8px">Pontos 3D estimados pelo MediaPipe a partir da foto de frente. Linha dos ombros e do quadril coloridas pelo resultado do RX (verde ok, laranja leve, vermelho acentuado). A profundidade é uma estimativa da rede neural.</div></div>`:''}</div>`;
 if(document.getElementById('c3cv'))c3Init(cmpM)}
async function c3Init(cmpM){c3Stop();const cv=document.getElementById('c3cv'),msg=document.getElementById('c3msg');let T;try{T=await t3Load()}catch(e){msg.textContent='Não consegui carregar o 3D.';return}
 if(!document.body.contains(cv))return;const W=cv.parentElement.clientWidth,H=Math.round(W*1.25);let renderer;try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){msg.textContent='Este aparelho não conseguiu abrir o 3D (WebGL).';return}
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.setSize(W,H,false);cv.style.width=W+'px';cv.style.height=H+'px';
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,W/H,.05,50);scene.add(new T.HemisphereLight(0xffffff,0x334466,1.6));const dl=new T.DirectionalLight(0xffffff,1.6);dl.position.set(2,3,4);scene.add(dl);const dl2=new T.DirectionalLight(0x99bbff,.7);dl2.position.set(-3,2,-3);scene.add(dl2);
 const pivot=new T.Group();scene.add(pivot);let hgt=1.75;
 if(c3.mode==='rx'){const av=(S.aval||[]).find(a=>a.id===c3.dt);const sk=av&&c3Skel(T,av);if(!sk){msg.textContent='Avaliação sem pontos 3D.';return}const bb=new T.Box3().setFromObject(sk);hgt=bb.max.y-bb.min.y;sk.position.x=-(bb.max.x+bb.min.x)/2;sk.position.z=-(bb.max.z+bb.min.z)/2;pivot.add(sk)}
 else{const {m}=c3Meds(c3.dt);hgt=m.altura/100;const mat=new T.MeshStandardMaterial({color:0x6d97ff,roughness:.55,metalness:.05});pivot.add(c3Mann(T,m,mat));
  if(cmpM){const gm=new T.MeshStandardMaterial({color:0xffb547,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});const gh=c3Mann(T,cmpM,gm);gh.renderOrder=2;pivot.add(gh)}}
 const grid=new T.GridHelper(1.6,8,0x556080,0x2a3040);grid.material.transparent=true;grid.material.opacity=.5;scene.add(grid);
 c3.R={renderer,scene,cam,pivot,hgt};msg.style.display='none';c3Draw();
 let pts=new Map(),last=null,pd=0;cv.style.touchAction='none';
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);c3.auto=false};
 cv.onpointermove=e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);if(pts.size===1){c3.yaw+=(e.clientX-p[0])*.012;c3.pitch=Math.max(-.6,Math.min(.8,c3.pitch+(e.clientY-p[1])*.008))}pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)c3.zoom=Math.max(.5,Math.min(2.5,c3.zoom*d/pd));pd=d}c3Draw()};
 cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);if(pts.size<2)pd=0};
 cv.onwheel=e=>{e.preventDefault();c3.zoom=Math.max(.5,Math.min(2.5,c3.zoom*(e.deltaY<0?1.1:.9)));c3Draw()}}
function c3Draw(){const R=c3.R;if(!R)return;const h=R.hgt,dist=h*2.35/c3.zoom;R.pivot.rotation.y=c3.yaw;R.cam.position.set(0,h*.55+Math.sin(c3.pitch)*dist,Math.cos(c3.pitch)*dist);R.cam.lookAt(0,h*.5,0);R.renderer.render(R.scene,R.cam)}
function c3Loop(){if(c3.raf)cancelAnimationFrame(c3.raf);const f=()=>{if(!c3.auto||!c3.R){c3.raf=0;return}c3.yaw+=.012;c3Draw();c3.raf=requestAnimationFrame(f)};if(c3.auto)c3.raf=requestAnimationFrame(f)}
function c3Card(){return `<div class="card"><h3>Corpo 3D</h3><div class="muted">Boneco montado com as suas medidas, para comparar datas, e esqueleto 3D dos pontos do RX.</div><button class="btn" style="width:100%;margin-top:10px" onclick="c3.yaw=.35;c3.pitch=.08;c3.zoom=1;c3Show()">Abrir 3D</button></div>`}
