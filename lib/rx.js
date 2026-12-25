/* D.fit · RX postural (Etapa 7)
   MediaPipe Pose Landmarker roda no aparelho. As fotos ficam no IndexedDB (store "fotos", campo rx).
   Tudo aqui é OBSERVAÇÃO VISUAL em foto 2D, nunca diagnóstico. */
const RXV={lib:'./vendor/mediapipe/vision_bundle.mjs',wasm:'vendor/mediapipe/wasm',model:'vendor/mediapipe/pose_landmarker_full.task',nome:'MediaPipe Pose Landmarker (modelo full) · tasks-vision 1.5.0'};
const RXP=[['frente','De frente','Fique de frente para a câmera.'],['costas','De costas','Fique de costas para a câmera.'],['dir','Lado direito','Vire o seu lado direito para a câmera (olhando para a sua esquerda).'],['esq','Lado esquerdo','Vire o seu lado esquerdo para a câmera.']];
const RXN=Object.fromEntries(RXP.map(x=>[x[0],x[1]]));
const RXTIPS=['Celular em pé (vertical), apoiado na altura do umbigo, a uns 2,5 m de você.','Corpo inteiro no quadro, da cabeça aos pés, com um pouco de folga.','Roupa justa ou sem camisa, descalço e cabelo preso.','Luz de frente, fundo liso e sem sombra forte.','Postura natural: pés na largura do quadril, braços soltos levemente afastados, olhar para frente. Não tente corrigir a postura.'];
const RXCONN=[[11,12],[11,23],[12,24],[23,24],[11,13],[13,15],[12,14],[14,16],[23,25],[25,27],[24,26],[26,28],[27,29],[29,31],[28,30],[30,32],[27,31],[28,32]];
let rxPL=null,rxLoading=null,rx=null,rxStream=null,rxCount=null,rxLiveT=null,rxLiveOk={};

async function rxLoad(msg){if(rxPL)return rxPL;if(!rxLoading)rxLoading=(async()=>{msg&&msg('Carregando o modelo de pose… Na primeira vez o app baixa uns 24 MB; depois funciona sem internet.');
 const m=await import(new URL(RXV.lib,document.baseURI).href),fs=await m.FilesetResolver.forVisionTasks(RXV.wasm);
 const opt=d=>({baseOptions:{modelAssetPath:RXV.model,delegate:d},runningMode:'IMAGE',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});
 const pl=await m.PoseLandmarker.createFromOptions(fs,opt('CPU'));pl._mode='IMAGE';rxPL=pl;return pl})();
 try{return await rxLoading}catch(e){rxLoading=null;throw e}}
async function rxMode(md){const pl=await rxLoad();if(pl._mode!==md){await pl.setOptions({runningMode:md});pl._mode=md}return pl}

