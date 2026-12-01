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
  // Targets in card-photo-v26.mind: 0 = the couple photo alone, 1 = the whole card (fallback from far away).
  // Low filterMinCF/filterBeta smooth out jitter; missTolerance keeps the last pose through brief detection drops.
  ar=new MindARThree({container:$('#arCamera'),imageTargetSrc:'./assets/card-photo-v26.mind',uiLoading:'no',uiScanning:'no',uiError:'no',maxTrack:1,filterMinCF:.0001,filterBeta:.01,warmupTolerance:3,missTolerance:10});active=ar;
  video.pause();ar.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const texture=new THREE.VideoTexture(video);
  const material=alphaMaterial(texture);
  // Measurements of assets/card-user-v26.png in pixels. CROP is the area cut out as card-photo-v26.png;
  // change these (and recompile the .mind) if the card artwork changes.
  const CARD={w:1240,h:1748},CROP={x0:905,y0:1200,x1:1232,y1:1652},PHOTO_BOTTOM_PX=1647;
  const cropW=CROP.x1-CROP.x0,cropCx=(CROP.x0+CROP.x1)/2,cropCy=(CROP.y0+CROP.y1)/2;
  // The video stands on the bottom edge of the photo and covers it (about 1.15x the photo's height),
  // so the photo "comes alive". Units are each target's width, origin at the target's centre, y up.
  const VIDEO_W=.87,VIDEO_H=VIDEO_W*1920/1080,PHOTO_BOTTOM=-(PHOTO_BOTTOM_PX-cropCy)/cropW;
  const placements=[
   {index:0,scale:1,x:0,y:0},
   {index:1,scale:cropW/CARD.w,x:(cropCx-CARD.w/2)/CARD.w,y:-(cropCy-CARD.h/2)/CARD.w},
  ];
  let found=0,lostTimer;
  const onFound=()=>{clearTimeout(lostTimer);found++;if(tracking)return;tracking=true;$('#status').textContent='คำทักทายจาก ณัฐณิชา & ณัฐดนัย';$('#scanFrame').hidden=true;syncPlayback();};
  // Only treat it as lost after a short grace period, so a momentary drop doesn't pause/flash the UI.
  const onLost=()=>{found=Math.max(0,found-1);if(found)return;clearTimeout(lostTimer);lostTimer=setTimeout(()=>{if(found||current!==generation)return;tracking=false;video.pause();$('#status').textContent='ส่องรูปคู่บ่าวสาวบนการ์ดอีกครั้ง';$('#scanFrame').hidden=false;},700);};
  for(const p of placements){
   const anchor=ar.addAnchor(p.index);
   const plane=new THREE.Mesh(new THREE.PlaneGeometry(VIDEO_W*p.scale,VIDEO_H*p.scale),material);
   plane.position.set(p.x,p.y+(PHOTO_BOTTOM+VIDEO_H/2)*p.scale,.02*p.scale);
   anchor.group.add(plane);
   anchor.onTargetFound=onFound;anchor.onTargetLost=onLost;
  }
  $('#status').textContent='กรุณาอนุญาตกล้อง แล้วรอสักครู่';await ar.start();
  if(current!==generation){disposeAR(ar);return;}
  if(!tracking)$('#status').textContent='พร้อมแล้ว · ส่องรูปคู่บ่าวสาวบนการ์ดเพื่อชมวิดีโอ';
  ar.renderer.setAnimationLoop(()=>ar.renderer.render(ar.scene,ar.camera));
 }catch(e){
  console.error('AR startup failed',e);disposeAR(ar);if(active===ar)active=null;video.pause();if(current!==generation)return;$('#scanFrame').hidden=true;
  $('#status').textContent=e.name==='NotAllowedError'?'ยังไม่ได้อนุญาตกล้อง เปิดสิทธิ์กล้องแล้วลองใหม่':e.name==='NotFoundError'?'ไม่พบกล้อง ลองเปิดเว็บนี้บนมือถือ':e.message==='SECURE'?'โปรดเปิดลิงก์ HTTPS ด้วย Safari หรือ Chrome':'เปิด AR ไม่สำเร็จ ตรวจอินเทอร์เน็ตและสิทธิ์กล้อง แล้วลองอีกครั้ง';$('#retry').hidden=false;
 }finally{if(current===generation)busy=false;}
}
$('#start').onclick=startAR;$('#closeAR').onclick=close;$('#retry').onclick=startAR;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#arView').hidden)close();});
document.addEventListener('visibilitychange',syncPlayback);
window.addEventListener('pagehide',()=>{music.pause();cancelAnimationFrame(previewFrame);generation++;video.pause();disposeAR(active);active=null;});
