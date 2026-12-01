import * as THREE from './assets/three.module.js';
const $=s=>document.querySelector(s);
const video=$('#coupleVideo');
function alphaMaterial(texture){return new THREE.ShaderMaterial({
 uniforms:{map:{value:texture}}, transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:'varying vec2 videoUV; void main(){videoUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 // Clamp each half away from the centre seam so the mask never bleeds into the colour (and vice versa),
 // and soften the hard mask edge so it doesn't shimmer frame to frame.
 fragmentShader:'uniform sampler2D map; varying vec2 videoUV; void main(){float x=clamp(videoUV.x,0.002,0.998)*0.5;vec3 color=texture2D(map,vec2(x,videoUV.y)).rgb;float alpha=smoothstep(0.15,0.85,texture2D(map,vec2(0.5+x,videoUV.y)).r);if(alpha<0.01)discard;gl_FragColor=vec4(color,alpha);}'
});}
const previewCanvas=document.createElement('canvas');
previewCanvas.width=360;previewCanvas.height=640;
previewCanvas.className='transparent-preview';
previewCanvas.setAttribute('aria-label','วิดีโอคู่บ่าวสาวพื้นหลังโปร่งใส');
$('#model').append(previewCanvas);
const previewContext=previewCanvas.getContext('2d');
const maskCanvas=document.createElement('canvas');maskCanvas.width=360;maskCanvas.height=640;
const maskContext=maskCanvas.getContext('2d',{willReadFrequently:true});
let previewFrame=0,lastPreviewTime=-1;
function drawPreview(){
 if(video.readyState>=2&&!document.hidden&&stageVisible&&!active&&video.currentTime!==lastPreviewTime){
  lastPreviewTime=video.currentTime;
  maskContext.drawImage(video,video.videoWidth/2,0,video.videoWidth/2,video.videoHeight,0,0,360,640);
  const mask=maskContext.getImageData(0,0,360,640);
  for(let i=0;i<mask.data.length;i+=4)mask.data[i+3]=mask.data[i];
  maskContext.putImageData(mask,0,0);
  previewContext.globalCompositeOperation='source-over';previewContext.clearRect(0,0,360,640);
  previewContext.drawImage(video,0,0,video.videoWidth/2,video.videoHeight,0,0,360,640);
  previewContext.globalCompositeOperation='destination-in';previewContext.drawImage(maskCanvas,0,0);
 }
 previewFrame=requestAnimationFrame(drawPreview);
}
requestAnimationFrame(drawPreview);
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let active=null,busy=false,generation=0,tracking=false,stageVisible=false;
let noticeTimer;
function notice(msg){clearTimeout(noticeTimer);$('#notice').textContent=msg;$('#notice').hidden=false;noticeTimer=setTimeout(()=>$('#notice').hidden=true,6000);}
function updateControls(){
 document.querySelectorAll('[data-playback]').forEach(b=>{b.textContent=paused?'▷ เล่นวิดีโอ':'Ⅱ หยุดชั่วคราว';b.setAttribute('aria-pressed',String(paused));});
 const playing=musicOn&&!music.paused;
 document.querySelectorAll('[data-sound]').forEach(b=>{b.textContent=playing?'♪ ปิดเพลง':'♪ เปิดเพลง';b.setAttribute('aria-pressed',String(playing));});
}
// Background music replaces the video's own sound. It starts as soon as the page opens;
// browsers block sound until the visitor's first tap or key press, so it also starts then.
const music=new Audio('assets/bg-music.mp3');
music.loop=true;music.preload='auto';music.volume=.7;
let musicOn=true;
video.muted=true;
function startMusic(){if(!musicOn||document.hidden)return;music.play().then(updateControls,()=>{});}
['play','pause'].forEach(t=>music.addEventListener(t,updateControls));
['pointerdown','keydown','touchend'].forEach(t=>document.addEventListener(t,e=>{if(!e.target.closest?.('[data-sound]'))startMusic();},{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)music.pause();else startMusic();});
startMusic();
async function play(){try{await video.play();}catch(e){if(e.name==='NotAllowedError'){paused=true;updateControls();notice('แตะ “เล่นวิดีโอ” เพื่อเริ่มชม');}else if(e.name!=='AbortError'){notice('โหลดวิดีโอไม่สำเร็จ โปรดลองรีเฟรชหน้าเว็บ');}}}
function syncPlayback(){if(!paused&&!document.hidden&&(active?tracking:stageVisible))play();else video.pause();}
new IntersectionObserver(entries=>{stageVisible=entries[0].isIntersecting;syncPlayback();},{threshold:.05}).observe($('.stage'));
document.querySelectorAll('[data-playback]').forEach(b=>b.onclick=()=>{paused=!paused;updateControls();syncPlayback();});
document.querySelectorAll('[data-sound]').forEach(b=>b.onclick=()=>{if(musicOn&&!music.paused){musicOn=false;music.pause();}else{musicOn=true;startMusic();}updateControls();});
video.addEventListener('error',()=>notice('โหลดวิดีโอไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วรีเฟรชหน้าเว็บ'));
updateControls();
$('#preview').onclick=()=>{$('.stage').scrollIntoView({behavior:'smooth',block:'center'});paused=false;updateControls();play();};
function disposeAR(ar){if(!ar)return;try{ar.renderer?.setAnimationLoop(null);ar.controller?.stopProcessVideo();ar.video?.srcObject?.getTracks().forEach(t=>t.stop());}catch{}ar.video?.remove();ar.scene?.traverse(o=>{o.geometry?.dispose();for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){m.map?.dispose();m.uniforms?.map?.value?.dispose();m.dispose();}});ar.renderer?.dispose();ar.renderer?.domElement.remove();ar.cssRenderer?.domElement.remove();}
function close(){generation++;disposeAR(active);active=null;tracking=false;$('#arCamera').replaceChildren();$('#arView').hidden=true;document.body.style.overflow='';$('main').inert=false;$('header').inert=false;busy=false;syncPlayback();$('#start').focus();}
async function startAR(){
 if(busy||active)return;
 busy=true;tracking=false;const current=++generation;
 // Unlock the uploaded video in the tap gesture, before asynchronous camera setup (iOS).
 paused=false;video.currentTime=0;play();updateControls();
 $('#arView').hidden=false;document.body.style.overflow='hidden';$('main').inert=true;$('header').inert=true;$('#closeAR').focus();$('#status').textContent='กำลังเตรียมวิดีโอและกล้อง…';$('#retry').hidden=true;$('#scanFrame').hidden=false;let ar;
 try{
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error('SECURE');
  const [{MindARThree},THREE]=await Promise.all([import('./assets/mindar-image-three.prod.js'),import('three')]);
  if(current!==generation)return;
  // Targets in card-photo-v26.mind: 0 = the couple photo alone, 1 = the whole card.
  // Both can be tracked at once: the photo locks on from close up, the whole card gives the steadier pose.
  // Low filterMinCF/filterBeta smooth out jitter; missTolerance keeps the last pose through brief detection drops.
  ar=new MindARThree({container:$('#arCamera'),imageTargetSrc:'./assets/card-photo-v26.mind',uiLoading:'no',uiScanning:'no',uiError:'no',maxTrack:2,filterMinCF:.0001,filterBeta:.01,warmupTolerance:3,missTolerance:10});active=ar;
  video.pause();ar.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const texture=new THREE.VideoTexture(video);
  const material=alphaMaterial(texture);
  // Measurements of assets/card-user-v26.png in pixels. CROP is the area cut out as card-photo-v26.png;
  // change these (and recompile the .mind) if the card artwork changes.
  const CARD={w:1240,h:1748},CROP={x0:905,y0:1200,x1:1232,y1:1652};
  const cropW=CROP.x1-CROP.x0,cropCx=(CROP.x0+CROP.x1)/2,cropCy=(CROP.y0+CROP.y1)/2;
  // Everything below is placed in CARD space: origin at the card's centre, x right, y up, 1 unit = card width.
  // Each target maps card space onto itself, so finding just the photo still places the video on the whole card.
  const cardSpace=[
   {index:0,scale:CARD.w/cropW,x:(CARD.w/2-cropCx)/cropW,y:-(CARD.h/2-cropCy)/cropW}, // photo target
   {index:1,scale:1,x:0,y:0},                                                          // whole-card target
  ];
  // Pop-up: the video is the size of the card. It starts lying flat on the card, then hinges up
  // from the card's bottom edge and stands leaning back, like a pop-up book.
  const HALF_H=CARD.h/CARD.w/2,VIDEO_H=HALF_H*2*.96,VIDEO_W=VIDEO_H*1080/1920;
  const STAND=THREE.MathUtils.degToRad(68),POP_MS=900;
  const geometry=new THREE.PlaneGeometry(VIDEO_W,VIDEO_H).translate(0,VIDEO_H/2,0); // hinge on its bottom edge
  const cards=[]; // per target: an invisible group whose world matrix is the card's pose as that target sees it
  const seen=new Set(); // target indexes currently tracked
  let popStart=null,lostTimer,source=null,switchTimer=null,glideUntil=0;
  // Which target's pose drives the video. The whole card (1) gives the steadier pose, since a small error in the
  // photo's pose is magnified across the card, but up close the card is only partly in view and flickers in and out.
  // So: switch to the card only after it has been tracked for 2s straight, and back to the photo only when it is lost.
  const setSource=i=>{if(source!==null&&source!==i)glideUntil=performance.now()+450;source=i;
   $('#status').textContent=i===1?'คำทักทายจาก ณัฐณิชา & ณัฐดนัย':'ถอยมือถือออกเล็กน้อย เพื่อชมเต็มใบ';};
  const chooseSource=()=>{
   if(seen.has(1)){
    if(source===null)setSource(1);
    else if(source!==1&&!switchTimer)switchTimer=setTimeout(()=>{switchTimer=null;if(seen.has(1))setSource(1);},2000);
   }else{
    clearTimeout(switchTimer);switchTimer=null;
    if(seen.has(0)&&source!==0)setSource(0);
   }
  };
  const onFound=i=>{clearTimeout(lostTimer);seen.add(i);chooseSource();if(tracking)return;tracking=true;popStart=performance.now();$('#scanFrame').hidden=true;syncPlayback();};
  // Only treat it as lost after a short grace period, so a momentary drop doesn't pause/flash the UI.
  const onLost=i=>{seen.delete(i);if(seen.size){chooseSource();return;}clearTimeout(lostTimer);lostTimer=setTimeout(()=>{if(seen.size||current!==generation)return;tracking=false;popStart=null;source=null;display.visible=false;clearTimeout(switchTimer);switchTimer=null;video.pause();$('#status').textContent='ส่องรูปคู่บ่าวสาวบนการ์ดอีกครั้ง';$('#scanFrame').hidden=false;},700);};
  for(const c of cardSpace){
   const anchor=ar.addAnchor(c.index);
   const card=new THREE.Group();card.scale.setScalar(c.scale);card.position.set(c.x,c.y,0);
   anchor.group.add(card);cards[c.index]=card;
   anchor.onTargetFound=()=>onFound(c.index);anchor.onTargetLost=()=>onLost(c.index);
  }
  // The one visible video lives in the scene root and follows the chosen target's card pose each frame.
  // When the source changes it glides to the new pose instead of jumping.
  const display=new THREE.Group();display.matrixAutoUpdate=true;display.visible=false;
  const hinge=new THREE.Group();hinge.position.set(0,-HALF_H+(HALF_H*2-VIDEO_H)/2,.005);
  hinge.add(new THREE.Mesh(geometry,material));display.add(hinge);ar.scene.add(display);
  const pos=new THREE.Vector3(),quat=new THREE.Quaternion(),scl=new THREE.Vector3();
  // ease-out with a small overshoot, so it springs up and settles
  const easeOutBack=t=>{const k=1.4;return 1+(k+1)*Math.pow(t-1,3)+k*Math.pow(t-1,2);};
  $('#status').textContent='กรุณาอนุญาตกล้อง แล้วรอสักครู่';await ar.start();
  if(current!==generation){disposeAR(ar);return;}
  if(!tracking)$('#status').textContent='พร้อมแล้ว · ส่องรูปคู่บ่าวสาวบนการ์ดเพื่อชมวิดีโอ';
  ar.renderer.setAnimationLoop(()=>{
   const t=popStart===null?0:Math.min(1,(performance.now()-popStart)/POP_MS);
   hinge.rotation.x=STAND*easeOutBack(t);
   if(tracking&&source!==null){
    ar.scene.updateMatrixWorld();
    cards[source].matrixWorld.decompose(pos,quat,scl);
    const a=!display.visible?1:performance.now()<glideUntil?.18:1;
    display.position.lerp(pos,a);display.quaternion.slerp(quat,a);display.scale.lerp(scl,a);
    display.visible=true;
   }
   ar.renderer.render(ar.scene,ar.camera);
  });
 }catch(e){
  console.error('AR startup failed',e);disposeAR(ar);if(active===ar)active=null;video.pause();if(current!==generation)return;$('#scanFrame').hidden=true;
  $('#status').textContent=e.name==='NotAllowedError'?'ยังไม่ได้อนุญาตกล้อง เปิดสิทธิ์กล้องแล้วลองใหม่':e.name==='NotFoundError'?'ไม่พบกล้อง ลองเปิดเว็บนี้บนมือถือ':e.message==='SECURE'?'โปรดเปิดลิงก์ HTTPS ด้วย Safari หรือ Chrome':'เปิด AR ไม่สำเร็จ ตรวจอินเทอร์เน็ตและสิทธิ์กล้อง แล้วลองอีกครั้ง';$('#retry').hidden=false;
 }finally{if(current===generation)busy=false;}
}
$('#start').onclick=startAR;$('#closeAR').onclick=close;$('#retry').onclick=startAR;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#arView').hidden)close();});
document.addEventListener('visibilitychange',syncPlayback);
window.addEventListener('pagehide',()=>{music.pause();cancelAnimationFrame(previewFrame);generation++;video.pause();disposeAR(active);active=null;});