/* ---------- captura ---------- */
function rxNew(){rx={step:0,shots:{},view:'guide',facing:'user',msg:''};rxShow()}
function rxStopCam(){if(rxCount){clearInterval(rxCount);rxCount=null}if(rxLiveT){clearTimeout(rxLiveT);rxLiveT=null}if(rxStream){rxStream.getTracks().forEach(t=>t.stop());rxStream=null}}
function rxShow(){if(!rx)return rxNew();const el=sheetEl('rx');shCur=()=>rxShow();const P0=RXP[rx.step]||RXP[0],n=Object.keys(rx.shots).length;
 const top=`<div class="sh-top"><button class="ibtn" aria-label="Voltar" onclick="rxStopCam();rx.view==='cam'?(rx.view='guide',rxShow()):libClose()">‹</button><div class="grow"><div class="eyebrow">RX postural</div><div class="nm" style="font-weight:800;font-size:17px">${rx.view==='busy'?'Analisando':'Fotos guiadas'}</div></div></div>`;
 const steps=`<div class="rxsteps">${RXP.map(([k,nm],i)=>`<button class="${i===rx.step?'on':''} ${rx.shots[k]?'ok':''}" onclick="rx.step=${i};rx.view='guide';rxShow()">${rx.shots[k]?'✓ ':''}${nm}</button>`).join('')}</div>`;
 let body='';
 if(rx.view==='busy')body=`<div class="card" style="text-align:center;padding:28px 15px"><div class="spin"></div><div style="margin-top:14px">${esc(rx.msg||'Analisando…')}</div></div>`;
 else if(rx.view==='cam')body=`${steps}<div class="rxcam"><video id="rxv" playsinline muted autoplay class="${rx.facing==='user'?'mir':''}"></video><div class="rxg"><i class="h1"></i><i class="h2"></i><i class="v"></i></div><div id="rxcd" class="rxcd"></div></div>
  <div id="rxlive" class="lib-tg" style="justify-content:center;margin:8px 0"></div><div class="muted" style="text-align:center">${esc(P0[2])} Cabeça perto da linha de cima e pés perto da linha de baixo.</div>
  <div class="row" style="gap:6px;margin-top:10px"><button class="btn p grow" id="rxgo" onclick="rxCountdown()">Tirar em 10 s</button><button class="btn" onclick="rxSnap()">Agora</button><button class="btn" onclick="rx.facing=rx.facing==='user'?'environment':'user';rxCam()">Trocar câmera</button></div>`;
 else body=`${steps}<div class="card"><h3>${P0[1]}</h3><div>${esc(P0[2])}</div>
  ${rx.shots[P0[0]]?`<img class="rxthumb" src="${rx.shots[P0[0]].url}" alt="">`:''}
  <div class="row" style="gap:6px;margin-top:12px"><button class="btn p grow" onclick="rxCam()">${rx.shots[P0[0]]?'Tirar de novo':'Abrir câmera'}</button><button class="btn" onclick="$('#rxf').click()">Galeria</button></div>
  <input type="file" id="rxf" accept="image/*" style="display:none" onchange="rxFile(this.files[0]);this.value=''">
  ${rx.step<3?`<button class="btn sm" style="margin-top:8px" onclick="rx.step++;rxShow()">Pular esta</button>`:''}</div>
  <details class="card food" style="padding:15px" ${n?'':'open'}><summary><span>Como tirar as fotos</span></summary>${ul(RXTIPS)}<div class="muted">Sozinho: apoie o celular e use o timer de 10 s.</div></details>
  <button class="btn ${n?'p':''}" style="width:100%" ${n?'':'disabled'} onclick="rxAnalyze()">Analisar ${n} foto${n===1?'':'s'}</button>
  <div class="muted" style="text-align:center;margin-top:10px">As fotos são analisadas no próprio celular e não são enviadas para nenhum servidor. A biblioteca do Google pode enviar métricas de uso anônimas quando houver internet.</div>`;
 el.innerHTML=`<div class="in">${top}${body}</div>`;
 if(rx.view==='cam')rxStart()}
async function rxCam(){rxStopCam();rx.view='cam';rxShow()}
async function rxStart(){const v=$('#rxv');if(!v)return;try{rxStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:rx.facing,width:{ideal:1080},height:{ideal:1920}},audio:false});v.srcObject=rxStream;await v.play()}catch(e){rx.view='guide';rxShow();toast('Não consegui abrir a câmera. Use a galeria ou o timer da câmera do celular.');return}
 rxLoad().then(()=>rxLive()).catch(()=>{});}
async function rxLive(){const v=$('#rxv'),box=$('#rxlive');if(!v||!rxStream||!box)return;try{const pl=await rxMode('VIDEO');if(v.readyState>=2){const r=pl.detectForVideo(v,performance.now()),l=r.landmarks&&r.landmarks[0];
  let full=false,dist=false,cen=false;if(l){const vis=i=>l[i].visibility>.5,ys=[0,27,28].map(i=>l[i].y);full=vis(0)&&vis(27)&&vis(28)&&l[0].y>.02&&Math.max(l[27].y,l[28].y)<.98;const fr=Math.max(l[27].y,l[28].y)-l[0].y;dist=fr>.55&&fr<.9;cen=Math.abs((l[23].x+l[24].x)/2-.5)<.12}
  rxLiveOk={full,dist,cen};box.innerHTML=l?[['Corpo inteiro',full],['Distância',dist],['Centralizado',cen]].map(([n,o])=>`<span class="tag ${o?'s':'w'}">${o?'✓':'✗'} ${n}</span>`).join(''):'<span class="tag w">Procurando o corpo…</span>'}}catch(e){}
 rxLiveT=setTimeout(rxLive,450)}
function rxBeep(f){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.frequency.value=f||880;o.connect(g);g.connect(a.destination);g.gain.value=.08;o.start();o.stop(a.currentTime+.12)}catch(e){}}
function rxCountdown(){if(rxCount)return;let s=10;const cd=$('#rxcd'),b=$('#rxgo');if(b)b.disabled=true;cd.textContent=s;rxCount=setInterval(()=>{s--;if(s>0){cd.textContent=s;if(s<=3)rxBeep(660)}else{clearInterval(rxCount);rxCount=null;cd.textContent='';rxBeep(1200);try{navigator.vibrate&&navigator.vibrate(120)}catch(e){}rxSnap()}},1000)}
function rxSnap(){const v=$('#rxv');if(!v||!v.videoWidth){toast('Câmera ainda não está pronta');return}const sc=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');c.width=Math.round(v.videoWidth*sc);c.height=Math.round(v.videoHeight*sc);c.getContext('2d').drawImage(v,0,0,c.width,c.height);rxStopCam();rxSet(c)}
async function rxFile(f){if(!f)return;try{const bm=await createImageBitmap(f,{imageOrientation:'from-image'}),sc=Math.min(1,1280/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*sc);c.height=Math.round(bm.height*sc);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);rxSet(c)}catch(e){toast('Não consegui abrir essa foto')}}
function rxSet(c){const k=RXP[rx.step][0],o=rx.shots[k];if(o&&o.url)URL.revokeObjectURL(o.url);c.toBlob(b=>{rx.shots[k]={c,blob:b,url:URL.createObjectURL(b)};const nx=RXP.findIndex(x=>!rx.shots[x[0]]);rx.step=nx>=0?nx:rx.step;rx.view='guide';rxShow()},'image/jpeg',.9)}

/* ---------- análise ---------- */
async function rxAnalyze(){rx.view='busy';rx.msg='Preparando…';rxShow();const upd=m=>{rx.msg=m;const e=document.querySelector('#sheet .card div:last-child');if(e)e.textContent=m};
 try{await rxLoad(upd);const pl=await rxMode('IMAGE'),pts={},dims={},pts3={},faltou=[];
  for(const [k] of RXP){const s=rx.shots[k];if(!s)continue;upd('Marcando os pontos: '+RXN[k]+'…');await new Promise(r=>setTimeout(r,30));const r=pl.detect(s.c),l=r.landmarks&&r.landmarks[0];if(!l){faltou.push(RXN[k]);continue}
   pts[k]=l.map(p=>[+p.x.toFixed(4),+p.y.toFixed(4),+(p.visibility||0).toFixed(3)]);dims[k]=[s.c.width,s.c.height];const wl=r.worldLandmarks&&r.worldLandmarks[0];if(wl)pts3[k]=wl.map(p=>[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)])}
  if(!Object.keys(pts).length){rx.view='guide';rxShow();toast('Não encontrei o corpo nas fotos. Tente com o corpo inteiro e boa luz.');return}
  const id='rx'+Date.now().toString(36),d=dk(),fotos={};
  await fotoTx(st=>{Object.keys(pts).forEach(k=>{const fid=id+'_'+k;fotos[k]=fid;st.put({id:fid,d,pose:'RX '+RXN[k],rx:id,blob:rx.shots[k].blob})})});
  const res=rxMetrics(pts,dims);const av={id,tipo:'postura',data:d,metodo:RXV.nome,fotos,pts,dims,pts3,resultados:res,faltou,limitacoes:RXLIM,recomendacoes:rxRecs(res)};
  S.aval=S.aval||[];S.aval.push(av);save();Object.values(rx.shots).forEach(s=>s.url&&URL.revokeObjectURL(s.url));rx=null;rxResult(id);render()}
 catch(e){console.error(e);rx.view='guide';rxShow();toast('Não consegui carregar a análise. Verifique a internet na primeira vez.')}}
const RXLIM=['Foto 2D: corpo girado ou celular inclinado alteram os ângulos (1° de inclinação do celular vira ~1° na leitura).','Os pontos são estimados pela rede neural por cima da roupa. Quadril e ombro são estimativas, não palpação.','Não dá para medir por foto: inclinação da pelve para frente/trás, escoliose, diferença de comprimento das pernas e a direção dos pés (o pé aponta para a câmera).','Para comparar datas, tire as fotos sempre do mesmo jeito: distância, altura do celular, luz, roupa e horário.'];
const deg=r=>r*180/Math.PI;
function rxMetrics(pts,dims){const out=[];
 const G=(k,i)=>{const p=pts[k][i],[w,h]=dims[k];return {x:p[0]*w,y:p[1]*h,v:p[2]}};
 const conf=(k,ids,q=1)=>{const vs=ids.map(i=>pts[k][i][2]);const l=pts[k];const full=l[0][2]>.5&&l[27][2]>.4&&l[28][2]>.4;const fr=Math.max(l[27][1],l[28][1])-l[0][1];return Math.max(0,Math.min(.95,(vs.reduce((a,b)=>a+b,0)/vs.length)*q*(full?1:.75)*(fr<.45?.85:1)))};
 const cls=(v,[a,b])=>Math.abs(v)<a?'ok':Math.abs(v)<b?'leve':'acentuado';
 const add=(o)=>{if(o.conf<.45)o.st='inc';out.push(o)};
 ['frente','costas'].forEach(k=>{if(!pts[k])return;const back=k==='costas',sideOfImgLeft=back?'esquerdo':'direito',sideOfImgRight=back?'direito':'esquerdo';
  const tilt=(a,b,key,nome,th,ok,fmtTxt)=>{let A=G(k,a),B=G(k,b);if(A.x>B.x)[A,B]=[B,A];const ang=deg(Math.atan2(B.y-A.y,B.x-A.x)),hi=ang>0?sideOfImgLeft:sideOfImgRight,st=cls(ang,th);add({k:key,foto:k,nome,valor:Math.abs(ang),un:'°',st,conf:conf(k,[a,b]),txt:st==='ok'?ok:fmtTxt(hi,Math.abs(ang)),metodo:'Ângulo da linha entre os dois pontos em relação à horizontal da foto.'})};
  tilt(11,12,'ombros','Altura dos ombros',[1.5,3],'Ombros alinhados',(s,v)=>`Ombro ${s} mais alto (${fmt(Math.round(v*10)/10)}°)`);
  tilt(23,24,'pelve','Altura do quadril (pelve)',[1.5,3],'Quadril alinhado',(s,v)=>`Lado ${s} do quadril mais alto (${fmt(Math.round(v*10)/10)}°)`);
  tilt(7,8,'cabeca_incl','Inclinação da cabeça',[2,5],'Cabeça reta',(s,v)=>`Cabeça inclinada, orelha ${s==='direito'?'esquerda':'direita'} mais baixa (${fmt(Math.round(v*10)/10)}°)`);
  const sL=G(k,11),sR=G(k,12),hL=G(k,23),hR=G(k,24),sw=Math.abs(sL.x-sR.x)||1,off=(((sL.x+sR.x)/2)-((hL.x+hR.x)/2))/sw*100,st=cls(off,[4,8]);
  add({k:'tronco',foto:k,nome:'Desvio lateral do tronco',valor:Math.abs(off),un:'%',st,conf:conf(k,[11,12,23,24]),txt:st==='ok'?'Tronco centralizado sobre o quadril':`Tronco deslocado para o lado ${off>0?sideOfImgRight:sideOfImgLeft} (${Math.round(Math.abs(off))}% da largura dos ombros)`,metodo:'Distância horizontal entre o meio dos ombros e o meio do quadril.'});
  if(!back){const midX=(hL.x+hR.x)/2;[[23,25,27],[24,26,28]].forEach(([hi,ki,ai])=>{const H=G(k,hi),K=G(k,ki),A=G(k,ai);const side=K.x<midX?sideOfImgLeft:sideOfImgRight;
    const a1=Math.atan2(H.y-K.y,H.x-K.x),a2=Math.atan2(A.y-K.y,A.x-K.x);let ang=Math.abs(deg(a1-a2));if(ang>180)ang=360-ang;const dev=180-ang,lx=H.x+(A.x-H.x)*((K.y-H.y)/((A.y-H.y)||1)),inward=Math.abs(K.x-midX)<Math.abs(lx-midX),st=cls(dev,[5,10]);
    add({k:'joelho_f',foto:k,lado:side,nome:'Alinhamento do joelho '+side,valor:dev,un:'°',st,conf:conf(k,[hi,ki,ai]),txt:st==='ok'?`Joelho ${side} alinhado`:`Joelho ${side} ${inward?'para dentro (valgo aparente)':'para fora (varo aparente)'}, ${Math.round(dev)}°`,metodo:'Ângulo quadril–joelho–tornozelo visto de frente.'});
    })}});
 ['dir','esq'].forEach(k=>{if(!pts[k])return;const R=[8,12,24,26,28],L=[7,11,23,25,27],mv=ids=>ids.reduce((a,i)=>a+pts[k][i][2],0)/ids.length,ch=(k==='dir'?mv(R)>=mv(L)*0.8:mv(L)<mv(R)*0.8)?R:L;
  const [E,Sh,Hp,Kn,An]=ch.map(i=>G(k,i)),N=G(k,0),dir=Math.sign(N.x-E.x)||1,trunk=Math.hypot(Sh.x-Hp.x,Sh.y-Hp.y)||1,lbl=' ('+RXN[k].toLowerCase()+')';
  const fwd=(E.x-Sh.x)*dir/trunk*100,cva=deg(Math.atan2(Sh.y-E.y,Math.max(.001,(E.x-Sh.x)*dir))),st=cls(Math.max(0,fwd),[8,15]);
  add({k:'cabeca_proj',foto:k,nome:'Cabeça projetada à frente'+lbl,valor:Math.max(0,fwd),un:'%',st,conf:conf(k,[ch[0],ch[1],0]),txt:st==='ok'?'Cabeça alinhada sobre o ombro':`Cabeça à frente do ombro (${Math.round(fwd)}% do tronco; ângulo orelha–ombro ${Math.round(cva)}°)`,metodo:'Distância horizontal da orelha à frente do ombro, em % do comprimento do tronco. Aproximação do ângulo craniovertebral (usa o ombro, não a vértebra C7).'});
  const pro=(Sh.x-Hp.x)*dir/trunk*100,st2=cls(Math.max(0,pro),[8,15]);
  add({k:'ombros_ant',foto:k,nome:'Ombros à frente do quadril'+lbl,valor:Math.max(0,pro),un:'%',st:st2,conf:conf(k,[ch[1],ch[2]]),txt:st2==='ok'?'Ombro alinhado sobre o quadril':`Ombro à frente da linha do quadril (${Math.round(pro)}% do tronco), sinal de ombros projetados para frente`,metodo:'Distância horizontal do ombro à frente do quadril.'});
  const a1=Math.atan2(Hp.y-Kn.y,Hp.x-Kn.x),a2=Math.atan2(An.y-Kn.y,An.x-Kn.x);let ang=Math.abs(deg(a1-a2));if(ang>180)ang=360-ang;const dev=180-ang,lx=Hp.x+(An.x-Hp.x)*((Kn.y-Hp.y)/((An.y-Hp.y)||1)),behind=(lx-Kn.x)*dir>0,st3=dev<4?'ok':behind?(dev<8?'leve':'acentuado'):(dev<10?'ok':'leve');
  add({k:'joelho_s',foto:k,nome:'Joelho visto de lado'+lbl,valor:dev,un:'°',st:st3,conf:conf(k,[ch[2],ch[3],ch[4]]),txt:st3==='ok'?'Joelho em posição neutra':behind?`Joelho para trás, travado (hiperextensão aparente de ${Math.round(dev)}°)`:`Joelho levemente dobrado em pé (${Math.round(dev)}°)`,metodo:'Ângulo quadril–joelho–tornozelo visto de lado.'});
  const ht=Math.abs(An.y-E.y)||1,lean=(E.x-An.x)*dir/ht*100,st4=cls(lean,[4,7]);
  add({k:'prumo',foto:k,nome:'Linha de prumo'+lbl,valor:Math.abs(lean),un:'%',st:st4,conf:conf(k,[ch[0],ch[4]]),txt:st4==='ok'?'Orelha alinhada sobre o tornozelo':`Corpo ${lean>0?'inclinado para frente':'inclinado para trás'} (${Math.round(Math.abs(lean))}% da altura)`,metodo:'Distância horizontal entre orelha e tornozelo, em % da altura entre eles.'})});
 return out}
const RXREC={ombros:['Treine os dois lados por igual, com exercícios unilaterais, e repare se a mochila ou a bolsa fica sempre no mesmo ombro.',['remada_uni','a_lateral']],
 pelve:['Fortaleça o glúteo médio dos dois lados. Diferença de quadril pode vir do pé ou da perna; vale mostrar ao fisioterapeuta.',['b_abdut','c_abd','m_lateral']],
 cabeca_incl:['Repare na posição da tela e do celular no dia a dia.',[]],tronco:['Fortaleça o core e os oblíquos dos dois lados.',['prancha_lateral','m_deadbug']],
 joelho_f:['Fortaleça glúteo médio e mantenha o joelho na direção do pé ao agachar.',['b_abdut','c_abd','m_ponte1']],
 pe:['Pé virado pode precisar de avaliação de pisada e palmilha (ortopedista ou fisioterapeuta).',['m_tornozelo','m_pant']],
 cabeca_proj:['Fortaleça a parte de trás do ombro e ajuste a altura da tela. Puxar o queixo para trás algumas vezes ao dia ajuda.',['face_pull','c_puxada','m_rotext']],
 ombros_ant:['Fortaleça costas e ombro posterior e alongue o peito.',['face_pull','crucifixo_inv','c_puxada']],
 joelho_s:['Evite travar os joelhos em pé e no final do leg press.',['b_flex','m_ponte1']],prumo:['Trabalhe o core e o glúteo para sustentar o tronco.',['m_deadbug','c_ponte']]};
function rxRecs(res){const ks=[...new Set(res.filter(r=>r.st==='leve'||r.st==='acentuado').map(r=>r.k))];return ks.map(k=>({k,txt:RXREC[k][0],ex:RXREC[k][1]}))}

/* ---------- resultado ---------- */
const RXST={ok:['Dentro do esperado','s'],leve:['Leve','w'],acentuado:['Acentuado','w'],inc:['Inconclusivo','']};
const confN=c=>c>=.8?'alta':c>=.6?'média':'baixa';
function rxResult(id){const av=(S.aval||[]).find(a=>a.id===id);if(!av)return;const el=sheetEl('rxr:'+id);shCur=()=>rxResult(id);
 const prev=(S.aval||[]).filter(a=>a.tipo==='postura'&&a.data<av.data||(a.tipo==='postura'&&a.data===av.data&&a.id<av.id)).filter(a=>a.id!==id).sort((a,b)=>a.data<b.data?1:-1)[0];
 const pv=r=>{if(!prev)return '';const o=prev.resultados.find(x=>x.k===r.k&&x.foto===r.foto&&(x.lado||'')===(r.lado||''));if(!o||o.st==='inc'||r.st==='inc')return '';const d=r.valor-o.valor;return `<span class="muted"> · ${d>0?'+':''}${fmt(Math.round(d*10)/10)}${r.un} vs ${brD(prev.data)}</span>`};
 const achados=av.resultados.filter(r=>r.st==='leve'||r.st==='acentuado');
 el.innerHTML=`<div class="in"><div class="sh-top"><button class="ibtn" aria-label="Voltar" onclick="libClose()">‹</button><div class="grow"><div class="eyebrow">RX postural · ${brD(av.data)}</div><div class="nm" style="font-weight:800;font-size:17px">Resultado</div></div></div>
 <div class="card note">Observação visual em foto, <b>não é diagnóstico</b>. ${achados.length?`${achados.length} ponto${achados.length>1?'s':''} para observar.`:'Nada fora do esperado nas fotos.'} Com dor, procure um fisioterapeuta ou médico.</div>
 ${Object.keys(av.pts).map(k=>`<div class="card"><h3>${RXN[k]}</h3><canvas class="rxcv" id="rxcv_${k}"></canvas>
  ${av.resultados.filter(r=>r.foto===k).map(r=>`<div class="rxr"><div class="row" style="justify-content:space-between;gap:8px"><b>${esc(r.nome)}</b><span class="tag ${RXST[r.st][1]}">${RXST[r.st][0]}</span></div><div>${esc(r.txt)}</div><div class="muted">Medida: ${fmt(Math.round(r.valor*10)/10)}${r.un}${pv(r)} · confiança nos pontos ${confN(r.conf)} (${Math.round(r.conf*100)}%)</div><details><summary class="muted" style="font-size:12px">Método</summary><div class="muted">${esc(r.metodo)}</div></details></div>`).join('')}</div>`).join('')}
 ${av.faltou&&av.faltou.length?`<div class="card warn">Não encontrei o corpo em: ${av.faltou.join(', ')}.</div>`:''}
 ${av.recomendacoes.length?`<div class="card"><h3>O que fazer</h3>${av.recomendacoes.map(x=>`<div style="margin:8px 0"><div>${esc(x.txt)}</div>${x.ex.length?`<div class="chips" style="margin-top:6px">${x.ex.filter(e=>LIB[e]).map(e=>`<button class="chip" onclick="libShow('${e}')">${esc(LIB[e].n)}</button>`).join('')}</div>`:''}</div>`).join('')}</div>`:''}
 <div class="card"><h3>Limitações</h3>${ul(av.limitacoes.map(esc))}<div class="muted">Método: ${esc(av.metodo)}. Data: ${brD(av.data)}.</div></div>
 <button class="btn d" style="width:100%" onclick="rxDel('${id}')">Apagar esta avaliação</button></div>`;
 el.scrollTop=0;rxDraw(av)}
async function rxDraw(av){let all=[];try{all=await fotosAll()}catch(e){}for(const k of Object.keys(av.pts)){const cv=document.getElementById('rxcv_'+k),f=all.find(x=>x.id===av.fotos[k]);if(!cv)continue;
 const img=f?await createImageBitmap(f.blob):null,[w,h]=av.dims[k],W=Math.min(cv.parentElement.clientWidth-32,480),sc=W/w,H=Math.round(h*sc);cv.width=W*2;cv.height=H*2;cv.style.width=W+'px';cv.style.height=H+'px';const x=cv.getContext('2d');x.scale(2,2);
 if(img)x.drawImage(img,0,0,W,H);else{x.fillStyle='#222';x.fillRect(0,0,W,H)}
 const p=i=>({x:av.pts[k][i][0]*W,y:av.pts[k][i][1]*H,v:av.pts[k][i][2]}),stOf=key=>{const r=av.resultados.find(r=>r.foto===k&&r.k===key);return r?r.st:'ok'},col=st=>st==='acentuado'?'#ff5d5d':st==='leve'?'#ffb547':'#3ddc97';
 x.lineWidth=2.5;x.strokeStyle='rgba(109,151,255,.95)';RXCONN.forEach(([a,b])=>{const A=p(a),B=p(b);if(A.v<.3||B.v<.3)return;x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke()});
 const dash=(y,c)=>{x.save();x.setLineDash([6,5]);x.strokeStyle=c;x.lineWidth=1.5;x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke();x.restore()};
 if(k==='frente'||k==='costas'){[[11,12,'ombros'],[23,24,'pelve']].forEach(([a,b,key])=>{const A=p(a),B=p(b);dash((A.y+B.y)/2,'rgba(255,255,255,.55)');x.strokeStyle=col(stOf(key));x.lineWidth=3.5;x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke()});
  const mx=(p(27).x+p(28).x)/2;x.save();x.setLineDash([4,4]);x.strokeStyle='rgba(255,255,255,.5)';x.beginPath();x.moveTo(mx,0);x.lineTo(mx,H);x.stroke();x.restore()}
 else{const R=[8,12,24,26,28],L=[7,11,23,25,27],ch=p(R[0]).v+p(R[1]).v>=p(L[0]).v+p(L[1]).v?R:L,An=p(ch[4]);x.save();x.setLineDash([4,4]);x.strokeStyle='rgba(255,255,255,.6)';x.beginPath();x.moveTo(An.x,0);x.lineTo(An.x,H);x.stroke();x.restore();
  x.strokeStyle=col(stOf('cabeca_proj'));x.lineWidth=3.5;x.beginPath();x.moveTo(p(ch[0]).x,p(ch[0]).y);x.lineTo(p(ch[1]).x,p(ch[1]).y);x.lineTo(p(ch[2]).x,p(ch[2]).y);x.lineTo(p(ch[3]).x,p(ch[3]).y);x.lineTo(An.x,An.y);x.stroke()}
 for(let i=0;i<33;i++){const q=p(i);if(q.v<.5||(i>0&&i<11&&![7,8].includes(i))||[17,18,19,20,21,22].includes(i))continue;x.fillStyle='#fff';x.beginPath();x.arc(q.x,q.y,3.2,0,7);x.fill()}}}
function rxDel(id){if(!confirm('Apagar esta avaliação e as fotos dela?'))return;const av=S.aval.find(a=>a.id===id);S.aval=S.aval.filter(a=>a.id!==id);save();fotoTx(st=>Object.values(av.fotos||{}).forEach(f=>st.delete(f))).catch(()=>{});libClose();render()}
function rxCard(){const L=(S.aval||[]).filter(a=>a.tipo==='postura').sort((a,b)=>a.data<b.data?1:-1);
 return `<div class="card"><h3>RX postural<span class="muted">${L.length} avaliaç${L.length===1?'ão':'ões'}</span></h3><div class="muted">4 fotos guiadas. O app marca 33 pontos do corpo e mede ombros, quadril, cabeça, tronco e joelhos. Tudo no celular.</div>
 ${L.slice(0,6).map(a=>{const n=a.resultados.filter(r=>r.st==='leve'||r.st==='acentuado').length;return `<div class="item" onclick="rxResult('${a.id}')"><div class="lb grow">${brD(a.data)}<div class="muted">${Object.keys(a.pts).map(k=>RXN[k]).join(', ')}</div></div><span class="tag ${n?'w':'s'}">${n?n+' para observar':'sem achados'}</span></div>`}).join('')}
 <button class="btn p" style="width:100%;margin-top:12px" onclick="rxNew()">Nova avaliação</button></div>`}
